# Lewis Dong — Portfolio (`v7.1.0`)

**English** · [简体中文](README.zh-CN.md)

The source of [lewisdong.com](https://lewisdong.com), the interaction-design portfolio of Lewis Dong. The site is bilingual: English at `/`, Simplified Chinese at `/zh`. It is a Next.js 15 app, statically generated where possible, and every change goes through the checks listed below before it reaches production.

## What the site contains

| Route | Content |
|---|---|
| `/projects` | Six case studies, from problem framing to a working build. Each records its design decisions with the alternatives that were rejected and the cost that remains. |
| `/blog` | Six essays, each in English and Chinese. |
| `/lab` | Interactive demos of the design tokens, motion and state machines, and the site's own field data: Core Web Vitals at p75, what caused slow LCP, INP and CLS, and client errors. |
| `/ai` | Search over the case-study evidence: BM25F with a small precomputed semantic index. Every answer quotes stored evidence. |
| `/hire`, `/resume`, `/interview` | Material for hiring: a role-specific evidence view, a printable resume, interview preparation and A4 PDFs. |
| `/patterns`, `/vault`, `/studio/replay` | Six interaction patterns drawn from the case studies, retired and coursework projects, and step-by-step replays of three hardware protocols. |

## How it is built

| Layer | Technology |
|---|---|
| Framework | Next.js 15.5 (App Router), React 19 |
| Language and validation | TypeScript 5.7 (strict), Zod 4 |
| Styling | Tailwind CSS 4 and CSS custom properties (`src/styles/`) |
| Motion and 3D | GSAP 3, Three.js 0.187 (loaded only where a page needs it) |
| Content and i18n | Typed case-study records (`src/data/cases/`), MDX essays (`content/blog/`), next-intl |
| Field data | web-vitals 5 (attribution build), stored in Upstash Redis for 30 days |
| Testing | Vitest 4, Playwright, axe-core, Lighthouse 12 |

## Run it locally

Requires Node 22 and pnpm 9.

```bash
git clone https://github.com/LewisSwan24/LewisPortfolio.git
cd LewisPortfolio
pnpm install
pnpm dev            # http://localhost:3000
```

Every environment variable is optional. Most are listed in [`.env.example`](.env.example); the AI routes also read `OPENAI_API_KEY` or `GEMINI_API_KEY`. Without them, the site still builds and runs:

- field data and client errors are kept in memory instead of Upstash, and rate limits are counted per server instance;
- the contact form opens a prepared email instead of posting to a webhook;
- AI search and critiques use the local index only, with no model reranking.

## How changes are checked

Every push and pull request runs [`ci.yml`](.github/workflows/ci.yml). A job marked "blocks" fails the pull request; "reports" only writes to the run summary.

| Check | Command | Effect |
|---|---|---|
| Types, lint, dead code | `pnpm typecheck`, `pnpm lint`, `pnpm knip` | blocks |
| Claims the records rule out | `pnpm check:claims` (rules in `scripts/banned-claims.json`) | blocks |
| Unit and component tests, with coverage | `pnpm test:ci --coverage` | blocks |
| Content, media and CSS checks | `pnpm automation:check`, `pnpm media:check`, `pnpm css:check`, `pnpm agent:check` | blocks |
| Bundle ceilings | `pnpm budget:check` (largest route chunk ≤ 22 kB gzip, app CSS ≤ 68 kB) | blocks |
| End-to-end tests on the production build | `pnpm exec playwright test --project=chromium` | blocks |
| Accessibility: axe, WCAG 2.2 AA, every sitemap page in light and dark | `pnpm a11y:report` | blocks on a serious or critical violation |
| Lighthouse, mobile, six pages, median of three runs (pull requests only) | `pnpm lighthouse:ci` | blocks a regression beyond the committed baseline |
| Bundle size per route against master (pull requests only) | `pnpm bundle:compare` | reports |
| Effective lines of code | `pnpm loc:report` | reports |

A separate workflow, [`webkit.yml`](.github/workflows/webkit.yml), runs the end-to-end tests in WebKit every night.

When a pull request makes a page slower on purpose, it updates the Lighthouse baseline in the same pull request. The [Measurement](https://github.com/LewisSwan24/LewisPortfolio/wiki/Measurement) wiki page explains how.

## Numbers at the last measurement

Measured on master on 29 Nov 2026. CI re-measures most of these on every run; these figures are updated at each release.

| Measure | Value |
|---|---|
| Statically generated pages | 137 |
| Unit and component tests | 737 in 93 files; line coverage of counted code 55.7% |
| End-to-end tests (Chromium) | 533 in 48 spec files |
| Accessibility report | 204 checks (102 sitemap URLs × 2 themes, feeds skipped), 0 serious or critical |
| Largest route chunk | 19.5 kB gzip (`/lab`), ceiling 22 kB |
| Project media | 7.45 MB, ceiling 12 MB |
| Effective lines of code | 66,631 (v7.0.0: 57,858); method in [`scripts/loc-history/`](scripts/loc-history/README.md) |

## Project layout

```text
app/[locale]/        pages, one folder per route (en at /, zh at /zh)
app/api/             vitals, errors, contact, AI search and MCP endpoints
content/blog/        MDX essays (English, and Chinese under zh/)
src/data/cases/      case-study records, validated with Zod at build
src/components/      React components, grouped by area
src/lib/             shared logic: search, telemetry, scrubbing, design tokens
src/messages/        interface strings (en.json, zh.json)
scripts/             checks, reports and generators run by pnpm and CI
tests/               Vitest unit and component tests
e2e/                 Playwright specs
```

## Further reading

The [wiki](https://github.com/LewisSwan24/LewisPortfolio/wiki) describes the project in more depth, in English and Chinese:

- [Architecture and Performance](https://github.com/LewisSwan24/LewisPortfolio/wiki/Architecture-and-Performance)
- [Case Registry and Evidence Model](https://github.com/LewisSwan24/LewisPortfolio/wiki/Case-Registry-and-Evidence-Model)
- [Design System and Accessibility](https://github.com/LewisSwan24/LewisPortfolio/wiki/Design-System-and-Accessibility)
- [Security, Privacy and Testing](https://github.com/LewisSwan24/LewisPortfolio/wiki/Security-Privacy-and-Testing)
- [Measurement](https://github.com/LewisSwan24/LewisPortfolio/wiki/Measurement)

## License

MIT
