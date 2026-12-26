# Experiments: from routing decisions to trustworthy evidence

Open **Learn RL** for the introduction, then **Experiments**. Each exercise uses fictional support tickets. Pick one answer per row and select **Check answers**. In Rewards and Exploration, try the marked settings with the slider or preset buttons. You can revisit any exercise. **Start over** resets the current exercise. Progress lives in the page and disappears on reload.

The experiments run locally in JavaScript, independently of the Sandbox trainer. They never read imported data or send examples to a network. The worked examples below explain the assumptions and give you a second task for each topic.

## 1. Model quality: choose a metric before a model

With 90 routine and 10 urgent requests, predicting routine every time gives 90% accuracy and zero urgent recall. Triage makes 12 false alarms and misses one urgent request. It reaches 87% accuracy and 90% urgent recall. At five points per miss and one per false alarm, the respective costs are 50 and 17.

**Try it:** let a miss cost *c*. The two costs become `10c` and `12 + c`. Triage costs less when `c > 12/9`. If a missed urgent case is unacceptable, add a minimum recall requirement and a human escalation path. Ten urgent examples give little evidence about rare failures.

## 2. Leakage: draw the decision boundary

List each field and when it first exists. The subject is available at arrival. The final queue is assigned later. A router that reads the final queue can appear perfect during testing and fail immediately in production.

**Try it:** put a request, a reply and a paraphrase on three cards. Give them the same thread ID and assign all three to one split. If you need evidence about new customers, group by customer instead. For future traffic, respect time order as well. Fit preprocessing on training examples only. Check whether templates, quoted replies or copied labels survive the split.

## 3. Rewards: test the easiest shortcut

The slider scores two fixed policies on 100 tickets. Resolution and immediate closure can both earn points on the same ticket. For a close bonus `b`, Quick earns `60 + 100b` and Careful earns `90 + 20b`. They tie at `b = 0.375`. The slider moves in steps of 0.05; compare 0.35 and 0.40 to bracket the change.

**Try it:** at 0.50, Quick leads by ten points while resolving 30 fewer tickets. Write an audit rule: sample closed tickets, verify resolution independently and track reopenings over a fixed window. Consider paying the speed bonus only after a verified fix. To calculate that revised reward, you need the overlap between fast closes and verified fixes; the two totals alone are insufficient.

## 4. Exploration: compare policies on matched trials

This is a two-action **bandit**: each choice produces a binary outcome with no further steps. There are no ticket features. A solves with probability 0.5 and B with 0.8. The learner sees only its chosen outcome. It estimates each rate by dividing observed successes by trials, starting with one success on A and one failure on B. This deliberately unfavorable start illustrates a failure mode of greedy selection.

For each of 100 fixed seeds the page simulates 100 decisions. At each round it draws an exploration decision, a uniform action and two potential outcomes in the same order for both policies. Greedy always picks the larger estimate, breaking ties toward A. The explorer picks uniformly with probability ε and otherwise acts greedily. At ε = 20%, even the currently preferred route can be selected during exploration.

**Try it:** compare 0%, 20% and 100%. Record both training solves and the expected success bars. The first counts actual simulated successes across 10,000 decisions, excluding the starting observations. For the second, turn off exploration and let `k` be the number of runs that select B. The displayed percentage is `(50 × (100 − k) + 80 × k) / 100`. This exact expectation is available because we defined the simulator. Real tasks need independent outcome measurements. A setting that identifies B reliably may spend many training trials on A. These results depend on the initialization, horizon and reward distribution.

## 5. Evaluation: keep the comparison paired

Use validation examples for tuning. Freeze the policy and baseline before comparing them on untouched cases. From the exercise, 35 shared successes plus six candidate-only successes give 41/50. The baseline gets 39/50. The difference is four percentage points.

**Try it:** calculate the change if the four regressions each cost twice as much as one improvement is worth: `6 − 2 × 4 = −2`. Inspect severity and subgroup counts. For uncertainty, resample independent cases with both predictions together; when several rows belong to one customer, resample whole customers. Repeat stochastic training across seeds. Decide what evidence would justify a release before viewing the test.

## 6. Trace quality: reconstruct a failure

Write a short record with an approved synthetic task ID, initial observation, allowed actions, tool version, ordered action and result, independent outcome check, and reviewer label. A timeout after routing leaves the outcome unknown. A retry could duplicate a successful operation.

**Try it:** give the record to a second reviewer. Can they identify what was visible before the decision and how success was verified? Record disagreements, missing evidence and any adjudication. Exclude credentials, private reasoning and unnecessary personal details. Preserve failures under the same access controls as successes. A multi-step trace needs its own replay environment; flattening it into isolated labels discards the effects of earlier actions.

## 7. Lab goals: ask what claim needs evidence

These examples describe research methods. Individual teams set their own requirements.

| Research question | Useful evidence | Question for the team |
| --- | --- | --- |
| Which response do reviewers prefer? | Same-prompt alternatives, rubric, rankings, ties and disagreement | How are conflicts resolved and reviewers calibrated? |
| Can an agent complete a tool task? | Reproducible initial state, permitted actions, versions and executable outcome check | Can a reviewer replay failures safely? |
| Where does performance degrade? | Untouched evaluation groups, baseline outputs, slice definitions and uncertainty | What population and failure costs matter? |

**Try it:** write a two-sentence proposal for one row. Name the claim, measurement and a limitation. A published experiment gives no assurance that a lab wants external data.

## 8. Data networks: prepare a decision record

Start with an approved description or fully fictional example. Ask about the recipient, purpose, training rights, onward sharing, access controls, retention, deletion, incident handling and acceptance criteria. Verify the origin and scope of permission for every source. A digest match establishes byte identity against a reference; it cannot establish authority to share.

**Try it:** record `purpose / permitted uses / recipient / evidence of authority / safeguards / decision / reviewer`. For internal-evaluation-only permission and an external training request, record **pause**. Seek separate approval before any transfer. If authorized, review a minimized pilot, agree on terms and document what was delivered. Decline when scope or controls remain unclear. See [Data networks](data-networks.md). No listing guarantees acceptance, payment or demand.

## Primary research

- [Kaufman et al., *Leakage in Data Mining: Formulation, Detection, and Avoidance*](https://doi.org/10.1145/2382577.2382579) — information available at prediction time and leakage prevention.
- [Gao, Schulman & Hilton, *Scaling Laws for Reward Model Overoptimization*](https://proceedings.mlr.press/v202/gao23h.html) — experiments on divergence between proxy and reference rewards.
- [Auer, Cesa-Bianchi & Fischer, *Finite-time Analysis of the Multiarmed Bandit Problem*](https://doi.org/10.1023/A:1013689704352) — exploration strategies and their assumptions. The page uses a simple fixed exploration rate.
- [Agarwal et al., *Deep Reinforcement Learning at the Edge of the Statistical Precipice*](https://arxiv.org/abs/2108.13264) — uncertainty in comparisons with limited runs.
- [Ouyang et al., *Training Language Models to Follow Instructions with Human Feedback*](https://arxiv.org/abs/2203.02155) — demonstrations, ranked outputs and evaluation.
- [Yao et al., *τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains*](https://arxiv.org/abs/2406.12045) — tool interactions, final state checks and reliability across trials.
- [Gebru et al., *Datasheets for Datasets*](https://arxiv.org/abs/1803.09010) — documenting collection, intended uses, distribution and maintenance.
