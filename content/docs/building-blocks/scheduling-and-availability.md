+++
title = "Scheduling & Availability"
description = "Booking people, rooms and equipment: working hours, availability with buffers and travel, slots, recurrence, time zones, calendar sync, no-shows and waitlists."
category = "Building Blocks"
part = "Scheduling & Field Work"
order = 471
tags = ["architecture", "scheduling", "availability", "booking", "calendars", "time-zones"]
+++

A clinic books a hygienist and a chair. A home-service company books a technician for a two-hour window. A warehouse books a dock door, a restaurant books a table, and a leasing office books a tour of a vacant unit. Every one of them answers the same two questions: when could this happen, and who or what will it use? This page runs up to the moment a customer picks a time: the model, the availability calculation, recurrence, time zones and external calendars, then what happens around a booking (reminders, no-shows, waitlists, changes).

Neighbor pages own the rest. Claiming the chosen slot exactly once, with holds and a database constraint that refuses double-booking, is [Reservations & Holds](/docs/building-blocks/reservations-and-holds). Recurrence rules and zone storage are in [Time](/docs/fundamentals/time). Sending reminders is [Notifications & Consent](/docs/building-blocks/notifications). OAuth, tokens and sync plumbing for calendar providers are [Third-Party Integrations](/docs/building-blocks/integrations). Ranking candidate slots by cost is [Weighing Competing Objectives](/docs/building-blocks/weighing-objectives).

## Resources, Schedules and Appointment Types

Four records carry the whole model:

