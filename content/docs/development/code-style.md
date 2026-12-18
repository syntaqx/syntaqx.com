+++
title = "Code Style & Conventions"
nav_title = "Code Style"
description = "Formatters and linters settle style in CI; naming, errors wrapped and mapped at the boundary, structured logs, context passed first, and comments that say why."
category = "Development"
order = 132
tags = ["code-style", "go", "rust", "typescript", "linting", "errors", "process"]
+++

Code style has two halves, and teams usually spend their energy on the wrong one. Layout, spacing, import order and brace placement draw opinions, but no outage ever came from a tab. The conventions that matter are the ones a formatter can't decide: what a package is called, what an error carries when it reaches the top, what gets logged and where, how a deadline reaches the database call. My rule: hand the first half entirely to tools, so human attention goes to the second.

The examples use Go and Rust for services and TypeScript for the frontend, but the principles carry to any language with a formatter and a linter.

## My Default

- **A formatter decides layout, with its defaults, and CI fails on any diff.** `gofmt`, `rustfmt`, Prettier.
- **Linters run as required checks with zero warnings.** A warning is either fixed or its rule is turned off; a suppression names the rule and says why.
- **Review never argues about anything a tool could enforce.** A style comment is a missing rule.
- **Each language's own conventions, not a house style.** Effective Go and Go Code Review Comments, the Rust API Guidelines, `typescript-eslint`'s shared configs.
- **Errors are wrapped with context on the way up, never swallowed, and mapped to an API error once, at the boundary.**
- **Structured logs** through `log/slog` and `tracing`, with the request's context attached.
- **Go passes `context.Context` as the first argument;** Rust bounds every call with a timeout and cancels by dropping.
- **Comments explain why.** The code says what.

## Tools Settle Style

