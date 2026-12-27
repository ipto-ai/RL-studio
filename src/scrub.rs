use anyhow::{Context, Result, ensure};
use regex::Regex;
use serde::de::{Deserializer, Error, MapAccess, Visitor};
use serde_json::{Value, json};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs::File,
    io::Write,
    path::{Path, PathBuf},
};

const LIMIT: usize = 8 * 1024 * 1024;

#[derive(clap::Args)]
pub struct Scrub {
    /// Authorized local UTF-8 CSV or JSONL
    file: PathBuf,
    #[arg(long, default_value = "context")]
    observation: String,
    #[arg(long, default_value = "action")]
    action: String,
    /// Local literal names or terms, one per line
    #[arg(long)]
    terms: Option<PathBuf>,
    /// New private JSONL file (requires --confirm-export)
    #[arg(long, requires = "confirm_export")]
    out: Option<PathBuf>,
    /// Permit writing potentially sensitive text
    #[arg(long, requires = "out")]
    confirm_export: bool,
}

fn load(path: &Path, limit: usize) -> Result<String> {
    ensure!(path.is_file(), "Expected regular file");
    let mut text = String::from_utf8(rl_studio::read(path, limit as u64)?)?;
    if text.starts_with('\u{feff}') {
        text.remove(0);
    }
    ensure!(!text.contains('\0'), "Invalid text");
    Ok(text)
}

impl Scrub {
    pub fn run(self) -> Result<Value> {
        ensure!(
            self.observation != self.action
                && !self.observation.trim().is_empty()
                && !self.action.trim().is_empty(),
            "Choose two distinct nonempty fields"
        );
        let source =
            load(&self.file, LIMIT).context("Cannot read dataset; check UTF-8 and size")?;
        let mut filter =
            Filter::new(self.terms.as_deref()).context("Invalid or unreadable terms list")?;
        let mut output = Vec::new();
        let mut rows = 0;
        let mut add = |x: &str, y: &str| -> Result<()> {
            rows += 1;
            ensure!(rows <= 50_000, "Too many rows");
            let context = filter.redact(x, 16384)?;
            let action = filter.redact(y, 128)?;
            serde_json::to_writer(&mut output, &json!({"context":context,"action":action}))?;
            output.push(b'\n');
            ensure!(output.len() <= LIMIT, "Output too large");
            Ok(())
        };
        // Only fixed outer messages reach main, including for parser and OS errors.
        self.parse(&source, &mut add)
            .context("Invalid dataset, missing fields or size limit exceeded")?;
        ensure!(rows > 0, "No data rows");
        if let Some(path) = &self.out {
            ensure!(self.confirm_export, "Confirm export with --confirm-export");
            let mut file = private_file(path)
                .context("Cannot create output; check permissions and choose a new filename")?;
            file.write_all(&output)
                .and_then(|_| file.flush())
                .context("Output write failed; discard partial file")?;
        }
        Ok(json!({"rows": rows, "matches": filter.counts, "exported": self.out.is_some()}))
    }

    fn parse(&self, text: &str, add: &mut impl FnMut(&str, &str) -> Result<()>) -> Result<()> {
        if text.trim_start().starts_with('{') {
            for line in text.lines() {
                ensure!(line.len() <= 256 * 1024, "Oversized line");
                let mut de = serde_json::Deserializer::from_str(line);
                let (x, y) = de.deserialize_map(Fields(&self.observation, &self.action))?;
                de.end()?;
                add(&x, &y)?;
            }
        } else {
            validate_csv(text)?;
            let mut csv = csv::Reader::from_reader(text.as_bytes());
            let header = csv.headers()?;
            ensure!(
                header.iter().all(|h| !h.trim().is_empty())
                    && header.iter().collect::<BTreeSet<_>>().len() == header.len(),
                "Invalid header"
            );
            let index = |name: &str| {
                header
                    .iter()
                    .position(|h| h == name)
                    .context("Missing column")
            };
            let (x, y) = (index(&self.observation)?, index(&self.action)?);
            for row in csv.records() {
                let row = row?;
                add(&row[x], &row[y])?;
            }
        }
        Ok(())
    }
}

