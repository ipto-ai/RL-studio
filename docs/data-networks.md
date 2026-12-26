# Buying and selling data for model improvement

**Buyer:** Name a costly mistake, measure how often it happens today and decide what improvement would justify buying more data. **Seller:** Show how your examples expose or correct that mistake, who authorized their use and how the buyer can repeat the test.

For example, a finance team might want fewer travel expenses posted to the wrong account. A useful pilot answers three questions: Did errors fall on new reports? Did another category get worse? Was the reduction worth the cost of collection, review and deployment?

## Choose the deliverable

| Buyer’s goal | Seller’s deliverable | What the buyer can verify |
|---|---|---|
| Teach a decision | Training examples with inputs, approved actions and a labeling guide | Change in performance on an independent test |
| Diagnose a weakness | Evaluation-only cases with private answers and a scoring rule | Which cases fail, how often and at what cost |
| Study how work gets done | Traces recording the task, visible state, actions, tool results and verified outcome | Whether a reviewer can reconstruct the decision and distinguish success from failure |
| Practice repeatedly | A versioned environment with starting states, available actions, reset procedure and grader | Whether valid solutions pass, invalid ones fail and reruns start cleanly |

[RL-studio’s alpha](../README.md#what-the-results-mean) handles one decision per episode. Map two input fields, `observation` and `action`, from CSV or JSONL. The labeled action earns +1; any other action earns −1. A trace can supply a decision if the observation contains only information available at that moment and an expert verifies the target. Keep the original trace and its permissions separate. Multi-step replay and language-model training require other tooling.

### Five fields to pilot

These are proposed tests using the [fictional examples](../examples/) as starting points. The example files are too small to establish model quality.

| Field | Decision to demonstrate | Test on unseen cases | Watch for |
|---|---|---|---|
| Medical administration | Route a message to scheduling, records or billing | New fictional patient scenarios | Records requests sent to the wrong team; exclude clinical decisions |
| Finance | Assign an expense to a ledger category | Entire reports from new vendors | Errors by category and total value misclassified |
| Creative work | Route a brief to design, copy or video | New campaigns | Mixed briefs where reviewers disagree; settle the primary deliverable first |
| Organizational workflows | Route an internal request to people, facilities or procurement | New departments or sites | Confidential requests routed outside the authorized team |
| Software engineering | Assign a report to frontend, backend or CI | New projects and issue families | Duplicate reports and team names that reveal the answer |

## Public routes and published requirements

Public pages checked **26 December 2026**. Recheck intake, fees and terms before sending anything. These organizations operate independently of RL-studio. A listing, application or publication carries no purchase commitment.

| Route | What the organization publishes | How to approach it |
|---|---|---|
| [Defined.ai partnership programs](https://defined.ai/partnership-programs) | Its FAQ calls for proper consent, documentation and commercialization rights for AI training. Review covers quality, volume, metadata and compliance. It lists no fixed minimum size. | Choose **Data Partner** for existing datasets or **AI Service Supplier** for collection and annotation work. Describe the rights and coverage you can document. |
| [Datarade Provider Studio](https://providers.datarade.ai/apply) | Requires a registered business, commercialization rights and compliance with applicable privacy laws. Prohibits unanonymized personal information and illegally scraped datasets. Plans can include commissions and subscription fees. | Apply with company, dataset and target customer details. Approved providers can list products and respond to buyer requests. Buyers can [browse providers](https://datarade.ai/data-categories/ai-ml-training-data/providers) and request a scoped sample. |
| [Prime Intellect Environments Hub](https://docs.primeintellect.ai/tutorials-environments/environments) | New environments should target Verifiers v1. Its [building guide](https://docs.primeintellect.ai/verifiers/building-environments) describes tasks, rollout inputs and scoring. | Build and test a separate compatible package. Review [private sharing](https://docs.primeintellect.ai/tutorials-environments/manage-collaborators) and permissions before using `prime env push`. Publish only material cleared for the chosen audience. |
| [OpenAI Data Partnerships](https://openai.com/index/data-partnerships/) | **Submissions paused** at review. The announcement describes interest in hard-to-access data showing human intent and excludes sensitive, personal or third-party information. It names Iceland’s government, Miðeind and Free Law Project as past collaborators. | Use this as historical context. Check the editor’s note before considering outreach through this program. |

## Research examples and evaluation frameworks

These are design references. They do not establish a lab’s purchasing criteria.

- **Realistic work:** [OpenAI’s GDPval](https://openai.com/index/gdpval/) evaluates work across 44 occupations. For a proposed task, have a practitioner supply the brief, permitted reference material and a description of an acceptable deliverable.
- **Outcome checks:** [Anthropic’s agent evaluation guide](https://anthropic.com/engineering/demystifying-evals-for-ai-agents) distinguishes the transcript from the resulting state and discusses code, model and human graders. For routing, inspect the destination queue. A message saying “sent to billing” alone proves little.
- **Reproducible scoring:** [Inspect](https://inspect.aisi.org.uk/tasks.html) defines an evaluation task around a dataset, solver and scorer. Specify each separately so the buyer can change the model while keeping the cases and scoring fixed. [Verifiers](https://docs.primeintellect.ai/verifiers/overview) is another option for tasks with rollouts and rewards. Either requires separate implementation.

## Proposed checklist for a paid pilot

The steps, thresholds and prices below are suggestions for negotiation. They are independent of the programs above.

### 1. Establish permission before sharing a sample

- **Seller:** Keep a private provenance register linking each item to its source, collection date, contributor or owner, license or consent version, transformations, reviewer and release version. Mark human, synthetic and model-assisted content. Record prior publication, benchmark use and prior licensing.
- **Buyer:** Verify the chain of rights for collection, transfer, evaluation, training, derived models, redistribution and retention separately. Check whose information appears in the trace, including customers and bystanders. Where consent applies, verify what participants agreed to and how withdrawals reach downstream copies. Stop if authority is unclear.
- **Both:** Agree on approved recipients, storage region, access controls, retention deadline, incident contact and deletion confirmation. Specify how withdrawal affects existing checkpoints and future releases. Exclude records if the required deletion commitments cannot be met.
- **Minimize:** Begin with fictional examples. Remove identifiers, secrets, attachments, hidden metadata and unnecessary free text. Review rare combinations for re-identification risk. Check tool outputs and screenshots too. Use an approved private transfer channel and restrict reviewer access.

RL-studio requires local training rights for import. Keep evaluation-only material outside that workflow. A matching DMT offer checks file integrity and declared statistics; independently verify rights. [Sandbox exports](../README.md#use-your-own-data) contain plaintext examples and answers. Track and delete saved copies separately.

### 2. Protect the final test

1. Before augmentation or labeling variants, group records by person, case, project, template and source trace as appropriate. Keep each group in one split. Check exact and near duplicates across splits, including translations and paraphrases. Reserve newer cases if future performance matters.
2. Give the development team training data and a separate validation set for tuning. Have the buyer or an independent evaluator hold the final test and answers. Exclude them from demonstrations, prompts, retrieval indexes, training, reward tuning and grader development.
3. Record version fingerprints, cutoff dates and overlap checks. Disclose unknown prior model exposure. If test failures guide changes, retire those cases to development and draw a fresh final test.

RL-studio sorts each class and holds out every fifth example starting with the first. Related cases can cross that split. Use the built-in score for practice; reserve an independent grouped test outside the app for a purchase decision.

### 3. Measure the change

- **Agree first:** Choose the primary metric, minimum worthwhile gain, unacceptable regressions, sample size and decision rule. For example, require a two percentage point drop in misrouting with no increase in confidential misroutes. Define what happens if the estimate is inconclusive.
- **Check labels and graders:** Have two reviewers independently label a stratified sample. Report agreement and adjudicate disagreements. Try known failures, valid alternative solutions and empty outputs against the grader. Compare automated judgments with expert decisions.
- **Run a fair comparison:** For training data, compare the same starting model with and without the new examples under matched compute and settings. Score both on the same sealed cases. For evaluation-only data, measure repeatability and newly identified failure types; a diagnostic run cannot establish training gains.
- **Report:** Give counts, denominators, per-action errors, severe failures, latency and cost. Report uncertainty on the paired change, resampling whole groups when cases are related. Repeat stochastic runs. If rare cases are too sparse to judge, say so before expanding the purchase.

### 4. Price the accepted work

Define **one accepted trace** as one distinct, authorized attempt with a starting state, ordered actions and results, a verified outcome, required metadata and a passed privacy review. A documented failure can qualify. Agree on the success/failure mix and count retries explicitly. Ten clicks in one attempt still count as one trace.

**Illustrative USD quote:** $500 setup + 100 accepted traces × $12 + 20 independent expert reviews × $15 = **$2,000**, or **$20 per accepted trace** including setup and review. These numbers illustrate arithmetic only. Build a real quote from contributor time, expertise, review, expected rejection rate, redaction and license scope.

Set a spending cap, review window, rejection reasons, replacement limit and dispute process. Specify whether setup is payable if the pilot stops. Price exclusivity, refreshes, extended training rights and environment maintenance separately. For an environment, tie payment to reproducible installation, reset and grader tests. Separate acceptance of delivered work from the decision to buy more.

### 5. Send a one-page proposal

**Buyer brief:** “We want to reduce expense-routing errors on unseen vendors. We can provide the category rules and run a private test. Please quote 100 reviewed decisions, identify excluded cases and state whether internal training is permitted. Include review costs, delivery date and deletion terms.”

**Seller reply:** “We propose a capped pilot covering the agreed categories. We can share a fictional sample, schema, source and rights summary, category counts and review rubric first. After permissions are confirmed, we will deliver the agreed batch with a version manifest and exception report. You retain the final test. For a runnable environment, we can separately scope a reset procedure, example run, grader tests and runtime costs.”

**Decision:** Expand only if rights are clear, the delivery passes review and the measured benefit justifies the full cost. If the result is uncertain, identify the missing evidence and cap any follow-up. At closeout, record the decision and confirm retention or deletion under the agreement.
