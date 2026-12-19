+++
title = "Data Retention & Deletion"
description = "How long data is kept and how it is removed: soft vs hard delete, retention windows, GDPR erasure next to append-only financial records, and backups."
category = "Building Blocks"
part = "Records & Rules"
order = 452
tags = ["architecture", "privacy", "gdpr", "database"]
aliases = ["architecture/data-retention", "data-retention"]
+++

Data you don't keep can't leak, can't be subpoenaed, and doesn't need migrating. Most systems keep everything forever because nobody decided otherwise, and years later a breach exposes records nobody had needed since 2019. So every kind of data gets a deliberate retention period, and deletion is a designed feature, not a hand-run `DELETE`. This page covers the mechanics; [GDPR & Privacy](/docs/compliance/gdpr) covers the legal duties.

## Soft vs Hard Delete

| | Soft delete | Hard delete |
| --- | ----------- | ----------- |
| How | Set `deleted_at` | Remove the row |
| Recoverable | Yes, until purged | Only from backups |
| Use for | User-facing "delete" with undo, anything other records reference | Data past retention, erasure requests |

- **Soft delete is a timestamp, not a boolean.** `deleted_at` (see [Database Naming Conventions](/docs/database/naming-conventions)) records when, which the purge job needs. A boolean `is_deleted` doesn't.
- **Soft-deleted rows disappear from the API.** `GET` returns `404`, lists leave them out, and a partial index (`WHERE deleted_at IS NULL`) keeps live queries fast. Any query that forgets the filter shows deleted data, one more reason to keep the window short.
- **Soft delete is not deletion.** For privacy purposes the data still exists, and calling a flagged row "deleted" ends up in a regulator's report. Follow every soft delete with a scheduled hard delete or anonymization.

## Retention Windows

Every table and log stream has a documented retention period and an automated job that enforces it. A policy with no job is a wish.

| Data | Example retention | Why |
| ---- | ----------------- | --- |
| Request logs | 30 days | Debugging and abuse investigation rarely need older logs |
| Idempotency keys | 24 hours | The retry window in [Idempotency](/docs/requests/idempotency) |
| Webhook events | 30 days | Replay for [Webhooks](/docs/api-design/webhooks) consumers |
| Soft-deleted user content | 30 days | An undo window, then gone |
| Financial records | Per legal requirement, often years | Tax, audit and anti-money-laundering rules |

Security logs (identity, control plane, data access) aren't request logs: they follow the longer default in [Security Logging & Detection](/docs/security/detection#retention-longer-than-dwell-time), a year searchable and 18 months in a locked archive. Legal and compliance set the exact numbers by jurisdiction. The engineering rule: nothing is "forever by default", and every period is short enough to explain to a customer why you still have their data.

## Retention Schedules by Record Type

Business records and [audit trails](/docs/building-blocks/audit-trails) are the hard case: kept for years, under rules that differ by kind of record. Retention there is a schedule keyed by **record type**, not one number per table, and one table can hold several types.

