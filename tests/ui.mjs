import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 820 } });
  let data = [];
  const errors = [];
  let sent;
  let guide;
  p.on("pageerror", (e) => errors.push(e.message));
  await p.exposeFunction("bridge", (name, args) => {
    if (name === "clear") return;
    if (name === "ai_link") {
      guide = args.destination;
      return;
    }
    if (name === "ai_clients") return ["Claude Desktop", "ChatGPT"];
    if (name === "ai_models") return ["local-test-model"];
    if (name === "ai_advice") {
      sent = args;
      return "Use more held-out cases.";
    }
    if (name === "practice")
      return JSON.parse(
        execFileSync(
          "target/debug/rl-studio" +
            (process.platform === "win32" ? ".exe" : ""),
          [
            "practice",
            String(args.sample),
            String(args.index),
            ...(args.choice === null ? [] : ["--choice", String(args.choice)]),
          ],
        ),
      );
    if (name === "load")
      data =
        args.sample === null
          ? ["examples/medical.csv", "--offer", "examples/medical-offer.json"]
          : [
              `examples/${["medical", "finance", "creative", "organization", "engineering"][args.sample]}.csv`,
            ];
    return JSON.parse(
      execFileSync(
        "target/debug/rl-studio" + (process.platform === "win32" ? ".exe" : ""),
        [
          name === "train" ? "train" : "inspect",
          ...data,
          "--allow-training",
          ...(name === "train" ? ["--epochs", String(args.epochs)] : []),
        ],
      ),
    );
  });
  await p.addInitScript(() => {
    window.commands = [];
    let maximized = false;
    const desktop = {
      isMaximized: async () => maximized,
      minimize: () => window.commands.push("minimize"),
      toggleMaximize() {
        window.commands.push("toggle");
        maximized = !maximized;
        window.dispatchEvent(new Event("resize"));
      },
      close: () => window.commands.push("close"),
    };
    window.__TAURI__ = {
      core: { invoke: window.bridge },
      window: { getCurrentWindow: () => desktop },
    };
  });
  await p.goto(pathToFileURL("ui/index.html").href);
  p.setDefaultTimeout(8000);
  const click = (sel) => p.locator(sel).click();
  await p.getByText("Resolve clinic requests").waitFor();
  for (const n of [0, 1, 2, 3, 4]) {
    await click(`[data-id="${n}"]`);
    await click("#run");
    await p.getByText(/Held out: .* of 12 correct · Always the most common answer: 3 of 12/).waitFor();
  }
  if (process.env.SCREENSHOTS) await p.screenshot({ path: "sandbox.png" });
  assert.equal(sent, undefined);
  await click("nav [data-page=settings]");
  await p.getByText("Detected: ChatGPT").waitFor();
  assert.equal(await p.locator("#ai-opencode").textContent(), "Not detected");
  const config = JSON.parse(await p.locator("#ai-claude-config").textContent());
  assert.deepEqual(config.mcpServers["rl-studio"].args,
    ["mcp", "/path/to/medical.csv", "--allow-training"]);
  const prompt = await p.locator("#ai-prompt").inputValue();
  assert(prompt.endsWith(JSON.stringify(JSON.parse(await p.locator("#ai-stats").textContent()))));
  assert.equal(await p.locator("#ai-port").inputValue(), "11435");
  await p.locator("#ai-runtime").selectOption("mullama");
  await click("#ai-check");
  await p.getByText(/Connected · 1 model/).waitFor();
  await click("nav [data-page=studio]");
  await click("#explain");
  await p.getByText(/Use more held-out cases/).waitFor();
  assert.equal(sent.port, 8080);
  assert.equal(sent.model, "local-test-model");
  assert.deepEqual(Object.keys(sent.stats).sort(), [
    "actions", "correct", "decisions", "epochs", "evaluated", "finalReward", "train",
  ]);
  assert.deepEqual(sent.stats, JSON.parse(await p.locator("#ai-stats").textContent()));
  await click("nav [data-page=practice]");
  await click("#options button:first-child");
  await p.getByText(/Decisions: 1/).waitFor();
  if (process.env.SCREENSHOTS) await p.screenshot({ path: "practice.png" });
  await click("#advance");
  await p.getByText(/CASE 2 OF 36/).waitFor();
  await click("nav [data-page=academy]");
  await p.locator("#academy h1").waitFor();
  await click("nav [data-page=agents]");
  await click("#agents details summary");
  await click("#scenario-guide");
  assert.equal(guide, "scenarios");
  await click("nav [data-page=traces]");
  assert.equal(await p.locator("#decisions").textContent(), "432");
  await click("#trace-save");
  await p.getByText(/Review the trace before saving/).waitFor();
  await click("nav [data-page=learn]");
  for (const i of [2, 1, 2, 2]) {
    await click(`#choices button:nth-child(${i})`);
    if (i === 1 && process.env.SCREENSHOTS)
      await p.screenshot({ path: "learn.png" });
    await click("#next");
  }
  await click("nav [data-page=import]");
  await click("#pick");
  await p.getByText(/Confirm training rights/).waitFor();
  await click("#allow");
  await click("#pick");
  await p.getByText("DMT DELIVERY VERIFIED").waitFor();
  await click("#clear");
  await p.getByText("NO DATASET").waitFor();
  assert.equal(await p.locator("#ai-result").textContent(), "");
  await click("nav [data-page=settings]");
  assert(await p.locator("#ai-copy").isDisabled());
  assert.ok(await p.locator("#save").isDisabled());
  await p.setViewportSize({ width: 880, height: 680 });
  await p.locator('header[data-tauri-drag-region="deep"]').waitFor();
  for (const name of ["Minimize", "Maximize", "Restore", "Close window"]) {
    await p.getByRole("button", { name, exact: true }).click();
  }
  assert.deepEqual(await p.evaluate(() => window.commands), [
    "minimize", "toggle", "toggle", "close",
  ]);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Passed five domains, lessons, DMT consent and clear via browser-to-CLI bridge",
  );
} finally {
  await browser.close();
}
await import("./supplier-network.mjs");
