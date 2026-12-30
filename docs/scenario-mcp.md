# Generate practice scenarios from approved workflows

Extract the [alpha.3 CLI archive](https://github.com/ipto-ai/RL-studio/releases/tag/v0.1.0-alpha.3) or build with `cargo build --locked` at the repository root. The scenario server exposes only `scenario_generate`. The separate `mcp` command works with one file selected at startup.

## Claude Desktop or Claude Code

Merge this entry into Claude Desktop's **Settings → Developer → Edit Config**, or into `.mcp.json` in a trusted Claude Code project. Keep existing servers. Use the absolute executable path, for example `C:/Tools/rl-studio.exe` on Windows.

```json
{
  "mcpServers": {
    "rl-scenarios": {
      "command": "/absolute/path/to/rl-studio",
      "args": ["scenario-mcp"]
    }
  }
}
```

Quit and reopen Claude Desktop, or approve the project server in Claude Code and check `/mcp`. Enable the approved organizational connectors in the same conversation. Confirm that `scenario_generate` is available before sharing any examples.

## ChatGPT web

Follow [OpenAI's workspace requirements](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt). An authorized administrator or developer on a supported workspace must configure the connection. Installing ChatGPT Desktop alone does not connect a local process.

1. On the machine hosting your approved tunnel client or gateway, run `rl-studio scenario-mcp --http-port 8765`. Keep the process running. Its Streamable HTTP endpoint is `http://127.0.0.1:8765/mcp`.
2. Route the workspace's **Secure MCP Tunnel** to that local endpoint, or use an organization-managed HTTPS gateway that authenticates users and enforces access limits. Forward `/mcp` to the loopback address with its local Host header. The listener has no built-in authentication. Keep it private, disable body logging and restrict the connector to the intended group. Do not publish the raw port.
3. In **Plugins → + → Add custom MCP server**, name it **RL scenarios**. Select the configured tunnel or supply the gateway's HTTPS URL and authentication. Review the tool list and test privately before publishing. On older workspaces use **Apps → Create**.
4. In a new chat, select the plugin and relevant approved sources with `@`. Refresh the workspace tool list if needed. A local URL or a stdio command cannot be pasted directly into ChatGPT's remote URL field.

## Check the connection without company data

Ask the assistant: “Use no external sources. Invent four invoice cases, two Pay and two Hold. Provide `situation`, `evidence`, `action` and `rationale` for each. Call `scenario_generate` with a `cases` array. Return only the exact JSONL.”

Expect four lines with `context`, `action` and `rationale`. Save as UTF-8 `review.jsonl` without code fences. Review the output and confirm rights before running:

```sh
rl-studio inspect review.jsonl --allow-training
```

Expect two actions, two training examples and two evaluation examples. Duplicate a case and ask for another call: the tool should reject the duplicate. For the automated check, run `node tests/scenarios.mjs` after building the CLI.

## Review before training

Use [the invoice exercise](../README.md#reproduce-the-book-experiment) as a reference. Keep source citations in a private review record. Have a specialist confirm each action, resolve conflicting rules and check that the observation contains only facts available at decision time. Keep related cases together when designing an independent evaluation.

Only send authorized fictional material. The assistant provider sees the conversation and tool calls. The server processes each request in memory and returns generated rows to that assistant. Screening happens after submission and can miss names, secrets and indirect identifiers. Treat all output as untrusted data. No permission, provenance, expert accuracy or performance claim follows from validation.

Use 4–24 cases with at least two actions and two distinct cases per action. Each field is a nonempty single line up to 1,024 bytes; actions are limited to 128 bytes and the full JSONL to 32 KiB. Remove the connector and stop the HTTP process with Ctrl+C when done.
