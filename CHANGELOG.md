# Changes

[Release plan](RELEASES.md) · [Published releases](https://github.com/ipto-ai/RL-studio/releases)

## Unreleased

- Added a synthetic invoice reconciliation exercise covering exact matches, amount mismatches and missing order references (#33).

- Baseline runs now show how many held-out cases you would get right by always choosing the most common training answer (#2).
- Added an optional Gymnasium wrapper for training cases, checked against the JavaScript demo (#95).

## [v0.1.0-alpha.3](https://github.com/ipto-ai/RL-studio/releases/tag/v0.1.0-alpha.3) — 2026-12-29

- Added IPTO Network to the desktop and CLI. Preview listing metadata, browse matches and respond to requests. Connected features depend on the pending supplier API deployment. Lessons and training still work offline.

- Added `scenario-mcp` for Claude and workspace-managed ChatGPT connections. The separate `scenario_generate` tool turns fictional decisions into structurally checked JSONL for human review over stdio or loopback Streamable HTTP.

- Settings detects common OpenCode, Claude and ChatGPT installations and offers MCP setup instructions and a copyable baseline explanation prompt.

- Added Settings for Clowd desktop and Mullama CLI, with setup links, model discovery and optional explanations of baseline rewards and held-out accuracy using aggregate statistics.

- Removed the desktop title bar. Drag or double-click the workspace header and use its buttons to minimize, maximize, restore or close the window.

- Added a clean-install bandit lesson and an opt-in comparison of the CLI baseline against two MCP Inspector runs.

## [v0.1.0-alpha.2](https://github.com/ipto-ai/RL-studio/releases/tag/v0.1.0-alpha.2) — 2026-12-26

- Count common personal identifiers locally and optionally save a new two-field copy for manual review. This screening step cannot certify anonymity.
- Define how to collect approved workplace scenarios and recognize contributors.

## [v0.1.0-alpha.1](https://github.com/ipto-ai/RL-studio/releases/tag/v0.1.0-alpha.1) — 2026-12-26

- Practice routing decisions in five industries and learn through four short exercises.
- Create reproducible one-step training tasks from approved CSV and JSONL data.
- Verify DMT deliveries, run a baseline and inspect held-out performance with an assistant.
- Review 240 synthetic cases, explore eight experiments and record practice decisions separately from reproducible policy traces.
