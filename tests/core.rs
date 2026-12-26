use rl_studio::{SAMPLES, build};
#[test]
fn domains() {
    for sample in SAMPLES {
        let env = build(sample.as_bytes(), "context", "action", None).unwrap();
        assert_eq!(
            (env.train.len(), env.evaluation.len(), env.actions.len()),
            (9, 3, 3)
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
        assert!(env.step(0, 3).is_err());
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