// Don't let duplicate keys silently overwrite a selected field.
struct Fields<'a>(&'a str, &'a str);
impl<'de> Visitor<'de> for Fields<'_> {
    type Value = (String, String);
    fn expecting(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        f.write_str("a JSON object")
    }
    fn visit_map<M: MapAccess<'de>>(self, mut map: M) -> Result<Self::Value, M::Error> {
        let mut seen = BTreeSet::new();
        let (mut x, mut y) = (None, None);
        while let Some(key) = map.next_key::<String>()? {
            if key == self.0 {
                x = Some(map.next_value()?);
            } else if key == self.1 {
                y = Some(map.next_value()?);
            } else {
                map.next_value::<Value>()?;
            }
            if !seen.insert(key) || seen.len() > 1024 {
                return Err(M::Error::custom("Invalid keys"));
            }
        }
        x.zip(y).ok_or_else(|| M::Error::custom("Missing field"))
    }
}

// csv accepts unclosed quotes and characters after closing quotes.
fn validate_csv(text: &str) -> Result<()> {
    let mut bytes = text.bytes().peekable();
    let mut fields = 1;
    let mut start = true;
    while let Some(c) = bytes.next() {
        match c {
            b'"' => {
                ensure!(start, "Unexpected quote");
                loop {
                    if bytes.next().context("Unclosed quote")? == b'"'
                        && bytes.next_if_eq(&b'"').is_none()
                    {
                        break;
                    }
                }
                ensure!(
                    matches!(bytes.peek(), None | Some(b',' | b'\r' | b'\n')),
                    "Invalid delimiter"
                );
            }
            b',' => {
                fields += 1;
                ensure!(fields <= 1024, "Too many fields");
            }
            b'\r' | b'\n' => fields = 1,
            _ => {}
        }
        start = matches!(c, b',' | b'\r' | b'\n');
    }
    Ok(())
}

pub(crate) fn check_scenario_fields<'a>(fields: impl Iterator<Item = &'a str>) -> Result<()> {
    let mut filter = Filter::new(None)?;
    for field in fields {
        filter.redact(field, 1024)?;
        ensure!(
            filter.counts.values().all(|n| *n == 0),
            "Remove possible identifiers, links or contact details"
        );
    }
    Ok(())
}

struct Filter {
    rules: Vec<(&'static str, Regex)>,
    counts: BTreeMap<&'static str, usize>,
}
impl Filter {
    fn new(path: Option<&Path>) -> Result<Self> {
        let mut rules = vec![
            ("url", Regex::new(r"(?i)(?:https?://|www\.)[^\s<>]+")?),
            (
                "email",
                Regex::new(r"(?i)[\w.!#$%&'*+/=?^_`{|}~-]+@[\w-]+(?:\.[\w-]+)+")?,
            ),
            (
                "mention",
                Regex::new(r"<(?:@|#|!)[^<>\r\n]+>|\B@\b[\w.-]+")?,
            ),
            (
                "id",
                Regex::new(concat!(
                    r"(?i)\b(?:[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}|\d{3}-\d{2}-\d{4}|",
                    r"(?-i:[UWC][A-Z0-9]{8,})|(?:(?:user|account|customer|employee|patient|ticket|order|member)[ _-]?)?id\b[\t :=#-]+[\w.-]+|",
                    r"(?:usr|user|acct|cust|emp|ticket|order)[_-][\w.-]+)\b"
                ))?,
            ),
            (
                "phone",
                Regex::new(
                    r"(?:\+?\d|\(\d)(?:[ \t()./-]*\d){6,}(?:[ \t]*(?i:ext\.?|x)[ \t]*\d+)?",
                )?,
            ),
        ];
        if let Some(path) = path {
            let list = load(path, 64 * 1024)?;
            let mut terms = Vec::new();
            for term in list.lines().map(str::trim).filter(|t| !t.is_empty()) {
                ensure!(term.len() <= 256 && terms.len() < 1024, "Invalid term");
                terms.push(regex::escape(term));
            }
            ensure!(!terms.is_empty(), "Empty list");
            terms.sort_by_key(|s| std::cmp::Reverse(s.len()));
            rules.push(("term", Regex::new(&format!("(?i){}", terms.join("|")))?));
        }
        let counts = rules.iter().map(|(name, _)| (*name, 0)).collect();
        Ok(Self { rules, counts })
    }

