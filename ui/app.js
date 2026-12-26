const $ = (id) => document.getElementById(id),
  invoke = window.__TAURI__.core.invoke;
const titles = [
  "Route appointment requests",
  "Categorize expenses",
  "Assign creative briefs",
  "Route internal requests",
  "Triage software issues",
];
const tasks = [
  "Send each administrative message to scheduling, billing or records.",
  "Sort fictional purchases into travel, supplies or software.",
  "Route fictional briefs to design, video or copy.",
  "Send leave, workspace and vendor requests to the team responsible.",
  "Classify bug reports for frontend, backend or continuous integration.",
];
let ready = false,
  busy = false;
function page(id) {
  document.querySelectorAll("section").forEach((s) => (s.hidden = s.id !== id));
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", b.dataset.page === id));
  $("crumb").textContent =
    "Workspace　/　" + $(id).querySelector("h1").textContent;
  $("allow").checked = false;
  $("status").textContent = "";
}
document
  .querySelectorAll("[data-page]")
  .forEach((b) => (b.onclick = () => page(b.dataset.page)));
async function job(fn) {
  if (busy) return;
  busy = true;
  $("status").textContent = "Working locally…";
  document.querySelector("main").inert = true;
  document.querySelector("aside").inert = true;
  try {
    await fn();
    if ($("status").textContent === "Working locally…")
      $("status").textContent = "";
  } catch (e) {
    $("status").textContent = String(e);
  } finally {
    busy = false;
    document.querySelector("main").inert = false;
    document.querySelector("aside").inert = false;
  }
}
function reset() {
  ready = false;
  $("run").disabled = $("save").disabled = true;
  $("source").textContent = "NO DATASET";
  $("title").textContent = "Select a sample or import your data";
  $("description").textContent = "";
  for (const id of ["count", "held", "actions"]) $(id).textContent = "—";
  $("plot").textContent = "Run a baseline to see the reward by epoch.";
  $("score").textContent = "The policy learns from one decision per episode.";
  $("seed").textContent = "TRAINING";
  document
    .querySelectorAll("[data-id]")
    .forEach((b) => b.classList.remove("active"));
}
function load(sample) {
  job(async () => {
    const approved = $("allow").checked;
    if (sample === null && !approved)
      throw Error("Confirm training rights before selecting a file.");
    reset();
    $("allow").checked = false;
    const result = await invoke("load", {
      sample,
      approved,
      observation: $("obs").value,
      action: $("act").value,
      dmt: $("dmt").checked,
    });
    $("count").textContent = result.train;
    $("held").textContent = result.evaluation;
    $("actions").textContent = result.actions;
    $("title").textContent = titles[sample] ?? "Custom environment";
    $("source").textContent =
      sample !== null
        ? "SYNTHETIC EXAMPLE"
        : result.dmt_verified
          ? "DMT DELIVERY VERIFIED"
          : "LOCAL FILE";
    $("description").textContent =
      tasks[sample] ??
      "Selected fields only · SHA-256 " +
        result.source_sha256.slice(0, 14) +
        "…";
    if (sample !== null)
      document.querySelector(`[data-id="${sample}"]`).classList.add("active");
    $("run").disabled = $("save").disabled = false;
    ready = true;
    page("studio");
  });
}
document
  .querySelectorAll("[data-id]")
  .forEach((b) => (b.onclick = () => load(+b.dataset.id)));
$("pick").onclick = () => load(null);
$("clear").onclick = () =>
  job(async () => {
    await invoke("clear");
    reset();
    $("obs").value = "context";
    $("act").value = "action";
    $("dmt").checked = true;
    page("studio");
    $("status").textContent =
      "Workspace cleared. Previously exported files remain on disk.";
  });
