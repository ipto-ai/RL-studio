# Local PII screening before training

Use `rl-studio scrub` only on data you have permission to process locally. Keep the source, terms list and output in a private local directory outside cloud sync and source control. Treat all three as sensitive. Review the result manually before any further use. Zero matches give no assurance that personal information is absent.

## Count first

```sh
rl-studio scrub authorized.csv --observation message --action decision --terms terms.txt
```

The default run writes no files. It prints a JSON row count, match counts by detector and `exported: false`. Counts cover both selected fields. Detectors can overlap, so totals can exceed the number of replacements. The CLI omits paths, field values, terms and examples from its report and errors. Shell history and process listings may still record arguments.

`--terms` is optional. Put literal names, aliases or project-specific identifiers in a local UTF-8 file, one per line. For example:

```text
Example Person
Project A+B
```

Outer whitespace and blank lines are ignored. Matching uses case-insensitive literal substrings, including inside longer words. Punctuation has no regex meaning. Spellings, spacing and Unicode variants may need separate entries.

## Export only with permission

After checking the counts and confirming permission to create a sensitive copy, supply **both** flags:

```sh
rl-studio scrub authorized.csv --observation message --action decision --terms terms.txt --out review.jsonl --confirm-export
```

Each invocation reads the current source and terms again. The destination must be new. The command validates the entire dataset before creating it. Unix requests mode `0600`; Windows uses a protected owner-only ACL and requires persistent ACL support. Use a trusted local filesystem that enforces these permissions. A filesystem or write failure can leave an empty or incomplete file; discard it.

Only the two selected string values survive, under the fixed keys `context` and `action`. All other columns and top-level keys are dropped. Overlapping matches across detectors are merged and replaced with `[REDACTED]`. The command runs locally and does no training. It adds no MCP tool.

Built-in patterns look for common email addresses, HTTP(S) and `www.` links, phone-like sequences of seven or more digits, UUIDs, US SSN-style numbers, some labeled and prefixed IDs, Slack IDs, Slack angle-bracket mentions and `@handles`. They can miss names, addresses, unusual formats, indirect identifiers and contextual clues. They can also remove dates, numbers and useful labels. Inspect **both** fields for residual sensitive information and changes in meaning, duplicate observations or collapsed action classes.

Only after review and separate authorization for training:

```sh
rl-studio inspect review.jsonl --allow-training
rl-studio train review.jsonl --allow-training
```

Existing dataset checks still apply: unique observations ignoring case and surrounding whitespace, 2–64 actions and at least two observations per action. Scrubbing can change those properties and changes the source fingerprint. An offer for the original file does not verify the new bytes.

## Accepted input and bounds

- UTF-8, optional initial BOM, no raw NULs. A leading `{` after whitespace selects JSONL; otherwise use comma-separated CSV with a header. Defaults: `--observation context --action action`. Use distinct exact names.
- JSONL: one object per line, up to 256 KiB per line, unique top-level keys and string values for both selected keys. CSV: unique nonempty headers, consistent row width, standard double-quote escaping. Blank CSV lines are skipped.
- Input and encoded output each at most 8 MiB; 1–50,000 rows; at most 1,024 top-level fields per record. Selected values must be nonblank, with at most 16,384 bytes for observations and 128 for actions before and after replacement.
- Terms: at most 64 KiB, 1–1,024 nonblank entries, up to 256 bytes each. Invalid input, invalid terms and oversized results stop the run.
