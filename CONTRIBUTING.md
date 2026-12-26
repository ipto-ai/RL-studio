# Contributing to RL-studio

Include `Credit: preferred name or @handle | role | what changed | public link` or request anonymity. See [how we credit authors, reviewers, testers and data contributors](CREDITS.md).

Pick an [open issue](https://github.com/ipto-ai/RL-studio/issues), comment with your approach and link it in a focused PR. Include an example of the user outcome, OS, test commands and results. Keep product descriptions focused on what the user can accomplish.

Use only synthetic fixtures. Never post personal data, local paths, DMT contacts, session links or private agent configuration. Preserve explicit training permission, field selection and the separation between observations and answers.

Run `cargo fmt --all --check`, `cargo test --workspace --locked`, `cargo build --locked`, `npm ci` and `npm test`. The browser test bridges to the real CLI. For native changes also test the desktop dialogs, cancellation, clear and export manually. For UI changes include before and after screenshots.
