# Agent Instructions for PrivateBin

**PrivateBin** is a minimalist, zero-knowledge online pastebin (KISS). All encryption and decryption happens exclusively client-side in the browser; the server stores encrypted blobs and plaintext metadata without access to the decryption key.

For general contributor rules and the full component maintenance table, see [`.github/CONTRIBUTING.md`](.github/CONTRIBUTING.md).

## Before You Start Coding

- **Do not implement unapproved features.** New features require an open issue or discussion with feedback from a maintainer before writing code. PRs for unreviewed/no-comment feature requests will not be prioritized.
- **Prioritize maintenance over feature creep.** Bug fixes, security/privacy fixes, dependency updates, code-quality improvements, and long-standing approved issues are preferred.
- **Respect the [Threat Model](https://github.com/PrivateBin/PrivateBin/wiki/Threat-Model) & keep it simple (KISS):**
  - Do not introduce features deliberately excluded by the threat model: built-in user authentication/accounts (use a reverse proxy), web admin interfaces/dashboards, plugin architectures, PHP web frameworks (e.g., Laravel), unrelated applications (e.g., ticket services), or new standalone templates without explicit maintainer approval.
  - Do **not** rewrite or refactor maintained APIs, paste/comment formats, or existing workflows to suit an edge use case, as this breaks third-party clients and adds complexity.
- **Discouraged / legacy areas:** URL shortener integrations (`urlshortener`, `shortenbydefault`, `lib/Proxy/*` — risk leaking the URL fragment key) and cookie-based selection toggles (`templateselection`, `languageselection`) should not be expanded without strong justification.
- **Community areas:**
  - `Database` is **Maintained** for **MariaDB and PostgreSQL**, and **Community** for **SQLite and other DBMSs (including MySQL)**.
  - Cloud storage backends (`lib/Data/S3Storage.php`, `lib/Data/GoogleCloudStorage.php`) and non-default templates (`tpl/splitview.php`, `tpl/modern.php`) are community-maintained and cannot be live-tested by maintainers. Keep existing tests passing and avoid breaking them, but do not add new backends or templates unasked.
- **Translations (`i18n/`):** AI-generated translations are only acceptable when reviewed and verified by a fluent human speaker.

## Architecture & Critical Constraints

- **Zero-knowledge & WORM model:**
  - Browser JS encrypts/decrypts via WebCrypto (`AES-256-GCM`, `PBKDF2-SHA256`), keeping the key in the URL `#fragment` (never sent to the server).
  - Server stores base64 ciphertext (`ct`), plaintext authenticated metadata (`adata`), and optional encrypted comments. Pastes are write-once, read-many: never updated, only deleted (delete token, expiry, or burn-after-reading).
  - Never weaken the default CSP (`lib/Configuration.php`), add external CDN requests, or introduce server-side access to plaintext or keys.
- **JavaScript (`js/`):**
  - No bundler or build step; production browser JS must not use Node-only APIs.
  - `js/privatebin.js` is ES2018 vanilla JS (no jQuery), organized as IIFE modules and checked in IDEs via `js/jsconfig.json` (`checkJs: true`, `strict: true`).
  - `js/legacy.js` performs ancient-browser detection and renders the upgrade error banner; **never modernize it** (must stay ES3-compatible: `var`, callbacks, `function () {}`, no `const`/`let`, arrow functions, `Promise`, `URL()`, or `endsWith()`).
  - **String vs. byte encoding:** `atob()` returns binary strings (1 byte per char, `charCodeAt` 0–255). User input, passwords, and DOMPurify output may contain characters above `U+00FF`; use `TextEncoder`/`TextDecoder` (UTF-8), never raw `charCodeAt` into `Uint8Array` (which silently truncates).
- **PHP (`lib/`, `tpl/`, `bin/`):**
  - Must support PHP `7.4` through `8.5` (see `.github/workflows/tests.yml`).
  - Configuration defaults live in `lib/Configuration.php` and are documented in `cfg/conf.sample.php`.
  - No build step; PHP runtime dependencies in `vendor/` are committed in git. If you add or rename PHP classes, run `make composer` (`composer update --no-dev --optimize-autoloader`).
  - Do **not** permanently add `google/cloud-storage` or `aws/aws-sdk-php` to `composer.json`/`composer.lock`.
- **SRI hashes (`lib/Configuration.php`):**
  - **Do not commit SRI hash updates in PRs.** `.github/workflows/sri.yml` runs `php bin/sri` automatically after merges to `master`; committing hashes in PRs causes merge conflicts.
  - If testing JS changes locally in a browser, run `php bin/sri` temporarily and revert the `sri` array in `lib/Configuration.php` before committing (`php bin/sri --check` verifies hashes).

## TDD & Testing Rules

- **Test-Driven Development (TDD):** Write failing unit tests first and commit them with a commit message describing what currently fails and is expected to pass later. Then implement and commit the fix/feature that makes the tests pass.
- **Test coverage:** Maintain existing coverage; when working in an existing area, **increase** unit test coverage where gaps exist.
- **JS test conventions (`js/test/`):**
  - Uses Mocha, `jsdom`, and `fast-check` (not `jsverify`).
  - In `fast-check` v4, `fc.string()` only generates ASCII; use `fc.string({unit: 'binary'})` when testing arbitrary Unicode.
  - Keep test source files ASCII-only using `\uXXXX` escapes where non-ASCII data is needed.
- **Configuration tests:** When changing configuration options or defaults, regenerate and run `ConfigurationCombinationsTest.php` (see below).

## Build, Lint & Test Commands

### Containerized Suite (Recommended)

Matches CI without modifying your local environment (see `doc/Running Unit Tests.md`):

```sh
docker run --rm --read-only -v "$PWD":/srv:ro privatebin/unit-testing
docker run --rm --read-only -v "$PWD":/srv:ro privatebin/unit-testing phpunit
docker run --rm --read-only -v "$PWD":/srv:ro privatebin/unit-testing mocha
```

### Local PHP Tests & Style

- **Install dev dependencies (PHPUnit):** `composer install`
- **Run unit tests:**
  ```sh
  (cd tst && ../vendor/bin/phpunit --no-coverage)
  # or, with phpunit in PATH: make test-php
  ```
- **Run configuration combinations tests:**
  ```sh
  bin/configuration-test-generator
  (cd tst && ../vendor/bin/phpunit --no-coverage ConfigurationCombinationsTest.php)
  ```
- **Coverage report (requires Xdebug):** `make coverage-php`
- **PHP style:** Follows `.styleci.yml` and `.editorconfig` (there is no `phpcs` setup in this repo).

### Local JavaScript Tests & Lint

- **Install JS test/lint dependencies:**
  ```sh
  cd js && npm ci
  ```
- **Run unit tests:** `cd js && npm test` (or `make test-js` with `mocha` in `PATH`; `make coverage-js` for `nyc mocha`)
- **Run linter:** `cd js && npm run lint` (uses flat config `js/eslint.config.js` with `eslint-plugin-security`)

### Full Local Suite

```sh
make test # requires phpunit and mocha in PATH (e.g., inside privatebin/unit-testing)
```

Review `.github/workflows/` (`tests.yml`, `eslint.yml`, `sri.yml`, `codeql-analysis.yml`) for the full CI pipeline.

## PR, Commit & Changelog Rules

- **Commit messages:** Conventional Commits style (`feat:`, `fix:`, `test:`, `refactor:`, `chore:`, `docs:`) is recommended. Keep the subject line focused on **what** changed, and use concise bullet points in the body for **why** and **how** it changes (for initial TDD test commits, explain what currently fails and is expected to pass later). Good commit bodies serve directly as the starting point for the PR description.
- **PR template:** Always use `.github/PULL_REQUEST_TEMPLATE.md`, including the AI/LLM disclosure section.
- **Concise PR descriptions:** No walls of text or AI-generated architecture essays. Start with a short pitch of **why** the change is needed and what problem it solves, followed by a brief bullet list of changes. Put screenshots at the bottom or as attachments (required for visible UI changes).
- **Human verification:** Every change must be read, understood, and manually verified by the submitting contributor before opening a PR.
- **`CHANGELOG.md`:** Add a short `ADDED:`, `CHANGED:`, or `FIXED:` item under the unreleased version at the top, placed after the last existing line of the same type (without mixing types). Include `(#<issue>)` at the end when addressing an issue. Keep lines brief; details belong in the PR.

## Repository Layout

- `index.php` — Entry point
- `lib/` — PHP backend (`Configuration.php`, `Controller.php`, `Model.php`, `View.php`, `Data/`, `Model/`, `Persistence/`, `Proxy/`)
- `js/` — Browser JS (`privatebin.js`, `legacy.js`, `splitview.js`, `common.js`), `eslint.config.js`, `jsconfig.json`, `package.json`, and `test/`
- `tpl/` — HTML/PHP templates (`bootstrap5.php`, `splitview.php`, `modern.php`, `shortenerproxy.php`)
- `css/` — Stylesheets
- `i18n/` — Localization JSON files
- `cfg/conf.sample.php` — Sample server configuration
- `bin/` — CLI helpers (`sri`, `configuration-test-generator`, `administration`, `migrate`, `icon-test`)
- `tst/` — PHPUnit test suite (`phpunit.xml`, `Bootstrap.php`)
- `doc/` — Documentation (`Running Unit Tests.md`, `Installation.md`, `Release.md`)
- `.github/workflows/` — CI workflows
