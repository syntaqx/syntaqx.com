+++
title = "Building for Agents"
description = "Making a product AI agents can use safely: Markdown docs, errors that say what to do next, few MCP tools, delegated access, bot policy and evals."
category = "API Design"
order = 711
tags = ["api", "ai", "agents", "mcp", "developer-experience"]
+++

A customer asks their assistant to find last month's failed payouts and retry the safe ones. The assistant reads your docs, calls your API with the customer's permission, and reports back. You didn't build that agent, can't see its prompt and can't fix its mistakes. What you control is what it reads, what it can call, what your errors tell it, and how much damage a wrong call can do.

This page is about a product other people's agents use. An agent you run inside your own product is [AI Agents in the Product](/docs/building-blocks/ai-agents), and defending a model against manipulation is [AI & LLM Security](/docs/security/ai-security). Most of the work is ordinary API quality, which agents need more of: start from [API Principles](/docs/api-design/principles).

## How Agents Differ

- **They read at the moment of use.** A developer learns your API once. An agent arrives knowing an old version from training, or nothing, and reads just enough to make the next call.
- **Every byte costs.** Docs, tool definitions and responses all fill a limited context window, so a verbose response is paid for and crowds out the task.
- **They guess fluently.** Given a gap, an agent invents a plausible parameter. A person would have asked.
- **They retry with variations.** A failed call comes back reworded, perhaps with a new idempotency key, perhaps against another endpoint.
- **They act under someone else's authority** while reading text from strangers, and the person they act for may not be watching.

## What's a Standard and What's a Habit

Much advice in this area presents proposals as standards. As of December 2026:

