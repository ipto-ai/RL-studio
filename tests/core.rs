use rl_studio::{Episode, SAMPLES, Sandbox, build};
#[test]
fn traces() {
    let env = build(SAMPLES[0].as_bytes(), "context", "action", None).unwrap();
    for text in [false, true] {
        let (bytes, report) = env.trace(4, text).unwrap();
        assert_eq!(report, env.train_policy(4).unwrap());
        let rows = std::str::from_utf8(&bytes)
            .unwrap()
            .lines()
            .map(|l| serde_json::from_str::<serde_json::Value>(l).unwrap())
            .collect::<Vec<_>>();
        assert_eq!(rows.len(), 144);
        for r in rows {
            let i = r["observation_id"].as_u64().unwrap() as usize;
            let action = r["action_id"].as_u64().unwrap() as usize;
            assert_eq!(r["reward"], env.step(i, action).unwrap()["reward"]);
            assert_eq!(r["observation"].is_string(), text);
            assert!(r["target"].is_null());
            if text {
                assert_eq!(r["observation"], env.train[i].observation)
            }
        }
    }
}
#[test]
fn domains() {
    for sample in SAMPLES {
        let env = build(sample.as_bytes(), "context", "action", None).unwrap();
        assert_eq!(
            (env.train.len(), env.evaluation.len(), env.actions.len()),
            (36, 12, 4)
        );
        assert!(env.train.iter().all(|t| {
            env.evaluation
                .iter()
                .all(|e| e.observation != t.observation)
        }));
        assert_eq!(env.train_policy(12).unwrap(), env.train_policy(12).unwrap());
        assert!(env.train_policy(0).is_err());
        let a = env.train[0].target;
        assert_eq!(env.step(0, a).unwrap()["reward"], 1);
        assert_eq!(env.step(0, (a + 1) % 3).unwrap()["reward"], -1);
        assert!(env.step(0, 4).is_err());
    }
}
#[test]
fn invoice_reconciliation() {
    // Synthetic amounts are integer cents. A dash means no PO was cited.
    let env = build(
        include_bytes!("../examples/invoice-reconciliation.csv"),
        "context",
        "action",
        None,
    )
    .unwrap();
    assert_eq!(
        env.actions,
        ["Amount mismatch", "Matched paperwork", "Missing reference"]
    );

    for split in [&env.train, &env.evaluation] {
        let mut mixed = false;
        for action in 0..env.actions.len() {
            assert!(split.iter().any(|row| row.target == action));
        }
        for row in split {
            let fields = row
                .observation
                .split_whitespace()
                .map(|field| field.split_once('=').unwrap())
                .collect::<std::collections::BTreeMap<_, _>>();
            let po = fields["po_cents"].parse::<u64>().unwrap();
            let invoice = fields["invoice_cents"].parse::<u64>().unwrap();
            let expected = if fields["invoice_po"] == "-" {
                // There is no order to compare against, even if the amounts differ.
                mixed |= po != invoice;
                "Missing reference"
            } else {
                assert_eq!(fields["po"], fields["invoice_po"]);
                if po == invoice {
                    "Matched paperwork"
                } else {
                    assert_eq!(po.abs_diff(invoice), 1);
                    "Amount mismatch"
                }
            };
            assert_eq!(env.actions[row.target], expected, "{}", row.observation);
        }
        assert!(mixed, "exercise missing references with unequal amounts");
    }
    for (i, row) in env.train.iter().enumerate() {
        for action in 0..env.actions.len() {
            let reward = if action == row.target { 1 } else { -1 };
            assert_eq!(env.step(i, action).unwrap()["reward"], reward);
        }
    }
}
#[test]
fn majority_baseline() {
    let rows = |targets: &[usize]| {
        targets
            .iter()
            .enumerate()
            .map(|(i, &target)| Episode {
                observation: format!("case{i}"),
                target,
            })
            .collect::<Vec<_>>()
    };
    let report = |train: &[usize], evaluation: &[usize]| {
        let env = Sandbox {
            format: "ipto.bandit.v1".into(),
            source_sha256: String::new(),
            dmt_verified: false,
            actions: vec!["a".into(), "b".into(), "c".into()],
            train: rows(train),
            evaluation: rows(evaluation),
        };
        let report = env.train_policy(1).unwrap();
        (
            report["majority_correct"].as_u64().unwrap(),
            report["majority_evaluated"].as_u64().unwrap(),
        )
    };
    // Action 1 leads in training and action 0 in evaluation: only training may decide.
    assert_eq!(report(&[1, 1, 1, 0], &[0, 0, 0, 1]), (1, 4));
    // Actions 1 and 2 tie in training, so the lower index wins.
    assert_eq!(report(&[2, 1, 2, 1, 0], &[2, 2, 1, 0]), (1, 4));
    for sample in SAMPLES {
        let env = build(sample.as_bytes(), "context", "action", None).unwrap();
        let report = env.train_policy(12).unwrap();
        assert_eq!(report["majority_correct"], 3);
        assert_eq!(report["majority_evaluated"], 12);
    }
}
#[test]
fn cases_hide_answers() {
    for sample in 0..SAMPLES.len() {
        let first = rl_studio::practice(sample, 0, None).unwrap();
        assert!(first["recommended"].is_null() && first["explanation"].is_null());
        let answer = rl_studio::practice(sample, 0, Some(1)).unwrap();
        assert!(answer["explanation"].as_str().unwrap().len() > 10);
        assert!(rl_studio::practice(sample, 36, None).is_err());
    }
}
#[test]
fn dmt() {
    let offer = include_bytes!("../examples/medical-offer.json");
    let check = |s: &str, o: &[u8]| build(s.as_bytes(), "context", "action", Some(o));
    assert!(check(SAMPLES[0], offer).unwrap().dmt_verified);
    assert!(check(SAMPLES[1], offer).is_err());
    let mut value: serde_json::Value = serde_json::from_slice(offer).unwrap();
    value["score"] = 90.into();
    assert!(check(SAMPLES[0], value.to_string().as_bytes()).is_err());
}
#[test]
fn selected_fields_only() {
    let raw = (0..6)
        .map(|n| format!(r#"{{"x":"case{n}","y":"{}","email":"PRIVATE"}}"#, n % 2))
        .collect::<Vec<_>>()
        .join("\n");
    let env = build(raw.as_bytes(), "x", "y", None).unwrap();
    assert!(!serde_json::to_string(&env).unwrap().contains("PRIVATE"));
    assert!(build(raw.as_bytes(), "x", "x", None).is_err());
    assert!(build(b"x,y\none,a\nONE,b\ntwo,a\nthree,b", "x", "y", None).is_err());
    assert!(build(b"x,y\none,a\ntwo,b", "x", "y", None).is_err());
}
