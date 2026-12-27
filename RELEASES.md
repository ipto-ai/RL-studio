# Release plan

[Changelog](CHANGELOG.md) · [Published releases](https://github.com/ipto-ai/RL-studio/releases) · [All IPTO projects](https://github.com/ipto-ai/.github/blob/main/RELEASES.md)

These are proposed versions. The linked milestones track scope. Dates depend on the checks below.

## [v0.1.0-alpha.3](https://github.com/ipto-ai/RL-studio/milestone/1) — Explain the baseline

Compare against a majority choice, keep related cases together when requested and explain why reward differs from held-out accuracy.

- [#2: Report a majority-action baseline alongside held-out accuracy](https://github.com/ipto-ai/RL-studio/issues/2)
- [#3: Add an opt-in split that keeps related observations together](https://github.com/ipto-ai/RL-studio/issues/3)
- [#18: Explain the difference between held-out counts and final reward](https://github.com/ipto-ai/RL-studio/issues/18)

## [v0.1.0-alpha.4](https://github.com/ipto-ai/RL-studio/milestone/2) — Review data before training

Check the selected fields and uncertain redactions locally. Prove with fictional markers that private text stays out of traces and agent replies.

- [#28: Show a field review before training on an imported dataset](https://github.com/ipto-ai/RL-studio/issues/28)
- [#46: Review uncertain redactions locally before releasing a dataset](https://github.com/ipto-ai/RL-studio/issues/46)
- [#53: Check private sentinels across logs, errors, traces and agent tools](https://github.com/ipto-ai/RL-studio/issues/53)

## Before publishing

Run repository tests and the affected interoperability checks. Test the distributed artifact on supported platforms, record known limitations, and verify the release downloads and checksums. Reconcile contributor credit, move only shipped changes from Unreleased into a dated entry, link the tag and move unfinished issues before closing the milestone.
