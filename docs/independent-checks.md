# Two ways to check the examples

Tested 26 December 2026 on Windows x64, RL-studio 0.1.0-alpha.2 and Node 26.15.1.

## Play a single decision

Extract the [CLI release](https://github.com/ipto-ai/RL-studio/releases/tag/v0.1.0-alpha.2) in a clean directory and check the archive against `SHA256SUMS`. From that directory run the bundled program (`.\rl-studio.exe` in PowerShell, `./rl-studio` on Unix):

```powershell
.\rl-studio.exe generate examples/engineering.csv --allow-training --out lesson.sandbox.json
node examples/play.mjs lesson.sandbox.json
```

Choose a new output name if the file exists. Read the first prompt: the trace stops before sorting, and the test used far fewer rows. Enter `2` (Gather evidence). Check `train[0].target` in the JSON after playing: it is `2`. The reward was +1. Run just the second command again and enter `3` (Roll back): the reward was −1. Both returned `terminated: true`. That ends the episode. The next attempt starts fresh. See [the split rule](../README.md#what-the-results-mean) before interpreting scores.

### Awesome RL review

The [platforms section](https://github.com/aikorea/awesome-rl#open-source-reinforcement-learning-platforms) looks like a possible fit because learners can reset an environment and take a scored action. The repository invites PRs and merged three contributions on 16 December 2026. We found no name or repository match in the README or titles and descriptions of the three open PRs. Recheck eligibility and duplicates before submission. Internal draft for [#93](https://github.com/ipto-ai/RL-studio/issues/93):

```markdown
- [RL-studio](https://github.com/ipto-ai/RL-studio) - MIT-licensed teaching tool for one-step contextual bandits using fictional workplace decisions.
```

## Compare an independent MCP client with the CLI

From the source checkout, replace `TEMP_PREFIX` with an empty directory outside the repository. Only installation and dependency downloads need the network.

```sh
cargo build --locked
npm install --prefix TEMP_PREFIX --ignore-scripts @modelcontextprotocol/inspector@2.21.0
node tests/inspector.mjs TEMP_PREFIX
```

The test takes only the command and arguments from `rl-studio mcp-config examples/medical.csv --allow-training --client claude`. It starts Inspector CLI over stdio for each request, repeats the sequence after reconnecting and compares the entire training result with `rl-studio train examples/medical.csv --allow-training`. No Claude account is needed.

Expect four tools. `sandbox_inspect` reports 36 training cases, 12 evaluation cases and four actions. `sandbox_train` produced 432 decisions and 5/12 correct with seed 42. Both responses contain aggregates only. The export tools are discoverable but have no authorized destinations. The test checks that the temporary working directory stays empty. Remove the temporary npm installation after use.
