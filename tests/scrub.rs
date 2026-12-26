use serde_json::Value;
use std::{fs, path::Path, process::Command};

fn run(dir: &Path, args: &[&str], success: bool) -> Value {
    let result = Command::new(env!("CARGO_BIN_EXE_rl-studio"))
        .current_dir(dir)
        .args(args)
        .output()
        .unwrap();
    let stdout = String::from_utf8(result.stdout).unwrap();
    let stderr = String::from_utf8(result.stderr).unwrap();
    for log in [&stdout, &stderr] {
        assert!(!log.to_lowercase().contains("private"));
        assert!(!log.contains(dir.to_str().unwrap()));
    }
    assert_eq!(result.status.success(), success, "{stdout} {stderr}");
    if success {
        assert!(stderr.is_empty());
        serde_json::from_str(&stdout).unwrap()
    } else {
        assert!(stdout.is_empty());
        serde_json::from_str(&stderr).unwrap()
    }
}

#[test]
fn dry_run_and_confirmed_export() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path();
    let input = concat!(
        "text,label,privateExtra\r\n",
        "\"First, \"\"test\"\" private+abc@example.org\",send Private.*,private1\r\n",
        "\"Second\n+1 (202) 555-0101\",send PRIVATE.*,private2\r\n",
        "Third https://example.org/private <@U01234567|private>,hold,private3\r\n",
        "Fourth ID: private123 123-45-6789 550e8400-e29b-41d4-a716-446655440000,hold,private4\r\n"
    );
    fs::write(dir.join("private.csv"), input).unwrap();
    fs::write(dir.join("private.txt"), "Private.*\n").unwrap();
    let mut args = vec![
        "scrub",
        "private.csv",
        "--terms",
        "private.txt",
        "--observation",
        "text",
        "--action",
        "label",
    ];
    let report = run(dir, &args, true);
    assert_eq!(report["rows"], 4);
    assert_eq!(report["exported"], false);
    for kind in ["phone", "email", "url", "mention", "term", "id"] {
        assert!(report["matches"][kind].as_u64().unwrap() > 0);
    }
    assert_eq!(fs::read_dir(dir).unwrap().count(), 2);
    args.extend(["--out", "private.jsonl"]);
    run(dir, &args, false);
    let out = dir.join("private.jsonl");
    assert!(!out.exists());
    args.push("--confirm-export");
    assert_eq!(run(dir, &args, true)["exported"], true);
    let output = fs::read_to_string(&out).unwrap();
    for secret in [
        "private",
        "example.org",
        "555",
        "U01234567",
        "6789",
        "550e8400",
    ] {
        assert!(!output.to_lowercase().contains(&secret.to_lowercase()));
    }
    for line in output.lines() {
        let row: Value = serde_json::from_str(line).unwrap();
        assert_eq!(row.as_object().unwrap().len(), 2);
        assert!(row["context"].as_str().unwrap().contains("[REDACTED]"));
        assert!(matches!(
            row["action"].as_str(),
            Some("hold" | "send [REDACTED]")
        ));
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        assert_eq!(out.metadata().unwrap().permissions().mode() & 0o077, 0);
    }
    run(dir, &args, false);
    assert_eq!(fs::read_to_string(&out).unwrap(), output);
    assert_eq!(fs::read_to_string(dir.join("private.csv")).unwrap(), input);
    for command in ["inspect", "train"] {
        run(dir, &[command, "private.jsonl", "--allow-training"], true);
    }
}

#[test]
fn jsonl_projection_and_literals() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path();
    fs::write(dir.join("private"), r#"{"context":"Ask @private about A+B and AAAB","action":"private@example.com","other":{"nested":"private"}}"#).unwrap();
    fs::write(dir.join("terms"), "a+b").unwrap();
    run(
        dir,
        &[
            "scrub",
            "private",
            "--terms",
            "terms",
            "--out",
            "result",
            "--confirm-export",
        ],
        true,
    );
    let row: Value = serde_json::from_slice(&fs::read(dir.join("result")).unwrap()).unwrap();
    assert_eq!(
        row,
        serde_json::json!({"context":"Ask [REDACTED] about [REDACTED] and AAAB","action":"[REDACTED]"})
    );
}

#[test]
fn failures_are_quiet_and_create_nothing() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path();
    let args = [
        "scrub",
        "private",
        "--out",
        "private-output",
        "--confirm-export",
    ];
    for source in [
        "",
        "context,action\n",
        "context,action\nok,x\n\"private,x",
        "context,action\nok,x\nprivate,x,extra",
        "context,action,action\nprivate,x,y",
        "context,action\n\"private\"bad,x",
        "context,action\nprivate, ",
        r#"{"context":"private","action":"ok","action":"private"}"#,
        r#"{"context":"private","action":42}"#,
        r#"{"context":"private"}"#,
        r#"{"context":"private","action":"ok"} private"#,
        &format!("context,action\nprivate,{}", "x".repeat(129)),
        &"x".repeat(8 * 1024 * 1024 + 1),
    ] {
        fs::write(dir.join("private"), source).unwrap();
        run(dir, &args, false);
        assert!(!dir.join("private-output").exists());
    }
    fs::write(dir.join("private"), "context,action\nprivate,x").unwrap();
    for suffix in [
        ["--terms", "privateMissing"],
        ["--action", "context"],
        ["--private", "private"],
    ] {
        run(dir, &[&args[..], &suffix].concat(), false);
    }
    run(dir, &["scrub", "private", "--confirm-export"], false);
    assert!(!dir.join("private-output").exists());
}
