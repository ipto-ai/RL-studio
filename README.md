<div align="center">
  <img src="ui/logo.svg" width="76" alt="">
  <h1>RL-studio</h1>
  <strong>Turn approved data into practice tasks. See how well your agent handles new examples.</strong>
  <p>Powered by <a href="https://www.ipto.ai">IPTO</a> · Alpha · <a href="LICENSE">MIT</a></p>
  <a href="https://github.com/ipto-ai/RL-studio/releases">Downloads</a> · <a href="#learn-by-doing">Learn RL</a> · <a href="#use-your-own-data">Import data</a> · <a href="#connect-your-assistant">Agent setup</a> · <a href="CONTRIBUTING.md">Contribute</a>
</div>

![Software engineering sandbox, training reward and held-out results](sandbox.png)

## Learn by doing

Open **Learn RL**. Route a fictional invoice request, see the reward, explore why a policy tries unfamiliar actions and test your understanding of evaluation and consent. Then run a baseline in **Sandbox**. Each example starts with nine training decisions and three held out for evaluation.

| Practice area | Decision |
|---|---|
| [Medical administration](examples/medical.csv) | Send a message to billing, records or scheduling |
| [Finance](examples/finance.csv) | Classify expenses for an internal ledger |
| [Creative work](examples/creative.csv) | Assign a brief to design, video or copy |
| [Organizational workflows](examples/organization.csv) | Route internal requests to people, facilities or procurement |
| [Software engineering](examples/engineering.csv) | Triage reports for frontend, backend or CI |

![Interactive lesson](learn.png)

## Use your own data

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

For other column names pass `--observation message --action team`. Choose a new output filename; existing files are protected. Commands return JSON on success; invalid inputs return a nonzero status.

## Connect your assistant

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

## What the results mean

This alpha supports **one-step contextual bandits**. Each episode gives +1 for the labeled action or −1 otherwise and ends. The baseline uses a sparse linear value estimate over up to 64 whitespace tokens, 20% random exploration and seed 42. Evaluation never updates weights. We sort each class and hold out every fifth example starting with the first. Repeated people, projects or near-duplicates may still cross splits. Tiny synthetic results demonstrate the workflow only.

The `ipto.bandit.v1` JSON stores `train` and `evaluation` arrays. Each entry contains `observation` and an integer `target` indexing `actions`. Keep targets separate from policy inputs. [Play a training episode](examples/play.mjs) or use the Rust library. This is a task simulator, without OS isolation, arbitrary code execution, multi-step simulation or language-model fine-tuning.

## Build locally

Install stable Rust, Node 24, Chrome for tests and [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). Run from the repository root so Cargo sees the IPTO registry.

```sh
npm ci
cargo build --locked
cargo test --workspace --locked
npm test
npm run dev
```

`npm run build` packages the desktop app. `cargo build --release` builds the CLI. The [workflow](.github/workflows/check.yml) covers Windows x64, Linux x64 and both Mac architectures. Alpha builds are unsigned.

Maintainers: Dipankar Sarkar and IPTO contributors.
