import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";

const bin = resolve(process.argv[3] ?? `target/debug/rl-studio${process.platform === "win32" ? ".exe" : ""}`);
const cwd = mkdtempSync(join(tmpdir(), "rl-inspector-"));
const sample = [resolve("examples/medical.csv"), "--allow-training"];
const run = (cmd, args) => JSON.parse(execFileSync(cmd, args, {
  cwd, stdio: "pipe", timeout: 30000, encoding: "utf8",
}));
let stage = "setup";
try {
  const root = resolve(process.argv[2], "node_modules/@modelcontextprotocol/inspector");
  const pkg = JSON.parse(readFileSync(join(root, "package.json")));
  assert.equal(pkg.version, "2.21.0");
  const { command, args } = run(bin, ["mcp-config", ...sample, "--client", "claude"]).mcpServers["rl-studio"];
  const baseline = run(bin, ["train", ...sample]);
  assert.deepEqual(Object.keys(baseline).sort(), [
    "correct", "decisions", "evaluated", "exploration", "hits", "majority_correct",
    "majority_evaluated", "mean_rewards", "seed",
  ]);
  assert.equal(baseline.evaluated, 12);
  assert.equal(baseline.decisions, 432);
  function inspect(name) {
    stage = name ?? "discovery";
    const method = name ? ["tools/call", "--tool-name", name] : ["tools/list"];
    const reply = run(process.execPath, [
      join(root, pkg.bin["mcp-inspector"]), "--cli", command, ...args, "--method", ...method,
    ]);
    if (!name) return reply.tools.map(t => t.name).sort();
    assert.equal(reply.isError, false);
    assert.deepEqual(reply.content, [{ type: "text", text: reply.content[0].text }]);
    assert.equal(reply.structuredContent, undefined);
    return JSON.parse(reply.content[0].text);
  }
  for (let pass = 0; pass < 2; pass++) {
    assert.deepEqual(inspect(), ["sandbox_generate", "sandbox_inspect", "sandbox_trace", "sandbox_train"]);
    assert.deepEqual(inspect("sandbox_inspect"), {
      actions: 4, dmt_verified: false, evaluation: 12, format: "ipto.bandit.v1", train: 36,
    });
    assert.deepEqual(inspect("sandbox_train"), baseline);
    assert.deepEqual(readdirSync(cwd), []);
  }
  console.log(`Inspector ${pkg.version}: both runs match CLI, 36 training cases, ${baseline.correct}/12 correct, no exports.`);
} catch {
  console.error(`Inspector comparison failed at ${stage}. Check binary and Inspector versions.`);
  process.exitCode = 1;
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
