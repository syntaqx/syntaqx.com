+++
title = "Time & Date Formats"
description = "RFC 3339 instants in UTC, local wall-clock times with IANA zones for future events, ISO 8601 durations, and iCalendar rules for anything recurring."
category = "Common Data Types"
order = 1003
tags = ["time", "rfc3339", "iso8601", "standards"]
aliases = ["time", "fundamentals/time"]
+++

Most time bugs come from treating different kinds of time as one. "When did this payment happen?", "when should this meeting start?", "how long is the trial?" and "every other Tuesday" each need their own representation. Get the kind right and the format follows.

## Instants: RFC 3339, in UTC

An instant is a single point on the global timeline: when a payment was captured, when a row was written. Write it in [RFC 3339](https://datatracker.ietf.org/doc/html/rfc3339), always with an offset, and send it in UTC.

```
2026-03-14T14:23:45Z
2026-03-14T14:23:45.123Z
```

- **Not Unix timestamps.** `1773498225` is unreadable in a log, and nothing says whether it's seconds or milliseconds. Guess wrong and a date lands in 1970, or around the year 58,000.
- **Not local time without an offset.** `2026-03-14 14:23:45` is a different instant in every time zone.
- **Always UTC in responses.** Other offsets are valid RFC 3339, but when every instant uses `Z`, clients can sort them as strings and logs from different services line up.

Store instants as `TIMESTAMPTZ` in Postgres (UTC internally) and convert to local time only for display.

## Future Wall-Clock Times: Local Time Plus a Zone

"UTC everywhere" is right for instants and wrong for one case: a future event defined by a local clock. A meeting at 9:00 in Denver next July is not a fixed UTC instant today. If Colorado changes its daylight saving rules first (governments do, sometimes with weeks of notice), the meeting is still at 9:00 local, and a stored UTC value is an hour off.

So store what the user meant: the local time and the [IANA time zone](https://www.iana.org/time-zones), not an offset. An offset like `-06:00` isn't a time zone; it's the zone's offset at one moment, and it changes twice a year.

```json
{
  "starts_at_local": "2027-07-14T09:00:00",
  "time_zone": "America/Denver"
}
```

Compute the UTC instant when you need it (to schedule a job, to show it in another zone) using current zone rules. [RFC 9557](https://datatracker.ietf.org/doc/html/rfc9557) extends RFC 3339 with a bracketed zone suffix (`2027-07-14T09:00:00-06:00[America/Denver]`) for systems that want both in one string, and JavaScript's `Temporal` API speaks it natively.

Near-term bookings (a delivery window tomorrow, a service visit next week) work the same: local time and zone are the source of truth, and any stored instant for sorting and queries gets recomputed whenever the time zone database updates.

## Dates Without Times

A birthday, a due date or a settlement date is a calendar day, not an instant: `YYYY-MM-DD`, with no time and no zone.

```json
{ "due_on": "2026-04-01" }
```

Encoding a date as midnight UTC (`2026-04-01T00:00:00Z`) is the classic bug: a client west of Greenwich renders it as March 31.

## Business Dates, Business Days and Holidays

**The zone belongs to the place, not the company.** A store, a branch, a property, a game region and a bank each have their own IANA zone, stored on that record. A company in Phoenix and New York has two zones; a traveling user has a third that matters only for display.

**The business date is assigned once.** A sale at 23:30 in Chicago is 05:30 UTC the next day (04:30 in summer). Which day's report it belongs to is a business rule: the date in the location's zone, sometimes with a cutoff ("orders after 22:00 count tomorrow"). Compute it on write, store it as `business_on` next to the instant, and have every report, payout and pipeline read that column instead of re-deriving it.

**Business days come from a calendar, and the calendar depends on the rule.** "Three business days" is not one function. The FTC's Cooling-Off Rule counts "any calendar day except Sunday or any federal holiday" ([16 CFR 429.0](https://www.law.cornell.edu/cfr/text/16/429.0)), so Saturday counts. Regulation E defines a business day as a day the institution's offices are open "for carrying on substantially all business functions" ([12 CFR 1005.2(d)](https://www.consumerfinance.gov/rules-policy/regulations/1005/2/)), so it varies by bank. ACH batches carry an effective entry date, "the banking day the Originator intends a batch of entries to be settled" ([Nacha: ACH file details](https://achdevguide.nacha.org/ach-file-details)). Keep named calendars (`us_federal_reserve`, `us_ftc_cooling_off`, a state's own, a tenant's working days) as owned data, loaded years ahead, not as a weekday check in code.

**Observance is part of the calendar.** Calendars disagree about which weekday is off when a holiday falls on a weekend. For Saturday holidays, Federal Reserve Banks "will be open the preceding Friday"; for Sunday holidays, "all Federal Reserve offices will be closed the following Monday" ([Federal Reserve: holidays](https://www.federalreserve.gov/aboutthefed/k8.htm)). A calendar that closes every Friday before a Saturday holiday is wrong for settlement.

**Deadlines are stored values, with their inputs.** A cancellation deadline, a Regulation E investigation due date (within "10 business days of receiving a notice of error," [12 CFR 1005.11](https://www.consumerfinance.gov/rules-policy/regulations/1005/11/)) or an ACH settlement date is computed once, at the event that starts the clock, and stored with the start instant, the zone, the rule and the calendar version:

```json
{
  "signed_at": "2026-11-20T22:15:00Z",
  "time_zone": "America/Chicago",
  "cancellation_rule": "us_ftc_cooling_off",
  "calendar_version": "2026-10-01",
  "cancellation_deadline_at": "2026-11-25T05:59:59Z"
}
```

Recomputed on read, the deadline a customer was shown can silently change when someone corrects a holiday table. With the inputs stored, a disputed deadline can be explained, and a calendar fix can find exactly the deadlines it affects.

## Durations: ISO 8601

For human, calendar-based periods (a 14-day trial, a 1-month billing period), use the [ISO 8601 duration format](https://en.wikipedia.org/wiki/ISO_8601#Durations):

```
P14D        14 days
P1M         1 month
PT2H30M     2 hours 30 minutes
```

`P` starts the duration and `T` separates date from time. Calendar units have no fixed length: `P1M` added to January 31 lands at the end of February, and `P1D` across a daylight saving change is 23 or 25 hours. That's what "a month" means to a customer.

For machine durations where exact length matters (a timeout, a TTL, `Retry-After`), use integer seconds or milliseconds in a field named for the unit: `timeout_ms`, `ttl_seconds`.

## Recurrence: iCalendar

Recurrence is the hardest time problem, and [RFC 5545](https://datatracker.ietf.org/doc/html/rfc5545) already solved it. A home-grown JSON schema for "every other Monday except holidays" rediscovers the iCalendar authors' edge cases one bug report at a time.

```
DTSTART;TZID=America/Denver:20260302T090000
RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE,FR
EXDATE;TZID=America/Denver:20260316T090000
RDATE;TZID=America/Denver:20260321T090000
```

- **`DTSTART`** anchors the series: the first occurrence, its time of day, and its zone. Give it a `TZID`, not `Z`; a weekly 9:00 meeting anchored in UTC drifts to 8:00 or 10:00 local at every daylight saving change.
- **`RRULE`** is the pattern: every two weeks, on Monday, Wednesday and Friday.
- **`EXDATE`** removes occurrences (a holiday) without changing the rule.
- **`RDATE`** adds one-off occurrences outside the pattern.

The set is `RRULE` plus `RDATE`, minus `EXDATE`. Expand it with a library (`dateutil.rrule` in Python, `rrule` in JavaScript, `rrule-go` in Go): daylight saving and month ends are where hand-written expansion fails.

## In Practice

```json
{
  "created_at": "2026-03-14T14:23:45Z",
  "due_on": "2026-04-01",
  "trial_duration": "P14D",
  "timeout_ms": 30000,
  "schedule": {
    "rrule": "FREQ=MONTHLY;BYMONTHDAY=1",
    "dtstart_local": "2026-04-01T09:00:00",
    "time_zone": "America/Denver"
  }
}
```

Field suffixes carry the kind: `_at` is an instant, `_on` is a date. See [JSON Field Conventions](/docs/requests/json-conventions) and [Database Naming Conventions](/docs/database/naming-conventions).

## References

**Specifications**

- [RFC 3339: Date and Time on the Internet](https://datatracker.ietf.org/doc/html/rfc3339), the timestamp format for instants
- [RFC 9557: Timestamps with Additional Information](https://datatracker.ietf.org/doc/html/rfc9557), the bracketed time zone suffix
- [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601), the standard RFC 3339 profiles, and the source of the duration format
- [RFC 5545: iCalendar](https://datatracker.ietf.org/doc/html/rfc5545), `RRULE`, `EXDATE`, `RDATE` and `DTSTART`
- [IANA Time Zone Database](https://www.iana.org/time-zones), the zone names and their changing rules

**Business days**

- [16 CFR 429.0: Definitions (Cooling-Off Rule)](https://www.law.cornell.edu/cfr/text/16/429.0), a business day is any calendar day except Sunday or a federal holiday
- [12 CFR 1005.2: Definitions (Regulation E)](https://www.consumerfinance.gov/rules-policy/regulations/1005/2/), a business day is a day the institution is open for substantially all business functions
- [12 CFR 1005.11: Procedures for resolving errors (Regulation E)](https://www.consumerfinance.gov/rules-policy/regulations/1005/11/), the 10-business-day investigation deadline
- [Nacha: ACH file details](https://achdevguide.nacha.org/ach-file-details), the effective entry date as the intended settlement banking day
- [Federal Reserve: Holidays observed](https://www.federalreserve.gov/aboutthefed/k8.htm), Saturday and Sunday holiday observance for Reserve Banks

**Reference**

- [MDN: Temporal](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal), JavaScript's date API with zones, plain dates and durations
- [MDN: Date.prototype.toISOString()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toISOString), producing UTC timestamps in JavaScript
- [PostgreSQL: Date/Time Types](https://www.postgresql.org/docs/current/datatype-datetime.html), `TIMESTAMPTZ` and `DATE`

**In practice**

- [GitHub REST API: Getting started](https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api), UTC timestamps in ISO 8601 format on every response
