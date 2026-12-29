import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  const page = await browser.newPage({viewport:{width:880, height:680}});
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route(/^https?:/, route => route.abort());
  await page.addInitScript(() => {
    window.calls = [];
    window.connected = false;
    const me = {
      user:{email:"test@example.test"}, member:{org_id:"a", org_name:"Example", role:"owner", org_status:"active"},
      can_list:true, can_respond:true,
      vocab:{
        kind:{dataset:"Dataset", service:"Data or AI service", rl_environment:"RL environment"},
        modality:{trajectories:"Agent trajectories", human_feedback:"Human feedback"},
        regions:{global:"Global"}, languages:{en:"English"},
        rights_basis:{owned:"Owned"}, personal_data:{none:"None"},
      },
    };
    const listings = [];
    window.__TAURI__ = { core:{async invoke(cmd, args) {
      if (cmd === "load") return {train:567, evaluation:101, actions:3, source_sha256:"private-hash"};
      if (cmd !== "network") throw Error(cmd);
      window.calls.push(structuredClone(args));
      if (window.failure === args.action) throw "unavailable";
      switch (args.action) {
        case "me":
          if (!window.connected) throw "sign_in";
          return {...me, can_list:!window.readOnly};
        case "start": return {user_code:"ABCD-1234", expires_in:900, interval:5, verification_uri:"https://example.test/connect"};
        case "open":
        case "cancel": return;
        case "offers": return [{ref:"F1",title:"Policy evaluation",status:"sent"}];
        case "requests": return [];
        case "listings": return listings;
        case "draft":
          listings.push({...args.data, id:"listing", status:"draft", updated_at:"v1"});
          return {id:"listing", status:"draft"};
        case "logout": throw "revoke_in_account";
        default: throw Error(args.action);
      }
    }}};
  });
  await page.goto(new URL("../ui/index.html", import.meta.url).href);
  const net = page.locator("supplier-network");
  const click = name => net.getByRole("button", {name,exact:true}).click();
  const field = name => net.locator(`[name="${name}"]`);
  const calls = () => page.evaluate(() => window.calls);
  await page.locator("nav [data-page=network]").click();
  await click("Agent trajectories");
  assert.deepEqual(await calls(), []);
  await click("Connect to Network");
  await net.getByText("ABCD-1234").waitFor();
  await page.locator("nav [data-page=studio]").click();
  assert.deepEqual((await calls()).map(x => x.action), ["me","start","open","cancel"]);
  await page.evaluate(() => window.connected = true);
  await page.locator("nav [data-page=network]").click();
  await click("Connect to Network");
  await net.getByText(/No matching requests yet/).waitFor();
  await net.getByText("1 new offer awaiting a decision").waitFor();
  for (const [preset,kind,modality] of [
    ["Agent trajectories","dataset","trajectories"],
    ["Evaluations","service","human_feedback"],
    ["RL environment","rl_environment","trajectories"],
  ]) {
    await click(preset);
    assert.equal(await field("kind").inputValue(), kind);
    assert.equal(await field("modality").inputValue(), modality);
    assert.equal(await field("volume").inputValue(), "");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (kind !== "rl_environment") await click("Cancel");
  }
  await field("name").fill("Test sandbox");
  await click("Preview metadata");
  assert.ok(!(await calls()).some(c => c.data));
  await click("Create draft");
  await net.getByText(/Before submission/).waitFor();
  assert.deepEqual((await calls()).filter(c => c.data), [{
    action:"draft", id:null, data:{name:"Test sandbox", kind:"rl_environment",
      modality:"trajectories", volume_unit:"environments", regions:[], languages:[]},
  }]);
  assert.doesNotMatch(JSON.stringify(await calls()), /567|101|private-hash|source_sha256/);
  await page.evaluate(() => window.failure = "orders");
  await click("Orders");
  await net.getByText(/unavailable/).waitFor();
  await page.evaluate(() => window.readOnly = true);
  await click("Listings");
  await click("Refresh");
  await net.getByText(/does not allow listing changes/).waitFor();
  assert.equal(await net.getByRole("button", {name:"New listing"}).count(), 0);
  await click("Sign out");
  await net.getByText(/revoke/i).waitFor();
  assert.equal(await net.getByText("Test sandbox").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Network: offline startup, cancellation, listing presets, preview, roles and errors passed.");
} finally {
  await browser.close();
}
