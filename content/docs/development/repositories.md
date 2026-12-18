+++
title = "Repositories & Local Development"
nav_title = "Repos & Local Dev"
description = "A monorepo by default, split only when complexity or isolation warrants it, trunk-based development, one command from clone to running, and CI-enforced linting."
category = "Development"
order = 122
tags = ["process", "git", "monorepo", "local-development", "tooling"]
+++

Repository friction is paid on every change. A day-long setup costs a day per new hire; a three-week branch costs a merge nobody wants; a formatting argument in review spends attention meant for the design. It all compounds. These defaults keep the daily loop short: one repository, one long-lived branch, one command to a running system, and machines arguing about style instead of people.

## A Monorepo by Default

My default is **one repository**: every service, library, job, frontend and piece of infrastructure code in one place, with one history. Not one per service, and not a new one per project.

It mirrors the architecture default: a system starts as a [modular monolith](/docs/architecture/service-boundaries#start-with-a-modular-monolith), one deployable with real module boundaries, and a service is extracted only for a [concrete reason](/docs/architecture/service-boundaries#when-to-split). A module is a directory; an extracted service is a new directory and deployable, not a new repository. The boundary moves at runtime; the code stays where every caller can see and change it in the same pull request.

The case for keeping things together:

- **Atomic changes.** A shared library and every caller change in one pull request, reviewed and tested as a unit. Across repositories, that's a release, a version bump and a series of follow-up PRs, and things break in between.
- **One version of everything.** One lockfile per language means two services can't quietly depend on different versions of a library and disagree about its behavior. Upgrades happen once ([Dependencies & Upgrades](/docs/development/dependencies)).
- **Refactoring is cheap.** Renaming a function across the codebase is a search and a PR, not a migration plan.
- **One place to look.** Search, onboarding, CI configuration and conventions exist once; a new engineer clones one thing.

Google's account of its single repository ([Potvin and Levenberg, 2016](https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/)) calls it a "common source of truth" for tens of thousands of developers, and weighs the trade-offs too. They're real; the tooling and split rules below address them.

### What Makes One Repository Work

Without tooling, a monorepo gets slow: every change builds and tests everything, CI takes an hour, and people ask to split it.

- **Workspaces** so each language treats the repository as one project. A [Cargo workspace](https://doc.rust-lang.org/cargo/reference/workspaces.html) shares one `Cargo.lock` and one `target` directory across its crates; npm, pnpm and Yarn workspaces do the same for JavaScript. For Go, my default is a single root module (one `go.mod`, one `go.sum`), which needs nothing else. A [`go.work` file](https://go.dev/doc/tutorial/workspaces) lets you edit several modules together, but the Go reference calls committing one ["generally inadvisable"](https://go.dev/ref/mod#workspaces), because CI then tests a combination of versions no consumer will use.
- **Build only what changed.** [Nx's affected command](https://nx.dev/docs/features/ci-features/affected) compares the branch to its base and runs only tasks whose inputs changed. Graph-based build systems like Bazel get the same from their dependency graphs and caches.
- **Cache by content, share the cache.** [Bazel's remote cache](https://bazel.build/remote/caching) keys each action by a hash of its inputs, command and environment, so developers reuse outputs CI or a teammate already built. [Turborepo](https://turborepo.dev/docs/crafting-your-repository/caching) does it per task, fingerprinting inputs and replaying outputs and logs on a hit. Both assume deterministic tasks; a build that embeds the time or reads the network poisons the cache.
- **Ownership by path.** `CODEOWNERS` routes each directory's reviews to its owning team, so a shared repository doesn't dilute responsibility. See [Code Ownership](/docs/development/code-ownership).

Start with native workspaces and CI path filters. Reach for Bazel-class tooling only when CI time is the bottleneck and native tools can't express the graph: it's a build system the team then owns.

### When to Split

A separate repository earns its cost only when complexity or isolation warrants it:

- **Isolation from repository-wide changes.** With one lockfile and one CI, a framework upgrade, toolchain bump or sweeping refactor reaches everything at once. Right for code that moves together, wrong for code that must stay put: a legacy system frozen until retired, a component pinned to an older runtime, a prototype whose dependencies shouldn't land in everyone's lockfile.
- **Complexity the tooling no longer absorbs.** When code shares little with the rest and keeping it costs more build-graph work, CI time or ownership rules than the team can keep fast, even with affected-only builds and caching, moving it out is cheaper than the build system needed to keep it.
- **Different access.** Code a contractor, partner or the public can see (an open-source SDK, a client library) lives on its own, because repository permissions are coarse. So does code under a stricter compliance scope, where a repository is an easier audit boundary to defend.
- **Different release rhythm and consumers.** A library published for outside consumers, versioned with [SemVer](/docs/development/dependencies#semantic-versioning) and released on its own schedule, is a product, not internal code.
- **Different organizations.** Teams in different reporting lines that never change code together and share only an API gain little from one history and pay for one CI.

"Feels big" is the wrong reason. Big is a tooling problem; split is a coordination problem, and coordination costs more. Code that moves out leaves the way a service leaves the monolith: through a published interface (a versioned package or an API), never a copy both sides keep editing.

## Layout

Consistency beats cleverness: every repository looks the same at the top, so nobody learns where things live twice.

```text
.
  README.md            what it is, how to run it, where the rest lives
  AGENTS.md            commands and constraints for coding agents
  Makefile             the entry points: setup, dev, test, lint, fmt
  compose.yml          local dependencies: database, cache, queues
  .editorconfig
  .gitignore
  .github/
    CODEOWNERS
    workflows/
  .devcontainer/
    devcontainer.json
  cmd/                 one directory per binary (Go)
    api/
    worker/
  internal/            code no other module may import
  crates/              Rust workspace members
  web/                 frontend
  migrations/
  scripts/             bootstrap and seed scripts the Makefile calls
  docs/
```

Go follows the official [module layout guide](https://go.dev/doc/modules/layout): commands under `cmd/`, server logic under `internal/`, which the compiler stops other modules from importing, so it can be refactored freely. Don't invent a `pkg/` or deep nesting the language doesn't ask for. Docs and agent instructions live next to the code they describe; see [Documentation](/docs/development/documentation).

## Trunk-Based Development

Everyone integrates into one branch, `main`, at least daily. [trunkbaseddevelopment.com](https://trunkbaseddevelopment.com/) defines it as developers collaborating "in a single branch called 'trunk'", avoiding other long-lived branches. Short-lived branches exist for review and CI, but each is one person's or pair's work and lives hours to a day or two.

[DORA](https://dora.dev/capabilities/trunk-based-development/) states three rules: three or fewer active branches, merges to trunk at least daily, and no code freezes or integration phases. Its research associates them with higher delivery and operational performance. Merge pain grows faster than branch age. [Martin Fowler](https://martinfowler.com/articles/branching-patterns.html): "the problem with big merges is not so much the work involved with them, it's the uncertainty of that work". Teams burned by bad merges integrate less often, which makes the next merge worse.

What makes daily integration possible when features take weeks:

- **Small pull requests,** squash merged. See [Commits, PRs & Code Review](/docs/development/commits-and-reviews).
- **Feature flags** decouple merging from releasing: unfinished work lands on `main` dark and turns on when ready. See [Feature Flags](/docs/delivery/feature-flags).
- **Branch by abstraction** for large replacements: introduce an interface, move callers to it, build the new implementation behind it, switch over, delete the old one. Each step is a shippable PR.
- **A main that is always releasable.** Required checks on every PR and a [fast pipeline](/docs/delivery/ci-pipelines) make frequent merges safe; a red `main` is everyone's top priority.

Long-lived release branches are the exception, for software customers install (mobile apps, on-premises products) where old versions need patches. Even then, fixes land on `main` first and are cherry-picked back.

## One Command to a Running System

A fresh clone reaches a running system, with data, in one command. A wiki page of setup steps gets run slightly differently by every new hire, and the differences become "works on my machine".

### The Entry Points

Every repository exposes the same verbs, whatever the language. GitHub's [scripts-to-rule-them-all](https://github.com/github/scripts-to-rule-them-all) names them `script/bootstrap`, `script/setup`, `script/server`, `script/test`, so contributors can work in any project without learning its internals. A `Makefile` is the common front door:

```makefile
.PHONY: setup dev test lint fmt

setup: ## install tools, start dependencies, migrate and seed
	./scripts/bootstrap
	docker compose up --wait
	go run ./cmd/migrate up
	go run ./cmd/seed

dev: ## run the app with reload
	go run ./cmd/api

test:
	go test ./...
	cargo test --workspace

lint:
	golangci-lint run
	cargo clippy --workspace --all-targets -- -D warnings

fmt:
	gofmt -w .
	cargo fmt --all
```

Bootstrap installs pinned tool versions (via a version manager such as mise or asdf, or a toolchain file such as `rust-toolchain.toml`), so the laptop linter is the CI linter. CI calls the same targets, so they can't drift.

### Dependencies in Compose

Databases, caches and queues run from a `compose.yml` in the repository, the same images [CI runs as service containers](/docs/delivery/ci-pipelines#trustworthy). Healthchecks make startup order explicit, and [`docker compose up --wait`](https://docs.docker.com/reference/cli/docker/compose/up/) returns only once services are running or healthy, so `setup` doesn't race the database:

```yaml
services:
  postgres:
    image: postgres:18
    environment:
      POSTGRES_PASSWORD: postgres
    ports: ["5432:5432"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 2s
      retries: 30
  redis:
    image: redis:8
    ports: ["6379:6379"]
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 2s
      retries: 30
```

The application usually runs on the host, not in Compose: a native process gives the fastest reload and simplest debugger. Local passwords like the one above protect nothing, so they're fine; anything real comes from the secrets manager, per [Environments & Configuration](/docs/operations/environments#secrets).

### Dev Containers

The [Development Container Specification](https://containers.dev/) defines a development environment as a container: base image, tools, editor extensions and setup commands in `devcontainer.json`. Supporting editors and cloud workspaces open the repository inside it, so "install Go, Rust, Node and the right linter versions" becomes "open the folder".

```json
{
  "name": "app",
  "dockerComposeFile": ["../compose.yml", "compose.devcontainer.yml"],
  "service": "workspace",
  "workspaceFolder": "/workspace",
  "features": {
    "ghcr.io/devcontainers/features/go:1": {},
    "ghcr.io/devcontainers/features/rust:1": {}
  },
  "forwardPorts": [8080],
  "postCreateCommand": "make setup"
}
```

[`dockerComposeFile` and `service`](https://containers.dev/implementors/json_reference/) attach the workspace to the host setup's Compose stack, and `postCreateCommand` runs the same `make setup`. I treat the dev container as an option beside the host setup, not a replacement: fastest for a new hire or cloud workspace, slower for people whose tools already work. One definition of setup, two ways to run it.

### Seeded Data

An empty database teaches and tests nothing. `make setup` ends with a realistic seed: a few tenants, users in each role, records in every interesting state, so a developer can click into a refunded order without building one. The seed script, its determinism and scaling to production volumes are in [Test Data & Environments](/docs/quality/test-data#seeding).

### Fast Feedback

The inner loop (edit, see the result) should take seconds:

- **Reload on save** for servers and frontends.
- **Tests that run per package,** in seconds, not the whole suite in minutes.
- **The same checks locally as in CI,** in one target, so a push isn't the first time anyone finds out.
- **Time it.** Track clone-to-running and edit-to-reload; when they creep up, fix them like any regression.

## Formatting and Linting

Style is settled once, by a tool, and never discussed again. Prettier's docs: "By far the biggest reason for adopting Prettier is to stop all the on-going debates over styles." The [Go proverb](https://go-proverbs.github.io/) makes the same point: "Gofmt's style is no one's favorite, yet gofmt is everyone's favorite."

| Language | Format | Lint |
| -------- | ------ | ---- |
| Go | `gofmt` | [golangci-lint](https://golangci-lint.run/), one runner for over a hundred linters |
| Rust | [rustfmt](https://github.com/rust-lang/rustfmt) (`cargo fmt`) | [Clippy](https://doc.rust-lang.org/clippy/), with warnings denied |
| TypeScript, CSS, Markdown | [Prettier](https://prettier.io/docs/why-prettier) | ESLint |
| Everything | [EditorConfig](https://editorconfig.org/) for indentation, line endings, final newline | |

- **Defaults, barely configured.** Every option argued about is one more to remember. Change a default only with a reason written next to it.
- **CI enforces, in check mode.** `gofmt -l` (fail if it lists files), `cargo fmt --all -- --check`, `cargo clippy -- -D warnings`, `prettier --check`. A rule that isn't a required check is a suggestion.
- **Pre-commit hooks for speed, not enforcement.** [pre-commit](https://pre-commit.com/) runs the formatters before each commit so mistakes don't reach CI, but hooks are local and skippable. CI runs `pre-commit run --all-files` (or the make target) and is the real gate.
- **Format the whole repository once,** in one commit, when adopting a formatter, and add that commit to a [`.git-blame-ignore-revs`](https://docs.github.com/en/repositories/working-with-files/using-files/viewing-and-understanding-files#ignore-commits-in-the-blame-view) file at the repository root so blame views skip it.
- **A review comment about style is a missing lint rule.** Add the rule; don't repeat the comment.

```ini
# .editorconfig
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 2

[*.go]
indent_style = tab

[Makefile]
indent_style = tab
```

```yaml
# .github/workflows/lint.yml (major tags: without a workflow lockfile)
name: lint
on: [pull_request]
permissions:
  contents: read
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-go@v7
        with:
          go-version-file: go.mod
      - run: test -z "$(gofmt -l .)"
      - uses: golangci/golangci-lint-action@v9
      - run: cargo fmt --all -- --check
      - run: cargo clippy --workspace --all-targets -- -D warnings
```

## What Never Gets Committed

`.gitignore` covers build output, dependencies, local environment files and editor state. Editor and OS clutter (`.DS_Store`, swap files) belongs in each developer's global ignore file ([`core.excludesFile`](https://git-scm.com/docs/gitignore)), not every repository. Two details:

- **Ignoring doesn't untrack.** `.gitignore` doesn't affect tracked files; `git rm --cached` removes one from the index first.
- **Commit the example, not the file.** Commit `.env.example` with every variable and safe placeholders; ignore `.env`.

Secrets never enter the repository, even briefly, because history keeps them. [Push protection](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection) blocks pushes with recognizable credentials, and every bypass leaves an alert and an audit entry. [Secret scanning](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning) catches what got through, across the full history of every branch. Both run on every repository. When a secret lands, revoke and rotate it first; rewriting history is optional once the credential is dead. Where secrets live is covered in [Environments & Configuration](/docs/operations/environments#secrets); pre-commit hooks, bypass rules and the leak runbook are in [Secrets Management](/docs/security/secrets-management).

## The README Is the Front Door

The README is the first file anyone opens, so it does one job: get them oriented and running. What it is, who owns it, the command to run it and to test it, and links to everything else. The full checklist is in [Code Ownership](/docs/development/code-ownership#what-every-readme-contains); how it fits with the rest of a repository's docs is in [Documentation](/docs/development/documentation).

## References

**Specifications**

- [Development Container Specification](https://containers.dev/), the open spec behind `devcontainer.json`
- [Dev Container metadata reference](https://containers.dev/implementors/json_reference/), `dockerComposeFile`, `service`, `features` and lifecycle commands
- [EditorConfig](https://editorconfig.org/), shared indentation, charset and line-ending rules across editors

**Reference**

- [Cargo: Workspaces](https://doc.rust-lang.org/cargo/reference/workspaces.html), one lockfile and output directory for many crates
- [Go: Tutorial, multi-module workspaces](https://go.dev/doc/tutorial/workspaces), `go.work` for editing modules together
- [Go Modules Reference: Workspaces](https://go.dev/ref/mod#workspaces), why committing `go.work` is generally inadvisable
- [Go: Organizing a Go module](https://go.dev/doc/modules/layout), `cmd/` and `internal/` layout
- [Bazel: Remote Caching](https://bazel.build/remote/caching), sharing build outputs keyed by action hash
- [Turborepo: Caching](https://turborepo.dev/docs/crafting-your-repository/caching), task fingerprints and a shared remote cache
- [Nx: Affected](https://nx.dev/docs/features/ci-features/affected), running only the tasks a change touches
- [Docker Compose: Control startup order](https://docs.docker.com/compose/how-tos/startup-order/), healthchecks and `service_healthy`
- [Docker Compose: up](https://docs.docker.com/reference/cli/docker/compose/up/), the `--wait` flag
- [golangci-lint](https://golangci-lint.run/), Go linters run in parallel with caching
- [rustfmt](https://github.com/rust-lang/rustfmt), Rust formatting and `--check` in CI
- [Clippy](https://doc.rust-lang.org/clippy/), Rust lints
- [Prettier: Why Prettier?](https://prettier.io/docs/why-prettier), ending style debates
- [pre-commit](https://pre-commit.com/), multi-language Git hooks, and running them in CI
- [Git: gitignore](https://git-scm.com/docs/gitignore), ignore rules, tracked files and `core.excludesFile`
- [GitHub: Ignore commits in the blame view](https://docs.github.com/en/repositories/working-with-files/using-files/viewing-and-understanding-files#ignore-commits-in-the-blame-view), `.git-blame-ignore-revs` for formatting commits
- [GitHub: About push protection](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection), blocking secrets at push time
- [GitHub: About secret scanning](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning), scanning full history, and revoking leaked credentials

**In practice**

- [Trunk Based Development](https://trunkbaseddevelopment.com/), the branching model, short-lived branches and branch by abstraction
- [DORA: Trunk-based development](https://dora.dev/capabilities/trunk-based-development/), the three practices and their link to delivery performance
- [Martin Fowler: Patterns for Managing Source Code Branches](https://martinfowler.com/articles/branching-patterns.html), integration frequency and merge fear
- [Potvin and Levenberg: Why Google Stores Billions of Lines of Code in a Single Repository](https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/), the monorepo's advantages and trade-offs at scale
- [GitHub: Scripts to Rule Them All](https://github.com/github/scripts-to-rule-them-all), normalized bootstrap, setup, server and test scripts
- [Go Proverbs](https://go-proverbs.github.io/), "gofmt's style is no one's favorite"
