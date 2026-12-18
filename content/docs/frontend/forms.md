+++
title = "Forms & Validation"
description = "Native inputs first, validation that waits until people are done, server errors mapped onto fields, accessible error messages, and forms that never lose work."
category = "Frontend"
order = 404
tags = ["forms", "validation", "accessibility", "frontend"]
+++

Forms are where users give you money, data and time. A field that rejects valid input, an error that doesn't say what's wrong, a submit that wipes what someone typed: each makes a willing user give up.

## Native HTML First

Whatever the browser handles, you don't build, test or get wrong.

- **A visible `<label>` for every input,** connected with `for`/`id`. Clicking it focuses the field, screen readers announce it, and unlike a placeholder it stays after typing starts.
- **The right `type`.** `email`, `tel`, `url` and `number` change the mobile keyboard, so a phone number gets a keypad. What the server does with those values is in [Phone Numbers & Email Addresses](/docs/fundamentals/phones-and-emails).
- **`autocomplete` with real tokens.** `given-name`, `email`, `street-address`, `postal-code`, `cc-number`, `one-time-code` and the rest are defined by the [HTML standard](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html) and let the browser fill a whole checkout in one tap. Wrong tokens, or `off`, make people retype what their browser knows (on login fields most browsers ignore `off` anyway, so password managers keep working, per [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete)).
- **Constraint attributes** (`required`, `minlength`, `pattern`, `min`, `max`) give you [constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation) and the `:invalid` state for free, with the rules in the markup.

## When to Validate

Validating on every keystroke flags people as wrong while still typing ("Invalid email" after the first letter), which trains them to ignore the messages that matter.

I validate when the person has finished: on submit, and optionally when they leave a field they've already corrected once. The [GOV.UK Design System](https://design-system.service.gov.uk/patterns/validation/), built on research with people who aren't comfortable online, validates only on submit. The exception is feedback that guides rather than judges: a character count nearing its limit, or password strength.

## The Server Is the Source of Truth

Client-side validation is a courtesy: fast feedback for obvious cases, but bypassable, and blind to whether the email is already registered or the coupon just expired. The server validates everything, every time, so the form treats server errors as a first-class path. The API returns field-level failures as a `422` with an `errors` object keyed by field ([Error Responses](/docs/requests/error-responses)):

```json
{
  "message": "The given data was invalid.",
  "errors": {
    "email": ["An account with this email already exists."],
    "address.postal_code": ["The postal code doesn't match the city."]
  }
}
```

The form shows each message on its field, exactly like a client-side error. A `400` or `5xx` isn't about any field, so it becomes a form-level message. One consistent `errors` object means one piece of form code handles every endpoint.

## Error Messages That Fix the Problem

An error message's job is getting the person to a valid submission. "Invalid input" fails it; "Enter a date in the format 31/12/2026" does it.

- **Say what's wrong and how to fix it,** in the person's terms. "The end date is before the start date: choose a date after March 3", not "Validation failed: date_range.invalid".
- **Don't blame.** "Enter your postcode" beats "You didn't enter a postcode".
- **Be specific to the field and the rule** that failed. A generic message hides which of three rules broke.

WCAG makes the first two requirements: errors must be identified and described in text ([3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html)), and where a correction is known it should be suggested ([3.3.3](https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html)).

## Accessible Errors

A red border tells only sighted users something is wrong. These are the form-specific parts of [Accessibility](/docs/frontend/accessibility).

- **Text, not just color.** Every error has a message, ideally with an icon too.
- **Attach the message to its field** with `aria-describedby`, so a screen reader announces it when the field gets focus, and mark the field with `aria-invalid="true"` ([MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-invalid)).
- **After a failed submit, move focus** to an error summary at the top linking to each field (long forms) or to the first invalid field (short ones), so keyboard and screen reader users land on the problem, not on a submit button that silently did nothing. GOV.UK's [error summary](https://design-system.service.gov.uk/components/error-summary/) is well tested, and it prefixes the page title with "Error:" so the problem is announced immediately.

## Never Lose Work

The most expensive form bug clears the form: ten minutes on an application, one field fails, back to blank.

- **Keep every value on failure,** client-side and server-side.
- **Don't make people re-enter what they already gave you** in the same flow ([WCAG 3.3.7, Redundant Entry](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html)). Carry the shipping address into billing with a checkbox, not a retype.
- **Save drafts of long forms** locally or on the server as people go, so a crash, expired session or closed tab doesn't erase work.
- **Split long forms into steps,** one topic each, and let people go back without losing later answers. Steps lighten memory load and keep errors to one page.

## Double Submits

People double-click, and when a network drops the response after the server did the work, they click again. If submitting creates an order or payment, that creates two. Disabling the button in flight stops the double click, not the retry after a lost response, which is what charges cards twice. Generate an [idempotency key](/docs/requests/idempotency) when the form is first shown and send it with every attempt: the button state is a courtesy; the key is the guarantee.

## Password Managers and Paste

Blocking paste on password fields, or breaking autofill with unusual markup, pushes people toward short passwords they can type from memory, the opposite of the intent. NIST's [digital identity guidelines](https://pages.nist.gov/800-63-4/sp800-63b.html) say verifiers SHALL allow password managers and autofill and SHOULD permit paste, and WCAG 2.2's [Accessible Authentication](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) criterion treats paste and password managers as the way to avoid making people memorize or transcribe anything.

Use `autocomplete="current-password"` on sign-in and `new-password` on sign-up and password changes, so managers know whether to fill or generate; `one-time-code` lets the platform offer the code from an SMS without switching apps.

## References

**Specifications**

- [WHATWG: HTML, Autofill](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html), the autocomplete tokens and how browsers use them
- [W3C: Understanding WCAG 2.2, Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html), errors described in text
- [W3C: Understanding WCAG 2.2, Error Suggestion](https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html), suggesting how to fix an error
- [W3C: Understanding WCAG 2.2, Redundant Entry](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html), not asking for the same information twice
- [W3C: Understanding WCAG 2.2, Accessible Authentication (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html), paste and password managers in sign-in
- [NIST SP 800-63B: Authentication and Authenticator Management](https://pages.nist.gov/800-63-4/sp800-63b.html), allowing password managers, autofill and paste

**Reference**

- [MDN: autocomplete](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete), token list and browser behavior on login fields
- [MDN: Constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation), built-in validation attributes and states
- [MDN: aria-invalid](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-invalid), marking a field as invalid
- [MDN: aria-describedby](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-describedby), connecting an error message to its field
- [W3C WAI: Forms tutorial, user notifications](https://www.w3.org/WAI/tutorials/forms/notifications/), accessible success and error notifications

**In practice**

- [GOV.UK Design System: Validation](https://design-system.service.gov.uk/patterns/validation/), validating on submit and keeping what users entered
- [GOV.UK Design System: Error summary](https://design-system.service.gov.uk/components/error-summary/), the summary, focus management and the "Error:" title prefix
- [web.dev: Sign-in form best practices](https://web.dev/articles/sign-in-form-best-practices), autocomplete and password manager friendly markup