    fn redact(&mut self, text: &str, max: usize) -> Result<String> {
        ensure!(
            !text.trim().is_empty() && text.len() <= max && !text.contains('\0'),
            "Invalid field"
        );
        // Match on original text so partial matches cannot hide another detector's evidence.
        let mut spans = Vec::new();
        for (name, rule) in &self.rules {
            for m in rule.find_iter(text) {
                *self.counts.get_mut(name).unwrap() += 1;
                spans.push((m.start(), m.end()));
            }
        }
        spans.sort_unstable();
        let mut result = String::new();
        let mut end = 0;
        for (a, b) in spans {
            if a >= end {
                result.push_str(&text[end..a]);
                result.push_str("[REDACTED]");
            }
            end = end.max(b);
        }
        result.push_str(&text[end..]);
        ensure!(result.len() <= max, "Oversized result");
        Ok(result)
    }
}

#[cfg(unix)]
fn private_file(path: &Path) -> Result<File> {
    use std::os::unix::fs::OpenOptionsExt;
    Ok(File::options()
        .write(true)
        .create_new(true)
        .mode(0o600)
        .open(path)?)
}

#[cfg(windows)]
fn private_file(path: &Path) -> Result<File> {
    use std::{
        os::windows::{ffi::OsStrExt, io::FromRawHandle},
        ptr::null_mut,
    };
    use windows_sys::Win32::{
        Foundation::{GENERIC_WRITE, INVALID_HANDLE_VALUE, LocalFree},
        Security::{
            Authorization::ConvertStringSecurityDescriptorToSecurityDescriptorW,
            SECURITY_ATTRIBUTES,
        },
        Storage::FileSystem::{
            CREATE_NEW, CreateFileW, FILE_ATTRIBUTE_NORMAL, GetVolumeInformationByHandleW,
        },
        System::SystemServices::FILE_PERSISTENT_ACLS,
    };
    ensure!(
        !path
            .file_name()
            .context("Missing filename")?
            .to_string_lossy()
            .contains(':'),
        "Invalid filename"
    );
    let name: Vec<_> = path.as_os_str().encode_wide().chain([0]).collect();
    // Protected DACL: grant only OWNER RIGHTS, never inherit directory grants.
    let mut descriptor = null_mut();
    let mut flags = 0;
    // SAFETY: both strings are NUL-terminated; the descriptor lives through
    // CreateFileW. Transfer the successful handle to File exactly once.
    unsafe {
        ensure!(
            ConvertStringSecurityDescriptorToSecurityDescriptorW(
                windows_sys::w!("D:P(A;;GA;;;OW)"),
                1,
                &mut descriptor,
                null_mut()
            ) != 0,
            "Cannot set permissions"
        );
        let attrs = SECURITY_ATTRIBUTES {
            nLength: std::mem::size_of::<SECURITY_ATTRIBUTES>() as u32,
            lpSecurityDescriptor: descriptor,
            bInheritHandle: 0,
        };
        let handle = CreateFileW(
            name.as_ptr(),
            GENERIC_WRITE,
            0,
            &attrs,
            CREATE_NEW,
            FILE_ATTRIBUTE_NORMAL,
            null_mut(),
        );
        LocalFree(descriptor);
        ensure!(handle != INVALID_HANDLE_VALUE, "Creation failed");
        let file = File::from_raw_handle(handle);
        ensure!(
            GetVolumeInformationByHandleW(
                handle,
                null_mut(),
                0,
                null_mut(),
                null_mut(),
                &mut flags,
                null_mut(),
                0
            ) != 0
                && flags & FILE_PERSISTENT_ACLS != 0,
            "ACL support required"
        );
        Ok(file)
    }
}

#[cfg(not(any(unix, windows)))]
fn private_file(_: &Path) -> Result<File> {
    anyhow::bail!("Private export unsupported")
}
