+++
title = "Abuse & Account Takeover"
nav_title = "Abuse & Takeover"
description = "Fake signups, stolen accounts, promo and refund abuse, card testing and SMS pumping: what stops each, and how to avoid punishing honest people."
category = "Building Blocks"
part = "Trust & Abuse"
order = 475
tags = ["security", "abuse", "fraud", "account-takeover", "risk", "trust-and-safety"]
+++

Anything a product gives away or holds for someone will attract people who want it on other terms. A free trial gets a second and a tenth signup from the same person. A referral credit pays someone for inviting themselves. A login form receives passwords leaked from another site, and one that works leads to a saved card, a points balance or a payout account. Every request involved is valid, so a firewall sees nothing wrong.

This page covers which kinds of abuse to expect, what stops each, and how to do it without treating customers as suspects. Scoring, thresholds and decision records are in [Automated Risk Decisions](/docs/building-blocks/risk-scoring). Sign-in, sessions and recovery are in [Authentication](/docs/security/authentication), attacks on your own staff in [Social Engineering](/docs/security/social-engineering), and people harming each other through content in [Trust & Safety](/docs/building-blocks/trust-and-safety).

My rule: **remove the profit first, add friction second, accuse people last.** An offer that isn't worth farming needs no detection, and a check that costs an honest person ten seconds can be wrong far more often than a ban can.

## The Abuse Map

Start by listing what your product gives away, stores or pays out, and who would want it:

| Abuse | Who does it | What they gain | What stops it best | What the defense costs |
| --- | --- | --- | --- | --- |
| **Fake and bulk signups** | Scripts, resellers of accounts | Free usage, offers, a base for spam | Little value before verification; limits on new accounts | Slower start for new customers |
| **Account takeover** | Criminals with leaked passwords, stolen sessions or a good story | Saved cards, balances, payouts, the account's reputation | Passkeys; step-up and delays on sensitive changes | Delay when a customer really does change something |
| **Promo and referral abuse** | Ordinary customers, deal communities, organized farms | Discounts and credits, repeatedly | Rewards paid only after real activity | A less exciting offer |
| **Trial abuse** | People avoiding the bill, resellers | The product for free | Usage caps on what costs you money | Some trials end before the person is convinced |
| **Refund abuse** | Customers, refund services sold for a cut | Goods and the money | Evidence scaled to history; clear terms | Slower refunds for some honest claims |
| **Card testing** | Scripts with stolen card numbers | A list of cards that work | A session, limits and challenges before any card check | Friction on guest checkout and donations |
| **SMS pumping** | Scripts, with a share of the carrier's fee | Money per text you send | Country allowlists and a spending ceiling | No texts to countries you haven't opened |

Size each row by its worst plausible month, not its average, because abuse arrives in bursts. Then fix the cheapest large one. Most small products need four things before any fraud vendor: rate limits, capped offers, protected account changes and an alert on spend.

The people differ as much as the methods. A customer who opens a second trial is testing your terms, and a polite "you've already had a trial, here's a discount" may keep them. A script testing ten thousand cards is not a customer. Use one response for both and you'll be too harsh with the first or too gentle with the second.

## Design Offers That Aren't Worth Farming

The cheapest time to prevent abuse is before launch, when a rule is a line in the terms and not a reversal someone will complain about. For each offer, work out what one person gets from a hundred accounts. If that's more than an hour of their time is worth, change the offer.

- **Pay on value received, not on signup.** A referral reward paid when the invited person's first invoice clears its refund window costs an abuser real money. Paid at registration, it's a price list.
- **Give product, not cash.** Credit that can't be withdrawn, transferred or resold is worth less to a farm and about the same to a customer.
- **Cap everything.** Limit rewards per person, per campaign and in total, and stop the campaign automatically when its budget is spent. The cap bounds whatever you failed to imagine.
- **Cap the expensive resource in a trial,** such as compute, messages, exports or model calls, instead of only the days. [Entitlements & Plan Limits](/docs/building-blocks/entitlements) covers enforcing it.
- **Claw back by rule.** If the purchase that earned the credit is refunded, the credit goes too. Put that in the terms before anyone relies on it.
- **Use single-use codes for private offers,** and assume any shared code is public within a day.

