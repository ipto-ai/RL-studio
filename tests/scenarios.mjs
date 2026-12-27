import { execFileSync, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const bin = process.env.RL_BIN ||
  `target/debug/rl-studio${process.platform === "win32" ? ".exe" : ""}`;
const cases = [
  ["A reminder arrived", "Same shipment already paid", "Hold", "Duplicate payment risk"],
  ["New invoice", "Missing receipt", "Hold", "Delivery unconfirmed"],
  ["Partial delivery", "Received quantity matches the bill", "Pay", "Terms allow partial settlement"],
  ["Replacement order", "New receipt and signed approval", "Pay", "Separate delivery"],
].map(([situation, evidence, action, rationale]) => ({ situation, evidence, action, rationale }));

for (const http of [false, true]) {
  const dir = mkdtempSync(join(tmpdir(), "rl-scenarios-"));
  const p = spawn(bin, ["scenario-mcp", ...(http ? ["--http-port", "0"] : [])]);
  const done = once(p, "close");
  const timer = setTimeout(() => p.kill(), 30000);
  try {
    const lines = createInterface({input: http ? p.stderr : p.stdout})[Symbol.asyncIterator]();
    const url = http ? (await lines.next()).value.split(" ").at(-1) : null;
    if (http) assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/mcp$/);
    let id = 0;
    async function rpc(method, params = {}) {
      const notify = method.startsWith("notifications/");
      const body = JSON.stringify({ jsonrpc: "2.0", ...(notify ? {} : {id: ++id}), method, params });
      let reply;
      if (http) {
        const res = await fetch(url, {
          method: "POST", body, signal: AbortSignal.timeout(5000),
          headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream",
            "MCP-Protocol-Version": "2025-11-25" },
        });
        assert.ok(res.ok, `${method}: ${res.status}`);
        if (notify) return;
        reply = await res.json();
      } else {
        p.stdin.write(body + "\n");
        if (notify) return;
        reply = JSON.parse((await lines.next()).value);
      }
      assert.equal(reply.id, id);
      assert.ok(reply.result, JSON.stringify(reply.error));
      return reply.result;
    }
    await rpc("initialize", {protocolVersion:"2025-11-25",clientInfo:{name:"test",version:"1"},capabilities:{}});
    await rpc("notifications/initialized");
    const tools = (await rpc("tools/list")).tools;
    assert.deepEqual(tools.map(t => t.name), ["scenario_generate"]);
    const call = batch => rpc("tools/call", {name: "scenario_generate", arguments: {cases: batch}});
    const result = await call(cases);
    assert.ok(!result.isError, result.content[0].text);
    const jsonl = result.content[0].text;
    const file = join(dir, "review.jsonl");
    writeFileSync(file, jsonl);
    const report = JSON.parse(execFileSync(bin, ["inspect", file, "--allow-training"]));
    assert.deepEqual([report.train, report.evaluation, report.actions], [2, 2, 2]);
    assert.equal(report.dmt_verified, false);
    const baseline = JSON.parse(execFileSync(bin, ["train", file, "--allow-training"]));
    assert.deepEqual([baseline.decisions, baseline.evaluated], [24, 2]);
    for (const row of jsonl.trim().split("\n").map(s => JSON.parse(s))) {
      assert(!row.context.includes(row.rationale));
    }
    for (const invalid of [
      cases.slice(0, 3), [...cases, cases[0]],
      cases.map(c => ({...c, action: "Pay"})),
      cases.map((c,i) => ({...c, action: i ? "Pay" : "Hold"})),
      cases.map(c => ({...c, situation: " "})),
      cases.map(c => ({...c, rationale: "test@example.org"})),
      cases.map(c => ({...c, evidence: `Answer: ${c.action}`})),
    ]) {
      const error = await call(invalid);
      assert.equal(error.isError, true);
      assert.doesNotMatch(JSON.stringify(error), /test@example/);
    }
    console.log(`Scenario generation and JSONL import passed (${http ? "HTTP" : "stdio"})`);
  } finally {
    clearTimeout(timer);
    p.kill();
    await done;
    rmSync(dir, {recursive:true, force:true});
  }
}
