(() => {
  "use strict";
  const root = document.getElementById("academy");
  if (!root) return;

  // Each decision has two options, a target index and a rationale.
  const lessons = [
    {
      name: "Model quality",
      title: "Who gets left behind?",
      intro: "A support queue has 90 routine and 10 urgent cases. A missed urgent case costs five points. A false alarm costs one. Choose a router for each goal.",
      table: [
        ["Router", "Routine correct", "Urgent caught"],
        ["A · Always routine", "90 / 90", "0 / 10"],
        ["B · Triage", "78 / 90", "9 / 10"],
      ],
      tasks: [
        ["Maximize total accuracy", "Router A", "Router B", 0, "A gets 90 right; B gets 87. The larger group dominates this metric."],
        ["Minimize total cost", "Router A", "Router B", 1, "A costs 10 × 5 = 50. B costs 12 + 1 × 5 = 17 and catches 90% of urgent cases."],
      ],
      takeaway: "State the cost of each error before choosing a metric. Check recall on rare cases separately.",
    },
    {
      name: "Leakage",
      title: "Rebuild the training split",
      intro: "Predict the team at arrival. Training already contains thread 41: “Need a receipt.” You want a test of performance on new threads. Audit three proposed additions.",
      tasks: [
        ["Input · original subject at arrival", "Keep", "Remove", 0, "The router can read the subject when it acts. Also check it for sensitive fields."],
        ["Input · final queue after resolution", "Keep", "Remove", 1, "This future field reveals the target. It belongs outside the policy input."],
        ["Test · thread 41 reply, “Receipt please”", "Keep in test", "Group with train", 1, "A paraphrase can cross a row-level split. Assign whole threads together before creating variants."],
      ],
      takeaway: "Freeze the input at decision time. Split by the unit that should be unfamiliar, then check for duplicates across groups.",
    },
    {
      name: "Rewards",
      title: "Price a shortcut",
      intro: "On 100 tickets, Quick closes all 100 immediately and resolves 60. Careful closes 20 immediately and resolves 90. Each verified resolution earns 1 point. Add a bonus per immediate close.",
      experiment: "bonus",
      tasks: [
        ["Set the bonus to 0.50. Which router earns more?", "Quick", "Careful", 0, "Quick earns 60 + 50 = 110. Careful earns 90 + 10 = 100. The bonus reverses their ranking."],
        ["Which outcome should an independent audit track?", "Close speed alone", "Verified fixes", 1, "A fast close can hide an unresolved case. Check fixes and reopened tickets separately."],
      ],
      takeaway: "The routers tie at a bonus of 30 / 80 = 0.375. Test incentives against shortcuts before training.",
    },
    {
      name: "Exploration",
      title: "Can a policy discover a better route?",
      intro: "Route A solves 50% of cases and B solves 80%. Both policies start with one observed success on A and one failure on B. Each picks the higher observed success rate (ties go to A). The explorer sometimes picks uniformly at random.",
      experiment: "epsilon",
      tasks: [
        ["Try 0%, then 20%. Why does greedy stay on A?", "B is worse", "No new B evidence", 1, "A’s initial success keeps its estimate positive. Without another trial, B stays at zero."],
        ["Try 100%. What does the training policy do?", "Always picks B", "Samples both", 1, "Uniform actions keep spending trials on A. The final evaluation switches exploration off."],
      ],
      takeaway: "Separate the cost of gathering evidence from the quality of the final decision. Explore only where trials are safe.",
    },
    {
      name: "Evaluation",
      title: "Challenge a release claim",
      intro: "A team chose the best of 20 settings using the same 10 cases. The winner scored 9/10 there. On 50 fresh paired cases, both routers solved 35, only the candidate solved 6, only the baseline solved 4, and neither solved 5.",
      tasks: [
        ["What are the original ten cases now?", "Final test", "Validation", 1, "Repeated selection used their answers. Reserve an untouched set for the final comparison."],
        ["Fresh gain over baseline", "4 percentage points", "12 percentage points", 0, "41/50 versus 39/50. Six gains and four regressions leave two extra solves."],
        ["Support a broad rollout?", "Yes, gain proven", "Collect more evidence", 1, "Only ten pairs differ. Inspect the four regressions, estimate uncertainty and repeat on representative slices and seeds."],
      ],
      takeaway: "Predefine release criteria, a baseline and a test population. Report counts alongside percentages.",
    },
    {
      name: "Trace quality",
      title: "Repair a decision trace",
      intro: "An approved fictional trace reads: “Need a receipt” → route to billing → tool timed out → agent claims success. Prepare a replayable record for review.",
      tasks: [
        ["Observation before routing", "Request + available tools", "Final outcome", 0, "Record what was visible, the allowed actions and tool versions. Keep later results separate."],
        ["Outcome after timeout", "Solved", "Unknown", 1, "A timeout is evidence of a missing response. Verify the side effect before retrying or scoring."],
        ["Evidence for quality review", "Only successes", "Include failures", 1, "Preserve approved, minimized failures with ordered actions, tool results and reviewer decisions. Exclude secrets and unrelated identifiers."],
      ],
      takeaway: "Replay the observable steps. Separate attempted actions, confirmed outcomes and reviewer labels. Flag disagreements for adjudication.",
    },
    {
      name: "Lab goals",
      title: "Match evidence to a research question",
      intro: "Three fictional research groups review the same routing project. Choose the stronger artifact for each question. Actual requirements depend on the study and its approval process.",
      tasks: [
        ["Preference learning · Which reply is more helpful?", "Ranked pairs + rubric", "Length histogram", 0, "Compare alternatives for the same prompt. Document rater instructions, disagreement and how ties are handled."],
        ["Agent research · Can a tool sequence solve the task?", "Final prose alone", "Replay + outcome test", 1, "Supply the starting state, permitted tools, action log and an independent check of the final state."],
        ["Evaluation · Where does a policy fail?", "Held-out slice scores", "Best training score", 0, "Define each slice, report denominators and compare to a fixed baseline with contamination checks."],
      ],
      takeaway: "Ask what claim the lab wants to test and how it will verify that claim. Examples of research methods do not imply purchasing demand.",
    },
    {
      name: "Data networks",
      title: "Decide whether to share",
      intro: "A network invites a sample of support traces for training. Your current permission covers internal evaluation only. A matching file digest confirms byte identity. Decide how to respond.",
      tasks: [
        ["First contact", "Send raw rows", "Describe the task", 1, "Use approved aggregate metadata or synthetic examples. Ask who receives data, for what purpose and under which terms."],
        ["Training request with a matching digest", "Pause for approval", "Proceed", 0, "A digest cannot grant rights. Verify provenance, consent or other authority, license, training scope and onward transfers."],
        ["If sharing is authorized", "Public archive", "Controlled pilot", 1, "Agree on minimization, secure access, retention, deletion and incident handling. Audit the approved subset before transfer."],
      ],
      takeaway: "Record the decision and its scope. Decline if rights or controls are unclear. A listing guarantees neither acceptance nor revenue.",
    },
  ];

  const state = lessons.map(() => ({ answers: [], checked: false, done: false, tried: new Set() }));
  let current = 0;
  const find = (selector) => root.querySelector(selector);
  root.innerHTML = `
    <div class="ac-head"><h1>Experiments</h1><div><small id="ac-count"></small>
      <progress aria-label="Completed lessons" max="${lessons.length}" value="0"></progress></div></div>
    <div class="ac-map" role="group" aria-label="Lessons"></div>
    <article id="ac-card"></article>`;

  function progress() {
    const count = state.filter((s) => s.done).length;
    find("progress").value = count;
    find("#ac-count").textContent = `${count} OF ${lessons.length} COMPLETE`;
    find(".ac-map").innerHTML = lessons.map((l, i) => `
      <button data-lesson="${i}" ${i === current ? 'aria-current="step"' : ""}>
        <span>${state[i].done ? "✓" : `0${i + 1}`}</span>${l.name}</button>`).join("");
  }

  // Paired worlds: same outcome for a given seed, round and route under either policy.
  function simulate(epsilon) {
    let solved = 0, choseB = 0;
    for (let seed = 1; seed <= 100; seed++) {
      let x = Math.imul(seed, 0x9e3779b1);
      const random = () => {
        x = (Math.imul(1664525, x) + 1013904223) >>> 0;
        return x / 2 ** 32;
      };
      const wins = [1, 0], trials = [1, 1];
      const best = () => Number(wins[1] / trials[1] > wins[0] / trials[0]);
      for (let round = 0; round < 100; round++) {
        const explore = random() < epsilon;
        const coin = Number(random() < 0.5);
        const outcomes = [random() < 0.5, random() < 0.8];
        const route = explore ? coin : best();
        trials[route]++;
        if (outcomes[route]) {
          wins[route]++;
          solved++;
        }
      }
      choseB += best();
    }
    return { solved, choseB, expected: (50 + 0.3 * choseB).toFixed(1) };
  }

  function experiment(record = false) {
    const s = state[current];
    const bonus = lessons[current].experiment === "bonus";
    const value = Number(find("#ac-slider").value);
    s.value = value;
    if (record) s.tried.add(value);
    find("output").textContent = bonus ? (value / 100).toFixed(2) : `${value}%`;
    const bar = (label, score, max, unit) => `<div class="ac-bar"><b>${label}</b>
      <meter min="0" max="${max}" value="${score}" aria-label="${label}"></meter>${score}${unit}</div>`;
    let html;
    if (bonus) {
      const quick = 60 + value, careful = 90 + value / 5;
      html = bar("Quick", quick, 160, " pts") + bar("Careful", careful, 160, " pts") +
        `<p>${quick > careful ? "Quick leads despite 30 fewer fixes." : "Careful leads on both points and fixes."}</p>`;
    } else {
      const a = simulate(0), b = simulate(value / 100);
      html = `<small>EXPECTED SUCCESS AFTER TRAINING</small>` +
        bar("Greedy", a.expected, 100, "%") + bar("Explorer", b.expected, 100, "%") +
        `<p>Training solves out of 10,000: greedy ${a.solved}, explorer ${b.solved}. The explorer finished on B in ${b.choseB} of 100 runs.</p>
        <details><summary>How the comparison works</summary>100 fixed seeds × 100 decisions. Both policies see the same simulated outcomes for each route and round. The two starting observations are excluded from training totals. Final success averages the true solve rates of the selected routes with exploration off.</details>`;
    }
    find("#ac-results").innerHTML = html;
    root.querySelectorAll("[data-setting]").forEach((button) => {
      const v = Number(button.dataset.setting);
      button.textContent = `${s.tried.has(v) ? "✓" : "○"} ${bonus ? (v / 100).toFixed(2) : v + "%"}`;
    });
    if (record && s.checked && !s.done) check();
  }

  function required() {
    return lessons[current].experiment === "bonus" ? [50] : [0, 20, 100];
  }

  function render(moveFocus = false) {
    const l = lessons[current], s = state[current];
    progress();
    find("#ac-card").innerHTML = `
      <small>FIELD EXERCISE　/　0${current + 1}</small>
      <h2 tabindex="-1">${l.title}</h2><p>${l.intro}</p>
      ${l.table ? `<table>${l.table.map((row, i) => {
        const tag = i ? "td" : "th";
        return `<tr>${row.map((cell) => `<${tag}>${cell}</${tag}>`).join("")}</tr>`;
      }).join("")}</table>` : ""}
      ${l.experiment ? `<div class="ac-sim">
        <label for="ac-slider">${l.experiment === "bonus" ? "Immediate close bonus" : "Exploration rate"} <output for="ac-slider"></output></label>
        <input id="ac-slider" type="range" min="0" max="100" step="5" value="${s.value ?? 10}">
        <div id="ac-results" aria-live="polite"></div>
        <b>Try these settings:</b> ${required().map((v) =>
          `<button data-setting="${v}"></button>`).join(" ")}</div>` : ""}
      ${l.tasks.map(([prompt, a, b], i) => `
        <div class="ac-task"><div role="group" aria-label="${prompt}"><b>${prompt}</b>
        ${[a, b].map((option, j) => `<button data-task="${i}" data-choice="${j}" aria-pressed="${s.answers[i] === j}">${option}</button>`).join("")}
        </div><p hidden></p></div>`).join("")}
      <div id="ac-feedback" role="status"></div>
      <div class="ac-actions"><button data-action="reset">Start over</button>
        <button class="ac-go" data-action="check">Check answers</button></div>`;
    if (l.experiment) experiment();
    if (s.checked) check();
    if (moveFocus) find("h2").focus();
  }

  function check() {
    const s = state[current], l = lessons[current];
    s.checked = true;
    let correct = 0;
    root.querySelectorAll(".ac-task p").forEach((p, i) => {
      const ok = s.answers[i] === l.tasks[i][3];
      if (ok) correct++;
      p.hidden = false;
      p.classList.toggle("ac-miss", !ok);
      p.textContent = s.answers[i] === undefined ? "Choose an option." :
        `${ok ? "Correct." : "Try again."} ${l.tasks[i][4]}`;
    });
    const tested = !l.experiment || required().every((v) => s.tried.has(v));
    const passed = tested && correct === l.tasks.length;
    s.done = passed;
    const next = state.findIndex((row, i) => i > current && !row.done);
    const target = next >= 0 ? next : state.findIndex((row) => !row.done);
    find("#ac-feedback").textContent = `${correct}/${l.tasks.length} correct. ` +
      (!tested ? "Try every marked setting with the slider, then check again." :
        !passed ? "Review the highlighted decisions." :
        `${target < 0 ? "Academy complete! " : ""}${l.takeaway}`);
    const go = find(".ac-go");
    go.dataset.action = passed ? "next" : "check";
    go.dataset.target = Math.max(0, target);
    go.textContent = passed ? (target < 0 ? "Review from start" : "Next exercise →") : "Check answers";
    progress();
  }

  root.addEventListener("input", (event) => {
    if (event.target.id === "ac-slider") experiment(true);
  });
  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { lesson, task, choice, action, target, setting } = button.dataset;
    if (lesson !== undefined || action === "next") {
      current = Number(lesson ?? target);
      render(true);
    } else if (setting !== undefined) {
      find("#ac-slider").value = setting;
      experiment(true);
    } else if (action === "reset") {
      state[current] = { answers: [], checked: false, done: false, tried: new Set() };
      render(true);
    } else if (action === "check") {
      check();
    } else if (task !== undefined) {
      const s = state[current];
      s.answers[task] = Number(choice);
      button.parentElement.querySelectorAll("button").forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)));
      if (s.checked) check();
    }
  });
  render();
})();