Write the terms to match what you'll enforce: one offer per person or household, what counts as the same one, what happens to rewards earned by breaking the rule, and how to ask for a review. "We may cancel at our sole discretion" is easy to write and hard to defend to an upset customer. I'm not a lawyer: have counsel review offer terms, withheld balances and anything that closes a paid account.

Terms and economics beat detection here because they act on everyone equally and can't misjudge a person. My default is to accept a known level of small-scale promo abuse as a marketing cost and spend detection effort only on organized farming.

Before launch, run one review with support, finance and whoever owns the offer. Ask how you'd exploit it yourself, what the worst day costs, which metric would show it, and who can switch it off. The switch is a [feature flag](/docs/delivery/feature-flags#kill-switches), tested before the campaign goes live.

## Fake and Bulk Signups

Bulk signup is rarely the goal. The accounts are raw material for trials, promotions, spam, fake reviews or later resale, so the best defense is an account that can do little until it has earned trust.

1. **Make creation cost something.** Rate-limit by network and device, and run a non-interactive challenge on risky attempts ([Bots, Challenges and Accessibility](/docs/security/edge-protection#bots-challenges-and-accessibility)). Verify the email before anything that costs you money.
2. **Start small and grow.** New accounts get low limits on invitations, outbound messages, uploads, API calls and spending. Raise them with age, verified contacts and successful payments.
3. **Verify in proportion.** A phone check, a card check or an [identity check](/docs/building-blocks/identity-verification#tiers-and-step-up) belongs at the action that needs it, not at the front door. Offer an alternative, since some honest people have no card or share a phone.
4. **Look at groups.** One odd signup means little. Two hundred in an hour with the same email pattern and the same first five actions is a campaign, and you can act on it as one.

A disposable email domain is a reason to withhold the trial credit, not to refuse the account. Privacy relay addresses look similar and belong to some of your most careful customers.

Remove confirmed fake accounts from growth metrics too. A campaign that looks like your best acquisition channel may be your worst.

## Account Takeover, End to End

A takeover is a sequence: get in, stay in, find the value, move it out. Login is only the first chance to stop it, and planning for the later ones matters because some attacker will always get through the first.

### Getting In

- **Credential stuffing.** Passwords leaked from one site are tried on another. In 2022 the New York Attorney General reported finding credentials for more than 1.1 million customer accounts at 17 companies ([NY AG: Business guide for credential stuffing attacks](https://ag.ny.gov/publications/business-guide-credential-stuffing-attacks)). Passkeys remove the problem; breached-password checks, multi-factor authentication and limits per account reduce it ([Credential Stuffing and Enumeration](/docs/security/authentication#credential-stuffing-and-enumeration)).
- **Session theft.** Malware or a malicious extension copies the session cookie, and the attacker arrives already signed in with every factor satisfied. Keep sessions revocable, re-authenticate for sensitive actions, and treat a session that suddenly changes device or country as a new one. Binding the session to a key held on the device goes further: Chrome's Device Bound Session Credentials use short-lived cookies renewed only with proof of that key, and fall back to ordinary sessions where secure key storage is missing ([Chrome: Device Bound Session Credentials](https://developer.chrome.com/docs/web-platform/device-bound-session-credentials)).
- **Recovery.** "Forgot password" through a compromised mailbox or a stolen phone number skips the strongest factor you offer. [Recovery Is the Real Login](/docs/security/authentication#recovery-is-the-real-login) has the rules.
- **Support.** A caller who knows the name, address and last order asks an agent to change the email. Agents should never be able to set a sign-in factor or contact directly. They can start the same verified flow the customer would use ([Support Access](/docs/security/support-access#read-only-by-default)).
- **The customer, deceived.** Someone posing as your company asks for the code you just sent. Put the purpose in the message ("to change your payout account") and tell people your staff will never ask for it.

Challenges work, at a price. In a Google study of over 350,000 real hijacking attempts, device-based challenges blocked over 94% of those that began with phishing and all of the automated ones. Friction also made 52% of legitimate users fail to sign in, though 97% got in within a short period ([Google Research: Evaluating Login Challenges](https://research.google/pubs/evaluating-login-challenges-as-a-defense-against-account-takeover/)). Challenge the unusual sign-in, not every sign-in.

### Protecting What They Came For

Assume the attacker is signed in and ask what they'd do in the next ten minutes. Those actions need more than a session:

| Action | Protection |
| --- | --- |
| Change email, phone, password or a sign-in factor | Fresh strong sign-in, notice to every existing contact, easy reversal from the old one |
| Change where payouts go | The same, plus a waiting period before money goes to the new destination |
| Spend a saved card, points or credit at a new address | Re-authenticate, or ask for the card's security code |
| Create an API key, add an administrator, transfer ownership | Fresh sign-in, notice to all administrators |
| Export data or delete the account | Fresh sign-in, a delay, and a notice with a cancel link |
| Turn off security notices | Not possible for the actions in this table |

Store credit and gift balances deserve the same care as cards. The New York guide says it is "critical for businesses to require re-authentication for every method of payment they accept," after finding attackers using the methods that lacked it.

### Waiting Periods

A **cooling-off period** puts time between a risky change and its effect, so the owner can read the notice and object. It's the best control I know for payout details, because it still works after every login defense has failed.

My defaults, which are judgment and not a standard:

- **A new payout destination waits 72 hours,** while payouts already due continue to the old one or pause if the owner asks.
- **A changed email or phone leaves the old one able to reverse the change for 7 days.** Google does something similar: after recovery information changes, it may still send codes to the previous contact for 7 days ([Google Account Help](https://support.google.com/accounts/answer/183723?hl=en)).
- **Changes compound.** A new device, then a new email, then a new payout account within a day is the takeover sequence, and it goes to a person.
- **Skip the wait when the evidence is strong,** such as a passkey enrolled months ago on a device used every week.

Show the wait before the person confirms, with the date it ends. Where a law or contract sets a deadline for paying someone, the hold must end in a payment by that deadline, by another method if necessary.

Keep the pending change as its own record and leave the live value alone until it takes effect:

```sql
CREATE TABLE pending_account_changes (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  account_id     UUID NOT NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('email', 'phone', 'payout_destination')),
  old_value_ref  UUID,                      -- references, never raw bank details
  new_value_ref  UUID NOT NULL,
  session_id     UUID NOT NULL,             -- which session asked, for the investigation
  state          TEXT NOT NULL DEFAULT 'pending'
                   CHECK (state IN ('pending', 'applied', 'cancelled')),
  requested_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  effective_at   TIMESTAMPTZ NOT NULL,
  resolved_at    TIMESTAMPTZ,
  CHECK (effective_at >= requested_at),
  CHECK ((state = 'pending') = (resolved_at IS NULL))
);

-- One open change of each kind per account
CREATE UNIQUE INDEX pending_account_changes_open
  ON pending_account_changes (account_id, kind)
  WHERE state = 'pending';

-- Claim due changes; write the new live values in the same transaction
UPDATE pending_account_changes
   SET state = 'applied', resolved_at = NOW()
 WHERE state = 'pending' AND effective_at <= NOW()
RETURNING account_id, kind, new_value_ref;
```

### Notices That Help

Tell **both the old and the new contact** about every change. A notice sent only to the new address goes to the attacker. NIST's digital identity guidelines require account recovery to trigger a notification, and have notices go to all of the account's notification addresses, with clear instructions and contact information for someone who didn't make the change ([NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)).

A useful notice says what changed, when, roughly where from, and when it takes effect. It offers one action, "This wasn't me," which cancels the pending change, ends all sessions and starts recovery. That action must work without signing in, since the owner may be locked out. It must never sign anyone in or approve anything, because the old mailbox could be the compromised one. Mask the new address in the copy sent to the old.

### Getting the Account Back

The owner arrives frightened, locked out and unable to pass the checks the attacker has just changed. Design for that moment:

1. **Lock first.** End sessions, revoke API keys and connected apps, hold payouts and outbound messages. A lock protects the owner and is not a penalty, so it must never count against their standing.
2. **Verify against history from before the takeover:** a previous contact, a long-used device, past payment details. Anything added since the suspicious sign-in proves nothing.
3. **Reset everything that grants access,** including recovery contacts, factors the attacker enrolled and forwarding rules.
4. **Undo what was done.** List the session's actions, reverse what can be reversed, and restore balances with new ledger entries. This is possible only if every sensitive action recorded its session ([Audit Every Auth Event](/docs/security/authentication#audit-every-auth-event)).
5. **Tell the owner plainly** what was seen, changed and taken, and what you'll make good. Takeovers may also trigger [breach notification](/docs/security/breach-response) duties, so bring in counsel early.

Give takeover reports their own support category, answered within the hour. Every extra question before the lock is time for the attacker.

## What Linked Accounts Prove

Linking finds accounts that share something: a card, a payout account, a device, a phone, an address, a network. It turns a hundred small cases into one large one, and it's also the easiest way to punish a family.

| Shared signal | Strength | Innocent explanations |
| --- | --- | --- |
| Payout bank account or verified identity document | Strong | Couples with a joint account, a business with several accounts |
| Payment card | Strong to medium | Families, an assistant, a company card |
| Device | Medium | A shared family computer, a library, a resold phone, two devices with the same fingerprint |
| Phone number | Medium | Households, recycled numbers |
| Postal address | Weak alone | Flats, student housing, shelters, offices, parcel lockers |
| IP address | Very weak | Offices, campuses, mobile carriers, VPNs |

The last row does the most harm. Carriers put many customers behind one address: Cloudflare writes that "a single IPv4 address may represent hundreds or even thousands of users," and found such addresses rate-limited three times more often than others. The highest sharing is across Africa and South Asia, so an IP rule can discriminate by country without anyone intending it ([Cloudflare: Detecting CGNAT](https://blog.cloudflare.com/detecting-cgn-to-reduce-collateral-damage/)).

My rules for links:

- **A link is evidence that two accounts are related, never that they're one person or that either did wrong.** Say "shares a card with," not "is the same user as."
- **Require two independent signals, or one strong one, before acting.** Device and IP often move together, so they count as one.
- **Let links limit offers freely and accounts sparingly.** "One trial per household" can rest on a shared card. Suspending an account because a relative was banned can't.
- **Don't let guilt spread.** Act on an account one step from confirmed abuse only with evidence from its own behavior, and never automatically at two steps.
- **Store the signal, time and confidence, and make links expire.** Devices are sold and numbers reassigned. [Record linkage](/docs/building-blocks/record-linkage#merges-recorded-and-reversible) covers recording links so they can be undone.

## Promo, Referral, Trial and Refund Abuse

Once the offer is well designed, a few checks at the right moment cover most of what's left.

- **Check eligibility at redemption, not signup.** That's when you know the card, the address and the history. If it fails, decline the offer and keep the order: "This offer is for new customers. Your order is still available at the regular price."
- **Referrals:** hold the reward until the invited account has paid and passed the refund window, and look for accounts whose invitations all share a device or card. A person referring their partner at the same address is the program working.
- **Trials:** collecting a payment method deters repeats and also deters honest people from trying, so I'd ask for a card only where a trial costs you real money to serve. Where you do, processors can help: Stripe describes the common patterns as prepaid or virtual cards and the same card across several accounts, and Radar can block a high-risk trial before it starts ([Stripe: Free trial abuse](https://docs.stripe.com/radar/free-trial-abuse)).
- **Refunds:** refund quickly by default, and let a person's own history decide how much evidence you ask for. Compare claims with a sensible baseline: a customer with three missing parcels may live on a bad delivery route. Return money to the original payment method, and check for an existing refund before answering a dispute.

When the pattern is clear but small, withdraw the privilege and leave the account. Someone who returns too much loses instant refunds, and someone who farms credits loses credits. Both can still buy at full price.

## Card Testing on Your Checkout

In card testing, scripts run stolen card numbers through your payment form to learn which still work. Saving a card is a favorite route, because those checks don't usually appear on the cardholder's statement. The successes become disputes and the failures make issuers suspicious of your other payments, an effect that can outlast the attack ([Stripe: Card testing](https://docs.stripe.com/disputes/prevention/card-testing)).

You'll see it as a jump in declines, small amounts, and names or emails that look generated. Any product with a card form is a target, including a donation page or a "save card" button with nothing for sale.

- **Use your processor's hosted or embedded form** and send it the customer and device data it asks for. It sees attacks across all its merchants.
- **Put something before the card.** Require a session, and an account before saving a card without a purchase. Set a minimum on amounts the payer types.
- **Limit on several keys at once:** cards per account, attempts per session, new customers per network. Stripe notes that rules based on a single heuristic such as IP are usually not enough.
- **Escalate automatically.** When the decline rate jumps, require the challenge for everyone on that form until it settles, and verify the result on the server.
- **Clean up.** Refund the payments that succeeded before they become disputes, cancel the orders, and make sure your retry schedule doesn't charge those cards again.

## SMS Pumping

Any form that texts a number the visitor types can be made to send thousands of messages to ranges whose operator shares the fee with the attacker. You pay for each. The evidence is codes sent and never entered, often to a country where you have no customers.

In the order I'd apply them:

1. **Allow only the countries you serve.** [Twilio's guidance](https://www.twilio.com/docs/verify/preventing-toll-fraud) says to disable every country you don't plan to message.
2. **Set a daily ceiling on SMS spend** that fails over to another channel and alerts someone.
3. **Never text from an anonymous endpoint without a challenge,** and prefer email, an authenticator app or a passkey where they'd serve.
4. **Limit per number, per number prefix, per account and per device,** with growing delays between resends.
5. **Alert on conversion,** codes entered over codes sent, by country. A sudden fall is the earliest reliable signal.

Voice codes have the same problem at a higher price per call. Turn the channel off if you don't use it. [Proving Ownership by SMS or Voice](/docs/data-types/phones-and-emails#proving-ownership-by-sms-or-voice) covers the verification flow.

## Friction in Proportion to Risk

Most people should never notice any of this. Add friction in layers, cheapest and least visible first:

| Layer | Examples | Use when |
| --- | --- | --- |
| **Invisible** | Rate limits, non-interactive challenges, low limits on new accounts | Always |
| **Light** | Confirm the email, re-enter the card's security code | Something is unusual |
| **Step-up** | A passkey or code, a short delay with a notice | The action is sensitive |
| **Heavy** | Identity documents, manual review, a payout hold | The possible loss is large and evidence is strong |

- **Tie friction to the action, not the person.** Let a risky session browse, and stop it at the payout change.
- **Make every check passable.** Offer a second route, and test it with a screen reader, an old phone and a customer who is traveling. A check some honest people can't pass is a block with extra steps.
- **Let trust accumulate.** Two years of normal use should buy a customer fewer interruptions. Reset part of that trust after a recovery or a contact change, since aged accounts are the ones worth stealing.
- **Never ask for data you don't need** just because the person looks suspicious.

## The Cost of Being Wrong

False positives are invisible: the person leaves and never tells you. Price them before switching a rule on.

Invented numbers: 100,000 signups a month, of which 2% are abusive. A rule flags 80% of the abusive ones and 1% of the honest ones. Each abusive account costs $15, and each honest signup is worth $40 on average.

| | Abusive | Honest | Total |
| --- | --- | --- | --- |
| Signups | 2,000 | 98,000 | 100,000 |
| Flagged | 1,600 | 980 | 2,580 |

A rule that is wrong about 1% of honest people sounds excellent, yet 38% of those it flags (980 of 2,580) are honest, because honest people vastly outnumber abusers. Now compare two responses:

| Response to a flag | Abuse prevented | Honest value lost | Other cost | Net per month |
| --- | --- | --- | --- | --- |
| **Block** | 1,600 × $15 = $24,000 | 980 × $40 = $39,200 | None | **−$15,200** |
| **Challenge** that stops 85% of abusers and loses 10% of honest people, at $0.05 each | 1,360 × $15 = $20,400 | 98 × $40 = $3,920 | 2,580 × $0.05 = $129 | **+$16,351** |

The same detection loses money as a block and makes money as a challenge. With these costs, blocking pays only when at least 73% of the people flagged are abusive ($40 ÷ $55); this rule manages 62%. The challenge breaks even at about 24%.

Two lessons carry over. Improving the response is usually cheaper than improving the detector. And a rule's value changes with the base rate: once an attack ends and abuse falls to 0.2% of signups, the same rule flags 160 abusers and 998 honest people. That's why emergency rules need an expiry date.

The table also leaves out what can't be averaged: someone locked out of their wages, their photos or their business. Where a mistake would be severe, require human review whatever the arithmetic says.

## A Ladder of Responses

Decide the steps before you need them, so two similar cases get similar treatment:

1. **Decline the benefit:** no credit, no instant refund, the order still goes through.
2. **Limit the feature** that was abused.
3. **Hold** money or goods for a stated time while you check.
4. **Suspend** the account, with a reason and a way to appeal.
5. **Close** it, returning what the person is owed and letting them export their data.

Skip steps for automated attacks and stolen cards. Climb them one at a time for customers. Withholding money you owe is the step most likely to be unlawful as well as unfair, so it needs a written rule and a second person.

### Quiet or Visible

**Quiet enforcement** acts without saying so: a delayed reward, a vote that isn't counted, a signup that silently goes nowhere. It slows down attackers who test their way around rules. It also leaves an honest person confused, with nothing to contest and a support team that can't explain.

My default is to be quiet with automation and visible with people. Use quiet measures when the evidence of scripting is strong, or for a short period while you map a campaign, and record them so support can see them. Anything that takes an account, money or access from a person comes with a notice. Never tell someone "technical error" when the truth is a decision.

### Evidence, Notices and Appeals

Save what the decision rested on at the time: the rule and its version, the signals, the linked accounts and the person who approved it ([The Decision Record](/docs/building-blocks/risk-scoring#the-decision-record)). "Suspicious activity" isn't evidence. "Six accounts used the same card to claim the new-customer credit between March 3 and 5" is.

The notice names the rule broken, the consequence, its length and how to appeal. It leaves out the signals that fired and anything about other people's accounts, since a link may expose a relative or a former partner. Someone who wasn't involved reviews the appeal, and a reversal restores the account, the credits and the record ([Explanations and Appeals](/docs/building-blocks/risk-scoring#explanations-and-appeals)). Say sorry. An honest customer who was accused and then treated well may stay.

## Privacy Limits

Fraud prevention is a legitimate reason to process personal data, and not an unlimited one. GDPR's Recital 47 recognizes processing "strictly necessary for the purposes of preventing fraud" as a legitimate interest ([GDPR Recital 47](https://gdpr-info.eu/recitals/no-47/)), and the qualifier matters.

- **Fingerprinting has its own rule in the EU.** Reading information from someone's device falls under Article 5(3) of the ePrivacy Directive, which needs consent or an exemption, and the European Data Protection Board confirms that collecting it for fingerprinting can qualify. It adds that this "does not systematically mean that consent needs to be collected" and leaves the exemptions to case-by-case analysis ([EDPB Guidelines 2/2023](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)). Get that analysis done per country before you ship a fingerprinting script.
- **Prefer signals that identify less.** Apple's DeviceCheck stores two bits per device for a developer, and suggests using them to mark a device that has already taken a promotional offer ([Apple: DeviceCheck](https://developer.apple.com/documentation/devicecheck)). That answers the trial question without a profile.
- **Keep abuse data for abuse.** A device signal collected to stop takeovers must not reach marketing or pricing. Give it a separate store, its own access list and a short [retention window](/docs/building-blocks/data-retention#retention-windows).
- **Be wary of sharing.** Shared blocklists spread your mistakes to companies the person can't appeal to. Share attack patterns freely, share facts about people only under a contract with correction and deletion terms, and treat a vendor's bad score as a reason to look, never as a verdict.
- **Disclose it.** Say in the privacy notice that you use device and behavior data to prevent abuse, and which vendors receive it. [Consent & Privacy](/docs/product-analytics/consent-and-privacy) covers the consent side.

## Running It as a Team

Give abuse one owner, even if it's a tenth of someone's job. Without one, marketing owns the offer, finance finds the loss, support hears the complaints and nobody connects them.

**Measure both directions,** on one page, weekly:

- Loss per type of abuse, as money and as a share of the revenue or spend it attaches to.
- Confirmed takeovers per 10,000 active accounts, and time from first bad action to lock.
- Share of people challenged, and the share who pass, by country and device.
- Appeals, reversals, and the time to a decision.
- Decline rate, SMS conversion and signup volume, with alerts, since these move first in an attack.

**Learn from support.** Agents see new abuse, and wrongful blocks, before any dashboard does. Give them two tags, "possible abuse" and "blocked by mistake," read the second list every week, and tell agents what came of it. Never reward the team on abuse blocked alone, or it will block more.

**After an incident,** hold the usual [postmortem](/docs/operations/incident-response#the-postmortem) and ask three further questions: what made it profitable, what was the first signal we had, and whom did our response hurt? Then review each emergency rule within two weeks. Keep it with an owner and a measured false positive rate, or delete it. Fix the offer or the flow before adding a rule that only detects the last attack.

## Checklist

- **An abuse map** lists what the product gives away, stores and pays out, with the worst plausible month for each.
- **Offers are reviewed before launch,** with rewards paid on real activity, caps per person and in total, matching terms and a tested off switch.
- **New accounts start with low limits** that rise with age, verification and payment history.
- **Sensitive changes** need a fresh sign-in, and payout changes wait before taking effect.
- **Old and new contacts are both told,** with a "This wasn't me" action that works signed out.
- **Takeover recovery** locks first, verifies against older history, undoes the session's actions and never counts against the victim.
- **Links between accounts** need two independent signals or one strong one, carry a date and confidence, and never rest on IP alone.
- **Card forms** sit behind a session, with limits on several keys and an alert on declines.
- **SMS** goes only to served countries, under a spending ceiling, with conversion watched by country.
- **Each rule's false positives are priced,** and a challenge is considered before a block.
- **People get a notice and an appeal;** quiet enforcement is for automation and is visible to support.
- **Abuse signals have their own purpose, access and retention,** and fingerprinting has had a legal review.
- **One owner** reviews losses, reversals and mistaken blocks every week, and emergency rules expire.

## References

**Specifications**

- [EDPB Guidelines 2/2023 on the technical scope of Article 5(3) of the ePrivacy Directive](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf), fingerprinting within scope, and exemptions assessed case by case
- [GDPR Recital 47](https://gdpr-info.eu/recitals/no-47/), fraud prevention as a legitimate interest where strictly necessary
- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html), account recovery notices, notification addresses and repudiation instructions

**Reference**

- [Apple: DeviceCheck](https://developer.apple.com/documentation/devicecheck), two bits per device for promotional offers and fraud flags
- [Chrome: Device Bound Session Credentials](https://developer.chrome.com/docs/web-platform/device-bound-session-credentials), short-lived cookies renewed with a key held on the device
- [Google Account Help: Set up recovery options](https://support.google.com/accounts/answer/183723?hl=en), codes to previous recovery contacts for 7 days
- [New York Attorney General: Business guide for credential stuffing attacks](https://ag.ny.gov/publications/business-guide-credential-stuffing-attacks), compromised accounts found, re-authentication for every payment method
- [Stripe: Free trial abuse prevention](https://docs.stripe.com/radar/free-trial-abuse), common patterns and blocking high-risk trial starts
- [Stripe: Protect yourself from card testing](https://docs.stripe.com/disputes/prevention/card-testing), how it works, its consequences and layered controls
- [Twilio: Preventing toll fraud](https://www.twilio.com/docs/verify/preventing-toll-fraud), SMS pumping, geographic permissions, rate limits and conversion monitoring

**Data**

- [Cloudflare: Detecting CGNAT to reduce collateral damage](https://blog.cloudflare.com/detecting-cgn-to-reduce-collateral-damage/), users per shared address and how often those addresses are rate-limited
- [Google Research: Evaluating Login Challenges as a Defense Against Account Takeover](https://research.google/pubs/evaluating-login-challenges-as-a-defense-against-account-takeover/), how well challenge types block hijacking and how often legitimate users fail them
