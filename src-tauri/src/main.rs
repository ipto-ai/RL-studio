#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use rl_studio::{SAMPLES, Sandbox, build, read, save};
use serde_json::Value;
use std::sync::{Arc, Mutex};
mod local_ai;
#[path = "../../src/network.rs"]
mod network;
mod network_desktop;

fn advice_prompt(stats: &Value) -> Result<String, String> {
    let fields = stats.as_object().ok_or("Expected training statistics")?;
    let keys = [
        "train",
        "actions",
        "epochs",
        "decisions",
        "evaluated",
        "correct",
        "finalReward",
    ];
    if fields.len() != keys.len() || !keys.iter().all(|k| stats[*k].is_number()) {
        return Err("Unexpected baseline field".into());
    }
    Ok(format!(
        "Explain this one-step contextual bandit baseline to a beginner in three short sentences. Rewards are +1 or -1. Contrast final epoch training reward with held-out accuracy, mention uncertainty, and suggest one next experiment. Do not infer anything about individual cases. Counts and reward: {stats}"
    ))
}
type Workspace = Mutex<Option<Arc<Sandbox>>>;
fn current(state: &Workspace) -> Result<Arc<Sandbox>, String> {
    state
        .lock()
        .unwrap()
        .clone()
        .ok_or("Load an environment first".into())
}
#[tauri::command]
fn clear(state: tauri::State<Workspace>) {
    *state.lock().unwrap() = None
}
#[tauri::command]
async fn load(
    state: tauri::State<'_, Workspace>,
    sample: Option<usize>,
    observation: String,
    action: String,
    dmt: bool,
    approved: bool,
) -> Result<Value, String> {
    *state.lock().unwrap() = None;
    let env = if let Some(index) = sample {
        build(
            SAMPLES.get(index).ok_or("Unknown example")?.as_bytes(),
            "context",
            "action",
            None,
        )
    } else {
        if !approved {
            return Err("Confirm training rights first".into());
        }
        let dialog = rfd::AsyncFileDialog::new()
            .set_title("Select approved dataset")
            .add_filter("Data", &["csv", "jsonl"]);
        let file = dialog.pick_file().await.ok_or("Import cancelled")?;
        let data = read(file.path(), 8388608).map_err(|e| e.to_string())?;
        let offer = if dmt {
            let f = rfd::AsyncFileDialog::new()
                .set_title("Select the matching DMT v1 offer")
                .add_filter("Offer", &["json"])
                .pick_file()
                .await
                .ok_or("DMT verification cancelled")?;
            Some(read(f.path(), 16384).map_err(|e| e.to_string())?)
        } else {
            None
        };
        build(&data, &observation, &action, offer.as_deref())
    }
    .map_err(|e| e.to_string())?;
    let summary = env.summary();
    *state.lock().unwrap() = Some(Arc::new(env));
    Ok(summary)
}
#[tauri::command]
async fn train(state: tauri::State<'_, Workspace>, epochs: usize) -> Result<Value, String> {
    let env = current(&state)?;
    tauri::async_runtime::spawn_blocking(move || {
        env.train_policy(epochs).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
async fn export(state: tauri::State<'_, Workspace>) -> Result<(), String> {
    let env = current(&state)?;
    let file = rfd::AsyncFileDialog::new()
        .set_file_name("training.sandbox.json")
        .save_file()
        .await
        .ok_or("Export cancelled")?;
    save(file.path(), &env).map_err(|e| e.to_string())
}
#[tauri::command]
async fn trace(state: tauri::State<'_, Workspace>, epochs: usize) -> Result<Value, String> {
    let env = current(&state)?;
    let file = rfd::AsyncFileDialog::new()
        .set_file_name("decisions.jsonl")
        .save_file()
        .await
        .ok_or("Export cancelled")?;
    tauri::async_runtime::spawn_blocking(move || {
        env.export_trace(file.path(), epochs, false)
            .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
fn practice(sample: usize, index: usize, choice: Option<usize>) -> Result<Value, String> {
    rl_studio::practice(sample, index, choice).map_err(|e| e.to_string())
}
#[tauri::command]
async fn demonstrations(sample: usize, choices: Vec<usize>) -> Result<usize, String> {
    let file = rfd::AsyncFileDialog::new()
        .set_file_name("practice.jsonl")
        .save_file()
        .await
        .ok_or("Export cancelled")?;
    rl_studio::demonstrations(sample, &choices, file.path()).map_err(|e| e.to_string())
}
fn main() {
    tauri::Builder::default()
        .manage(Workspace::default())
        .manage(network_desktop::Connection::default())
        .invoke_handler(tauri::generate_handler![
            network_desktop::network,
            local_ai::ai_models,
            local_ai::ai_advice,
            local_ai::ai_link,
            local_ai::ai_clients,
            clear,
            load,
            train,
            export,
            trace,
            practice,
            demonstrations
        ])
        .run(tauri::generate_context!())
        .expect("Unable to launch RL-studio")
}