- **A resource** is anything whose time is booked: a person, a room, a chair, a vehicle, a dock door, a unit shown on a tour. Every resource has an IANA time zone, taken from the place it works ([Time Zone From the Place](/docs/fundamentals/addresses#time-zone-from-the-place)), because its working hours are wall-clock times.
- **A schedule** says when the resource can work: a weekly pattern of working hours, plus dated exceptions (a holiday, time off, an extra Saturday). RFC 7953 models the same thing for calendars as `VAVAILABILITY`, whose recurring `AVAILABLE` blocks mark bookable time, and "the time range covered by the "VAVAILABILITY" component is considered to be busy, except for the ranges covered by the "AVAILABLE" components" ([RFC 7953](https://www.rfc-editor.org/rfc/rfc7953.html)).
- **An appointment type** says what is being booked: duration, which resources it needs, buffers, lead time, horizon, step, capacity, and whether it books instantly. These are business rules, so they live in data ([Rules as Data](/docs/building-blocks/rules-as-data#effective-dates-and-versions)), not code.
- **A booking** is a claim on one or more resources for a time range. It lives in the reservations table from [Reservations & Holds](/docs/building-blocks/reservations-and-holds#exclusion-constraints-for-time), together with holds and blocks, under one exclusion constraint.

```sql
CREATE TABLE resources (
  id         UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id  UUID NOT NULL,
  kind       TEXT NOT NULL,                 -- person, room, chair, vehicle, door
  time_zone  TEXT NOT NULL,                 -- IANA name, from where it works
  name       TEXT NOT NULL
);

CREATE TABLE working_hours (               -- the weekly pattern
  resource_id  UUID NOT NULL REFERENCES resources (id),
  weekday      SMALLINT NOT NULL CHECK (weekday BETWEEN 1 AND 7),  -- ISO, Monday = 1
  starts_at    TIME NOT NULL,               -- wall clock in the resource's zone
  ends_at      TIME NOT NULL,               -- an overnight shift is two rows
  valid_during DATERANGE NOT NULL,          -- effective-dated, so changes are planned
  CHECK (ends_at > starts_at)
);

CREATE TABLE schedule_exceptions (         -- dated overrides
  resource_id UUID NOT NULL REFERENCES resources (id),
  during      TSTZRANGE NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('closed', 'open')),  -- time off, or extra hours
  reason      TEXT
);

CREATE TABLE appointment_types (
  id                UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id         UUID NOT NULL,
  duration          INTERVAL NOT NULL,
  buffer_before     INTERVAL NOT NULL DEFAULT '0',
  buffer_after      INTERVAL NOT NULL DEFAULT '0',
  min_notice        INTERVAL NOT NULL DEFAULT '0',
  horizon           INTERVAL NOT NULL DEFAULT '90 days',
  slot_step         INTERVAL,               -- NULL: offer open intervals
  capacity_per_slot INTEGER NOT NULL DEFAULT 1,
  requires_approval BOOLEAN NOT NULL DEFAULT false  -- instant booking or a request
);
```

Which resources an appointment type needs (one hygienist and one chair, any qualified technician, a door that takes refrigerated trailers) goes in a requirements table keyed by type. Each requirement names a specific resource, or a pool of interchangeable ones by kind and skill.

## Computing Availability

Availability is subtraction. Start from working hours, apply exceptions, remove everything already occupying the resource, then apply the appointment type's rules. My order:

1. **Working hours** for each day in the search range, expanded in the resource's zone and converted to instants.
2. **Exceptions:** remove `closed` ranges, add `open` ones, then remove holidays from the place's calendar ([Business Dates, Business Days and Holidays](/docs/fundamentals/time#business-dates-business-days-and-holidays)).
3. **Busy time:** confirmed bookings, live holds, blocks and busy ranges from connected external calendars, each widened by the buffers below.
4. **Type rules:** minimum notice, horizon, daily caps and capacity.
5. **Fit:** keep only free intervals at least as long as the appointment.

RFC 7953 describes free/busy calculation in the same order: mark availability first, then events are overlaid "to block out time." Treat every interval as closed-open (`[09:00, 10:00)`), as Google's free/busy API does with an inclusive start and exclusive end ([Google Calendar API: Freebusy](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query)). Back-to-back appointments then don't collide.

The core operation removes busy intervals from free ones. Both lists are sorted by start time, and the free list has no overlaps:

```go tab="Go"
// Interval is closed-open: [Start, End).
type Interval struct{ Start, End time.Time }

// Subtract removes busy intervals from free ones. Both are sorted by Start;
// free intervals don't overlap, busy ones may.
func Subtract(free, busy []Interval) []Interval {
	var out []Interval
	j := 0
	for _, f := range free {
		for j < len(busy) && !busy[j].End.After(f.Start) {
			j++ // ends before this free interval starts
		}
		cur := f.Start
		for k := j; k < len(busy) && busy[k].Start.Before(f.End); k++ {
			if busy[k].Start.After(cur) {
				out = append(out, Interval{cur, busy[k].Start})
			}
			if busy[k].End.After(cur) {
				cur = busy[k].End
			}
		}
		if cur.Before(f.End) {
			out = append(out, Interval{cur, f.End})
		}
	}
	return out
}
```

```rust tab="Rust"
use chrono::{DateTime, Utc};

/// Closed-open: [start, end).
#[derive(Clone, Copy)]
pub struct Interval {
    pub start: DateTime<Utc>,
    pub end: DateTime<Utc>,
}

/// Removes busy intervals from free ones. Both are sorted by start;
/// free intervals don't overlap, busy ones may.
pub fn subtract(free: &[Interval], busy: &[Interval]) -> Vec<Interval> {
    let mut out = Vec::new();
    let mut j = 0;
    for f in free {
        while j < busy.len() && busy[j].end <= f.start {
            j += 1; // ends before this free interval starts
        }
        let mut cur = f.start;
        for b in busy[j..].iter().take_while(|b| b.start < f.end) {
            if b.start > cur {
                out.push(Interval { start: cur, end: b.start });
            }
            if b.end > cur {
                cur = b.end;
            }
        }
        if cur < f.end {
            out.push(Interval { start: cur, end: f.end });
        }
    }
    out
}
```

Availability is a read, so it can be wrong by the time the customer clicks. Listing slots never claims anything. The booking re-checks inside the claim, and a conflict there returns a fresh search ([Preventing Double-Booking](/docs/building-blocks/reservations-and-holds#preventing-double-booking)).

### Buffers

A buffer is time the resource needs around an appointment: cleaning a room, turning over a table, writing notes, a vehicle check. Store each booking's buffers inside its occupied range so the database constraint sees them ([Exclusion Constraints for Time](/docs/building-blocks/reservations-and-holds#exclusion-constraints-for-time)). When searching, widen external busy ranges by the new appointment's buffers too. Calendly works this way: "Your connected calendars are checked for conflicts with both the meeting and buffer time," and "each event type can have its own buffer settings" ([Calendly: How to use buffers](https://calendly.com/help/how-to-use-buffers)).

### Travel Time

Travel isn't a fixed buffer. It depends on where the resource is before and after, so it's computed against neighboring bookings on the same day. Jobber's online booking shows the shape: a drive time limit admits only slots within a set drive of appointments already booked that day, estimated from historical traffic. On a day with no bookings yet, the client sees every open slot, and the first booking becomes the reference for later ones ([Jobber: Online booking](https://help.getjobber.com/hc/en-us/articles/13808363916951)).

Two consequences follow. A slot is feasible only if the resource can get there from the previous stop and on to the next, so feasibility needs the neighbors, not just a gap. And which slots to offer is a cost decision: an open calendar lets the order in which customers call decide the routes. Ranking slots by insertion cost is in [Weighing Competing Objectives](/docs/building-blocks/weighing-objectives), and the field-service version, with worked numbers, is in [Offer Times Where the Routes Already Are](/books/field-operations/booking-appointments#offer-times-where-the-routes-already-are).

### Lead Time, Horizon and Limits

Three rules trim the free time a customer may book:

- **Minimum notice:** how soon a booking may start. In Calendly, a four-hour notice blocks any booking that would start sooner ([Calendly: Fine-tune your availability](https://calendly.com/help/how-to-fine-tune-your-availability-settings)); in Jobber, one business day blocks same-day bookings ([Jobber: Online booking](https://help.getjobber.com/hc/en-us/articles/13808363916951)).
- **Horizon:** how far ahead the calendar opens. Exchange resource mailboxes default to 180 days, configurable from 0 to 1,080 ([Set-CalendarProcessing](https://learn.microsoft.com/en-us/powershell/module/exchangepowershell/set-calendarprocessing)). A rolling horizon counts days from today; a released horizon opens a block at once (next month's schedule on the 1st), which makes release time a spike in traffic.
- **Caps:** bookings per day, week or month, per type and per resource. Calendly applies both, and "whichever limit is reached first will make you unavailable to invitees" ([Calendly: Meeting limits](https://calendly.com/help/how-to-set-meeting-limits)). A daily cap on new patients or new customers is the same rule.

Evaluate all three in the resource's zone: "one business day" and "per day" mean the resource's day. Lead time also affects attendance: a systematic review of 105 studies found long lead time and prior no-shows were the most commonly reported predictors of no-shows ([Dantas et al., 2018](https://pubmed.ncbi.nlm.nih.gov/29482948/)). Long horizons need stronger reminders ([Reminders and No-Shows](#reminders-and-no-shows)).

### Capacity per Slot

Some appointment types are exclusive (one patient per chair), and some are counted: a class with twelve places, a tour with eight guests, a facility that can start three live unloads an hour whatever doors are free ([Dock Appointments](/books/logistics/yard-and-dock#dock-appointments)). A restaurant limits both: tables are exclusive, and Toast's "Max cover is the max number of guests that can book per reservation increment" limits arrivals for the kitchen ([Toast: Toast Tables Experiences](https://support.toasttab.com/en/article/Toast-Tables-Experiences)). Exclusive claims use the exclusion constraint; counted ones use a counter per resource and time bucket ([Counters for Pooled Inventory](/docs/building-blocks/reservations-and-holds#counters-for-pooled-inventory)). Many types need both.

Some industries overlap on purpose: a dentist across two chairs, a clinic booking past capacity to absorb no-shows. Model it as a capacity number or a per-segment conflict rule, never as a hole in the constraint ([Deliberate Double Booking](/books/health-tech/scheduling-and-online-booking#deliberate-double-booking), [Overbooking Is a Policy, Not a Bug](/docs/building-blocks/reservations-and-holds#overbooking-is-a-policy-not-a-bug)).

## Slots or Open Intervals

Free time can be offered in two shapes:

| | Generated slots | Open intervals |
| --- | --- | --- |
| **What the customer sees** | Start times on a grid: 9:00, 9:30, 10:00 | Free ranges; any start inside that fits |
| **Grid** | A step per type: Calendly's start time increments, Jobber's booking interval, Toast's reservation increments | None, or a fine one (5 minutes) |
| **Good for** | Consumer booking pages, phone scripts, arrival windows | Staff scheduling, long or variable jobs, other systems calling an API |
| **Costs** | Wastes gaps smaller than a step; a coarse grid hides feasible times | Fragments the day into unusable leftovers |

My default is to compute intervals internally and generate slots only at the edge, per appointment type, from those intervals. Slots are never stored as the truth: they're derived from schedules and bookings every time, as the restaurant chapter's [Generating Bookable Slots](/books/commerce/restaurant-reservations#generating-bookable-slots) does. Stored slots drift from the bookings they were meant to reflect. Anchor the grid to the resource's local clock (9:00, 9:30), not to the end of the previous appointment, and offer an arrival window rather than a time where the work before it can run long.

A search that returns hundreds of slots isn't helpful. Return a page of the best few per day (a mix of mornings and afternoons, earliest first or ranked by cost) and let the client ask for more.

## Multi-Resource Bookings

Many appointments need more than one thing at once: a provider and a room, a technician and a lift, a door and a forklift crew, a crew of three on consecutive days.

- **Availability is the intersection.** Compute free intervals per required resource and intersect them. For a pool ("any qualified hygienist"), take the union of the pool's free intervals first, remembering which member is free when.
- **The claim is all or none.** Insert one reservation row per resource in one transaction, so the exclusion constraint checks each and a conflict on any rolls back all ([Preventing Double-Booking](/docs/building-blocks/reservations-and-holds#preventing-double-booking)).
- **Resources can be needed for part of the time.** A dental hygiene visit needs the dentist for a few minutes of exam in the middle; a procedure needs a recovery bay after the theater. Model an appointment as segments, each with its own resources and offsets, and claim each segment's range.
- **Assign now or promise capacity.** Assigning a specific member of a pool at booking keeps the constraint simple. Promising "one will be free" and assigning later (on the day, or by an optimizer) uses the pool better but needs a capacity count. A restaurant can promise capacity and seat parties on the day; a technician or a chair is usually assigned at booking.
- **Team links need one decision per slot.** Round-robin booking across a team picks a member inside the claim transaction, not in the browser, or two guests get the same person.

Resources that accept invitations (a room mailbox in Exchange or Google Workspace) are calendar users with a booking policy. If rooms are booked in both your product and the suite, one of them must be the authority, or a room invited from Outlook gets double-booked ([Rooms and Resources](/books/workplace-and-collaboration/email-and-calendar#rooms-and-resources)).

## Instant Booking or Approval

Whether a chosen time is booked at once or waits for someone to accept it is a setting on the appointment type, not a product-wide choice. Instant booking confirms at the click and works at 11 p.m., but only when the schedule model and every connected calendar are trustworthy. Approval lets a person check fit, scope or eligibility first, at the cost of a customer who doesn't have an appointment yet. Many products mix them: instant for routine types and returning customers, approval for new customers, long jobs and anything priced by quote.

The mechanics differ only in what the pick creates. Instant booking claims the slot. Approval either creates a request that claims nothing, or a hold that keeps the slot until the approver answers or it expires ([Requests, Holds and Bookings](/docs/building-blocks/reservations-and-holds#requests-holds-and-bookings)). Either way, the confirmation tells the customer which one happened: "you're booked" for something that is really a request is a broken promise. The books cover the industry versions: [Request-Based Versus Real-Time](/books/health-tech/scheduling-and-online-booking#request-based-versus-real-time) for clinics, [Request to Book and Instant Book](/books/user-generated-platforms/availability-and-booking#request-to-book-and-instant-book) for marketplaces, [Requests and Holds](/books/field-operations/booking-appointments#requests-and-holds) for home services.

## Recurring Appointments

A weekly therapy session, a monthly pest visit and a standing Tuesday dock appointment are one series with many occurrences. Express the pattern as an iCalendar `RRULE` with a zoned `DTSTART`, and expand it with a library ([Recurrence: iCalendar](/docs/fundamentals/time#recurrence-icalendar)).

- **Materialize occurrences as bookings** to a rolling horizon (the next 90 days, say), each with the series ID and its original start, the same pairing iCalendar keys exceptions by (`UID` plus `RECURRENCE-ID`). Occurrences are what claim resources, get reminded, move and get cancelled. An unexpanded rule can't hold a chair.
- **Decide what a conflict does to a series.** Exchange makes this explicit for rooms: with `AllowConflicts` off (the default), a recurring request is declined entirely if its conflicts exceed `ConflictPercentageAllowed` or `MaximumConflictInstances` (both default 0); below the limits, the series is accepted with the conflicting occurrences declined ([Set-CalendarProcessing](https://learn.microsoft.com/en-us/powershell/module/exchangepowershell/set-calendarprocessing)). My default is to accept the series and show each conflicting occurrence with alternatives, because a customer would rather move two Tuesdays than lose all fifty-two.
- **Respect the horizon.** A series that runs past the booking horizon is either declined or truncated; Exchange's `EnforceSchedulingHorizon` declines by default, and when turned off accepts the series with the occurrences past the horizon dropped. For long-running service I truncate and extend the series as the horizon rolls forward.
- **"This and following" splits the series.** Changing the pattern from a date ends the old rule the day before (with `UNTIL`) and starts a new series, so past occurrences keep the rule they ran under.

Service windows, make-up visits and seasonal programs are field-service detail, covered in [Recurring Schedules](/books/field-operations/recurring-schedules#service-windows-and-flexibility).

## Time Zones and Daylight Saving

Slots are generated in local time and stored as instants. The rules:

- **Working hours are wall-clock times in the resource's zone.** Expand them per local day, then convert to UTC instants. A 9:00 start stays 9:00 across a daylight saving change; in UTC it moves by an hour.
- **Show times in the customer's zone, except for in-person visits.** For a video call, the guest's zone is right. For a visit to a place, Calendly recommends that you "lock the time zone to the event location" ([Calendly: Fine-tune your availability](https://calendly.com/help/how-to-fine-tune-your-availability-settings)). A traveler booking a haircut at home needs home time, labeled with the zone.
- **Skip nonexistent times.** When clocks spring forward, an hour of local time (2:30, say) doesn't exist that day. RFC 5545 interprets such a local time "using the UTC offset before the gap" and, for recurrence, says instances with a nonexistent local time "MUST be ignored and MUST NOT be counted as part of the recurrence set" ([RFC 5545](https://datatracker.ietf.org/doc/html/rfc5545)). For a slot grid, I skip the missing slots rather than shift them.
- **Don't double the repeated hour.** On the fall-back day, 1:30 happens twice; RFC 5545 takes the first occurrence. Generate each grid time once, and compute duration from instants, so a shift across the change is 7 or 9 hours of real time, not 8.
- **Future bookings keep local time plus zone.** Store the instant range for the constraint, and the local start and zone as the promise. When the tz database changes, recompute the instants ([Future Wall-Clock Times](/docs/fundamentals/time#future-wall-clock-times-local-time-plus-a-zone)).

## Calendar Sync

External calendars play two roles: sources of busy time (a technician's personal calendar, a host's other marketplace) and destinations for bookings (the confirmed appointment appears in the provider's Google or Outlook calendar). The connection, OAuth and token handling are in [Third-Party Integrations](/docs/building-blocks/integrations#a-connection-is-a-record); what's specific to calendars:

| | Google Calendar | Microsoft Graph | CalDAV |
| --- | --- | --- | --- |
| **Free/busy query** | `freebusy.query`: busy ranges per calendar, up to 50 calendars per request | `getSchedule`: free/busy for users, distribution lists or rooms, plus their working hours | `free-busy-query` REPORT, or a `VFREEBUSY` request posted to the scheduling Outbox |
| **Change notification** | Watch channels; bodiless, may drop, renewed by hand | Subscriptions; up to 10,080 minutes for events, renewed before expiry | None in the base protocol; poll |
| **Incremental sync** | `syncToken` from the last page; `410` means wipe and resync | Delta on a calendar view; `@odata.deltaLink` is the next cursor | `sync-collection` REPORT with a sync token; ETags required |

The details that matter:

- **Free/busy needs less permission and reveals less.** Graph's least-privileged permission for `getSchedule` is `Calendars.ReadBasic`; its slot length is configurable from 5 to 1,440 minutes, default 30, and it returns each person's working hours with their zone ([Microsoft Graph: getSchedule](https://learn.microsoft.com/en-us/graph/api/calendar-getschedule)). Ask for free/busy unless the product needs event details.
- **An error is not free time.** Google returns per-calendar errors such as `notFound` alongside the busy ranges of the others ([Freebusy](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query)). A calendar that failed to answer makes its resource unbookable for the range, not open.
- **A notification means "go look."** Google's notifications "do not include a message body," and "Expect a small percentage of messages to get dropped"; there is "no automatic way to renew a notification channel" ([Google Calendar API: Push notifications](https://developers.google.com/workspace/calendar/api/guides/push)). Graph subscriptions on Outlook events last at most 10,080 minutes (1,440 with resource data), and any expiry under 45 minutes is set to 45 ([Microsoft Graph: subscription](https://learn.microsoft.com/en-us/graph/api/resources/subscription)). Run an incremental sync on each notification and on a timer, and renew well before expiry.
- **Cursors expire.** Google may invalidate a sync token and answer `410`, which "should trigger a full wipe of the client's store and a new full sync"; incremental results "will always contain deleted entries" ([Google Calendar API: Synchronize resources](https://developers.google.com/workspace/calendar/api/guides/sync)). Graph's calendar-view delta reports deletions under `@removed` ([Microsoft Graph: event delta](https://learn.microsoft.com/en-us/graph/api/event-delta)). CalDAV servers "MUST support ETags" ([RFC 4791](https://datatracker.ietf.org/doc/html/rfc4791)), and with RFC 6578 a client whose token is no longer valid falls back to a full sync ([RFC 6578](https://www.rfc-editor.org/rfc/rfc6578.html)). The generic cursor-plus-webhook pattern is [Sync Strategies](/docs/building-blocks/integrations#sync-strategies).
- **Write back as an organizer.** A booking pushed to someone's calendar is an event with a stable `UID`. A reschedule updates that event rather than cancelling it and creating a new one; iTIP lets a `REQUEST` reschedule an event, with `SEQUENCE` incremented on a change to its time or recurrence ([RFC 5546](https://www.rfc-editor.org/rfc/rfc5546.html)).
- **Imported busy time is a block, not a booking.** It closes time and carries no customer. Export only bookings made in your product, or two systems bounce each other's blocks forever ([External Calendars](/books/user-generated-platforms/availability-and-booking#external-calendars)).

My default: a mirror of each connected calendar's busy ranges, kept current by notifications and a timer, drives search, because live queries across dozens of calendars are too slow for a booking page. The claim re-checks the provider's free/busy for the chosen range before confirming, and the mirror's age is shown to whoever owns the calendar. A mirror nobody has refreshed in a day is a double booking waiting to happen.

## Reminders and No-Shows

Missed bookings are common. A 2018 systematic review of 105 studies put the average no-show rate "of the order of 23%," with lead time and prior no-shows the most commonly reported predictors ([Dantas et al.](https://pubmed.ncbi.nlm.nih.gov/29482948/)). Reminders work, and more than one works better:

- **A 2013 Cochrane review** of 8 randomized trials (6,615 participants) found text reminders improved attendance over no reminder (risk ratio 1.14), with attendance of 67.8% without a reminder and 78.6% with a text; texts and calls performed about the same, and texts cost 55% and 65% less per attendance in the two studies that measured it ([Gurol-Urganci et al.](https://pubmed.ncbi.nlm.nih.gov/24310741/)).
- **A 2016 meta-analysis** found patients sent digital notifications were 23% more likely to attend (67% against 54%), and "Multiple notifications were significantly more effective at improving attendance than single notifications" ([Robotham et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5093388/)).

The studies are clinical, but the mechanics carry to any booking:

- **Cadence by lead time.** A confirmation at booking, a reminder a day or two before, and an earlier one for long-lead appointments, while the slot can still be refilled. Store the cadence on the appointment type.
- **Confirmation is a status.** A reply that confirms sets the booking's confirmation state; the unconfirmed list becomes the call list. Replies that aren't clearly "yes" or "reschedule" go to a person.
- **Re-check at send time.** A reminder scheduled Monday for Wednesday must check on Wednesday that the booking still exists at that time and place ([Event-Triggered, Re-Checked at Send Time](/docs/building-blocks/notifications#event-triggered-re-checked-at-send-time)). A reminder for a moved appointment is the most common error here.
- **Consent for the purpose.** Reminders are informational messages, and they still need consent for that purpose and channel ([Calls, Texts & Email](/docs/compliance/consumer-contact)). I'm not a lawyer: which consent a reminder needs, and whether a fee for missing an appointment is enforceable, are questions for counsel.

**No-show is a status, set late and by a person.** Mark it after a grace period past the start, by whoever was waiting, never automatically, because a customer stuck in traffic is still coming. Keep no-show and late cancellation separate, measure both from the status history rather than the final state (a rebooked no-show is still a no-show), and use the rates to set reminder cadence and any overbooking ([No-Shows: Economics and Measurement](/books/health-tech/reminders-and-recall#no-shows-economics-and-measurement)).

## Waitlists

A freed slot shortly before it starts is the most valuable time a schedule has. Two lists fill it:

- **A waitlist:** people without a booking who want one.
- **A move-up list:** people already booked who'd take an earlier time. Open Dental's ASAP List "shows patients who would like to be contacted when an earlier appointment becomes available," and staff text it from an open slot ([Open Dental: ASAP List](https://www.opendental.com/manual/asaplist.html)).

The offer is a race. Several people get the same message about one slot, the first claim through the normal booking path wins, and the rest are told it's gone and stay on the list. Send in small waves, matched by appointment type and resource, and stop when the slot is too close to fill. Moving a booked customer earlier releases their old slot in the same transaction, which can start another round. On cancellation, the release path from [Releasing on Abandonment](/docs/building-blocks/reservations-and-holds#releasing-on-abandonment) triggers the offer.

## Rescheduling and Cancellation

**A reschedule is the same booking at a new time.** Keep its ID, so payments, messages, history and the series link stay attached. Claim the new slot and release the old in one transaction, so the customer never ends up with neither ([Confirming a Hold, Idempotently](/docs/building-blocks/reservations-and-holds#confirming-a-hold-idempotently)).

**Policy depends on who starts the change:**

- **The customer:** self-service up to a cutoff, then through staff; a fee or forfeited deposit inside the cutoff if the business charges one.
- **The business:** illness, weather or an overrun moves many bookings at once. Notify each customer, offer alternatives from the same search, and never charge the customer's late-change fee for a business-initiated move.
- **The system:** an optimizer may re-plan internal times freely, but a time the customer has been told is a hard constraint until a person agrees to change it.

**Freeze the policy on the booking.** The cutoff, fee and wording the customer saw are copied onto the booking (or referenced by version) when it's made, and a later policy change applies only to later bookings. A restaurant's no-show fee and a clinic's late-cancellation fee are both disputes waiting for that evidence ([Deposits, Cancellation Fees and Tickets](/books/commerce/restaurant-reservations#deposits-cancellation-fees-and-tickets)). Fee disclosure and refunds are consumer-law questions; the books cover them per industry, for example [Consumer Protection](/books/field-operations/consumer-protection) for home services.

**Record the reason and the initiator** on every cancellation and move, from a fixed list. "Customer cancelled," "business cancelled" and "no-show" lead to different follow-ups, fees and metrics.

## Checklist

- Resources, schedules, appointment types and bookings are separate records; every resource has an IANA zone.
- Working hours are effective-dated wall-clock rows; exceptions and holidays are data.
- Availability is computed: hours, minus exceptions, minus busy (bookings, live holds, blocks, external busy), then type rules.
- Intervals are closed-open; buffers are inside each booking's occupied range.
- Travel time is computed from neighboring bookings, not a fixed buffer.
- Minimum notice, horizon and caps are per-type configuration, evaluated in the resource's zone.
- Slots are generated from intervals at the edge and never stored as truth; the grid anchors to local time.
- Multi-resource bookings claim every resource in one transaction; pools record which member was assigned or the capacity promised.
- Instant booking or approval is set per appointment type, and the confirmation says which one happened.
- Recurring series materialize occurrences to a rolling horizon, with a written rule for conflicts.
- Nonexistent local times are skipped, repeated ones generated once, and durations computed from instants.
- External calendars sync by notification plus timer; an errored or stale calendar makes its resource unbookable, not free.
- Bookings written to external calendars keep a stable `UID`; reschedules update the event.
- Reminders follow a cadence by lead time, re-check at send time, and send only with consent for the purpose.
- No-show is a status set by a person after a grace period, measured from status history.
- Waitlist offers claim through the normal booking path, in waves.
- Reschedules keep the booking's identity; policies are frozen on the booking; every change records reason and initiator.

## References

**Specifications**

- [RFC 5545: iCalendar](https://datatracker.ietf.org/doc/html/rfc5545), `VFREEBUSY`, local times in daylight saving gaps and overlaps, and nonexistent recurrence instances ignored
- [RFC 5546: iTIP](https://www.rfc-editor.org/rfc/rfc5546.html), rescheduling with `REQUEST` and `SEQUENCE`, and `CANCEL`
- [RFC 4791: CalDAV](https://datatracker.ietf.org/doc/html/rfc4791), the `free-busy-query` REPORT and mandatory ETags
- [RFC 6578: Collection Synchronization for WebDAV](https://www.rfc-editor.org/rfc/rfc6578.html), sync tokens and full resync when a token is invalid
- [RFC 6638: Scheduling Extensions to CalDAV](https://www.rfc-editor.org/rfc/rfc6638.html), free-busy requests posted to the scheduling Outbox
- [RFC 7953: Calendar Availability](https://www.rfc-editor.org/rfc/rfc7953.html), `VAVAILABILITY`, recurring `AVAILABLE` blocks, and the free-busy calculation order

**Reference**

- [Google Calendar API: Freebusy query](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query), busy ranges with inclusive start and exclusive end, the 50-calendar limit, per-calendar errors
- [Google Calendar API: Push notifications](https://developers.google.com/workspace/calendar/api/guides/push), bodiless notifications, dropped messages, manual channel renewal
- [Google Calendar API: Synchronize resources efficiently](https://developers.google.com/workspace/calendar/api/guides/sync), `syncToken`, `410` and full resync, deleted entries in incremental results
- [Microsoft Graph: calendar getSchedule](https://learn.microsoft.com/en-us/graph/api/calendar-getschedule), free/busy and working hours, interval range and default, least-privileged permission
- [Microsoft Graph: subscription resource type](https://learn.microsoft.com/en-us/graph/api/resources/subscription), Outlook event subscription lifetimes and the 45-minute minimum
- [Microsoft Graph: event delta](https://learn.microsoft.com/en-us/graph/api/event-delta), incremental sync over a calendar view and `@removed`
- [Microsoft Learn: Set-CalendarProcessing](https://learn.microsoft.com/en-us/powershell/module/exchangepowershell/set-calendarprocessing), booking window, conflicts in recurring requests, scheduling horizon

**Research**

- [Gurol-Urganci et al.: Mobile phone messaging reminders for attendance at healthcare appointments (Cochrane, 2013)](https://pubmed.ncbi.nlm.nih.gov/24310741/), 8 trials, risk ratio 1.14, attendance 67.8% and 78.6%, texts against calls
- [Robotham et al.: Using digital notifications to improve attendance in clinic (BMJ Open, 2016)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5093388/), 23% more likely to attend, multiple notifications better than one
- [Dantas et al.: No-shows in appointment scheduling, a systematic literature review (Health Policy, 2018)](https://pubmed.ncbi.nlm.nih.gov/29482948/), 105 studies, an average no-show rate of about 23%, and lead time and prior no-shows as the most common predictors

**In practice**

- [Calendly: How to use buffers](https://calendly.com/help/how-to-use-buffers), buffers per event type, checked against connected calendars
- [Calendly: How to fine-tune your availability settings](https://calendly.com/help/how-to-fine-tune-your-availability-settings), minimum notice, date range, start time increments, locking the zone to the location
- [Calendly: How to set meeting limits](https://calendly.com/help/how-to-set-meeting-limits), caps per day, week or month, per event type and per account
- [Jobber: Online booking](https://help.getjobber.com/hc/en-us/articles/13808363916951), booking intervals, drive time limits from the day's other bookings, buffers, earliest availability
- [Toast: Toast Tables Experiences](https://support.toasttab.com/en/article/Toast-Tables-Experiences), turn times, reservation increments and max covers per increment
- [Open Dental: ASAP List](https://www.opendental.com/manual/asaplist.html), the move-up list and texting it from an open slot
