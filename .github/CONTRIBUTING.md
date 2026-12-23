# Contributing

Awesome that you want to help make PrivateBin better! :tada: :+1:

Before diving into code, please check:
- [Developer guide](https://github.com/PrivateBin/PrivateBin/wiki/Development) for architecture and local setup.
- [Translation guide](https://github.com/PrivateBin/PrivateBin/wiki/Translation) if you want to help translate PrivateBin.
- [Running Unit Tests](../doc/Running%20Unit%20Tests.md) for running the test suite locally or via container.

## Before Opening a Pull Request

PrivateBin is maintained by a small team of volunteers in our free time. To avoid wasted effort on both sides:

1. **Discuss new features first:** Open an [issue](https://github.com/PrivateBin/PrivateBin/issues) or [discussion](https://github.com/orgs/PrivateBin/discussions) and **wait for feedback from a human maintainer** before implementing a new feature. PRs opened for unapproved or no-comment feature issues will not be prioritized for review.
2. **Focus on what helps most:** Bug fixes, security/privacy fixes, dependency updates, test coverage improvements, code-quality/refactoring work, and long-standing approved issues are prioritized over new features.
3. **Respect scope, simplicity, and the Threat Model:** PrivateBin aims to remain a **minimalist**, zero-knowledge pastebin (KISS). Keep logic simple, do not rewrite or refactor maintained APIs or workflows to fit an edge use case (which breaks third-party clients), and do not introduce features excluded by our [Threat Model](https://github.com/PrivateBin/PrivateBin/wiki/Threat-Model). See the [Project Scope & Maintenance Status](#project-scope--maintenance-status) section below before proposing changes.

## Guidelines for Pull Requests

- **Use the PR template:** Fill out [`.github/PULL_REQUEST_TEMPLATE.md`](PULL_REQUEST_TEMPLATE.md), including the **AI/LLM disclosure**. Please share details such as the tool/model used when applicable.
- **Commit messages:**[ Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) (`feat:`, `fix:`, `test:`, `refactor:`, `chore:`, `docs:`) are recommended, with the subject stating **what** changed and concise bullet points in the body explaining **why** and **how** — these also serve well as the starting point for your PR description.
- **No walls of text:** Keep PR descriptions concise and written in your own words. Start immediately with the **"Why"** — what problem this solves and why it belongs in PrivateBin — followed by a short bulleted summary of the changes. Do not paste long AI-generated architecture essays.
- **Screenshots:** For frontend adjustments or any visually noticeable UI changes, attach at least **one screenshot** (and if possible for larger interactive changes, a link to a working test instance). Place screenshots **at the bottom** of the PR description or attach them directly.
- **Human review & manual testing:** If you use an AI/LLM tool, you are still fully responsible for the submission. Read, understand, and manually test every line you submit, and remain responsive to review feedback.
- **Update `CHANGELOG.md`:** Add a short `ADDED:`, `CHANGED:`, or `FIXED:` line under the unreleased version at the top, placed after the last existing line of the same type (without mixing types). Include `(#<issue>)` at the end when addressing an issue. Keep lines brief; details belong in the PR.
- **SRI hashes:** Do **not** commit changes to the `sri` array in `lib/Configuration.php` — CI updates them automatically after merging to `master`.

## Testing & TDD Expectations

- **Write tests first (TDD):** Write unit tests for the bug or feature first and commit them with a commit message describing what currently fails and is expected to pass once the implementation is added. Then commit the fix/feature that makes the tests pass.
- **Maintain and increase coverage:** Existing unit test coverage must be maintained. When changing an existing area, increase test coverage alongside your change.
- **Pass all checks:** Run PHPUnit, Mocha, and ESLint locally (or via `privatebin/unit-testing`) before submitting your PR.

## Project Scope & Maintenance Status

To set clear expectations for contributors and operators, the table below documents which parts of PrivateBin are actively maintained versus community-supported or out of scope.

### Maintained & Community Components

| Area / Component | Status | Notes |
| --- | --- | --- |
| Client encryption, paste & comment flows (`js/privatebin.js`, `js/legacy.js`, `lib/Controller.php`, `lib/Model/*`) | **Maintained** | Zero-knowledge WebCrypto AES-256-GCM, password protection, discussions, expiration, burn-after-reading. Keep APIs and workflows backwards-compatible for third-party clients. |
| Default template (`tpl/bootstrap5.php`) | **Maintained** | Primary supported UI. |
| `Filesystem` backend (`lib/Data/Filesystem.php`) | **Maintained** | Default storage backend; covered by unit tests and CI. |
| `Database` backend (`lib/Data/Database.php`) | **Maintained** (MariaDB & PostgreSQL) / **Community** (others) | MariaDB and PostgreSQL are recommended and maintained; SQLite and other PDO DBMSs (including MySQL) are community-supported. |
| File uploads (`fileupload`) | **Maintained** (disabled by default) | Kept simple; do not refactor for edge use cases. See [Default-Disabled & Discouraged Features](#default-disabled--discouraged-features) below. |
| English (`i18n/en.json`) & languages spoken by maintainers | **Maintained** | Reviewed directly by maintainers. |
| Cloud storage backends (`lib/Data/S3Storage.php`, `lib/Data/GoogleCloudStorage.php`) | **Community** | Community contributions; maintainers have no live test environments for these services and rely on community PRs for fixes. |
| Additional templates (`tpl/splitview.php`, `tpl/modern.php`, `[template_options]`) | **Community** | Maintained primarily by contributors; fixes depend on community PRs. |
| Other translations (`i18n/*.json`) | **Community** | AI-assisted translations are only accepted if reviewed and verified by a fluent human speaker. |

### Default-Disabled & Discouraged Features

These features are disabled in the default configuration (`cfg/conf.sample.php` / `lib/Configuration.php`). Several are **not recommended** for public instances and will generally not be expanded:

- **`fileupload`** *(Maintained, not recommended for public instances)*: Disabled by default because hosting arbitrary uploaded files invites instance abuse.
- **`urlshortener`, `shortenbydefault` (`lib/Proxy/*`, `tpl/shortenerproxy.php`)** *(Discouraged)*: Shortening a PrivateBin URL can leak the decryption key in the URL fragment unless carefully self-hosted.
- **`templateselection`, `languageselection`** *(Discouraged)*: Disabled by default because they rely on session cookies (and `templateselection` exposes community templates).
- **`opendiscussion`** *(Optional)*: Preselects the discussion checkbox by default.
- **`burnafterreadingselected`** *(Optional)*: Preselects burn-after-reading by default.
- **`discussionrequireauthenticatedids`** *(Encouraged)*: Rejects comments whose payload does not authenticate document and parent IDs; off by default for backwards compatibility with older third-party clients. Will become the enabled by default in a future release.

### Out of Scope (Will Not Be Added)

Per our [Threat Model](https://github.com/PrivateBin/PrivateBin/wiki/Threat-Model) and KISS design goals:

- **Built-in user authentication / accounts:** Handle authentication at the web server or reverse proxy layer instead.
- **Admin interfaces / dashboards:** Server-side paste browsing, listing, or web administration UIs violate the minimalist/zero-knowledge model.
- **Plugin architectures or heavy PHP frameworks** (e.g., Laravel).
- **Unrelated applications** (e.g., ticketing systems or multi-purpose collaboration suites).
- **Additional standalone templates:** Rejected by default because every template multiplies ongoing UI maintenance; discuss improvements to existing templates in an issue first.