[Repositories](/docs/development/repositories#formatting-and-linting) has the tool table, CI commands, pre-commit setup and the `.editorconfig` every repository starts with. The reason is a Go proverb: "Gofmt's style is no one's favorite, yet gofmt is everyone's favorite." When the output looks wrong, Effective Go says: "rearrange your program (or file a bug about `gofmt`), don't work around it."

EditorConfig covers what formatters don't reach: indentation, line endings and the final newline in YAML, Makefiles, shell scripts and anything else without its own formatter. Vim, Neovim, Emacs, Xcode, Helix and other editors read it without a plugin.

### Linters and Warnings

Formatters change layout; linters find code that compiles and is wrong. I run each language's standard set plus a few rules, rather than starting from "everything on" and spending a week turning rules off.

- **Go.** `go vet` reports "suspicious constructs", using "heuristics that do not guarantee all reports are genuine problems"; `go test` already runs a "high-confidence subset" of it on every test run. [golangci-lint](https://golangci-lint.run/) runs `vet`, Staticcheck and the rest in one pass; I start from its `standard` set and add `errorlint`, which checks "whether fmt.Errorf uses the %w verb for formatting errors", and `nolintlint`, so every suppression says what and why.
- **Rust.** Clippy's default group, `clippy::all`, covers correctness (deny), suspicious, style, complexity and perf (warn). `pedantic` is "rather strict or have occasional false positives", and `restriction` "should, _emphatically_, not be enabled as a whole". I pick single restriction lints instead: `unwrap_used` in service code, so a panic on a `None` is a written-down choice. Since Rust 1.74, the `[lints]` table in `Cargo.toml` keeps these settings in the repository, not a CI flag.
- **TypeScript.** `"strict": true` in `tsconfig.json`, turning on the whole strict family, including `useUnknownInCatchVariables` (a caught value is `unknown`, not `any`). [typescript-eslint](https://typescript-eslint.io/users/configs/) with `strictTypeChecked`, or `recommendedTypeChecked` for a codebase not ready yet. The type-checked configs include `no-floating-promises`, catching TypeScript's most common silent failure: a promise nobody awaits, whose rejection nobody sees.

```yaml
# .golangci.yml
version: "2"
linters:
  default: standard
  enable:
    - errorlint
    - nolintlint
  settings:
    nolintlint:
      require-explanation: true
      require-specific: true
```

```toml
# Cargo.toml
[lints.rust]
unsafe_code = "forbid"

[lints.clippy]
unwrap_used = "warn"
```

```js
// eslint.config.js
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig({
  files: ["**/*.{ts,tsx}"],
  extends: [js.configs.recommended, tseslint.configs.strictTypeChecked],
  languageOptions: { parserOptions: { projectService: true } },
});
```

**Warnings are errors in CI.** A tolerated warning becomes one of two hundred, and the two hundred and first, the one that matters, is invisible. So the build fails on any warning (`cargo clippy -- -D warnings`, golangci-lint's non-zero exit, `eslint --max-warnings 0`) and the codebase stays at zero. A rule that fires on reasonable code is turned off repository-wide with a comment saying why, not suppressed in fifty places.

**A suppression is local, specific and explained.** In Go, `//nolint:errcheck // reason` (a directive, so no space after `//`), with `nolintlint` requiring the linter name and explanation. In Rust, `#[expect(clippy::lint, reason = "...")]` rather than `#[allow]`: an expectation no longer needed raises `unfulfilled_lint_expectations`, so stale suppressions clean themselves up. In TypeScript, `// eslint-disable-next-line rule -- reason`.

### What Review Doesn't Argue About

[Commits, PRs & Code Review](/docs/development/commits-and-reviews#reviewing) puts style last, and Google's reviewer guide says "Don't block CLs from being submitted based only on personal style preferences." I go further: if a tool can enforce it, review doesn't mention it.

- **Layout of any kind.** Line length, wrapping, spacing, import order, trailing commas.
- **Anything a linter has a rule for.** If the rule is off, the conversation is about turning it on, in its own PR, for the whole codebase.
- **Preferences between equivalent idioms.** `for` versus `map`, early return versus `else` where the language's guide doesn't pick one. A `nitpick:` label at most, never blocking.

Review is for: whether the design is right, errors carry enough to debug, names say what things are, tests prove the change, and the one-way doors. When the same comment appears in three reviews, the fix is a lint rule or a line in the [agent instructions file](/docs/development/ai-assisted-development#standards-live-in-the-repo), not a fourth comment. Style-only changes, like reformatting a file, go in their own PR so the behavior change beside them stays readable.

## Naming

Names follow the language, not a cross-language house style: a Go developer reading Go expects Go.

| | Go | Rust |
| --- | --- | --- |
| Source | [Effective Go](https://go.dev/doc/effective_go#names), [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments) | [Rust API Guidelines: Naming](https://rust-lang.github.io/api-guidelines/naming.html) |
| Multiword names | `MixedCaps` or `mixedCaps`, never underscores; exported is capitalized | `UpperCamelCase` for types and traits, `snake_case` for functions and variables, `SCREAMING_SNAKE_CASE` for constants |
| Acronyms | One case throughout: `URL`, `userID`, `ServeHTTP` | One word: `Uuid`, `HttpClient`, `is_xid_start` |
| Getters | `Owner()`, not `GetOwner()` | `owner()`, not `get_owner()` |
| Conversions | | `as_` (free, borrowed), `to_` (expensive), `into_` (consumes) |
| Packages and modules | Lowercase, one word; never `util`, `common`, `misc`, `api` or `types` | `snake_case` |
| One-method interfaces | Method name plus `-er`: `Reader`, `Formatter` | |
| Receivers | Short and consistent, never `me`, `this` or `self` | `self` |

Beyond the tables, the rules I check in review:

- **The package name is part of every call.** `invoice.New`, not `invoice.NewInvoice`; `http.Client`, not `http.HTTPClient`. A name that repeats its package reads twice at every call site.
- **Length follows scope.** `i` in a three-line loop, `pendingRefunds` for a field that lives across a file. A long name in a short scope is noise; a short name in a long scope is a puzzle.
- **Name the thing, not the type.** `deadline`, not `t`; `customers`, not `customerSlice`. Units go in the name when the type doesn't carry them: `timeoutMs` only where a `time.Duration` or `Duration` can't be used.
- **Wire and storage names are separate decisions.** JSON fields follow [API Naming Conventions](/docs/api-design/naming-conventions) and columns follow [Database Naming Conventions](/docs/database/naming-conventions), whatever the code calls them.

## Package and Module Layout

The repository layout (`cmd/` and `internal/` for Go, a Cargo workspace under `crates/`) is in [Repositories](/docs/development/repositories#layout). Inside a module:

- **Package by domain, not by layer.** `invoice`, `payment`, `customer`, each holding its types, storage and logic, rather than `models`, `handlers` and `services` that every change touches all three of. Go Code Review Comments names the anti-pattern: "Avoid meaningless package names like util, common, misc, api, types, and interfaces."
- **Unexported by default.** Lowercase in Go, `pub(crate)` rather than `pub` in Rust. Every exported name is API a caller can come to depend on.
- **A small public surface per package.** An exported list that outgrows a screen is usually two packages.
- **Interfaces belong to the consumer** in Go: declared next to the calling code, as small as the caller needs, not next to the implementation "in case".

## Errors

Error handling is where convention most directly becomes reliability. My rules hold in both languages:

- **Never swallow an error.** "Do not discard errors using `_` variables" (Go Code Review Comments). In Rust, `Result` is `#[must_use]` and the compiler warns when one is ignored; `let _ =` silences it and is the same mistake. If ignoring an error is correct, the line says why.
- **Add context on the way up.** Each layer says what it was trying to do (`load invoice 123: connection refused`), so the top-level message reads as a path to the failure. Go error strings "should not be capitalized ... or end with punctuation", because they get wrapped into sentences.
- **Handle it or return it, not both.** Logging and returning puts the same failure in the logs three times from three layers. The boundary logs it once.
- **Panics are for bugs,** not errors a caller could handle: "Don't use panic for normal error handling. Use error and multiple return values." In Rust, `expect("why this can't fail")` on an invariant, `?` on everything else.
- **Map to an API error once, at the boundary.** The handler picks the status code and [error response](/docs/requests/error-responses) by testing for the domain errors it knows. Anything else is a `500` with a generic message and the full chain in the log; internal error text never reaches a client.

In Go, wrap with `fmt.Errorf("...: %w", err)` and test with `errors.Is` for a sentinel value or `errors.AsType` (Go 1.26, a generic, "type-safe, faster" `errors.As`) for a type. Wrapping is a promise: the Go team's advice is "Wrap an error to expose it to callers. Do not wrap an error when doing so would expose implementation details," because "wrapping an error makes that error part of your API." A store that wraps `sql.ErrNoRows` has made `database/sql` part of its contract; one that translates it to its own `ErrNotFound` hasn't.

In Rust, the split is by kind of code. From thiserror's README: "Use thiserror if you care about designing your own dedicated error type(s) so that the caller receives exactly the information that you choose in the event of failure. This most often applies to library-like code. Use Anyhow if you don't care what error type your functions return, you just want it to be easy. This is common in application-like code." So a crate other code calls returns a `thiserror` enum a caller can `match` on; a binary's `main` and top-level glue return `anyhow::Result` and add context with `.context()` and `.with_context()`. A public function documents its errors in an `# Errors` section, per the API Guidelines.

The same request in both, from store to HTTP response:

```go tab="Go"
// ErrNotFound is part of the package's API: callers test for it with errors.Is.
var ErrNotFound = errors.New("invoice not found")

func (s *Store) Invoice(ctx context.Context, id string) (*Invoice, error) {
	var inv Invoice
	err := s.db.QueryRowContext(ctx, `SELECT id FROM invoices WHERE id = $1`, id).Scan(&inv.ID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound // translate: callers shouldn't depend on database/sql
	}
	if err != nil {
		return nil, fmt.Errorf("load invoice %s: %w", id, err)
	}
	return &inv, nil
}

func (a *API) getInvoice(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	inv, err := a.store.Invoice(ctx, r.PathValue("id"))
	switch {
	case errors.Is(err, ErrNotFound):
		writeError(w, http.StatusNotFound, "Invoice not found.")
		return
	case err != nil:
		a.log.ErrorContext(ctx, "get invoice failed", "error", err)
		writeError(w, http.StatusInternalServerError, "Something went wrong.")
		return
	}
	writeJSON(w, http.StatusOK, inv)
}
```

```rust tab="Rust"
#[derive(Debug, thiserror::Error)]
pub enum StoreError {
    #[error("invoice {0} not found")]
    NotFound(String),
    #[error("load invoice {id}")]
    Io {
        id: String,
        #[source]
        source: std::io::Error,
    },
}

impl Store {
    /// Loads one invoice.
    ///
    /// # Errors
    ///
    /// [`StoreError::NotFound`] if no invoice has this ID, [`StoreError::Io`] if it can't be read.
    pub async fn invoice(&self, id: &str) -> Result<Invoice, StoreError> {
        match tokio::fs::read_to_string(self.dir.join(id)).await {
            Ok(_body) => Ok(Invoice { id: id.to_owned() }),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                Err(StoreError::NotFound(id.to_owned()))
            }
            Err(source) => Err(StoreError::Io {
                id: id.to_owned(),
                source,
            }),
        }
    }
}

#[tracing::instrument(skip(store))]
async fn get_invoice(State(store): State<&'static Store>, Path(id): Path<String>) -> Response {
    match store.invoice(&id).await {
        Ok(inv) => Json(json!({ "id": inv.id })).into_response(),
        Err(StoreError::NotFound(_)) => error(StatusCode::NOT_FOUND, "Invoice not found."),
        Err(err) => {
            tracing::error!(error = &err as &dyn std::error::Error, "get invoice failed");
            error(StatusCode::INTERNAL_SERVER_ERROR, "Something went wrong.")
        }
    }
}
```

In TypeScript, a caught value is `unknown` under `strict`, so the handler checks it (`err instanceof Error`) before reading a message, and the lint rule above ensures a rejected promise is caught at all. What the screen shows on failure is in [Error States](/docs/frontend/error-states).

## Logging

What a log line contains, its level and what it must never include are in [Logs](/docs/observability/logs). The code conventions:

- **One structured logger per language.** `log/slog` in Go with a JSON handler; `tracing` in Rust with a JSON subscriber. No `fmt.Println`, `println!` or `console.log` in service code, which linters enforce (`forbidigo` in golangci-lint, `clippy::print_stdout`, ESLint's `no-console`).
- **Pass the context.** slog's `*Context` methods (`InfoContext`, `ErrorContext`) hand the request's context, which carries trace and request IDs, to the handler; the slog docs recommend passing a context "if one is available". In Rust, `#[tracing::instrument]` opens a span per call, and every event inside inherits the span's fields.
- **Constant message, data in fields.** `slog.Info("invoice paid", "invoice_id", id)`; `tracing::info!(invoice_id = %id, "invoice paid")`, where `%` records a field with `Display` and `?` with `Debug`.
- **The error is a field,** not interpolated into the message, so every occurrence of the same failure groups together.
- **Skip what shouldn't be recorded.** `#[instrument]` records every argument by default; `skip(...)` keeps request bodies, secrets and large values out.

## Context and Cancellation

In Go, the `context` package states the convention: "Do not store Contexts inside a struct type; instead, pass a Context explicitly to each function that needs it. The Context should be the first parameter, typically named ctx." Never pass `nil` (use `context.TODO()` while plumbing one through), and use context values "only for request-scoped data that transits processes and APIs, not for passing optional parameters to functions."

Rust has no single equivalent. Dropping a future cancels it, so a deadline is `tokio::time::timeout` around the call, and cancellation that must reach a background task uses `tokio_util`'s `CancellationToken` and its child tokens. Request-scoped data for logs and traces rides on the current `tracing` span, not a parameter.

```go tab="Go"
// Charge calls the processor with the caller's deadline, capped at ten seconds.
func (s *Service) Charge(ctx context.Context, req ChargeRequest) (*Charge, error) {
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	c, err := s.processor.Charge(ctx, req)
	if err != nil {
		return nil, fmt.Errorf("charge: %w", err)
	}
	return c, nil
}
```

```rust tab="Rust"
impl Service {
    /// Calls the processor, giving up after ten seconds.
    /// Dropping the returned future cancels the call.
    pub async fn charge(&self, req: &ChargeRequest) -> anyhow::Result<Charge> {
        tokio::time::timeout(Duration::from_secs(10), self.processor.charge(req))
            .await
            .context("charge: timed out")?
            .context("charge")
    }
}
```

Timeout lengths and what to retry are in [Retries & Timeouts](/docs/architecture/retries-and-timeouts#every-call-has-a-timeout).

## Comments Explain Why

Google's reviewer guide: "Usually comments are useful when they explain why some code exists, and should not be explaining what some code is doing." A comment restating the code goes stale at the first change; one recording a reason (the processor sheds load during settlement, the lock is held across this call, the provider doesn't always rotate the token) says what the code can't.

- **When a comment is needed to explain what,** the code usually wants a better name or a smaller function first.
- **Doc comments are different:** they describe what an exported item does and how to use it. In Go, "Comments documenting declarations should be full sentences," starting with the name. In Rust, `///` with `# Errors`, `# Panics` and, for `unsafe` functions, `# Safety` sections.
- **`TODO` carries an owner or an issue link.** An anonymous `TODO` is [tech debt](/docs/development/tech-debt) nobody can find.
- **The commit message carries the history.** Why a line changed belongs in the [commit body](/docs/development/commits-and-reviews#conventional-commits), not a comment narrating past versions.

Longer-form docs, from the README to architecture notes, are in [Documentation](/docs/development/documentation).

## Checklist

- Formatter with defaults, checked in CI; EditorConfig for everything else.
- Linters as required checks: golangci-lint `standard` plus `errorlint` and `nolintlint`, Clippy with `-D warnings`, TypeScript `strict` and `typescript-eslint` type-checked.
- Zero warnings; every suppression names the rule and gives a reason (`#[expect]` in Rust).
- No review comments about anything a tool can enforce; repeated comments become rules.
- Names follow Effective Go, Go Code Review Comments and the Rust API Guidelines; no `util` or `common` packages.
- Errors wrapped with context, never discarded, logged once, mapped to the API's error shape at the boundary.
- Libraries return typed errors (`thiserror`); binaries use `anyhow`.
- `slog` and `tracing`, with context passed and data in fields.
- `ctx context.Context` first in Go; timeouts and cancellation tokens in Rust.
- Comments say why; doc comments on every exported item.

## References

**Reference**

- [Effective Go](https://go.dev/doc/effective_go), names, getters, MixedCaps and `gofmt`
- [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments), contexts first, error strings, discarded errors, package and receiver names, comment sentences
- [Go: package context](https://pkg.go.dev/context), passing a Context first and never storing it in a struct
- [Go: package errors](https://pkg.go.dev/errors), wrapping with `%w`, `Is`, `As` and `AsType`
- [Go 1.26 release notes](https://go.dev/doc/go1.26), `errors.AsType`
- [Go: package log/slog](https://pkg.go.dev/log/slog), structured logging and the `*Context` methods
- [Go: cmd/vet](https://pkg.go.dev/cmd/vet), suspicious constructs and its heuristics
- [Go: go test](https://pkg.go.dev/cmd/go#hdr-Test_packages), the high-confidence `vet` subset every test run includes
- [golangci-lint: configuration file](https://golangci-lint.run/docs/configuration/file/), `linters.default: standard`
- [golangci-lint: linter settings](https://golangci-lint.run/docs/linters/configuration/), `errorlint` and `nolintlint`
- [golangci-lint: false positives](https://golangci-lint.run/docs/linters/false-positives/), the `//nolint` directive
- [Rust API Guidelines: Naming](https://rust-lang.github.io/api-guidelines/naming.html), casing, conversions and getters
- [Rust API Guidelines: Documentation](https://rust-lang.github.io/api-guidelines/documentation.html), `# Errors`, `# Panics` and `# Safety` sections
- [Rust std: Result](https://doc.rust-lang.org/std/result/), `#[must_use]` and the `?` operator
- [Rust Reference: lint check attributes](https://doc.rust-lang.org/reference/attributes/diagnostics.html), `#[expect]` and `reason`
- [Cargo: the lints table](https://doc.rust-lang.org/cargo/reference/manifest.html#the-lints-section), lint levels in `Cargo.toml`
- [Clippy](https://doc.rust-lang.org/clippy/), lint groups and the warning against enabling `restriction` wholesale
- [thiserror](https://github.com/dtolnay/thiserror), derived error types and the comparison to anyhow
- [anyhow](https://docs.rs/anyhow/latest/anyhow/), application errors and `Context`
- [tracing](https://docs.rs/tracing/latest/tracing/), spans, events, `#[instrument]` and field sigils
- [tokio-util: CancellationToken](https://docs.rs/tokio-util/latest/tokio_util/sync/struct.CancellationToken.html), cancellation across tasks
- [TypeScript: strict](https://www.typescriptlang.org/tsconfig/#strict), the strict family and `useUnknownInCatchVariables`
- [typescript-eslint: shared configs](https://typescript-eslint.io/users/configs/), `recommendedTypeChecked` and `strictTypeChecked`
- [typescript-eslint: no-floating-promises](https://typescript-eslint.io/rules/no-floating-promises/), unhandled promises
- [EditorConfig](https://editorconfig.org/), shared editor settings and native support

**In practice**

- [Go Proverbs](https://go-proverbs.github.io/), "Gofmt's style is no one's favorite, yet gofmt is everyone's favorite"
- [Go blog: Working with Errors in Go 1.13](https://go.dev/blog/go1.13-errors), when to wrap and when not to
- [Google Engineering Practices: What to look for in a code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html), comments that explain why, and not blocking on style preferences
