+++
title = "Webhooks"
description = "Signed, at-least-once webhook delivery: payload shape, signature verification, retry schedule, and how consumers should dedupe and process events."
category = "API Design"
order = 307
tags = ["api", "webhooks", "events", "payments"]
aliases = ["webhooks", "payments/webhooks"]
+++

The [state machine](/docs/money/payment-states) changes long after the API call that started it: a bank transfer settles days later, a dispute arrives weeks later, a customer finishes 3-D Secure in a tab the client never sees. Webhooks deliver those transitions without polling. They're also calls into servers you don't control, over a network that fails; every rule below follows from that.

## Delivery Guarantees

- **At least once.** After a timeout I can't know whether the receiver processed it, so I resend and consumers dedupe by event ID. At most once loses events, and a lost "payment succeeded" is an order that never ships.
- **No ordering guarantee.** With retries and parallel delivery, `payment.captured` can arrive before `payment.authorized`. Guaranteed order means one event at a time per receiver, so one slow event blocks the rest. Consumers decide on the object's state, not arrival order.
- **Retries until acknowledged,** or until the retry schedule runs out.
- **Only to public addresses.** A customer-supplied URL is a server-side request forgery risk: point it at `169.254.169.254` or an internal hostname and the delivery worker calls it from inside your network ([API Security](/docs/security/api-security#api7-2023-server-side-request-forgery)). So on every delivery, not just at registration, resolve the hostname, block private, loopback, link-local and metadata ranges, and connect only to the address you checked. DNS can change after validation, and OWASP warns that a second lookup between check and connection bypasses the check ([OWASP: SSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)). Deliver through an egress proxy that enforces the same rules, so a bug in the check isn't a way in ([Zero Trust & Segmentation](/docs/security/zero-trust)).

## Payload

Each event carries a **snapshot** of the resource as it was when the event happened, under its own name, never a generic `data` wrapper ([API Design Principles](/docs/api-design/principles#bodies-carry-resources-headers-carry-metadata)); [GitHub's webhooks](https://docs.github.com/en/webhooks/webhook-events-and-payloads) are shaped the same way.

```json
{
  "id": "0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70",
  "type": "payment.captured",
  "api_version": "2026-10-01",
  "created_at": "2026-10-22T14:23:45Z",
  "payment": {
    "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a",
    "status": "captured",
    "amount": 1999,
    "currency": "USD"
  }
}
```

- `type` is `resource.event`, past tense because it's a fact, not a request: `payment.captured`, `refund.failed` ([Events & Async Messaging](/docs/architecture/events)).
- The resource key matches the first part of `type`, in the shape `GET /payments/{paymentId}` returns for the event's `api_version` ([Versioning & Deprecation](/docs/api-design/versioning)), so consumers reuse existing types. Events never change after creation.
- A snapshot can be stale when processed. If current state matters, fetch it; with out-of-order arrival, that's the only safe answer.
- New event types and fields can appear anytime; consumers ignore what they don't recognize.

## Signatures

A webhook endpoint is a public URL. Unsigned, anyone who finds it can post `payment.captured` and get goods shipped free. Every delivery is signed in the [Standard Webhooks](https://www.standardwebhooks.com/) format, verifiable with an off-the-shelf library instead of hand-rolled crypto:

| Header | Description |
| ------ | ----------- |
| `Webhook-Id` | The event ID, stable across retries |
| `Webhook-Timestamp` | Unix seconds when this attempt was sent |
| `Webhook-Signature` | `v1,` + base64 [HMAC](https://datatracker.ietf.org/doc/html/rfc2104)-SHA256 of the signed content |

The signed content is `{Webhook-Id}.{Webhook-Timestamp}.{raw body}`. Each retry gets a new timestamp and signature.

### Verifying

1. **Use the raw request body.** Re-serialized JSON can change whitespace or key order and fail a valid signature, which tempts people to disable verification "temporarily".
2. **Compare in constant time.** An ordinary comparison stops at the first differing byte, and that timing leaks a signature byte by byte.
3. **Reject timestamps more than 5 minutes from now.** The timestamp is signed, so it can't be altered; without a window, a captured request replays forever. Five minutes tolerates realistic clock skew and queueing while keeping the replay window short. Keep the clock synced with NTP.
4. **Accept any of several signatures.** When a secret is rolled, the old one stays valid for **24 hours** and deliveries are signed with both, so the receiver deploys the new secret without a gap. A day is enough: the receiver is one system its owner can redeploy in that time.

```go tab="Go"
signed := id + "." + timestamp + "." + string(rawBody)
mac := hmac.New(sha256.New, secret)
mac.Write([]byte(signed))
expected := []byte("v1," + base64.StdEncoding.EncodeToString(mac.Sum(nil)))
ok := slices.ContainsFunc(strings.Fields(header), func(sig string) bool {
	return hmac.Equal([]byte(sig), expected) // constant time
})
```

```rust tab="Rust"
let mut mac = Hmac::<Sha256>::new_from_slice(secret)?;
mac.update(format!("{id}.{timestamp}.").as_bytes());
mac.update(raw_body);
let ok = header.split(' ').any(|sig| {
    sig.strip_prefix("v1,")
        .and_then(|b64| STANDARD.decode(b64).ok())
        .is_some_and(|bytes| mac.clone().verify_slice(&bytes).is_ok()) // constant time
});
```

```ts tab="Node.js"
const signed = `${id}.${timestamp}.${rawBody}`;
const expected = Buffer.from(
  `v1,${createHmac("sha256", secret).update(signed).digest("base64")}`,
);
const ok = header.split(" ").some((sig) => {
  const actual = Buffer.from(sig);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
});
```

## Retries

Only a `2xx` counts. Redirects, `4xx`, `5xx`, TLS errors and timeouts are failures; following a redirect would send signed payment data wherever a misconfigured or compromised endpoint points.

Failed deliveries retry with exponential backoff for **up to 3 days**:

| Attempt | Delay after previous |
| ------- | -------------------- |
| 1 | Immediately |
| 2 | 1 minute |
| 3 | 5 minutes |
| 4 | 30 minutes |
| 5 | 2 hours |
| 6 | 6 hours |
| 7 | 12 hours |
| 8 | 24 hours |
| 9 | 24 hours |

Early retries are close because most failures are blips; later ones spread out so a down receiver isn't hammered while recovering ([Retries & Timeouts](/docs/architecture/retries-and-timeouts)). Three days survives a Friday-evening-to-Monday-morning outage without delivering events too late to matter. Stripe also retries live events for up to three days.

After the last attempt the event is marked failed, the account owner is notified when an endpoint keeps failing, and a disabled endpoint gets no further retries.

## Consumer Expectations

1. **Verify the signature** before anything else, including parsing.
2. **Acknowledge fast.** Store the event, return `200`, process from a queue. Processing inside the request past the timeout makes the sender retry, and now you're processing it twice, concurrently.
3. **Dedupe by `Webhook-Id`:** the simplest correct version is a unique constraint on processed event IDs, written in the same transaction as the side effect. Keep IDs at least as long as events can be replayed (30 days, below), or a redelivered old event looks new. See [Idempotency](/docs/requests/idempotency).
4. **Don't trust order.** Fetch the current object when the transition matters.
5. **Subscribe only to the event types you handle.** The rest is load and noise.
6. **Don't rely on webhooks alone.** Endpoints get misconfigured and secrets expire; a [periodic job that lists recent objects](/docs/building-blocks/integrations#sync-strategies) catches what a missed webhook would have told you.

## Replay

Events are retained for **30 days** and can be listed and redelivered:

```http
GET /events?type=payment.captured&created_after=2026-10-21T00:00:00Z
POST /events/{eventId}/redeliver
```

Thirty days lets a consumer that finds a bug at month-end close reprocess the month. Redelivery keeps the `Webhook-Id`, so a correct consumer treats already-processed events as no-ops.

## References

**Specifications**

- [Standard Webhooks](https://www.standardwebhooks.com/), the header and signature format
- [RFC 2104: HMAC](https://datatracker.ietf.org/doc/html/rfc2104), keyed-hash signatures

**Reference**

- [Node.js: crypto.timingSafeEqual](https://nodejs.org/api/crypto.html), constant-time comparison
- [OWASP: Server-Side Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), webhooks as an SSRF case, blocked address ranges and DNS rebinding between check and connection

**In practice**

- [Stripe: Receive Stripe events in your webhook endpoint](https://docs.stripe.com/webhooks), three-day retries, a five-minute signature tolerance and a 24-hour secret rollover
- [GitHub: Validating webhook deliveries](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries), HMAC verification
- [GitHub: Best practices for using webhooks](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks), respond fast, process asynchronously
