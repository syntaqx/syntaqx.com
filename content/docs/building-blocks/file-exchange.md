+++
title = "File & Batch Exchange"
nav_title = "File Exchange"
description = "Trading files with another company on a schedule: SFTP and AS2, control totals, acknowledgments, duplicates, missing files, full and change files, resends."
category = "Building Blocks"
part = "Files & Integrations"
order = 462
tags = ["architecture", "integrations", "files", "edi", "sftp", "batch"]
+++

Much of business still integrates by leaving a file where another company will find it. A retailer sends purchase orders at 6 a.m., a bank returns yesterday's payments overnight, an employer sends its insurer a weekly list of who joined and who left. The format may be fifty years old or a CSV someone designed last month. Either way there is no status code and no caller waiting. When a file is cut off halfway, sent twice or never sent, nothing fails. The data is just wrong, and somebody finds out from a customer.

My rule: **a file is a message with an identity, an expected arrival time and an answer.** Give it all three and nothing gets lost, doubled or silently wrong.

This page covers machine-to-machine files agreed between two companies. A person uploading a spreadsheet, with previews, column mapping and undo, is [Imports & Exports](/docs/building-blocks/imports-and-exports). Calling another company's API is [Third-Party Integrations](/docs/building-blocks/integrations). Proving that two sets of money records agree is [Reconciliation](/docs/money/reconciliation).

## When a File Beats an API

| | A scheduled file | An API |
| --- | --- | --- |
| **Fits** | Complete sets and daily batches: payroll, settlements, price lists, enrollment | Single changes, lookups, anything a person waits for |
| **Errors** | Found after the fact, often hours later | Returned to the caller at once |
| **Coupling** | Neither side needs the other to be up | Both must be up, or the caller retries |
| **Evidence** | The file is the record of what was said | You have to log requests to have one |
| **Partner effort** | Low: most systems can write and read files | Needs developers on both sides |

Take the file when the work is naturally a batch, when the partner's system can't do better, or when the industry already has a format and your partners all speak it. Don't use one when a wrong record must be fixed while somebody waits, or when the data is stale within the hour. Running a file every five minutes is usually an API trying to get out.

Design the inside of your system around the business change (an order, an enrollment, a payment), never around the file. The file is then one adapter among several, and a partner who later offers an API costs you a new adapter instead of a rewrite.

## Agree on the File First

