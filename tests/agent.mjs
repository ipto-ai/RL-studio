import { execFileSync, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const binary =
  process.env.RL_BIN ||
  "target/debug/rl-studio" + (process.platform === "win32" ? ".exe" : "");
const cli = (...args) =>
  execFileSync(binary, args, { encoding: "utf8", stdio: "pipe" });
const data = ["examples/medical.csv", "--offer", "examples/medical-offer.json"];
assert.throws(() => cli("inspect", ...data));
data.push("--allow-training");
assert.match(cli("skill"), /sandbox_generate/);
assert.match(
  cli("mcp-config", ...data, "--client", "codex"),
  /mcp_servers.rl-studio/,
);
assert.equal(
  JSON.parse(cli("mcp-config", ...data, "--client", "opencode")).mcp.servers[
    "rl-studio"
  ].type,
  "local",
);
for (const write of [false, true]) {
  const dir = mkdtempSync(join(tmpdir(), "rl test "));
  const out = join(dir, "sample.json");
  const cfg = JSON.parse(
    cli(
      "mcp-config",
      ...data,
      ...(write ? ["--out", out, "--trace-out", join(dir, "trace.jsonl")] : []),
    ),
  ).mcpServers["rl-studio"];
  const p = spawn(cfg.command, cfg.args, { cwd: dir });
  const closed = new Promise((resolve) => p.once("close", resolve));
  const lines = createInterface({ input: p.stdout })[Symbol.asyncIterator]();
  const timer = setTimeout(() => p.kill(), 15000);
  let id = 0;
  const send = (m) =>
    p.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
  async function rpc(method, params = {}) {
    send({ id: ++id, method, params });
    const reply = JSON.parse((await lines.next()).value);
    assert.equal(reply.id, id);
    assert.ok(reply.result);
    return reply.result;
  }
  const call = (name) => rpc("tools/call", { name, arguments: {} });
  try {
    await rpc("initialize", {
      protocolVersion: "2025-11-25",
      clientInfo: { name: "rl-test", version: "1" },
      capabilities: {},
    });
    send({ method: "notifications/initialized" });
    const tools = (await rpc("tools/list")).tools;
    assert.equal(tools.length, 4);
    const text = (await call("sandbox_inspect")).content[0].text;
    assert.equal(JSON.parse(text).dmt_verified, true);
    assert.doesNotMatch(text, /invoice|email|sha256|medical|seller/i);
    assert.deepEqual(
      JSON.parse((await call("sandbox_train")).content[0].text),
      JSON.parse(cli("train", ...data)),
    );
    assert.equal(!!(await call("sandbox_generate")).isError, !write);
    if (write) assert.equal(JSON.parse(readFileSync(out)).train.length, 36);
    assert.ok((await call("sandbox_generate")).isError);
    assert.equal(!!(await call("sandbox_trace")).isError, !write);
    if (write) {
      const trace = join(dir, "trace.jsonl");
      assert.equal(
        JSON.parse(cli("replay", ...data, "--trace", trace)).matches,
        true,
      );
      const lines = readFileSync(trace, "utf8")
        .trim()
        .split("\n")
        .map(JSON.parse);
      assert.equal(lines.length, 432);
      assert.ok(
        lines.every(
          (e) =>
            e.split === "train" && !e.observation && !e.action && e.terminated,
        ),
      );
    }
  } finally {
    p.stdin.end();
    await closed;
    clearTimeout(timer);
    rmSync(dir, { recursive: true, force: true });
  }
}
console.log("Passed DMT, agent setup, MCP training and export permissions");
