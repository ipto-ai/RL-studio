# Turn approved work records into decision exercises

**Status: collector design and contributor roadmap.** The current application reads files you select. The [collector issues](https://github.com/ipto-ai/RL-studio/issues?q=is%3Aissue+label%3Acollector) describe proposed integrations. No background account access or hosted collection is enabled.

## Start with one decision

An organization may want to teach an assistant when to escalate an approval. A finance team may want it to distinguish a duplicate charge from a legitimate split invoice. Every collector should identify a situation, a choice that was available then, the evidence actually visible, and a way to judge the choice later.

| Area | Approved input | Decision at time T | Later evidence kept out of the observation |
|---|---|---|---|
| Operations | Selected Slack thread or Teams conversation | Request missing approval, escalate or proceed | Final reply, reactions after T and the resolved status |
| Finance | QuickBooks Online bill, purchase order and receipt | Match for payment, request documents or hold | Payment reference, reversal and auditor decision |
| Healthcare administration | Synthetic referral or authorized de-identified scheduling record | Ask for missing paperwork or route for review | Later notes, disposition, patient identity and clinical detail |
| Creative production | Approved Figma review or asset register | Fix accessibility, check rights or release | Resolved comments, sign-off and subsequent versions |
| Engineering | Selected issue, code review or build history | Gather evidence, pause, continue or roll back | Future commits, incident review, deployment result |

### Example: a delayed approval

At 11:15 a manager asks for an exception. The required second sign-off arrives at 11:28. A 11:20 snapshot can say “one of two approvals received.” The second message may help evaluate a later decision. It must never be presented as evidence available at 11:20. A successful eventual outcome alone cannot prove that bypassing the approval was appropriate.

### Example: two bills with the same amount

Two bills share an amount and service month. The purchase order allows two deliveries, but only one receiving report is visible. The exercise can ask whether to request documentation. Replace invoice and vendor identifiers with local aliases and amounts with ratios where exact amounts are unnecessary. Keep the later credit memo in the evaluation record. Have an independent reviewer check that the redaction preserved the distinction.

## Minimum contract for each collector

1. **Authority and scope.** Identify the owner, purpose, allowed use, source selection, participants, cutoff, retention and withdrawal path. Access to workplace software does not confer training or redistribution rights. Prefer a local export or vendor sandbox. Never request write access. Disallow unrelated workspaces, private messages, attachments and unrestricted history by default.
2. **Minimize before processing.** Project a small field allowlist. Drop identities, URLs, raw message bodies and nested payloads unless an approved use needs them. Record a local scope summary without values. A missing required consent or unsupported field should stop the run.
3. **Scrub locally.** Inspect free text, quoted replies, edits, embedded metadata and the action label. Handle names, handles, addresses, contact details, account identifiers and indirect identifiers such as dates and rare roles. Treat images, recordings, attachments and unsupported content as blocked until separately reviewed. Never put raw values in logs, prompts, traces or issue reports.
4. **Review before release.** Show the owner proposed fields, transformations, uncertainty and blocked rows. Let them exclude a case or cancel. A pattern match cannot certify anonymity. Require a separate review for each purpose and any disclosure to another party. Do not accept raw regulated health or financial records as demonstration data.
5. **Test the decision.** Separate the observation from the chosen action and eventual outcome. Reconstruct a consistent event order, handle corrections and keep related entities together across splits. Assess whether the observed action was appropriate. Avoid training on outcomes masquerading as decisions.
6. **Deliver only approved fields.** The current sandbox accepts `context,action` CSV or string fields in JSONL. Keep reviewer notes, provenance and a withdrawal index separately, with restricted access. A scrubbed file has a new fingerprint: verify the original privately, then make a new DMT offer for the reviewed derivative if sharing is authorized. Never recycle the original offer.
7. **Demonstrate reversibility.** Test cancellation, retention expiry, withdrawal and re-import. Document what cannot be undone in already distributed copies and trained models. No automatic publication or payment.

## Contribution checks

Provide a fabricated fixture, an expected sanitized result, one case that must be refused, and a test proving future information and private sentinel strings stay out of exports, agent output and failure messages. Use a fake provider on CI. Never send a live export, workspace name, screenshot containing personal information or account configuration in a PR.

Identify authors, reviewers, test contributors and sources separately using [CREDITS.md](../CREDITS.md).
