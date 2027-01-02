<div align="center">
  <img src="ui/logo.svg" width="76" alt="">
  <h1>RL-studio</h1>
  <strong>Turn approved data into practice tasks. See how well your agent handles new examples.</strong>
  <p>Powered by <a href="https://www.ipto.ai">IPTO</a> · Alpha · <a href="LICENSE">MIT</a></p>
  <a href="https://github.com/ipto-ai/RL-studio/releases">Downloads</a> · <a href="#learn-by-doing">Learn RL</a> · <a href="#use-your-own-data">Import data</a> · <a href="#connect-your-assistant">Agent setup</a> · <a href="CONTRIBUTING.md">Contribute</a>
</div>

[Changelog](CHANGELOG.md) · [Release plan](RELEASES.md) · Related resources: [RL Environments](https://github.com/ipto-ai/awesome-rl-environments#readme) · [Agent Evaluation](https://github.com/ipto-ai/awesome-agent-evaluation#readme)

[Shared IPTO roadmap](https://github.com/ipto-ai/.github/blob/main/ROADMAP.md#one-delivery-across-11-projects) · [Reproduce the finance replay with RLPack](https://github.com/ipto-ai/RL-studio/issues/96) · [Ten replay results](https://github.com/ipto-ai/rlpack/blob/main/bench/studio.json)

**Already using ChatGPT or Claude at work?** Connect your organization's approved MCP servers in the same conversation and [add RL-studio to generate scenarios](#generate-scenarios-with-your-organizations-mcp-servers). Turn a purchasing rule and a receiving policy into fictional invoice decisions, check the examples and review them with a specialist before training.

![Software engineering sandbox, training reward and held-out results](sandbox.png)

## Learn by doing

Open **Learn RL** for four short lessons, then try the eight interactive **Experiments** on quality, leakage, rewards, evaluation and data sharing. Each of the five practice areas contains 48 fictional cases: 36 for training and 12 held out for evaluation. Try your own decisions in **Practice** and compare the result with the explanation. Run a policy in **Sandbox**. The policy sees the observation alone.

| Practice area | Decision |
|---|---|
| [Medical administration](examples/medical.csv) | Decide whether a referral or records request has sufficient permission and evidence |
| [Finance](examples/finance.csv) | Distinguish duplicate invoices from payable items and approval exceptions |
| [Creative work](examples/creative.csv) | Decide whether a campaign needs rights review, accessibility fixes or production edits |
| [Organizational workflows](examples/organization.csv) | Weigh purchasing thresholds, deadlines, missing evidence and requests for exceptions |
| [Software engineering](examples/engineering.csv) | Continue a rollout, gather evidence, block a release or roll back based on live metrics |

![Engineering practice decision with evidence and feedback](practice.png)

**Save my decisions** records your choices and rewards on synthetic cases locally. This is a practice log, without expert certification. Your decisions may reveal personal performance. The separate **Traces** page records simulated policy decisions.

Read [the learning guide](docs/learning.md) and [what labs and data buyers look for](docs/data-networks.md). [Play one decision from a clean install or verify the baseline with MCP Inspector](docs/independent-checks.md).

![Interactive lesson](learn.png)

## Supplier Network

[Alpha.3](https://github.com/ipto-ai/RL-studio/releases/tag/v0.1.0-alpha.3) includes the desktop and CLI clients. **Connected features require the pending supplier API deployment.** Training and lessons work offline, and startup never connects to the Network.

On desktop, open **Network** to describe an **RL environment**, **Agent trajectories** (a dataset) or **Evaluations** (a service). These templates suggest editable fields. Nothing is read from your sandbox, practice history or traces.

1. **Connect to Network** checks your session. If prompted, enter the displayed code in the official workspace in your browser and approve only your own device. Cancel or leave the page to stop waiting.
2. Check **Profile**, select a listing template, then review the metadata preview. **Create draft** sends the displayed fields to your IPTO workspace. Under **Listings**, review the saved draft and choose **Submit for review** separately. Complete any missing details in the browser.
3. Browse **Matches** and preview a response with an optional listing and price. Track **Responses**, **Drives**, **Offers** and **Orders**. **Refresh** checks for offers and shows an in-app alert. Use the workspace links to answer invitations, decide on offers or manage orders.

Keep examples, personal information, secrets and trace contents out of your text. The page never attaches local data. Clearing the sandbox leaves the Network account and listings intact; use **Sign out** to disconnect this desktop session.

For terminal access, run `rl-studio network login`, then `rl-studio network me` and `rl-studio network requests`. Run `rl-studio network --help` for the other [shared commands and metadata formats](https://github.com/ipto-ai/dmt-cli#ipto-network-source-builds). Writes require `--confirm`. The CLI uses its own OS credential entry and supports `IPTO_NETWORK_ENV=local`, `test` or `next-test`; the default is production. `rl-studio network logout` disconnects the CLI. Network commands stay separate from the sandbox's MCP tools.

## Reproduce the book experiment

In [Chapter 9 of *The Data Merchants*](https://github.com/ipto-ai/the-data-merchants#try-chapter-9-with-the-tools), an AI lab asks whether it should buy more invoice decisions. Try **Sandbox → Finance → 12 epochs → Run baseline**, or run this from the extracted CLI package:

```sh
rl-studio train examples/finance.csv --epochs 12 --allow-training
```

| Measure | Book run | What to ask |
| --- | --- | --- |
| Distinct training cases | 36 | Which invoice exceptions are missing? |
| Training decisions | 432 | How much practice came from repeating those 36 cases? |
| Held-out decisions | 9 of 12 correct | Would the three mistakes cause a duplicate payment or delay a legitimate one? |

Always choosing one action gets 3 of 12 correct on this balanced split. One changed answer moves accuracy by 8.3 percentage points. The cases are public and fictional. A purchasing decision needs fresh cases and a way to measure the cost of each mistake.

To test the delivery too, [prepare a DMT offer](https://github.com/ipto-ai/dmt#prepare-the-delivery-from-the-data-merchants) and [verify it with DMT CLI](https://github.com/ipto-ai/dmt-cli#check-the-delivery-from-the-data-merchants). Follow [Use your own data](#use-your-own-data) with the same original CSV, `context` and `action`. Keep the explanation in `rationale` hidden from the policy.

## Explain a baseline with local AI

The alpha.3 desktop app includes local AI and assistant detection in **Settings**.

In the desktop app, open **Settings → Local AI** and choose a server on this computer:

- [Download Clowd](https://github.com/local-llm-net/clowd/releases/latest), load a chat model and [start the API server](https://github.com/local-llm-net/clowd/blob/main/documentation/docs/guides/local-tools.md) on port `11435`. Clowd uses its loaded model.
- [Install Mullama CLI](https://github.com/local-llm-net/mullama#install) and run `mullama serve --model llama3.2:1b` on port `8080`. This example may download model weights.

Enter a token if required, then **Check connection** and select a chat model. The app remembers the runtime, port and model locally. Re-enter tokens each session. Only connect to a trusted server: requests go to `127.0.0.1`, but the server can log or forward them.

Run a baseline in **Sandbox**. Expand **What the model receives** to inspect the counts and final mean reward. **Explain this run** asks the model to interpret training reward and held-out accuracy and suggest an experiment. Examples, labels and identifiers stay out of the prompt. Check the explanation against the measured results. Training and grading work without AI.

### OpenCode, Claude and ChatGPT

Open **Settings → Assistant integrations** to check common installation locations or rescan. Expand **OpenCode** for the V2 `mcp.servers` example or **Claude** for Desktop and Claude Code instructions. Extract the [RL-studio CLI](https://github.com/ipto-ai/RL-studio/releases/tag/v0.1.0-alpha.3), use its synthetic `examples/medical.csv` and replace both paths. Ask the assistant to call `sandbox_inspect`. The example permits training; use only authorized files. A client can send results to its provider.

For **ChatGPT**, run a baseline, return to Settings and review the manual prompt before copying it into a chat. It contains aggregate results and excludes examples and answers. Detection is best effort and never connects accounts.

## Use your own data

**Screen sensitive fields first.** Run `rl-studio scrub authorized.csv` for local counts. [Review the limitations and export steps](docs/scrub.md). This optional command does not run automatically during import. Review the result for residual identifiers and distorted decisions. A changed file needs its own DMT offer. The [collector roadmap](docs/collectors.md) covers Slack, QuickBooks and other proposed sources.

1. Prepare a labeled UTF-8 CSV with headers or JSONL with string fields. Each row supplies one observation and its correct action. Use 2–64 actions, at least two distinct examples per action, at most 50,000 rows and 8 MiB. Keep observations under 16 KiB and action names within 128 bytes. Remove duplicates, identifiers and clues that give away the answer.
2. For a DMT delivery, keep the exact original file and its offer from [desktop](https://github.com/ipto-ai/dmt), [mobile](https://github.com/ipto-ai/dmt-mobile) or [DMT CLI](https://github.com/ipto-ai/dmt-cli). Review the license, purpose and training permission independently. A match only verifies bytes and declared statistics.
3. Choose **Import data**, map the two fields and confirm local training rights. Select the file and matching offer. To practice, use `examples/medical.csv` and `examples/medical-offer.json`. For a standalone dataset, uncheck DMT verification.
4. Run the baseline. **Export sandbox** saves the selected examples, targets, action names, split and source fingerprint in plaintext. Use a private destination. **Clear workspace** releases the current dataset; separately delete saved copies.

No background collection, de-identification or automatic consent enforcement. Never import restricted records without an approved environment and appropriate authority. Keep data outside repositories and cloud-synced folders. Use fictional examples for demonstrations.

## Command line

From an extracted package with `rl-studio` on PATH:

```sh
rl-studio inspect examples/medical.csv --offer examples/medical-offer.json --allow-training
rl-studio train examples/organization.csv --epochs 12 --allow-training
rl-studio generate examples/engineering.csv --allow-training --out example.sandbox.json
node examples/play.mjs example.sandbox.json
```

To use the same cases from Python, install [Gymnasium](https://gymnasium.farama.org) and run the wrapper. It reads only the training cases:

```sh
pip install "gymnasium>=1.0,<2"
python examples/gym_env.py example.sandbox.json
```

For other column names pass `--observation message --action team`. Choose a new output filename; existing files are protected. Commands return JSON on success; invalid inputs return a nonzero status.

## Record and verify decisions

Run a baseline, open **Traces** and check the counts. In the terminal:

```sh
rl-studio trace examples/engineering.csv --allow-training --out decisions.jsonl
rl-studio replay examples/engineering.csv --allow-training --trace decisions.jsonl
dmt-cli profile decisions.jsonl
```

These are simulated policy decisions. Each `ipto.trace.v1` line records the policy, seed, epoch, zero-based training index, selected action ID, action count, nominal selection probability, exploration flag, reward and terminal state. Replaying regenerates and compares every byte. Use the same source, build, fields, epoch count and text mode. For provenance retain the **inspect** fingerprint and mappings separately: ID-only traces cannot prove source identity.

The default log omits text. CLI `--include-text` adds the observation and selected action, which may be sensitive. Keep the evaluation split private. For an authorized buyer, agree on an index mapping or a text-inclusive pilot. Review rights separately and draft an offer in DMT for the reviewed log. There is no automatic publication, payout or buyer connection.

## Generate scenarios with your organization's MCP servers

Use the [alpha.3 CLI archive](https://github.com/ipto-ai/RL-studio/releases/tag/v0.1.0-alpha.3) for both the scenario server and the fixed-file sandbox server.

1. In **Claude** or **ChatGPT**, connect the approved MCP sources you need, such as purchasing policies and receiving procedures. Give the assistant read-only access to the minimum required material. The assistant combines sources; RL-studio never signs in to those systems.
2. [Add the RL-studio scenario server](docs/scenario-mcp.md) alongside them. Claude Desktop and Claude Code can start `rl-studio scenario-mcp` directly. For supported ChatGPT web workspaces, an admin connects `rl-studio scenario-mcp --http-port 8765` through an approved Secure MCP Tunnel or authenticated HTTPS gateway.
3. Try the following prompt. Review the policy summary and each proposed case before sharing it with the tool.

> Compare the approved purchasing and receiving rules. Cite the policy sections in the chat. Invent six invoice decisions, three Pay and three Hold, using only fictional facts. Include a reminder for a paid shipment and a similar bill for a separate delivery. Show me the facts, proposed actions and reasons. Wait for my approval, then call `scenario_generate` with only the fictional cases. Return the JSONL unchanged.

The tool checks for missing fields, duplicate contexts, common identifiers, some explicit answer leaks and enough examples to split each action. **A structurally valid scenario still needs a human verdict.** Check the policy interpretation, privacy, permissions and near-duplicates. Save the reviewed JSONL and [import it](#use-your-own-data) with `context` and `action`. `rationale` stays outside the policy input. The tool does not save or train automatically.

## Connect your assistant

Use this separate server to inspect or train on a file you have already reviewed.

Run one command and merge the printed settings into the indicated file. Paths are local and may be sensitive. Keep the configuration private.

```sh
# Claude Code: .mcp.json
rl-studio mcp-config examples/medical.csv --allow-training --client claude
# Codex: ~/.codex/config.toml
rl-studio mcp-config examples/medical.csv --allow-training --client codex
# OpenCode: opencode.json
rl-studio mcp-config examples/medical.csv --allow-training --client opencode
```

Copy [the skill folder](skills/rl-studio) to your host's skills directory or print it with `rl-studio skill`. Ask: **“Inspect this environment, run a baseline and explain the held-out results. Use only RL-studio tools.”**

The stdio MCP server takes a snapshot at startup. `sandbox_inspect` and `sandbox_train` return aggregates. Only add `--out /private/new.sandbox.json` to enable `sandbox_generate`. The path is fixed by the owner. Restart to refresh data. An assistant with separate shell or file tools may have broader access; restrict those independently.

`--trace-out /private/decisions.jsonl` enables `sandbox_trace` for a single new file without observation or action text. Trace exports are limited to 64 MiB.

## What the results mean

This alpha supports **one-step contextual bandits**. Each episode gives +1 for the labeled action or −1 otherwise and ends. The baseline uses a sparse linear value estimate over up to 64 whitespace tokens, 20% random exploration and seed 42. Evaluation never updates weights. We sort each class and hold out every fifth example starting with the first. Repeated people, projects or near-duplicates may still cross splits. Tiny synthetic results demonstrate the workflow only.

The `ipto.bandit.v1` JSON stores `train` and `evaluation` arrays. Each entry contains `observation` and an integer `target` indexing `actions`. Keep targets separate from policy inputs. [Play a training episode](examples/play.mjs), [use it in Gymnasium](examples/gym_env.py) or use the Rust library. This is a task simulator, without OS isolation, arbitrary code execution, multi-step simulation or language-model fine-tuning.

## Build locally

Install stable Rust, Node 24, Chrome for tests and [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). Run from the repository root so Cargo sees the IPTO registry.

After `npm ci`, run `node tests/supplier-network.mjs` to check the supplier UI with a mocked desktop bridge and no external services.

```sh
npm ci
cargo build --locked
cargo test --workspace --locked
npm test
npm run dev
```

`npm run build` packages the desktop app. `cargo build --release` builds the CLI. The [workflow](.github/workflows/check.yml) covers Windows x64, Linux x64 and both Mac architectures. Alpha builds are unsigned.

Maintainers: [Dipankar Sarkar](https://github.com/dipankar) and IPTO contributors. [How to receive credit](CREDITS.md).