- **Each type has a minimum, a rule and a trigger.** Clocks start at different events, rarely at row creation. In the US, FLSA payroll records are kept [at least 3 years from the last date of entry](https://www.law.cornell.edu/cfr/text/29/516.5); the IRS says to keep employment tax records [at least 4 years after the tax is due or paid, whichever is later](https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records); Regulation Z requires a lender to keep evidence of compliance [for 2 years after the date disclosures are required to be made or action is required to be taken](https://www.law.cornell.edu/cfr/text/12/1026.25). Store the trigger date on the record (`closed_on`, `last_activity_on`), not just `created_at`, so the purge job can compute expiry.
- **The longest applicable rule wins.** A refund is a payment record, a tax record and possibly dispute evidence; it's kept until the last of those expires. Model a list of applicable rules per record with expiry as the maximum, so adding a jurisdiction can only lengthen retention.
- **Schedules are data, not code.** Legal owns and changes the numbers; each change is versioned and audited, and the purge job reads the current schedule.
- **Longer than the minimum is a choice.** Many businesses keep core records past every regulatory minimum to cover limitation periods for contract and consumer claims. That's counsel's call, so make it configurable per type.

**Legal holds** override every schedule. Once litigation is reasonably anticipated, the duty to preserve applies. Under [Federal Rule of Civil Procedure 37(e)](https://www.law.cornell.edu/rules/frcp/rule_37), if electronically stored information is lost because a party failed to take reasonable steps to preserve it, a court can order measures to cure the prejudice. If it finds intent to deprive the other party of the information, it can presume the information was unfavorable, instruct the jury that it may or must presume so, or dismiss the case or enter a default judgment. A hold is its own record (matter, scope by person, account, date range and record type, who placed it, when) that the purge job checks before every delete, in the database, the archive and the backups. Placing and releasing a hold are audit entries. [Audit Trails](/docs/building-blocks/audit-trails#producing-records) covers exporting what a hold preserves.

## Erasure Requests

Under [GDPR Article 17](https://gdpr-info.eu/art-17-gdpr/), a person can ask for their personal data to be erased, and you have [one month](https://gdpr-info.eu/art-12-gdpr/) to respond. That's tight when the data is spread across twelve services, three vendors and a warehouse.

- **One erasure pipeline,** not a checklist. A request fans out as an [event](/docs/architecture/events), every service holding personal data handles it and reports back, and the request completes only when all have. A checklist drifts.
- **Know where personal data lives.** Every field has a [classification](/docs/security/sensitive-data), so finding personal data is a query, not archaeology.
- **Erase from derived stores too:** search indexes, caches, [analytics warehouses](/docs/data/data-governance#retention-and-deletion-through-the-warehouse), [compacted topics](/docs/data/streaming#the-log) (a tombstone for the key), third-party processors. Erasure usually fails here, because nobody thinks of a search index as a copy. Embeddings count too: text can be recovered from them ([Retrieval & Embeddings](/docs/building-blocks/retrieval-and-embeddings)).
- **Keep proof.** Record that the request was received and completed, without keeping the erased data.

## Erasure vs Append-Only Records

Financial records are [append-only](/docs/money/payment-states) and usually legally required for years, which looks like a direct conflict with erasure. GDPR anticipates it: Article 17(3)(b) exempts data needed to comply with a legal obligation, and 17(3)(e) data needed for legal claims. The answer is to separate identity from the record:

- **Keep personal data out of ledger rows.** A ledger entry references `customer_id`, never a name or email, so the rows you can't delete hold nothing personal.
- **Pseudonymize on erasure.** Scrub the customer record (name, email and address removed or replaced) and keep the ID, so the ledger still balances and the books reconcile.
- **Crypto-shredding** for personal data stored alongside retained records: encrypt each person's sensitive fields with a per-person key, and delete the key on erasure. The remaining ciphertext, in the database and every copy, is unreadable ([Encryption at Rest](/docs/security/encryption-at-rest#crypto-shredding) covers key scope and destruction).
- **Legal holds override erasure too.** Data under a hold isn't purged or erased until the hold is released. A purge job that ignores holds can destroy evidence, which is its own legal problem.

## Backups

Backups are where deleted data hides.

- **Backups have retention too,** short enough that erased data ages out in a known time (35 days, for example), so "is my data really gone?" has a date.
- **The security archive is the exception, and it's bounded.** Recovering from an attacker needs history older than the intrusion, kept in a locked vault nobody can edit ([Disaster Recovery](/docs/operations/disaster-recovery#backups-against-an-attacker)), so erased records stay in it until it expires. My default: monthly copies kept a year, restored only for recovery and never read for anything else, with that period stated in the privacy notice. That matches the UK ICO's guidance: backup data has to be put "beyond use" until it is replaced "in line with an established schedule," and people told what will happen to it ([ICO: Right to erasure](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-erasure/)).
- **Don't resurrect deleted data.** After a restore, replay the erasure log, or every restore undoes a month of erasure requests. Keep that log (IDs and dates, not the erased data) outside the backups, for at least as long as the oldest backup.
- **Crypto-shredding covers encrypted backups without touching them,** once every copy of the key is destroyed, including any in an HSM backup or escrow. Plaintext copies (exports, logs, search indexes) still need ordinary deletion ([Encryption at Rest](/docs/security/encryption-at-rest#crypto-shredding)).
- **Test restores.** A backup never restored is a hope ([Disaster Recovery](/docs/operations/disaster-recovery)).

## References

**Specifications**

- [GDPR Article 17: Right to Erasure](https://gdpr-info.eu/art-17-gdpr/), erasure "without undue delay" and its exceptions
- [GDPR Article 12: Transparent Information](https://gdpr-info.eu/art-12-gdpr/), the one-month response deadline
- [GDPR Article 5: Principles](https://gdpr-info.eu/art-5-gdpr/), storage limitation and data minimization
- [GDPR Article 4: Definitions](https://gdpr-info.eu/art-4-gdpr/), what counts as personal data and pseudonymization
- [29 CFR 516.5](https://www.law.cornell.edu/cfr/text/29/516.5), three-year retention of FLSA payroll records from the last date of entry
- [12 CFR 1026.25](https://www.law.cornell.edu/cfr/text/12/1026.25), Regulation Z's two-year retention of compliance evidence
- [Federal Rule of Civil Procedure 37](https://www.law.cornell.edu/rules/frcp/rule_37), consequences of failing to preserve electronically stored information

**Reference**

- [IRS: How long should I keep records?](https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records), retention periods for tax and employment tax records
- [ICO: Right to erasure](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-erasure/), putting backup data "beyond use" until it is overwritten on an established schedule