const dialog = document.querySelector("dialog");
$("save").onclick = () => {
  dialog.returnValue = "";
  dialog.showModal();
};
dialog.onclose = () => {
  if (dialog.returnValue === "yes" && ready)
    job(async () => {
      await invoke("export");
      $("status").textContent = "Sandbox saved locally.";
    });
};
$("run").onclick = () =>
  job(async () => {
    const r = await invoke("train", { epochs: +$("epochs").value });
    const points = r.mean_rewards
      .map(
        (v, i) =>
          `${30 + (365 * i) / (r.mean_rewards.length - 1)},${63 - v * 52}`,
      )
      .join(" ");
    $("plot").innerHTML =
      `<svg viewBox="0 0 410 130" role="img" aria-label="Mean reward per epoch"><path d="M30 11H400M30 63H400M30 115H400" stroke="#dde5e1"/><g fill="#59706f" font-size="12"><text x="1" y="15">+1</text><text x="7" y="67">0</text><text x="1" y="119">−1</text></g><polygon points="30,115 ${points} 395,115" fill="#72dcaf44"/><polyline points="${points}" stroke="#118166" stroke-width="3" fill="none"/></svg>`;
    $("seed").textContent = `${r.mean_rewards.length} EPOCHS · SEED ${r.seed}`;
    $("score").textContent =
      `Held out: ${r.correct} of ${r.evaluated} correct · Final reward ${r.mean_rewards.at(-1).toFixed(2)}`;
  });
const lessons = [
  [
    "Observation → action",
    "You are the agent. Your observation is “invoice copy requested”. Which team should receive it?",
    ["Records", "Billing", "Scheduling"],
    1,
    "The environment gives +1 for Billing and −1 otherwise. That ends this one-step episode. The agent sees the message before choosing; the target stays hidden.",
  ],
  [
    "Policy and exploration",
    "A policy is a rule for choosing actions. Our policy tries a random action 20% of the time. Why?",
    ["Explore other actions", "Read the answer key"],
    0,
    "Exploration can uncover better choices. The policy uses each reward to update its estimate for the chosen action. An epoch is one pass through the training examples.",
  ],
  [
    "Evaluation",
    "Why keep some messages out of training?",
    ["Guarantee a high reward", "Check unseen examples"],
    1,
    "Evaluation measures how well the policy handles new examples. Three correct answers on three synthetic messages are weak evidence. Test more diverse data before drawing conclusions.",
  ],
  [
    "Permission",
    "A DMT delivery matches its offer. Can you train on personal records?",
    ["Yes, automatically", "Check rights and minimize fields"],
    1,
    "A fingerprint checks file identity. Get explicit training permission, remove identifiers and check for repeated people across splits. The sandbox cannot do this for you.",
  ],
];
let step = 0;
function lesson() {
  const [title, question, options, answer, why] = lessons[step];
  $("lesson").textContent = `LESSON ${step + 1} OF ${lessons.length}`;
  $("question").textContent = title;
  $("explanation").textContent = question;
  $("feedback").textContent = "Make a choice to see what happens.";
  $("why").textContent = "";
  $("next").disabled = true;
  $("next").textContent =
    step === 3 ? "Try the medical baseline →" : "Next lesson →";
  $("choices").replaceChildren(
    ...options.map((text, i) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.onclick = () => {
        $("feedback").textContent =
          i === answer ? "Correct · +1" : "Try again · −1";
        $("why").textContent = why;
        $("next").disabled = i !== answer;
      };
      return b;
    }),
  );
}
$("next").onclick = () => {
  step = (step + 1) % lessons.length;
  lesson();
  if (!step) load(0);
};
$("host").onchange = () => {
  const host = $("host").value;
  $("command").textContent =
    `rl-studio mcp-config examples/medical.csv --allow-training --client ${host}`;
  $("config").textContent =
    "Merge the output into " +
    {
      opencode: "opencode.json",
      claude: ".mcp.json",
      codex: "~/.codex/config.toml",
    }[host] +
    ". Keep existing server settings.";
};
$("host").onchange();
lesson();
page("studio");
load(0);
