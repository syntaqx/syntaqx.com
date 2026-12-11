+++
title = "Publishing Open Source"
nav_title = "Publishing OSS"
description = "Deciding to open source, picking a license, clearing the code, repository essentials, versioning, signed releases, triage, governance and archiving."
category = "Development"
order = 133
tags = ["open-source", "licensing", "releases", "semver", "supply-chain", "community", "process"]
+++

Publishing code is easy; maintaining a project is not. The moment a repository goes public with a license, strangers can depend on it, file issues against it, send patches to it and report vulnerabilities in it, and every one of those is a small obligation. This page is how I decide whether to take that on, and how I set a project up so the obligations stay small. Consuming other people's open source is [Open-Source Licenses](/docs/compliance/open-source-licenses) and [Dependencies & Upgrades](/docs/development/dependencies); this is the other side of the table.

## Deciding to Open Source

The decision is a maintenance commitment, not a press release. What it costs:

- **Triage time,** forever. Issues, pull requests, questions and security reports arrive whether or not anyone is scheduled to answer them.
- **Compatibility.** Once others depend on an API, changing it has a cost borne by people you'll never meet ([Releases and Versioning](#releases-and-versioning)).
- **Security duties.** You become a supplier: reports to receive, fixes to ship, advisories to publish ([Vulnerability Management](/docs/security/vulnerability-management#publishing-advisories-for-your-own-software)).
- **Clearing it first.** History, trademarks and third-party code all need a check before the first public push ([Clearing It Internally](#clearing-it-internally)).

What it buys, when it works: other people's fixes and features, a standard others build on instead of a competitor's, a hiring signal, and code that's easier to keep honest because anyone can read it. A library or tool that isn't your differentiator is the natural candidate, the same line [Build vs Buy](/docs/development/build-vs-buy#open-source-as-a-third-option) draws from the consuming side.

My default: **publish small, well-bounded libraries and tools with a named owning team and time budgeted to run them**, and keep the product's differentiator closed. If no team will own it, don't publish it; an abandoned public repository costs more goodwill than one that never existed. "Throw it over the wall" is still an option, but say so in the README (see [Archiving Responsibly](#archiving-responsibly) for how to signal it).

## Picking a License

A repository without a license isn't open source: without one, as choosealicense.com puts it, "the work is under exclusive copyright by default." The license families, compatibility and how I choose among them are in [Open-Source Licenses: Publishing Your Own Code](/docs/compliance/open-source-licenses#publishing-your-own-code); the short version:

- **Personal projects: MIT.** For anything I publish on my own account, MIT is my default. choosealicense.com describes it as "short and to the point," letting people do "almost anything they want with your project, like making and distributing closed source versions." With no patent portfolio behind the code, a license anyone can read in a minute is worth more than extra clauses.
- **Company projects: Apache-2.0 or MIT, the company's call.** Apache-2.0 is just as permissive as MIT and adds that "contributors provide an express grant of patent rights," with the grant terminating for anyone who sues over the work. A company that holds patents, or wants that grant from every contributor, picks Apache-2.0; one that wants the shortest text picks MIT. Either is fine. What matters is that the organization sets one default, so each new repository isn't a fresh debate.
- **Rust crates: `MIT OR Apache-2.0`.** The Rust project's own software "is dual-licensed, under either the MIT or Apache 2.0 licenses," and the Rust API Guidelines recommend the same for "crates that simply need the maximum compatibility with the Rust ecosystem." Ship both license texts (`LICENSE-MIT` and `LICENSE-APACHE` by convention) and set `license = "MIT OR Apache-2.0"` in `Cargo.toml`.
- **Anything else is a business decision.** Copyleft, network copyleft or source-available terms change who will adopt the code; decide that with product and legal, not in the repository settings.

### What Large Organizations Do

Big publishers split across the same two licenses. Two publish their default. Google's release guide says "The Apache License is Google's default" and "you must use it unless there is a specific reason not to," the reason being that "the main audience for your release is a community which has standardized around another license." Microsoft's repository templates call `mit` "the standard, default template for Microsoft releases."

Most others, Uber included, don't publish a stated default. Their public repositories show what they choose in practice. These counts are for active repositories, not forks, by the license GitHub detects, as of December 11, 2026:

| Organization | Apache-2.0 | MIT | Other notable |
| --- | --- | --- | --- |
| Google (`google`) | 878 | 13 | 59 BSD-3-Clause |
| Microsoft (`microsoft`) | 57 | 3,325 | |
| Uber (`uber`) | 61 | 39 | |
| Uber Go (`uber-go`) | 4 | 13 | |
| Netflix (`Netflix`) | 137 | 3 | 3 BSD-2-Clause |
| Airbnb (`airbnb`) | 31 | 52 | |
| Shopify (`Shopify`) | 3 | 196 | |
| Stripe (`stripe`) | 10 | 72 | |
| Cloudflare (`cloudflare`) | 106 | 73 | 87 BSD-3-Clause |
| HashiCorp (`hashicorp`) | 22 | 26 | 470 MPL-2.0 |

Google and Netflix default to Apache-2.0, and Microsoft, Shopify and Stripe default to MIT. Uber and Airbnb use both: Uber's main organization leans Apache-2.0, while its Go libraries (zap, fx and the rest under `uber-go`) lean MIT. Any of these is a reasonable model to copy. HashiCorp's MPL-2.0 is the business-decision case from the list above.

I'm not a lawyer. Publishing a company project, choosing anything other than a standard permissive license, or relicensing later all go to counsel first; this page is the engineering side.

Record the choice the machine-readable way: a `LICENSE` file at the root, the SPDX identifier in every package manifest, and `SPDX-License-Identifier` headers on source files.

### CLA or DCO

Every contribution needs a record that the contributor had the right to give it. Two models, compared in [Open-Source Licenses: Contributing Upstream](/docs/compliance/open-source-licenses#contributing-upstream):

- **Developer Certificate of Origin (DCO).** A `Signed-off-by:` line on each commit (`git commit -s`), certifying the four clauses of the [DCO 1.1](https://developercertificate.org/), including (d), that "this project and the contribution are public" and the sign-off record "is maintained indefinitely and may be redistributed." Nothing to sign up front, so it costs contributors almost nothing, and a CI check can enforce it.
- **Contributor License Agreement (CLA).** A signed agreement granting the project rights to contributions. It adds friction (corporate contributors may need their own legal team to sign), and a CLA that grants broad relicensing rights is what lets a single company relicense later, which some contributors will refuse on principle.

My default is the **DCO**: it's the lightest thing that answers the provenance question. A CLA earns its place only when there's a concrete reason to need rights beyond the license, decided with counsel.

## Clearing It Internally

Code written for internal use was never reviewed for an audience. Before the first public push:

- **Scan the whole history for secrets, not just the tip.** A key deleted three years ago is still in every clone. Run a history scan before publishing (Gitleaks' `git` mode reads the history with `git log -p` under the hood), and once public, GitHub secret scanning "runs automatically for free" on public repositories and covers "your entire Git history on all branches." The scanning stages are in [Secrets Management](/docs/security/secrets-management#scanning-before-the-commit-at-the-push-and-after).
- **Rotate what you find; don't just rewrite it.** GitHub's guidance is to "first revoke or rotate the secret"; rewriting history with `git-filter-repo` helps, but forks and clones keep the old commits ([When a Secret Leaks](/docs/security/secrets-management#when-a-secret-leaks)). If the history is long and messy, publishing a fresh repository from a clean snapshot is often the honest choice: a one-commit history leaks nothing.
- **Read it as a stranger would.** Internal hostnames, customer names, ticket links, employee names in comments and test fixtures built from production data all come out, the same check public docs get ([Internal and Public Docs](/docs/development/documentation#internal-and-public-docs)).
- **Third-party code.** Anything vendored or copied in keeps its own license, which has to be compatible with yours and has to travel with it; generate the notices the way [Open-Source Licenses: Attribution](/docs/compliance/open-source-licenses#attribution-and-notice-files) describes. Code with no clear origin stays out.
- **Names and trademarks.** The license doesn't cover the name: Apache-2.0 section 6 says it "does not grant permission to use the trade names, trademarks, service marks, or product names of the Licensor." Check that the project's name doesn't collide with someone else's mark, and decide with counsel whether the company's own marks appear in it at all.
- **Ownership.** Confirm the company holds the rights to everything in it, including contractors' work, and get the approval your contribution policy names.

## Repository Essentials

GitHub calls these community health files, and an organization can set defaults for all its repositories in a public repository named `.github`; GitHub uses the default "if no corresponding file is found in the current repository." The license is the exception: "You cannot create a default license file," so it lives in each repository.

| File | What goes in it |
| --- | --- |
| `README.md` | What it is, status, install, one working example, where to get help, who maintains it ([Documentation: READMEs](/docs/development/documentation#readmes)) |
| `LICENSE` | The full license text, unmodified |
| `CONTRIBUTING.md` | How to build and test, the DCO or CLA, what kinds of change are welcome, how review works. GitHub links to it whenever someone opens an issue or pull request |
| `CODE_OF_CONDUCT.md` | Expected behavior and, most importantly, how to report a problem and who acts on it |
| `SECURITY.md` | Supported versions and how to report a vulnerability, in GitHub's words "information about supported versions of your project and how to report a vulnerability" |
| `SUPPORT.md` | Where questions go, so the issue tracker stays for bugs |
| Issue and PR templates | The information triage needs, asked up front |
| `CODEOWNERS` | Who reviews what ([Code Ownership](/docs/development/code-ownership#codeowners)) |

For the code of conduct I use the **Contributor Covenant**, which reports adoption by "thousands of communities, including 9 of the 10 largest open source projects in the world." Its current version is 3.0. The template has a placeholder for the reporting route; a code of conduct with no working contact, or one routed to the person a report might be about, is worse than none.

## Releases and Versioning

Version numbers are the compatibility promise users automate against, so they're decided by the public API, not by how big the release feels.

- **SemVer** for anything with a public API: major for "backward incompatible changes," minor for "new, backward compatible functionality," patch for "backward compatible bug fixes" ([SemVer 2.0.0](https://semver.org/)). Major version zero means "anything MAY change at any time"; "version 1.0.0 defines the public API." What the promise means for consumers is in [Dependencies: Semantic Versioning](/docs/development/dependencies#semantic-versioning).
- **Never move a published version.** SemVer's FAQ is blunt that "it is unacceptable to modify versioned releases": if a minor release breaks something, ship a new release that restores compatibility. Registries enforce it anyway. On crates.io a publish "is generally permanent. The version can never be overwritten, and the code cannot be deleted"; `cargo yank` stops new lockfiles from picking a version but "does not delete any code." Go's equivalent is a `retract` directive in `go.mod`, after which users "will not upgrade to it automatically."
- **Go: the major version is in the import path.** "Starting with major version 2, module paths must have a major version suffix like `/v2`," and suffixes "are not allowed at major versions `v0` or `v1`" ([Go Modules Reference](https://go.dev/ref/mod)). A v2 means a new module path that every importer has to change, so the Go docs advise updating to a new major version "only when it's absolutely necessary."
- **Rust: the left-most non-zero component.** Cargo treats `0.y.z` as if `y` were the major: "only changes in the left-most non-zero component are considered incompatible," and "0.0.z releases are always major changes" ([Cargo: SemVer Compatibility](https://doc.rust-lang.org/cargo/reference/semver.html)). [cargo-semver-checks](https://github.com/obi1kenobi/cargo-semver-checks) will "scan your Rust crate for semver violations" in CI before you publish.
- **A changelog for humans.** Keep a Changelog's principles are that "changelogs are for humans, not machines," with an entry for every version, the latest first, the release date shown, and changes grouped as Added, Changed, Deprecated, Removed, Fixed and Security. Generating a draft from [Conventional Commits](/docs/development/commits-and-reviews#conventional-commits) is fine; publishing the raw log is what its tagline warns against: "Don't let your friends dump git logs into changelogs."
- **Say what's supported.** The supported-versions table in `SECURITY.md` is the promise; when a new major ships, state how long the previous one gets security fixes.

```text
// go.mod for the second major version
module example.com/widget/v2
```

```toml
# Cargo.toml
[package]
name = "widget"
version = "0.4.2"
license = "MIT OR Apache-2.0"
repository = "https://github.com/example/widget"
```

### Signed Releases and Provenance

Consumers should be able to verify that a release came from your repository's workflow and not from a stolen laptop token. The principles (sign from CI, keyless signing with a transparency log, provenance) are in [Securing Software Updates: Signing in the Build](/docs/security/software-updates#signing-in-the-build) and the CI side in [CI Pipelines](/docs/delivery/ci-pipelines#secure); what it means for a project:

- **Publish from CI only,** with trusted publishing where the registry offers it, so no long-lived registry token exists to steal. npm's trusted publishing uses OIDC, "eliminating the need for long-lived npm tokens," and generates provenance automatically ([npm](https://docs.npmjs.com/trusted-publishers)). crates.io's "eliminates the need for GitHub Actions secrets," though the first release must still be published manually ([Rust Blog](https://blog.rust-lang.org/2025/07/11/crates-io-development-update-2025-07)).
- **npm provenance** "publicly establish[es] where a package was built and who published a package" ([npm](https://docs.npmjs.com/generating-provenance-statements)), from a supported cloud CI provider with `id-token: write`.
- **Binaries and images:** GitHub artifact attestations use Sigstore, and "by itself provides SLSA v1.0 Build Level 2" ([GitHub Docs](https://docs.github.com/en/actions/concepts/security/artifact-attestations)); users check with `gh attestation verify`. Elsewhere, Sigstore's cosign signs with a short-lived certificate tied to the CI identity and records it in the Rekor transparency log ([Sigstore](https://docs.sigstore.dev/)).
- **Aim for SLSA Build L2 or higher,** where forging provenance "requires an explicit 'attack'" ([SLSA v1.2](https://slsa.dev/spec/v1.2/build-track-basics)), the same target as [Dependencies: Supply Chain](/docs/development/dependencies#supply-chain).

### OpenSSF Scorecard

[OpenSSF Scorecard](https://github.com/ossf/scorecard) "assesses a number of important heuristics" about a repository, each scored "0 to 10," including Branch-Protection, Code-Review, Dangerous-Workflow, Maintained, Pinned-Dependencies, Security-Policy, Signed-Releases and Token-Permissions. Run it on your own project with the [scorecard-action](https://github.com/ossf/scorecard-action), which reports findings to the Security tab. Consumers vet dependencies with the same checks, so a low score on a check that matters (no security policy, unpinned dangerous workflows, unsigned releases) is a finding to fix, not a number to chase.

## Running the Project

### Triage

- **A cadence, not a mood.** A named rotation looks at new issues and pull requests on a fixed schedule, labels them, and gives every one a first response. A slow answer is fine if it's predictable; silence isn't.
- **Templates and automation do the first pass:** required fields, reproduction steps, CI on every pull request, a stale bot only for issues waiting on the reporter. The Open Source Guides' line is "robots are your friend," with the caveat to add "only enough rules to make everyone's lives easier."
- **Security reports never go in the public tracker** ([Private Vulnerability Reporting](#private-vulnerability-reporting)).

### Saying No

Scope is the most valuable thing a maintainer guards, and saying no is how it's guarded. Write the project's scope and non-goals in the README or `CONTRIBUTING.md`, because "writing things down makes it easier to say no when something doesn't fit into your scope," and close what won't be accepted quickly: "it's better to immediately close the contributions you know you don't want to accept" ([Open Source Guides: Best Practices](https://opensource.guide/best-practices/)). Do it kindly, with a reason, and point to an extension point or fork if one exists; "rejecting a contribution is not the same as rejecting the person behind it."

Ask for an issue before a large pull request, so nobody spends a week on a change that was never going to merge.

### Governance and Bus Factor

A project with one maintainer is one resignation, one burnout or one compromised account away from abandoned. Before it has users who depend on it:

- **At least two maintainers with publish rights,** in different teams if the project is a company's, with hardware-key 2FA on every account that can merge or publish.
- **Write down how decisions are made** in a `GOVERNANCE.md`, even if the answer is "the owning team decides." The Open Source Guides describe the common models: a BDFL, where "one person (usually the initial author of the project) has final say," merit-based committer models, and consensus-seeking liberal contribution; small projects usually start with the first, and should say so.
- **Document how contributors become maintainers,** so outside contributors have a path and the bus factor can grow beyond the company.
- **Budget for the people.** "Burnout is a real and pervasive issue in open source work, especially among maintainers"; if a company publishes the project, maintaining it is part of someone's job, not their evenings.

### Private Vulnerability Reporting

Turn on GitHub's **private vulnerability reporting**: owners and administrators "of public repositories can enable private vulnerability reporting," after which "anyone can submit a private vulnerability report to the repository maintainers" ([GitHub Docs](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)). Without it, a reporter has to follow `SECURITY.md` or open a public issue asking for a contact, which is exactly what you don't want. An organization can enable it across repositories with a security configuration.

The report becomes a draft advisory; drafting it privately, fixing it, requesting a CVE and publishing with the release are in [Vulnerability Management: Publishing Advisories](/docs/security/vulnerability-management#publishing-advisories-for-your-own-software), and acknowledging reporters in [Receiving Reports](/docs/security/vulnerability-management#receiving-reports).

### The EU Cyber Resilience Act

The CRA treats open source differently depending on who's doing what. Per the European Commission's open-source guidance, only free and open-source software "made available on the market" is in scope, products "not monetised by their manufacturers" aren't a commercial activity, and developers who contribute to software they don't control aren't covered ([European Commission: CRA and open source](https://digital-strategy.ec.europa.eu/en/policies/cra-open-source)). In between sits the **open-source software steward**: "legal persons who provide support on a sustained basis for the development of such products" intended for commercial use. Stewards get "a light-touch and tailor-made regulatory regime" under Article 24 (a cybersecurity policy, cooperation with market surveillance authorities, and reporting actively exploited vulnerabilities and severe incidents), and aren't subject to administrative fines under Article 64(10). Stewards' reporting obligations apply from December 11, 2027 ([CRA reporting](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)).

The pointer that matters: a company that publishes a library for free and also sells a product that includes it is a **manufacturer** for the product, with the full obligations, including reporting from September 11, 2026 ([Security Incidents & Breaches](/docs/security/breach-response#sector-and-product-clocks)). Whether your project makes you a steward, a manufacturer or neither is a question for counsel with the regulation's text ([Regulation (EU) 2024/2847](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)) in hand.

## Archiving Responsibly

Projects end. Ending one well costs an afternoon; ending one badly strands every user who didn't notice.

1. **Announce it first,** in the README, an issue and the release notes, with a date and, if there is one, a successor or recommended fork.
2. **Ship a final release** with any outstanding security fixes, and update `SECURITY.md` to say no further fixes are coming.
3. **Mark it deprecated in the registry,** where users' tools will see it: `npm deprecate <package-spec> <message>` shows a warning on install; Go reads a `// Deprecated:` comment before the `module` directive, and `go list -m -u` and `go get` report it; on crates.io, yank only versions that are actually broken, since a yank doesn't remove code and stops new lockfiles from resolving the version.
4. **Close open issues and pull requests,** as GitHub recommends before archiving, with a pointer to the successor.
5. **Archive the repository.** Archiving makes it read-only for everyone and signals it's no longer maintained; it can be unarchived, and it stays forkable ([GitHub Docs](https://docs.github.com/en/repositories/archiving-a-github-repository/archiving-repositories)). Don't delete it: someone's build depends on that URL.
6. **Hand it over instead,** if someone credible wants to maintain it: transfer the repository and registry ownership deliberately, after vetting them, because a handed-over package with an installed base is exactly what a supply-chain attacker would ask for.

## Checklist

- **A named owning team** and time budgeted to run the project, decided before publishing.
- **A license** (MIT for personal projects, the organization's Apache-2.0 or MIT default for company ones, `MIT OR Apache-2.0` for Rust crates), SPDX identifiers in manifests and headers, approved by counsel.
- **DCO sign-off** enforced in CI, or a CLA with a reason.
- **History scanned for secrets,** anything found rotated, and internal names, data and unlicensed code removed; a clean snapshot if the history can't be cleared.
- **Name checked against trademarks.**
- **README, LICENSE, CONTRIBUTING, CODE_OF_CONDUCT (Contributor Covenant with a working contact), SECURITY.md** and templates, with org defaults in a `.github` repository.
- **SemVer, with no published version ever changed;** `/v2` module paths in Go, semver checks for Rust crates; a human-written changelog.
- **Publishing from CI only,** with trusted publishing, provenance and signed artifacts; SLSA Build L2 or higher.
- **Scorecard** running, with low checks treated as findings.
- **Private vulnerability reporting on** and an advisory process ready.
- **A triage cadence,** written scope and non-goals, at least two maintainers with hardware-key 2FA, and a `GOVERNANCE.md`.
- **CRA role** (steward, manufacturer or neither) decided with counsel if the code reaches the EU market.
- **An archive plan:** announcement, final release, registry deprecation, archived not deleted.

## References

**Specifications**

- [SemVer 2.0.0](https://semver.org/), major, minor and patch, major version zero, and never modifying a released version
- [Developer Certificate of Origin 1.1](https://developercertificate.org/), the four certifications behind a Signed-off-by line
- [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0), the patent grant and section 6 on trademarks
- [SLSA v1.2: Build track basics](https://slsa.dev/spec/v1.2/build-track-basics), Build L1 to L3 and signed provenance
- [EUR-Lex: Cyber Resilience Act, Regulation (EU) 2024/2847](https://eur-lex.europa.eu/eli/reg/2024/2847/oj), the regulation, including open-source software stewards in Article 24

**Reference**

- [choosealicense.com](https://choosealicense.com/), MIT, GPLv3 and the framing for choosing
- [choosealicense.com: Apache License 2.0](https://choosealicense.com/licenses/apache-2.0/), the express patent grant
- [choosealicense.com: No license](https://choosealicense.com/no-permission/), unlicensed code is under exclusive copyright
- [Google Open Source: Preparing for release](https://opensource.google/documentation/reference/releasing/preparing), Apache 2.0 as Google's default and the exception for communities standardized on another license
- [Microsoft repo-templates](https://github.com/microsoft/repo-templates), `mit` as the default template for Microsoft releases
- [GitHub REST API: List organization repositories](https://docs.github.com/en/rest/repos/repos#list-organization-repositories), the endpoint and detected license behind the organization counts
- [Rust API Guidelines: Necessities](https://rust-lang.github.io/api-guidelines/necessities.html), `MIT OR Apache-2.0` dual licensing for crates
- [Go Modules Reference](https://go.dev/ref/mod), major version suffixes, `retract` and module deprecation
- [Go: Developing a major version update](https://go.dev/doc/modules/major-version), the new module path and updating majors only when necessary
- [The Cargo Book: SemVer Compatibility](https://doc.rust-lang.org/cargo/reference/semver.html), the left-most non-zero component rule
- [The Cargo Book: Publishing on crates.io](https://doc.rust-lang.org/cargo/reference/publishing.html), permanent publishes and `cargo yank`
- [cargo-semver-checks](https://github.com/obi1kenobi/cargo-semver-checks), semver violation linting for crates
- [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), guiding principles and change types
- [GitHub Docs: Creating a default community health file](https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/creating-a-default-community-health-file), supported files, the `.github` repository and no default license
- [GitHub Docs: Setting guidelines for repository contributors](https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/setting-guidelines-for-repository-contributors), where CONTRIBUTING lives and when it's linked
- [GitHub Docs: Adding a security policy](https://docs.github.com/en/code-security/getting-started/adding-a-security-policy-to-your-repository), what SECURITY.md contains
- [GitHub Docs: Privately reporting a security vulnerability](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability), private reporting on public repositories
- [GitHub Docs: Configuring private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/working-with-repository-security-advisories/configuring-private-vulnerability-reporting-for-a-repository), enabling it per repository or organization
- [GitHub Docs: About secret scanning](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning), free on public repositories, full history
- [GitHub Docs: Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository), rotate first, `git-filter-repo`, forks and cached views
- [Gitleaks](https://github.com/gitleaks/gitleaks), scanning git history for secrets
- [npm: Trusted publishing](https://docs.npmjs.com/trusted-publishers), OIDC publishing without long-lived tokens
- [npm: Generating provenance statements](https://docs.npmjs.com/generating-provenance-statements), `npm publish --provenance` and its requirements
- [npm: deprecate](https://docs.npmjs.com/cli/v11/commands/npm-deprecate), registry deprecation warnings
- [Rust Blog: crates.io development update, July 2025](https://blog.rust-lang.org/2025/07/11/crates-io-development-update-2025-07), trusted publishing on crates.io
- [GitHub Docs: Artifact attestations](https://docs.github.com/en/actions/concepts/security/artifact-attestations), Sigstore-backed provenance at SLSA Build L2
- [Sigstore](https://docs.sigstore.dev/), keyless signing, Fulcio and Rekor
- [OpenSSF Scorecard](https://github.com/ossf/scorecard), the checks and their 0 to 10 scores
- [OpenSSF scorecard-action](https://github.com/ossf/scorecard-action), running Scorecard on your own repository
- [Contributor Covenant](https://www.contributor-covenant.org/), the code of conduct and its adoption
- [GitHub Docs: Archiving repositories](https://docs.github.com/en/repositories/archiving-a-github-repository/archiving-repositories), read-only archives and closing issues first
- [European Commission: CRA and open source](https://digital-strategy.ec.europa.eu/en/policies/cra-open-source), scope for open source, stewards and the light-touch regime
- [European Commission: CRA reporting](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting), manufacturers from September 11, 2026 and stewards from December 11, 2027

**In practice**

- [Open Source Guides: Best Practices for Maintainers](https://opensource.guide/best-practices/), saying no, writing down expectations, automation and burnout
- [Open Source Guides: Leadership and Governance](https://opensource.guide/leadership-and-governance/), BDFL and other governance models, and GOVERNANCE.md
