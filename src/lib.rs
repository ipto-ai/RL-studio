use anyhow::{Context, Result, bail, ensure};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs::OpenOptions,
    io::{Read, Write},
    path::Path,
};

pub const SAMPLES: [&str; 5] = [
    include_str!("../examples/medical.csv"),
    include_str!("../examples/finance.csv"),
    include_str!("../examples/creative.csv"),
    include_str!("../examples/organization.csv"),
    include_str!("../examples/engineering.csv"),
];
pub fn read(path: &Path, limit: u64) -> Result<Vec<u8>> {
    let mut bytes = vec![];
    std::fs::File::open(path)?
        .take(limit + 1)
        .read_to_end(&mut bytes)?;
    ensure!(bytes.len() as u64 <= limit, "Input exceeds size limit");
    Ok(bytes)
}
pub fn save(path: &Path, env: &Sandbox) -> Result<()> {
    let mut options = OpenOptions::new();
    options.create_new(true).write(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    let mut file = options.open(path).context("Choose a new output filename")?;
    serde_json::to_writer(&mut file, env)?;
    file.flush()?;
    Ok(())
}
#[derive(Serialize, Deserialize, Clone)]
pub struct Episode {
    pub observation: String,
    pub target: usize,
}
#[derive(Serialize, Deserialize, Clone)]
pub struct Sandbox {
    pub format: String,
    pub source_sha256: String,
    pub dmt_verified: bool,
    pub actions: Vec<String>,
    pub train: Vec<Episode>,
    pub evaluation: Vec<Episode>,
}
pub fn build(bytes: &[u8], input: &str, label: &str, offer: Option<&[u8]>) -> Result<Sandbox> {
    ensure!(
        bytes.len() <= 8 * 1024 * 1024,
        "Maximum dataset size: 8 MiB"
    );
    ensure!(
        input != label,
        "Choose distinct observation and action columns"
    );
    let listing = offer
        .map(|b| -> Result<Value> {
            ensure!(b.len() <= 16384, "Offer too large");
            dmt_cli::offer(&serde_json::from_slice(b)?)
        })
        .transpose()?;
    let profile = dmt_cli::assess(
        bytes,
        listing.as_ref().is_some_and(|o| !o["score"].is_null()),
    )?;
    if let Some(o) = &listing {
        ensure!(
            dmt_cli::compare(&profile, o)["matches"] == true,
            "DMT fingerprint or statistics mismatch"
        )
    }
    let text = std::str::from_utf8(bytes)?.trim_start_matches('\u{feff}');
    let mut groups = BTreeMap::<String, BTreeSet<String>>::new();
    let mut seen = BTreeSet::new();
    let mut add = |x: &str, y: &str| -> Result<()> {
        let (x, y) = (x.trim(), y.trim());
        ensure!(
            !x.is_empty() && !y.is_empty() && x.len() <= 16384 && y.len() <= 128,
            "Missing or oversized observation or action"
        );
        ensure!(
            seen.insert(x.to_lowercase()),
            "Duplicate observation: deduplicate before splitting"
        );
        groups.entry(y.to_owned()).or_default().insert(x.to_owned());
        ensure!(
            groups.len() <= 64 && seen.len() <= 50000,
            "Limit: 64 actions and 50,000 examples"
        );
        Ok(())
    };
    if text.trim_start().starts_with('{') {
        for line in text.lines().filter(|l| !l.trim().is_empty()) {
            let row: Value = serde_json::from_str(line)?;
            add(
                row[input].as_str().context("Expected observation string")?,
                row[label].as_str().context("Expected action string")?,
            )?;
        }
    } else {
        let mut reader = csv::Reader::from_reader(text.as_bytes());
        let headers = reader.headers()?;
        ensure!(
            headers.iter().collect::<BTreeSet<_>>().len() == headers.len(),
            "Duplicate column names"
        );
        let column = |name: &str| {
            headers
                .iter()
                .position(|h| h == name)
                .context("Column missing: check observation and action names")
        };
        let (i, j) = (column(input)?, column(label)?);
        for row in reader.records() {
            let row = row?;
            add(&row[i], &row[j])?
        }
    }
    ensure!(groups.len() >= 2, "Provide at least two actions");
    let mut env = Sandbox {
        format: "ipto.bandit.v1".into(),
        source_sha256: profile["hash"].as_str().unwrap().into(),
        dmt_verified: listing.is_some(),
        actions: groups.keys().cloned().collect(),
        train: vec![],
        evaluation: vec![],
    };
    for (target, rows) in groups.into_values().enumerate() {
        ensure!(
            rows.len() >= 2,
            "Each action needs two or more distinct observations"
        );
        for (i, observation) in rows.into_iter().enumerate() {
            let split = if i % 5 == 0 {
                &mut env.evaluation
            } else {
                &mut env.train
            };
            split.push(Episode {
                observation,
                target,
            });
        }
    }
    Ok(env)
}
impl Sandbox {
    pub fn summary(&self) -> Value {
        json!({"format":self.format,"source_sha256":self.source_sha256,"dmt_verified":self.dmt_verified,"actions":self.actions.len(),"train":self.train.len(),"evaluation":self.evaluation.len()})
    }
    pub fn step(&self, index: usize, action: usize) -> Result<Value> {
        let row = self.train.get(index).context("Unknown training episode")?;
        ensure!(action < self.actions.len(), "Unknown action");
        Ok(json!({"reward":if action==row.target{1}else{-1},"terminated":true}))
    }
    // One-step contextual bandit: epsilon-greedy exploration and a sparse linear value estimate.
    pub fn train_policy(&self, epochs: usize) -> Result<Value> {
        if !(1..=50).contains(&epochs) {
            bail!("Choose 1–50 epochs")
        }
        let mut weights: BTreeMap<(String, usize), f64> = BTreeMap::new();
        let mut seed = 42u64;
        let mut draw = |n: usize| {
            seed = seed.wrapping_mul(6364136223846793005).wrapping_add(1);
            ((seed >> 32) as usize) % n
        };
        let mut history = vec![];
        let mut order: Vec<_> = (0..self.train.len()).collect();
        let features = |row: &Episode| {
            row.observation
                .split_whitespace()
                .take(64)
                .map(str::to_lowercase)
                .collect::<BTreeSet<_>>()
        };
        let predict = |w: &BTreeMap<(String, usize), f64>, tokens: &BTreeSet<String>| {
            (0..self.actions.len())
                .map(|a| {
                    tokens
                        .iter()
                        .map(|s| w.get(&(s.clone(), a)).copied().unwrap_or_default())
                        .sum::<f64>()
                })
                .collect::<Vec<_>>()
        };
        let best = |v: &[f64]| (0..v.len()).max_by(|&a, &b| v[a].total_cmp(&v[b])).unwrap();
        for _ in 0..epochs {
            for i in (1..order.len()).rev() {
                order.swap(i, draw(i + 1))
            }
            let mut total = 0;
            for &i in &order {
                let row = &self.train[i];
                let tokens = features(row);
                let values = predict(&weights, &tokens);
                let action = if draw(5) == 0 {
                    draw(self.actions.len())
                } else {
                    best(&values)
                };
                let reward = if action == row.target { 1 } else { -1 };
                total += reward;
                for token in &tokens {
                    *weights.entry((token.clone(), action)).or_default() +=
                        0.5 * (reward as f64 - values[action]) / tokens.len() as f64;
                }
            }
            history.push(total as f64 / order.len() as f64);
        }
        let correct = self
            .evaluation
            .iter()
            .filter(|r| best(&predict(&weights, &features(r))) == r.target)
            .count();
        Ok(
            json!({"mean_rewards":history,"correct":correct,"evaluated":self.evaluation.len(),"seed":42}),
        )
    }
}
