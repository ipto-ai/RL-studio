import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ui = (file) => fileURLToPath(new URL(`../ui/${file}`, import.meta.url));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent(`<!doctype html><html><body>
    <aside><nav><button data-page="academy">Academy</button></nav></aside>
    <main><header>Workspace</header><section id="academy" hidden></section></main>
    </body></html>`);
  for (const file of ["style.css", "academy.css"]) {
    await page.addStyleTag({ path: ui(file) });
  }
  await page.addScriptTag({ path: ui("academy.js") });
  const root = page.locator("#academy");
  assert.equal(await root.isHidden(), true);
  await root.evaluate((el) => (el.hidden = false));
  const click = (selector) => root.locator(selector).click();
  const open = (index) => click(`[data-lesson="${index}"]`);
  const choose = (i, j) => click(`[data-task="${i}"][data-choice="${j}"]`);
  const go = () => click(".ac-go");
  const feedback = () => root.locator("#ac-feedback").innerText();
  const slider = root.locator("input[type=range]");
  const scores = () => root.locator("meter").evaluateAll((bars) => bars.map((bar) => bar.value));
  const keys = [[0, 1], [0, 1, 1], [0, 1], [1, 1], [1, 0, 1], [0, 1, 1], [0, 1, 0], [1, 0, 1]];
  for (const width of [880, 1051, 1200]) {
    await page.setViewportSize({ width, height: 760 });
    for (const i of keys.keys()) {
      await open(i);
      assert.equal(await root.locator("h2").isVisible(), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.deepEqual(await root.locator("button, table, .ac-sim").evaluateAll((els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.innerText)), []);
    }
  }
  await open(0);
  await choose(0, 1);
  await go();
  assert.match(await feedback(), /0\/2/);
  assert.equal(await root.locator(".ac-miss").count(), 2);
  await open(1);
  await open(0);
  assert.equal(await root.locator('[aria-pressed="true"]').count(), 1);
  for (const [i, answers] of keys.entries()) {
    assert.equal(await root.locator("[aria-current]").getAttribute("data-lesson"), String(i));
    for (const [task, answer] of answers.entries()) await choose(task, answer);
    if (i === 2 || i === 3) {
      await go();
      assert.match(await feedback(), /slider/);
      await slider.press("Home");
      if (i === 2) {
        assert.deepEqual(await scores(), [60, 90]);
        await click('[data-setting="50"]');
        assert.deepEqual(await scores(), [110, 100]);
      } else {
        assert.deepEqual(await scores(), [50, 50]);
        for (let j = 0; j < 4; j++) await slider.press("ArrowRight");
        const result = await scores();
        assert.ok(result[1] > 65 && result[1] <= 80);
        await open(0);
        await open(i);
        assert.deepEqual(await scores(), result);
        await slider.press("End");
        assert.ok((await scores())[1] >= 75);
      }
    }
    if (await root.locator('[data-action="check"]').count()) await go();
    assert.equal(await root.locator("progress").getAttribute("value"), String(i + 1));
    if (i < 7) await go();
  }
  assert.match(await feedback(), /Academy complete/);
  await go();
  await click('[data-action="reset"]');
  assert.equal(await root.locator("progress").getAttribute("value"), "7");
  assert.equal(await root.locator('[aria-pressed="true"]').count(), 0);
  assert.deepEqual(errors, []);
  console.log("Academy: all exercises, simulations and desktop widths passed.");
} finally {
  await browser.close();
}