Most file problems are unasked questions. Settle these in writing with each partner, and store the answers as versioned configuration rather than as constants in a parser ([Rules as Data](/docs/building-blocks/rules-as-data#effective-dates-and-versions)):

| Question | What to settle |
| --- | --- |
| **Layout** | Every field: name, type, length, required or not, allowed codes, and what blank means |
| **Text** | Encoding (UTF-8 unless they can't), delimiter, quoting, line endings, header row |
| **Values** | Date format, time zone, currency, decimal places, signs, leading zeros in identifiers |
| **Contents** | Everything or only changes; whether zero records still produces a file |
| **Identity** | A file number that never repeats, and a stable ID on every record |
| **Schedule** | Days, cutoff and time zone, whose holidays count, how late is late |
| **Errors** | Whether one bad record rejects the file, how errors come back, how corrections are sent |
| **Names and places** | File name pattern, folders, who deletes what and when |
| **People** | A monitored address and phone number on both sides, for operations and for format changes |
| **Change** | A version in the file, the notice required to change it, and how long both versions run |

"CSV" isn't an answer to the first two rows. RFC 4180 describes the common format but "does not specify an Internet standard of any kind" ([RFC 4180](https://www.rfc-editor.org/rfc/rfc4180)). Write down the dialect and exchange a sample file that exercises the awkward parts: a name with an accent, a comma inside a field, a negative amount, an ID starting with zero. Decode strictly and reject what doesn't decode ([UTF-8 Everywhere](/docs/fundamentals/text-and-unicode#utf-8-everywhere)).

If the partner publishes an implementation guide, that guide is the contract, whatever the underlying standard says.

## Transport

| Transport | What it gives you | What it leaves to you |
| --- | --- | --- |
| **SFTP** | Encrypted transfer, key login, support almost everywhere | Any receipt, completeness, host key checks |
| **AS2** | Signed and encrypted messages over HTTP, with a signed receipt | Certificates to exchange and renew, an endpoint that stays up |
| **Managed file transfer** | A product that runs the protocols, schedules, keys and logs | Patching or vendor trust, and everything about the contents |
| **Cloud bucket** | Objects that appear whole, events on arrival, fine-grained access | A partner on a compatible cloud or SDK |

My default is SFTP into object storage through a managed service, because nearly every partner can do it and nobody has to run a file server. Use a bucket directly when both sides are comfortable with one, and AS2 when a partner requires it or the signed receipt has real evidentiary value. Plain FTP and emailed attachments aren't options.

An AS2 receipt, the Message Disposition Notification (MDN), carries a cryptographic hash of the message. If it's signed, the sender holds evidence of exactly what was received ([RFC 4130](https://www.rfc-editor.org/rfc/rfc4130)). SFTP has nothing like it: a successful upload proves only that the server took the bytes, so the acknowledgment has to come back as another file.

Transfer products are attractive targets because every partner's data passes through them. CISA ties one criminal group to campaigns against Accellion's file transfer appliance in 2020 and 2021, GoAnywhere MFT in early 2023 and MOVEit Transfer from May 2023, where the attackers stole data from the underlying databases ([CISA AA23-158A](https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-158a)). Whatever you run, patch it first, and don't leave files sitting on it. Move each one to your own storage on arrival and delete the original on the agreed schedule.

### Keys and Host Verification

- **One credential per partner per environment.** Each partner sees only its own folders, so a stolen key exposes one relationship. Use keys, not passwords, and restrict source addresses where the partner has stable ones.
- **Verify the server you're sending to.** SSH identifies a server by its host key, and a client that skips the check is open to an active man in the middle ([RFC 4251](https://www.rfc-editor.org/rfc/rfc4251)). Get the fingerprint from the partner through a second channel, pin it, and fail the transfer when it changes. Turning verification off to clear an error sends the file to whoever answered.
- **Expect host keys to change.** GitHub had to replace its RSA host key after the private key was briefly exposed in a public repository, and clients that had stored the old one got a verification failure ([GitHub](https://blog.github.com/news-insights/company-news/we-updated-our-rsa-ssh-host-key/)). Ask partners for notice, allow two pinned keys during a change, and keep your own host key when you migrate servers. AWS warns that changing one by accident "can be disruptive" and that scripted connections would most likely fail ([AWS Transfer Family](https://docs.aws.amazon.com/transfer/latest/userguide/configuring-servers-change-host-key.html)).
- **Rotate with an overlap.** Register the new key, use it, confirm the old one is idle, remove it. Every key and certificate, yours and theirs, goes on a calendar with an owner, because an expired one stops the feed on a date you could have known ([Rotation Is a Routine](/docs/security/secrets-management#rotation-is-a-routine-not-an-event)). J.P. Morgan, for example, limits its file clients' keys to a validity of a year or less and replaces its own PGP key every two ([J.P. Morgan Host-to-Host](https://www.jpmorgan.com/payments/client-resource-center/h2h/recommended-best-practices)).

### Encrypting the File Itself

SFTP and TLS protect the trip. PGP protects the file wherever it rests, including on a transfer server neither of you fully trusts. Use it for bank files, health data, payroll and anything the partner requires.

Sign as well as encrypt. Anyone holding your public key can encrypt a file to you, so encryption says nothing about who sent it. OpenPGP supports both together: the signature is made first, then message and signature are encrypted ([RFC 9580](https://www.rfc-editor.org/rfc/rfc9580)). On receipt, a missing or invalid signature from a partner who agreed to sign rejects the file. Use separate keys for test and production, and keep old private keys for as long as you keep files encrypted to them ([Cryptography](/docs/security/cryptography#key-management)).

## Pick Up Only Complete Files

A poller that lists a folder will eventually open a file that's still being written. A truncated CSV often parses perfectly, with fewer rows. In order of preference:

1. **Write under a temporary name, then rename.** The sender uploads `orders-418.csv.part` and renames it when finished; the receiver ignores `.part`. Upload and rename within one folder, and never over an existing name. The SFTP draft that most software implements calls that an error ([draft-ietf-secsh-filexfer-02](https://datatracker.ietf.org/doc/html/draft-ietf-secsh-filexfer-02)), while OpenSSH offers a separate extension with POSIX rename semantics ([OpenSSH PROTOCOL](https://raw.githubusercontent.com/openssh/openssh-portable/master/PROTOCOL)), so servers differ.
2. **Use storage that publishes whole objects.** In S3, updates to a single key are atomic and a reader never gets partial data ([Amazon S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html)). An SFTP front end can still store whatever arrived before a dropped session: AWS Transfer Family treats partial uploads as their own event, with a separate workflow ([AWS Transfer Family](https://docs.aws.amazon.com/transfer/latest/userguide/transfer-workflows.html)).
3. **Send a marker file last,** such as `orders-418.csv.done` holding the size and SHA-256.
4. **Wait until the size stops changing.** This is a guess, and a stalled upload defeats it. Use it only when the partner can't do any of the others, and only for files with a trailer to check.

Whichever you use, the trailer check [below](#envelopes-and-control-totals) is what proves completeness.

Poll on a schedule even if storage sends you events. S3 notifications are delivered at least once and can take a minute or longer ([S3 Event Notifications](https://docs.aws.amazon.com/AmazonS3/latest/userguide/EventNotifications.html)), so the same file may be announced twice, and a misconfigured notification announces nothing. Let the event be the fast path and a periodic listing the safety net.

## Store First, Then Parse

Before anything reads the contents, copy the bytes exactly as received to storage nobody can overwrite, and record the name, size, SHA-256, partner and arrival time. Then parse from the stored copy.

- **A parser bug loses nothing.** Fix it and run the stored file again.
- **Disputes have evidence.** "You never sent it" and "you sent 412" are settled by the file, not by what your database says today.
- **Rows can be traced.** Every record keeps its file ID and line number.

If the file came encrypted, keep the encrypted original with its signature, and parse a decrypted copy in restricted storage. These files are often the most sensitive data in the building, so they need encryption, narrow access and a deletion date like any other record ([Data Retention](/docs/building-blocks/data-retention#retention-schedules-by-record-type)).

Treat the file as untrusted input even from a trusted partner. Names can contain path separators, a small archive can expand to fill a disk, and a field can hold anything. Generate your own storage key, cap the decompressed size, and check the rest as you would any upload ([Checking What Arrived](/docs/building-blocks/file-uploads#checking-what-arrived)).

## Envelopes and Control Totals

A file should say what it is, and let the receiver prove all of it arrived. If you're designing the format, give it a header and a trailer:

```text
HDR|ACME-INVOICES|v2|0000418|2026-12-17|P
DTL|INV-1041|125000|USD
DTL|INV-1042|48050|USD
DTL|INV-1043|-2500|USD
TRL|0000418|3|170550
```

- **The header** names the feed, layout version, file number, business date, and test or production.
- **The file number** (0000418) is the file's identity. The sender assigns it, it increases by one, and it's never reused. File names get edited and copied, so the identity belongs inside.
- **The record count** (3) catches truncation and dropped lines.
- **The control total** (170550, in cents: 125,000 + 48,050 − 2,500) catches damaged or misread amounts. With several currencies, send a total for each.
- **A hash total** sums a field with no business meaning, such as account numbers, to catch a changed identifier that counts and amounts would miss.

The standards do the same. X12 nests documents in groups and groups in an interchange, each level with its own control number and count. A Nacha ACH file ends with counts of batches and entries, debit and credit totals, and an entry hash, and its header carries an ID modifier for duplicate detection ([Nacha](https://achdevguide.nacha.org/ach-file-details)).

Check all of it before applying any record. A mismatch rejects the whole file: if the count is wrong, you don't know which records are missing. When a partner can't add a trailer, ask for a control file or an email with the count and total. If they can't do that either, compare each file with recent ones and hold the outliers.

## Layers of Acknowledgment

"Did you get our file?" is four questions, and a yes to one says nothing about the next. X12 has a message for nearly every layer, which makes it the best worked example even if you never send one:

| Layer | What it proves | In X12 |
| --- | --- | --- |
| **Received** | The bytes arrived, and the outer envelope was readable | The transport's receipt (an AS2 MDN); TA1 for the interchange envelope |
| **Parsed** | The structure and syntax are valid | 997, or 999 |
| **Accepted** | The receiving application accepts the contents | 824, or a business reply such as a purchase order acknowledgment |
| **Applied** | Records changed as intended | Nothing generic: a business reply, or a later comparison |

The names invite misreading:

- **TA1** covers only the interchange header and trailer. If those are valid, the receiver sends a positive TA1 "no matter the status of other content" ([Microsoft: TA1](https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-enterprise-integration-x12-ta1-acknowledgment)).
- **997 and 999** report on syntax. X12 describes the 997 as covering "syntactical analysis" and the 999 "syntactical and relational analysis" against an implementation guide; neither covers what the data means ([X12](https://x12.org/products/transaction-sets)). Their group status can be accepted, accepted with errors, partially accepted or rejected ([Microsoft: 997](https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-enterprise-integration-x12-997-acknowledgment)), so "a 997 came back" isn't yet good news.
- **824** reports the results of the application's own checks on the contents, with acceptance, rejection or partial acceptance ([X12](https://x12.org/products/transaction-sets)).

For a homegrown feed, one response file covers the last three layers: the original file number, accepted or rejected, counts and totals as you computed them, and a line per rejected record with its ID, field and reason.

Rules for either side:

- **Acknowledge only what's true.** Send "received" once the file is safely stored, and "applied" after the commit.
- **Every outbound file has an acknowledgment deadline.** Silence past it is an alert, not a success.
- **Match the numbers, not only the status.** Compare the count and total they report with what you sent.
- **Don't acknowledge acknowledgments,** or two systems will thank each other forever.

## Process Each File Once

Files arrive twice because someone reran a job, a transfer timed out after it had worked, or a folder was restored from backup. Protect both levels.

**The file.** Its identity is the partner, the feed and the file number, under a unique constraint. Compare the contents too, hashing the body without its header and trailer, because the two disagree in useful ways:

| File number | Contents | What happened | What to do |
| --- | --- | --- | --- |
| New | New | A normal file | Process it |
| Seen | Same | Delivered twice | Skip it and repeat the original acknowledgment |
| Seen | Different | A reused number, or a correction under the old one | Quarantine it and ask |
| New | Same | Probably a rerun that took a new number | Hold it and ask, unless it has no records |

Don't assume file numbers last forever. X12 interchange numbers stop at 999,999,999, and Microsoft's X12 receiver checks for duplicates over a configurable number of days ([Microsoft: X12 settings](https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-enterprise-integration-x12-message-settings)). Agree on the window if a partner's numbers wrap.

**The record.** A legitimate new file can repeat old records, so each record needs its own protection:

- **Events** (a payment, a shipment) happen once. Key them on the partner's ID for the event and apply each at most once. If the partner has no ID, get one added: a hash of the fields can't tell a duplicate from two real $50.00 payments on the same day.
- **State** (a price, an address, an enrollment) is safe to apply twice but not out of order. Keep the file number that last set each record, and ignore anything older.

Apply records in chunks, saving progress in the same transaction, so a crash resumes where it stopped ([Background Jobs](/docs/architecture/background-jobs#job-design)). The principle is the one for any retried write ([Idempotency](/docs/requests/idempotency#idempotency-beyond-the-api)).

## Late, Missing, Empty and Out of Order

**A missing file is an event you have to create.** Nothing in your system runs when a file doesn't come, so error monitoring stays green. For every inbound feed, create a row for each expected file in advance, from the schedule, the partner's time zone and the agreed holiday calendar ([Business Dates, Business Days and Holidays](/docs/fundamentals/time#business-dates-business-days-and-holidays)). An arriving file fills its row. A job alerts on rows still empty after their deadline, and the alert says who to call and what will be wrong downstream until it's resolved.

- **Late.** Decide per feed what happens at the deadline: wait, go on with yesterday's data and say so, or stop the process that depends on it. Process a late file under its business date, not its arrival date. If that day has already closed, route it through corrections.
- **Empty.** A file with a valid envelope and zero records is good news: the partner ran and had nothing to send. Ask for one on quiet days, so silence always means trouble. A zero-byte file is a failure. Check that your tooling even notices it: AWS Transfer Family doesn't start workflows for files of size 0 ([AWS Transfer Family](https://docs.aws.amazon.com/transfer/latest/userguide/transfer-workflows.html)).
- **Out of order.** Process change files strictly by file number. If 419 arrives and 418 hasn't, hold 419 and alert on the gap. Full files are simpler: the newest wins, and an older one arriving late is stored but not applied.
- **Suspicious.** Compare each file's count and total with the same weekday in recent weeks. A file half its normal size can be perfectly valid and still be wrong, so hold it for a person.

## Reject the File or the Record

Some failures must reject the whole file: it won't decrypt or verify, it's from the wrong environment, the layout version is unknown, the totals don't match. Nothing in it can be trusted.

For a bad record inside a sound file, the choice is the partner's as much as yours:

- **Reject the record, apply the rest,** when records stand alone: contacts, shipments, individual enrollments. One bad postcode shouldn't hold back 4,000 good rows.
- **Reject everything** when records depend on each other or must balance: journal entries, an invoice with its lines, a payment file tied to one bank deposit.

My default is per-record rejection with a threshold. Past a few percent of failures, stop and reject the file, because the likely cause is a shifted column or an unannounced format change, and the records that passed are suspect too.

A rejected record is a work item with an owner, the original line and a reason somebody can act on. It stays open until a correction arrives or someone closes it deliberately. Send rejections back in a file the partner can process, because a rejection that lives only in your logs is a lost record.

## Full Files and Change Files

| | Full file | Change file |
| --- | --- | --- |
| **Holds** | Every current record | Adds, changes and deletes since the last file |
| **A lost file** | Fixed by the next one | Leaves the copies different until somebody notices |
| **Size** | Grows with the data | Grows with activity |
| **Deletes** | Inferred from absence | Stated explicitly |
| **Main danger** | A short file deletes real records | Drift |

My default is change files daily plus a full file weekly or monthly to compare against. If the whole set is small, send the full file every time and skip the machinery. The X12 enrollment standard makes the same recommendation: change transactions for regular maintenance, with periodic audit files to verify synchronization ([834 implementation guide](https://utsystem.edu/sites/default/files/offices/employee-benefits/docs/X095A1.pdf)).

**Inferred deletes are the most dangerous operation in file exchange.** If absence from a full file means "end this record", a partner's broken filter ends thousands of them, and every check on the file passes. So:

- **Never hard-delete from absence.** Mark the record ended, with the file that ended it, so one operation can undo it.
- **Set a limit.** Before applying, count what the file would end. Above a threshold (I start at 2% of active records, or a handful for small sets), hold the file for approval.
- **Scope the absence.** A file covering one region or plan can only end records in that region or plan.
- **Use a verification file to compare, not to replace.** List the differences, find out why each exists, and correct them on purpose.

When you send change files, compute changes against what the partner last accepted, not against yesterday's database. A change they rejected is still a difference, and it has to go again.

## Corrections, Resends and Replays

Three different operations get called "send it again". Keep them apart in the interface and in the language you use with partners:

- **A resend** is the same file again because it was lost in transit: same bytes, same file number. The receiver can safely skip it if it already has it. If you don't know whether a transfer succeeded, ask before sending. J.P. Morgan tells its clients not to resubmit a file without consulting support ([J.P. Morgan Host-to-Host](https://www.jpmorgan.com/payments/client-resource-center/h2h/recommended-best-practices)).
- **A correction** is new information: a new file number and records that say what they replace or reverse. Never edit a file that's been sent and send it again under its old number.
- **A replay** is the receiver running a stored file again, usually after fixing a bug. Record-level idempotency makes it safe, with one catch: events already applied are skipped, so a replay fills in what was missed but doesn't repair what was applied wrongly. That takes correcting entries ([Amend, Don't Overwrite](/docs/building-blocks/audit-trails#amend-don-t-overwrite)).

Suppress side effects on a replay. Customers shouldn't be emailed again because you fixed a parser.

If a whole bad file was applied, the file ID on every record tells you what it touched. Build "show me everything file 418 changed" before you need it.

## Sending Files

Building a file and sending it are separate steps, with a stored file between them.

1. **Select** the records as of a fixed cutoff, and record which ones went into this file. A unique constraint keeps an event from entering two live files; if the file is rejected, its records are released for the next one.
2. **Build** the file deterministically: fixed sort order, formatting, line endings and encoding, with the creation time taken from the file's row instead of the clock. The same inputs then give the same bytes, which makes files easy to test and compare.
3. **Validate** it with the partner's rules and a parser independent of the writer, and check the totals against the source records.
4. **Store** the bytes and their hash with a file number allocated in the same transaction.
5. **Send** the stored bytes. Every retry sends those bytes under that number and name; it never rebuilds.
6. **Wait** for the acknowledgment. A file is done when the partner accepts it, not when the upload finishes.

Make file names unique and sortable (feed, business date, file number) and keep customer names and account numbers out of them, since names end up in logs and emails. Reusing a name can destroy a file: J.P. Morgan warns that it causes overwrites.

Run one sender per feed. Two copies of the scheduler, or an old system left running beside its replacement, will both send the 6 a.m. file.

## Testing and Going Live

Treat every partner as a small release:

1. **Exchange samples** before writing the mapping, real in shape and fake in content.
2. **Connect** in a test environment with its own credentials, folders and test flag. Production rejects files marked test, and the reverse.
3. **Certify the cases,** not only the happy path: a correction, a rejected record, a duplicate, an empty file, a missing trailer, the largest expected volume, a daylight saving change. Include the acknowledgments in both directions.
4. **Run in parallel.** If a file or process already exists, produce both and compare them record by record for at least one full cycle, with only one side acting ([Big Bang, Phased or Parallel](/docs/architecture/replacing-systems#big-bang-phased-or-parallel)).
5. **Go live watched.** Have a person read the first files and acknowledgments, and agree on how to stop.

When replacing an existing sender, keep its identifiers and continue its file numbers. Restarting at 1 looks like a run of duplicates to the partner.

Keep every file that ever broke you, scrubbed, as a test fixture. Most format changes arrive unannounced, so validate the layout of every file instead of trusting that certification still holds.

## Monitoring and Support

Watch the business outcome, not only the transfer:

- **Expected files** not received, and outbound files not sent by their cutoff.
- **Acknowledgments** overdue, rejected or partly accepted.
- **Held files and rejected records,** by age and owner.
- **Volume and total** against the feed's normal range.
- **Time from arrival to applied,** which catches a file that landed and never got processed.
- **Keys and certificates** close to expiry.

Give support a screen per partner: each expected file, its state, counts, totals, acknowledgments and rejected records, with a search that finds a business ID in any file. The usual question is "did you get order 10472?", and answering it shouldn't take an engineer with server access. Give the same screen resend, replay and release buttons, with permissions and an [audit trail](/docs/building-blocks/audit-trails). Alerts need an owner and a runbook with the partner's contact details ([On-Call](/docs/operations/on-call)).

## A Small Data Model

Six tables cover both directions. Business records live in their own tables and point back here.

```sql
CREATE TABLE file_feeds (                  -- one agreed file, one partner, one direction
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  partner_id     UUID NOT NULL REFERENCES partners (id),
  name           TEXT NOT NULL,            -- 'invoices', 'enrollment'
  direction      TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  environment    TEXT NOT NULL CHECK (environment IN ('test', 'production')),
  layout_version TEXT NOT NULL,
  contents       TEXT NOT NULL CHECK (contents IN ('full', 'changes', 'events')),
  on_bad_record  TEXT NOT NULL CHECK (on_bad_record IN ('reject_record', 'reject_file')),
  time_zone      TEXT NOT NULL,            -- IANA name the schedule is written in
  ack_due        INTERVAL,                 -- NULL when no acknowledgment is agreed
  max_ended_pct  NUMERIC(5, 2) NOT NULL DEFAULT 2,  -- hold a full file that ends more
  next_number    BIGINT NOT NULL DEFAULT 1,         -- outbound file numbers
  UNIQUE (partner_id, name, direction, environment)
);

CREATE TABLE exchanged_files (             -- every file, including the bad ones
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  feed_id        UUID NOT NULL REFERENCES file_feeds (id),
  file_name      TEXT NOT NULL,            -- as received or sent
  storage_ref    TEXT NOT NULL,            -- the untouched bytes
  sha256         BYTEA NOT NULL,
  body_sha256    BYTEA,                    -- without header and trailer
  file_number    BIGINT,                   -- NULL until the header is read
  business_on    DATE,
  record_count   INTEGER,                  -- as computed, after matching the trailer
  control_total  BIGINT,                   -- minor units
  replaces_id    UUID REFERENCES exchanged_files (id),  -- for a correction
  state          TEXT NOT NULL CHECK (state IN ('received', 'duplicate', 'held', 'rejected',
                   'parsed', 'applied', 'built', 'sent', 'accepted')),
  state_reason   TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One live file per number. Duplicates and rejects keep their rows as evidence.
CREATE UNIQUE INDEX exchanged_files_number_key ON exchanged_files (feed_id, file_number)
  WHERE state NOT IN ('duplicate', 'held', 'rejected');

CREATE TABLE expected_files (              -- created ahead of time from the schedule
  feed_id        UUID NOT NULL REFERENCES file_feeds (id),
  business_on    DATE NOT NULL,
  due_at         TIMESTAMPTZ NOT NULL,
  file_id        UUID REFERENCES exchanged_files (id),
  waived_reason  TEXT,                     -- the partner told you there won't be one
  PRIMARY KEY (feed_id, business_on)
);

CREATE TABLE file_records (
  file_id        UUID NOT NULL REFERENCES exchanged_files (id),
  line_number    INTEGER NOT NULL,
  feed_id        UUID NOT NULL REFERENCES file_feeds (id),
  record_key     TEXT NOT NULL,            -- the partner's ID for the thing
  event_id       TEXT,                     -- set when the record is a one-time event
  state          TEXT NOT NULL CHECK (state IN ('parsed', 'applied', 'skipped', 'rejected',
                   'included')),           -- 'included' in an outbound file
  error_code     TEXT,
  PRIMARY KEY (file_id, line_number)
);

-- An event is applied once, or sits in one live outbound file, whatever file repeats it.
CREATE UNIQUE INDEX file_records_event_key ON file_records (feed_id, event_id)
  WHERE state IN ('applied', 'included');

CREATE TABLE feed_members (                -- the latest state per record, for non-event feeds
  feed_id        UUID NOT NULL REFERENCES file_feeds (id),
  record_key     TEXT NOT NULL,
  file_number    BIGINT NOT NULL,          -- the file that last set it
  ended_by       UUID REFERENCES exchanged_files (id),
  PRIMARY KEY (feed_id, record_key)
);

CREATE TABLE file_acks (                   -- one row per layer, written when it's expected
  file_id        UUID NOT NULL REFERENCES exchanged_files (id),
  layer          TEXT NOT NULL CHECK (layer IN ('received', 'parsed', 'accepted', 'applied')),
  due_at         TIMESTAMPTZ,
  result         TEXT CHECK (result IN ('accepted', 'partial', 'rejected')),
  answered_at    TIMESTAMPTZ,
  ack_file_id    UUID REFERENCES exchanged_files (id),  -- the file that carried it
  PRIMARY KEY (file_id, layer),
  CHECK ((result IS NULL) = (answered_at IS NULL))
);
```

The alert for files that never came is a query over rows that already exist:

```sql
SELECT f.name, f.partner_id, e.business_on, e.due_at
FROM expected_files e
JOIN file_feeds f ON f.id = e.feed_id
WHERE f.environment = 'production'
  AND e.file_id IS NULL
  AND e.waived_reason IS NULL
  AND e.due_at < now()
ORDER BY e.due_at;
```

State records apply only if the file isn't older than the one that last set them. No row back means the record is stale, so mark it `skipped`:

```sql
INSERT INTO feed_members (feed_id, record_key, file_number)
VALUES ($1, $2, $3)
ON CONFLICT (feed_id, record_key) DO UPDATE
  SET file_number = EXCLUDED.file_number, ended_by = NULL
  WHERE feed_members.file_number <= EXCLUDED.file_number
RETURNING record_key;
```

Before applying a full file, count what it would end, and hold it above the feed's limit:

```sql
SELECT count(*) AS active,
       count(*) FILTER (WHERE r.file_id IS NULL) AS would_end
FROM feed_members m
LEFT JOIN LATERAL (
  SELECT fr.file_id
  FROM file_records fr
  WHERE fr.file_id = $2 AND fr.record_key = m.record_key
  LIMIT 1
) r ON true
WHERE m.feed_id = $1
  AND m.ended_by IS NULL;
```

Count records the file rejected as present, as this query does. A record that failed validation isn't a record the partner removed.

## Checklist

- The layout, encoding, schedule, cutoff, error policy, contacts and version are written down per partner and stored as configuration.
- Each partner has its own credentials and folders, host keys are pinned, and every key and certificate has an expiry date somebody watches.
- Sensitive files are encrypted and signed, and an invalid signature rejects the file.
- Files are picked up only when complete, then stored unchanged with a hash before parsing.
- File numbers, record counts and control totals are verified before any record is applied.
- Received, parsed, accepted and applied are tracked separately, and a late acknowledgment raises an alert.
- A repeated file is skipped, a reused number is quarantined, and each event is applied once.
- Expected files exist as rows ahead of time, and a missing one alerts with a contact and a consequence.
- Change files are applied in order, and a gap stops the feed.
- Records missing from a full file are ended, never deleted, and a large drop waits for approval.
- Rejected records go back to the partner and stay open until resolved.
- Outbound files are built once, stored, and resent byte for byte; corrections get a new number.
- New partners pass error cases as well as the happy path, and run in parallel before they go live.
- Support can find any business ID in any file without an engineer.

## References

**Specifications**

- [RFC 4130: AS2](https://www.rfc-editor.org/rfc/rfc4130), signed and encrypted exchange over HTTP, MDN receipts and the message hash they carry
- [RFC 4251: SSH Protocol Architecture](https://www.rfc-editor.org/rfc/rfc4251), host keys and the risk of not checking them
- [draft-ietf-secsh-filexfer-02: SSH File Transfer Protocol](https://datatracker.ietf.org/doc/html/draft-ietf-secsh-filexfer-02), an expired draft, never an RFC; renaming onto an existing file is an error
- [RFC 9580: OpenPGP](https://www.rfc-editor.org/rfc/rfc9580), signing then encrypting a message; replaces RFC 4880
- [RFC 4180: CSV](https://www.rfc-editor.org/rfc/rfc4180), the common format, and its own statement that it isn't a standard
- [X12: Transaction sets](https://x12.org/products/transaction-sets), the scope of the 824, 997 and 999
- [ASC X12N 834 implementation guide, draft addenda (PDF)](https://utsystem.edu/sites/default/files/offices/employee-benefits/docs/X095A1.pdf), change transactions for regular maintenance, audit files to verify, full replacement not recommended
- [Nacha: ACH file details](https://achdevguide.nacha.org/ach-file-details), file ID modifier, counts, totals and entry hash

**Reference**

- [OpenSSH: PROTOCOL](https://raw.githubusercontent.com/openssh/openssh-portable/master/PROTOCOL), the POSIX rename extension
- [Amazon S3: Data consistency model](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html), atomic single-key updates
- [Amazon S3: Event Notifications](https://docs.aws.amazon.com/AmazonS3/latest/userguide/EventNotifications.html), at-least-once delivery and typical delay
- [AWS Transfer Family: Host keys](https://docs.aws.amazon.com/transfer/latest/userguide/configuring-servers-change-host-key.html), what a changed host key does to clients
- [AWS Transfer Family: Managed workflows](https://docs.aws.amazon.com/transfer/latest/userguide/transfer-workflows.html), partial uploads, and no workflow for empty files
- [Microsoft: X12 TA1 acknowledgments](https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-enterprise-integration-x12-ta1-acknowledgment), envelope-only status and error codes
- [Microsoft: X12 997 acknowledgments](https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-enterprise-integration-x12-997-acknowledgment), group and transaction status codes
- [Microsoft: X12 message settings](https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-enterprise-integration-x12-message-settings), control number ranges and the duplicate check window

**In practice**

- [J.P. Morgan: Host-to-Host recommended best practices](https://www.jpmorgan.com/payments/client-resource-center/h2h/recommended-best-practices), unique names, resubmission and key lifetimes
- [CISA: AA23-158A, CL0P and MOVEit Transfer](https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-158a), attacks on file transfer products
- [GitHub: We updated our RSA SSH host key](https://blog.github.com/news-insights/company-news/we-updated-our-rsa-ssh-host-key/), a host key replaced after exposure
