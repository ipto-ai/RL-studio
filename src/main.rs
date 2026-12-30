use anyhow::{Result, ensure};
use clap::{Args, Parser, Subcommand};
use rl_studio::{Sandbox, build, read, save};
use rmcp::{
    ServerHandler, ServiceExt,
    model::{ServerCapabilities, ServerConfig},
    tool, tool_router,
    transport::stdio,
};
use serde_json::{Value, json};
use std::{path::PathBuf, sync::Arc};
mod network;
mod network_cli;
mod scenarios;
mod scrub;
#[derive(Parser)]
#[command(version, about)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}
#[derive(Subcommand)]
enum Command {
    /// Connect to the IPTO supplier network.
    Network(network_cli::Network),
    /// Print the Agent Skill
    Skill,
    /// Read a fictional training case. Pass a zero-based choice for feedback.
    Practice {
        sample: usize,
        index: usize,
        #[arg(long)]
        choice: Option<usize>,
    },
    /// Inspect a dataset without returning rows
    Inspect(Source),
    /// Count potential PII locally; export filtered JSONL only with confirmation.
    Scrub(scrub::Scrub),
    /// Save policy decisions and rewards. Text requires explicit opt-in.
    Trace {
        #[command(flatten)]
        source: Source,
        #[arg(long)]
        out: PathBuf,
        #[arg(long, default_value_t = 12)]
        epochs: usize,
        #[arg(long)]
        include_text: bool,
    },
    /// Re-run the policy and require an exact match with a local trace.
    Replay {
        #[command(flatten)]
        source: Source,
        #[arg(long)]
        trace: PathBuf,
        #[arg(long, default_value_t = 12)]
        epochs: usize,
        #[arg(long)]
        include_text: bool,
    },
    /// Create a local sandbox with observations and targets
    Generate {
        #[command(flatten)]
        source: Source,
        #[arg(long)]
        out: PathBuf,
    },
    /// Run the built-in policy and evaluate on held-out episodes
    Train {
        #[command(flatten)]
        source: Source,
        #[arg(long, default_value_t = 12)]
        epochs: usize,
    },
    /// Start the agent server for one fixed source
    Mcp(Server),
    /// Generate checked fictional scenarios from assistant inputs, without file access.
    ScenarioMcp {
        /// Serve Streamable HTTP on 127.0.0.1 instead of stdio (0 selects a free port).
        #[arg(long)]
        http_port: Option<u16>,
    },
    /// Print a client configuration without changing any settings
    McpConfig {
        #[command(flatten)]
        server: Server,
        #[arg(long,default_value="claude",value_parser=["claude","codex","opencode"])]
        client: String,
    },
}
#[derive(Args)]
struct Source {
    file: PathBuf,
    #[arg(long, default_value = "context")]
    observation: String,
    #[arg(long, default_value = "action")]
    action: String,
    /// Require an exact DMT v1 match
    #[arg(long)]
    offer: Option<PathBuf>,
    /// Confirm permission to train locally on the selected fields
    #[arg(long)]
    allow_training: bool,
}
impl Source {
    fn load(&self) -> Result<Sandbox> {
        ensure!(
            self.allow_training,
            "Confirm local training rights with --allow-training"
        );
        let listing = self.offer.as_ref().map(|p| read(p, 16384)).transpose()?;
        build(
            &read(&self.file, 8388608)?,
            &self.observation,
            &self.action,
            listing.as_deref(),
        )
    }
}
#[derive(Args)]
struct Server {
    #[command(flatten)]
    source: Source,
    /// Allow one local export to this new path only
    #[arg(long)]
    out: Option<PathBuf>,
    /// Permit one text-free trace export to this new file.
    #[arg(long)]
    trace_out: Option<PathBuf>,
}
#[derive(Clone)]
struct Agent {
    env: Arc<Sandbox>,
    out: Option<PathBuf>,
    trace_out: Option<PathBuf>,
}
#[tool_router]
impl Agent {
    #[tool(
        description = "Check action and split counts and DMT verification status. No rows or paths."
    )]
    fn sandbox_inspect(&self) -> String {
        let mut v = self.env.summary();
        v.as_object_mut().unwrap().remove("source_sha256");
        v.to_string()
    }
    #[tool(
        description = "Run 12 epochs of local bandit learning. Returns aggregate training rewards and evaluation counts."
    )]
    fn sandbox_train(&self) -> Result<String, String> {
        self.env
            .train_policy(12)
            .map(|v| v.to_string())
            .map_err(|e| e.to_string())
    }
    #[tool(
        description = "Save observations and targets locally once. Requires explicit startup --out and owner approval."
    )]
    fn sandbox_generate(&self) -> Result<String, String> {
        save(self.out.as_ref().ok_or("Export disabled")?, &self.env)
            .map_err(|_| "Cannot create output".to_string())?;
        Ok(self.sandbox_inspect())
    }
    #[tool(
        description = "Record a local baseline run without observation or action text. Requires owner approval and --trace-out."
    )]
    fn sandbox_trace(&self) -> Result<String, String> {
        let mut result = self
            .env
            .export_trace(
                self.trace_out.as_ref().ok_or("Trace export disabled")?,
                12,
                false,
            )
            .map_err(|_| "Cannot export trace".to_string())?;
        result.as_object_mut().unwrap().remove("delivery");
        Ok(result.to_string())
    }
}
#[rmcp::tool_handler]
impl ServerHandler for Agent {
    fn get_info(&self) -> ServerConfig {
        ServerConfig::new(ServerCapabilities::builder().enable_tools().build()).with_instructions(
            "Local RL-studio. Require explicit permission before export. Report only aggregates.",
        )
    }
}
async fn run() -> Result<Option<Value>> {
    let cli = match Cli::try_parse() {
        Ok(cli) => cli,
        Err(e)
            if e.use_stderr()
                && std::env::args_os().nth(1).as_deref() == Some("scrub".as_ref()) =>
        {
            anyhow::bail!("Invalid scrub arguments; see rl-studio scrub --help")
        }
        Err(e) => e.exit(),
    };
    Ok(Some(match cli.command {
        Command::Network(n) => n.run().await?,
        Command::Scrub(s) => s.run()?,
        Command::ScenarioMcp { http_port } => {
            scenarios::serve(http_port).await?;
            return Ok(None);
        }
        Command::Skill => {
            print!("{}", include_str!("../skills/rl-studio/SKILL.md"));
            return Ok(None);
        }
        Command::Inspect(s) => s.load()?.summary(),
        Command::Practice {
            sample,
            index,
            choice,
        } => rl_studio::practice(sample, index, choice)?,
        Command::Trace {
            source,
            out,
            epochs,
            include_text,
        } => source.load()?.export_trace(&out, epochs, include_text)?,
        Command::Replay {
            source,
            trace,
            epochs,
            include_text,
        } => {
            let (expected, report) = source.load()?.trace(epochs, include_text)?;
            ensure!(
                expected == read(&trace, 64 * 1024 * 1024)?,
                "Trace differs from replay"
            );
            json!({"matches":true,"report":report})
        }
        Command::Train { source, epochs } => source.load()?.train_policy(epochs)?,
        Command::Generate { source, out } => {
            let env = source.load()?;
            save(&out, &env)?;
            env.summary()
        }
        Command::Mcp(server) => {
            Agent {
                env: Arc::new(server.source.load()?),
                out: server.out,
                trace_out: server.trace_out,
            }
            .serve(stdio())
            .await?
            .waiting()
            .await?;
            return Ok(None);
        }
        Command::McpConfig { server, client } => {
            let s = server.source;
            s.load()?;
            let absolute =
                |p: PathBuf| std::path::absolute(p).map(|v| v.to_string_lossy().into_owned());
            let cmd = std::env::current_exe()?.to_string_lossy().into_owned();
            let mut args = vec![
                "mcp".into(),
                absolute(s.file)?,
                "--allow-training".into(),
                "--observation".into(),
                s.observation,
                "--action".into(),
                s.action,
            ];
            for (flag, path) in [
                ("--offer", s.offer),
                ("--out", server.out),
                ("--trace-out", server.trace_out),
            ] {
                if let Some(p) = path {
                    args.extend([flag.into(), absolute(p)?]);
                }
            }
            match client.as_str() {
                "opencode" => {
                    args.insert(0, cmd);
                    json!({"mcp":{"servers":{"rl-studio":{"type":"local","command":args,"protocol":"legacy"}}}})
                }
                "codex" => {
                    println!(
                        "[mcp_servers.rl-studio]\ncommand = {}\nargs = {}",
                        json!(cmd),
                        json!(args)
                    );
                    return Ok(None);
                }
                _ => json!({"mcpServers":{"rl-studio":{"command":cmd,"args":args}}}),
            }
        }
    }))
}
#[tokio::main]
async fn main() {
    match run().await {
        Ok(Some(v)) => println!("{v}"),
        Ok(None) => (),
        Err(e) => {
            eprintln!("{}", json!({"error":e.to_string()}));
            std::process::exit(2)
        }
    }
}