| Thing | Status | Treat it as |
| --- | --- | --- |
| `robots.txt` | [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html), standards track | A published standard, voluntary for crawlers |
| `text/markdown` | Registered in [RFC 7763](https://www.rfc-editor.org/rfc/rfc7763.html), an informational RFC | A real media type; agents asking for it is a habit |
| OpenAPI | [Version 3.2.1](https://spec.openapis.org/oas/latest.html), September 2026 | An industry specification, safe to build on |
| Model Context Protocol (MCP) | [Revision 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog), in a [Linux Foundation project](https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation) | An open specification that still makes breaking changes |
| OAuth 2.1, which MCP builds on | [Internet-Draft](https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/) | A draft that mostly consolidates published RFCs |
| `Idempotency-Key` | [Internet-Draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) | A draft with a settled pattern behind it |
| Web Bot Auth | [Internet-Draft](https://datatracker.ietf.org/doc/draft-ietf-webbotauth-httpsig-protocol/) over a published standard, [RFC 9421](https://www.rfc-editor.org/rfc/rfc9421.html) | Worth verifying at the edge, not worth requiring |
| AI usage preferences | [Two Internet-Drafts](https://datatracker.ietf.org/wg/aipref/documents/) | Early; expect names to change |
| `llms.txt` | [A community proposal](https://llmstxt.org/), v2.1 | A cheap habit with thin evidence |

My rule: build on the first four, isolate the drafts behind code you can replace, and spend no more than an afternoon on a habit.

## Docs an Agent Can Use

What makes docs good for people makes them good for agents ([Documentation](/docs/development/documentation)). Agents add a question of delivery.

**Serve Markdown at a predictable URL.** For `/docs/refunds`, also serve `/docs/refunds.md`, generated from the same source. Return it from the normal URL too when a client asks with `Accept: text/markdown`, sent as `Content-Type: text/markdown; charset=utf-8` with `Vary: Accept`, so a cache never hands Markdown to a browser.

Who asks varies by client. A [February 2026 check of seven coding agents](https://www.checklyhq.com/blog/state-of-ai-agent-content-negotation/) found three sending a Markdown `Accept` header. On [one company's site](https://evilmartians.com/chronicles/which-ai-actually-reads-your-site-two-months-of-llm-traffic-measured) in September and October 2026, Claude Code asked for Markdown on 88% of its requests, while ChatGPT's user-triggered fetcher took HTML on 99%. So Markdown pays off for developer docs, and the HTML must still hold the full text without running JavaScript.

**Publish `llms.txt` as an index, and expect little from it.** The proposal describes a short Markdown file of links at the site root, or at [any subpath](https://llmstxt.org/) such as `/docs/llms.txt`, where the most specific file applies. The evidence that anything reads it is thin:

- Ahrefs looked at 137,210 domains in May 2026 and found that [97% of the files got no requests that month](https://ahrefs.com/blog/llmstxt-study/). Of the requests that came, AI retrieval bots made 1.1%.
- Google says Search [ignores the file](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), which neither helps nor harms ranking.

I'd still publish one for developer docs, because coding agents do fetch it and generating it costs almost nothing. I wouldn't hand-maintain it or sell it internally as a way to appear in AI answers; [AI Search Features](/docs/frontend/seo#ai-search-features) covers what does affect those.

**Prefer many small pages to one giant file.** A single dump of every page gets truncated: Claude Code's fetch tool, for one, [reads the first 100,000 characters](https://code.claude.com/docs/en/tools-reference#webfetch-tool-behavior) of a page. Give each product area its own index, one line per page saying what question the page answers.

**Write each page to survive alone.** An agent lands mid-site with no memory of your introduction, and its fetch tool may pass it a smaller model's answer about the page rather than the page.

- State the base URL, authentication, API version and units on every reference page, or link them at the top.
- Show the whole request, headers included, and the whole response. An ellipsis in an example gets filled in by invention.
- Put constraints beside the field they limit. "At most 100" three sections later is missed.

**Make failures useful.** A missing page returns a real `404`, never a `200` with an apology, and its body links to the docs index and the nearest match. Moved pages redirect. Heading anchors stay stable, because agents cite them and people click the citations.

Some agents drive the interface itself. They [read the accessibility tree](https://web.dev/articles/ai-agent-site-ux), so native buttons, labelled inputs and real links serve them and [people using assistive technology](/docs/frontend/accessibility) alike.

## The API Itself

**The OpenAPI document is the prompt.** Agents and tool generators read it literally. Give every operation a stable, descriptive `operationId` (`refundPayment`, not `postPaymentsIdRefunds2`), a description that says when to use it and when to use something else, enums instead of "a valid status", units on every number, and a schema for every error it can return. Lint for all of it ([API Reference from OpenAPI](/docs/development/documentation#api-reference-from-openapi)).

**Errors say what to do next.** A program branches on the status code, and a model also reads the message. Keep the [standard error shape](/docs/requests/error-responses) and write the message as the next instruction:

```json
{
  "message": "The refund is larger than what is left on this payment. Retry with an amount of 1500 or less.",
  "errors": {
    "amount": ["Must be at most 1500 cents: 5000 was charged and 3500 is already refunded."]
  }
}
```

Name the field, the limit and the operation that would succeed. When retrying can't help, say that too ("This payment is disputed and can't be refunded"), or the agent will keep trying variations.

**Reject what you don't recognize.** An unknown parameter should be a `422` that names it, not something silently ignored.

**Offer a dry run on consequential writes.** `dry_run=true` runs the same validation and permission checks and returns what would happen, with no side effect. It gives the agent something to show its user before acting. Two traps: a dry run must not consume the [idempotency key](/docs/requests/idempotency), and an endpoint without support must reject the flag, because ignoring it performs the write.

**Make retries safe without trusting the model.** A model that retries may generate a fresh key, which defeats the purpose. The key has to come from code: the SDK, the MCP server, or a preview the server issued that can be executed only once.

**Keep responses small by default.** Return a summary shape in lists, let callers ask for more with [field selection or expansion](/docs/api-design/resource-relationships), and hold the [page limits](/docs/requests/pagination#limits). An agent without a `status` filter reads every page to find three rows.

## When an MCP Server Is Worth It

MCP lets an assistant connect to your service, sign the user in and call your tools. It's a second interface to design, secure, version and support, so it needs a reason.

| Build one when | Skip it when |
| --- | --- |
| Your users work in assistants and won't write code | Your users are developers whose agents can run code |
| Tasks cross several endpoints and need your knowledge of the order | The API is small, and one call does one job |
| You need interactive sign-in and per-user permission from an assistant | Calls come from a server with its own credentials |

Either way the API comes first: an MCP server over a confusing API passes the confusion along.

### Few Tools, Shaped Like Tasks

Don't generate a tool per endpoint. Tool definitions take up context before any work starts, and choice gets harder as the list grows:

- Anthropic says Claude's ability to pick the right tool [degrades beyond 30 to 50 tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool).
- GitHub cut its Copilot toolset in VS Code from about 40 to 13 and reported [2 to 5 percentage points more success](https://blog.github.com/ai-and-ml/github-copilot/how-were-making-github-copilot-smarter-with-fewer-tools/) on two coding benchmarks.

Both are vendors measuring their own products. Loading tools on demand eases the cost, but not the confusion between near-duplicates.

My default is five to ten tools, each named for something a user would ask for: `find_failed_payouts`, not `list_payouts`, then `get_payout`, then `list_payout_errors`. Inside your own product I prefer [a couple of general tools](/docs/building-blocks/ai-agents#tools-not-database-access), because you own the loop and the checks around it. A public server is different: the client decides what to confirm by looking at the tool, and one generic `call_action` gives it no way to tell a lookup from a refund.

```json
{
  "name": "refund_payment",
  "description": "Refund part or all of one settled payment. Call preview_refund first and pass its preview_id. Not for disputed payments: use get_dispute.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "preview_id": {
        "type": "string",
        "description": "From preview_refund. Works once, expires after 10 minutes."
      }
    },
    "required": ["preview_id"],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": true,
    "openWorldHint": false
  }
}
```

- **Descriptions are instructions.** Say when to use the tool, when not to, what must come first and how long things last.
- **Annotate every tool.** Clients use the hints to decide what to confirm, and an unannotated tool is [presumed destructive and open-world](https://blog.modelcontextprotocol.io/posts/2026-03-16-tool-annotations/). They're hints: clients are told not to trust them from unknown servers, and your server enforces its rules regardless.
- **Split read from write.** One tool with a `mode` argument can't be annotated honestly.
- **Return structured results.** Declare an [`outputSchema`](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#output-schema), fill `structuredContent`, and repeat it as text for older clients.
- **Cap output.** Return the fields the next step needs plus IDs, and when you truncate, say how many were left out and which filter narrows it. Claude Code [limits tool responses to 25,000 tokens](https://www.anthropic.com/engineering/writing-tools-for-agents) by default; I'd aim for a small fraction of that.
- **Put everything in the result.** The model may never see HTTP headers, so the next cursor, the retry delay and the request ID belong in the body.
- **Return fixable failures as tool errors.** The specification separates [protocol errors from tool execution errors](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#error-handling), and it's the latter (`isError: true`) that clients should pass to the model.

### Versioning Tools

- **Add, don't repurpose.** New optional inputs are fine. A changed meaning gets a new tool name, with the old one kept working and pointing to its replacement.
- **Treat a reworded description as a release.** It changes behavior with no schema diff, so run the [evals](#test-with-real-agents) before shipping it.
- **Keep the protocol layer thin.** The 2026-07-28 revision [removed sessions and the opening handshake](https://modelcontextprotocol.io/specification/2026-07-28/changelog). Use an official SDK, keep business logic out of the handler, and support the older revisions your clients still send. State that spans calls lives behind an ID you issue, checked against the caller every time.

## Acting for Someone

Never ask users to paste an API key into an assistant. Use OAuth, as for any [third-party app](/docs/api-design/authentication#oauth-2-0-for-delegated-access). MCP's [authorization rules](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) profile OAuth 2.1 for this case, and the parts that fall to you are:

- **Publish protected resource metadata,** so a client finds your authorization server from a `401`.
- **Accept only tokens issued for your server.** Check the audience, and never pass the token on to another API.
- **Support Client ID Metadata Documents,** where the client's ID is a URL it controls. Dynamic client registration is [deprecated](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration) for new implementations.

Then keep the grant small:

- **Start read-only.** Ask for write scopes when a write is first attempted, with a `403` naming the scope. MCP lists wildcard scopes among the [common mistakes](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices#scope-minimization).
- **Let users narrow it** to one project, account or folder, plus a spending limit where money moves.
- **Expire access tokens within the hour** and rotate refresh tokens. Show each connected agent with its scopes and last use, and make revoking it take effect on the next request.
- **Keep both identities.** A delegated token should say who the user is and which client is acting. [RFC 8693](https://www.rfc-editor.org/rfc/rfc8693.html) defines the `act` claim for that.

### Confirmation You Can Trust

An assistant's own "Are you sure?" belongs to the assistant, and you can't see whether a person answered. A `confirm: true` parameter proves nothing, because the model sets it. For actions that move money, delete data, publish, or change who has access, I want approval through a channel the agent doesn't control:

1. The agent calls the preview and gets an ID, a plain summary and the exact effect.
2. Your service asks the user directly: a page on your site where they're signed in, or a push to your app. MCP's [URL mode elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation) can send them there, in clients that support it.
3. The approval is bound to that preview. A changed amount needs a new one.

Save this for what can't be undone, because people asked about every write approve without reading. Better still, make more actions reversible: archive instead of delete, draft instead of send.

## Protecting Yourself as the Provider

**Your customers' content is an attack path.** If strangers can write into your product (tickets, reviews, comments, file names, a customer's display name), an agent reading it may follow instructions planted there, using the access you granted. You can't filter this away ([Prompt Injection Is Unsolved](/docs/security/ai-security#prompt-injection-is-unsolved)), but you can make it less useful:

- Return third-party text in its own fields with the author and whether they're outside the account. Never splice it into a message, summary or error written in your voice.
- Strip what a person wouldn't see: HTML comments, hidden elements, zero-width characters.
- Offer a grant that excludes outside content, or one that can read but not send. An agent with private data, untrusted content and a way out has [all it needs to leak](/docs/security/ai-security#the-lethal-trifecta).

Workspaces, where all three are normal, get a full treatment in [Prompt Injection Through Shared Content](/books/workplace-and-collaboration/ai-agents-and-mcp#prompt-injection-through-shared-content).

**Plan for loops.** An agent stuck on an error can repeat it all night. Key [rate limits](/docs/requests/rate-limiting) on the user and the client together, so one runaway agent doesn't lock its owner out of your app. Weigh expensive operations more heavily, cap spending per grant, and cut off a client that repeats the same failing call. Never bill a customer for a loop you could have stopped.

**Record who really acted.** Every write carries the user, the OAuth client, the grant, the tool or operation, the request ID and any approval, in the [audit trail](/docs/building-blocks/audit-trails#automated-and-ai-decisions) and in the history users see: "Refunded by Dana via ExampleAssistant". The client's identity comes from its token. The name an MCP client sends about itself is useful for debugging and proves nothing.

## Crawler and Bot Policy

"AI bots" are three kinds of traffic, and one rule for all of them is usually wrong:

| Traffic | What it does | My default for a public site |
| --- | --- | --- |
| Search and retrieval crawlers | Index pages so an assistant can cite them | Allow |
| Training crawlers | Collect text for future models | A deliberate business decision, written down |
| User-triggered fetchers | Open a page because someone just asked | Allow, with normal rate limits |

The user agents to name in `robots.txt` are in [AI Search Features](/docs/frontend/seo#ai-search-features). Three things to know before writing the policy:

- **`robots.txt` is a request.** RFC 9309 says its rules "are not a form of access authorization." OpenAI says the rules [may not apply](https://developers.openai.com/api/docs/bots) to its user-triggered fetcher and Perplexity says its own [generally ignores them](https://docs.perplexity.ai/guides/bots), while Anthropic says [all three of its bots honor them](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler). Content that mustn't be read needs a login.
- **A user agent is a claim.** Verify it against the operator's published IP ranges, or with a signature where the bot sends one. Cloudflare, for example, [verifies Web Bot Auth signatures](https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/) for registered bots. A valid signature says who is calling, not that they're welcome.
- **Your firewall may already be deciding.** A bot rule or JavaScript challenge in front of the docs or API blocks the agents you wrote them for. Exempt docs from challenges, give API clients [a path that never sees one](/docs/security/edge-protection#bots-challenges-and-accessibility), and test both from outside your network.

## When the Agent Is Buying

Shopping has protocols of its own for catalogs, carts and checkout, and they're changing quickly. The rules above still hold: the seller's server computes the price, enforces every restriction, and hands the buyer back to a page it controls when the agent can't finish. [Agentic & AI Shopping](/books/commerce/agentic-commerce) covers the protocols, product feeds and liability.

## Test With Real Agents

Write about twenty tasks in a customer's words ("refund the duplicate charge on Dana's last order"), give an agent a fresh test account and only your public docs and tools, and grade the result.

- **Grade the end state in code.** One refund exists, for the right amount, on the right payment. How the agent got there can vary.
- **Include tasks that should fail:** a forbidden action, a missing scope, an ambiguous request, and a record with planted instructions. Passing means nothing was changed.
- **Run several models and clients, several times each,** because the same prompt can pass once and fail the next time.
- **Track success, wrong writes, calls and tokens per task.** A wrong write weighs more than any number of failures.
- **Read the transcripts.** Where the agent guessed, the docs had a gap. Where it picked the wrong tool, two descriptions overlap.

Run the set when docs, tools, descriptions or errors change, and when a major model ships. [Evals Are Tests](/docs/building-blocks/llm-features#evals-are-tests) covers the mechanics.

In production, watch what agents do: error rate per operation and client, repeated identical failures, unknown parameters (each one is a feature agents expected), Markdown requests and docs `404`s. These measure use; only the evals and your customers can tell you about success.

## What I'd Do First

1. **Run five tasks with an agent** against what exists today. It takes an hour and reorders the rest of this list.
2. **Check the edge.** Fetch the docs and call the API as an agent would, and fix whatever blocks it.
3. **Fix the errors and the OpenAPI document** for the operations those tasks touched.
4. **Serve Markdown** by suffix and by `Accept`, and generate `llms.txt` while you're there.
5. **Make writes safe:** idempotency everywhere, dry runs where a mistake hurts.
6. **Add OAuth with narrow scopes, and record the client on every write,** before inviting agents to act for users.
7. **Build an MCP server** only if those users live in assistants, with a handful of read tools first.

## Checklist

- **Docs** are available as Markdown at stable URLs, complete on each page, with honest `404`s.
- **Every operation** has an ID, a description that says when to use it, and typed errors.
- **Errors** name the limit and the next step, and unknown parameters are rejected.
- **Consequential writes** have a dry run, a key generated by code, and approval outside the agent.
- **MCP tools** are few, named for tasks, annotated, bounded in size, and versioned by addition.
- **Grants** are per user and per client, read-only at first, short-lived, and revocable at once.
- **Third-party text** is labelled and kept out of your own words.
- **Limits, spending caps and audit records** identify the client as well as the user.
- **Crawler policy** separates search, training and user-triggered traffic.
- **Evals** run on every change to docs, tools, descriptions or errors.

## References

**Specifications**

- [Model Context Protocol: Key changes, 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog), the stateless protocol, deprecations and the twelve-month deprecation window
- [Model Context Protocol: Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools), tool definitions, output schemas, structured content, state handles and the two kinds of error
- [Model Context Protocol: Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization), protected resource metadata, audience checks and scope challenges
- [Model Context Protocol: Client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration), Client ID Metadata Documents and the deprecation of dynamic registration
- [Model Context Protocol: Elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation), form and URL modes, and what must not be asked for in a form
- [OpenAPI Specification](https://spec.openapis.org/oas/latest.html), version 3.2.1 (10 September 2026)
- [RFC 7763: The text/markdown Media Type](https://www.rfc-editor.org/rfc/rfc7763.html), an informational registration with a required `charset`
- [RFC 8693: OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693.html), delegation versus impersonation and the `act` claim
- [RFC 9309: Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309.html), crawl rules that aren't access authorization
- [RFC 9421: HTTP Message Signatures](https://www.rfc-editor.org/rfc/rfc9421.html), the signing standard under Web Bot Auth

**Drafts and proposals**

- [HTTP Message Signatures for Bots](https://datatracker.ietf.org/doc/draft-ietf-webbotauth-httpsig-protocol/), the Web Bot Auth working group draft, revision 01 (October 2026)
- [IETF AIPREF working group documents](https://datatracker.ietf.org/wg/aipref/documents/), the AI usage vocabulary and how it attaches to content
- [The Idempotency-Key HTTP Header Field](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/), revision 09 (November 2026)
- [The OAuth 2.1 Authorization Framework](https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/), revision 18 (December 2026)
- [The /llms.txt file](https://llmstxt.org/), the proposal, with subpaths and Markdown URLs; its [changes page](https://llmstxt.org/changes.html) dates v2.1 to November 2026

**Reference**

- [Anthropic: Does Anthropic crawl data from the web?](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), its three user agents and `robots.txt`
- [Anthropic: Tool search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool), the cost of large tool sets and loading tools on demand
- [Claude Code: Tools reference](https://code.claude.com/docs/en/tools-reference#webfetch-tool-behavior), how its fetch tool reads and truncates pages
- [Cloudflare: Web Bot Auth](https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/), verifying signed bots at the edge
- [Google: Optimizing for generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), Search ignoring `llms.txt`
- [Linux Foundation: Formation of the Agentic AI Foundation](https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation), MCP's move in December 2025
- [MCP blog: Tool annotations](https://blog.modelcontextprotocol.io/posts/2026-03-16-tool-annotations/), the defaults and what the hints can't do
- [MCP: Security best practices](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices), token passthrough, state handles and scope minimization
- [OpenAI: Crawlers](https://developers.openai.com/api/docs/bots), its user agents and published IP ranges
- [Perplexity: Crawlers](https://docs.perplexity.ai/guides/bots), its user-triggered fetcher and `robots.txt`
- [web.dev: Agent-friendly sites](https://web.dev/articles/ai-agent-site-ux), semantic HTML and the accessibility tree

**In practice**

- [Ahrefs: llms.txt study](https://ahrefs.com/blog/llmstxt-study/), requests to the file across 137,210 domains in May 2026
- [Anthropic: Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents), fewer tools, bounded output, actionable errors and evaluation
- [Checkly: Content negotiation for AI agents](https://www.checklyhq.com/blog/state-of-ai-agent-content-negotation/), the `Accept` headers seven coding agents sent in February 2026
- [Evil Martians: Which AI actually reads your site?](https://evilmartians.com/chronicles/which-ai-actually-reads-your-site-two-months-of-llm-traffic-measured), one site's agent traffic in September and October 2026
- [GitHub: Making Copilot smarter with fewer tools](https://blog.github.com/ai-and-ml/github-copilot/how-were-making-github-copilot-smarter-with-fewer-tools/), about 40 tools to 13 and the benchmark effect
