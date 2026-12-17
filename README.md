<picture><source media="(max-width: 767px) and (prefers-color-scheme: dark)" srcset=".github/images/hero-phone-dark.webp"><source media="(max-width: 767px)" srcset=".github/images/hero-phone-light.webp"><source media="(prefers-color-scheme: dark)" srcset=".github/images/hero-dark.webp"><img src=".github/images/hero-light.webp" width="880" alt="Lewis Dong, interaction designer who builds the thing, too. The source of lewisdong.com, v7.2.0, with nine projects in English and Chinese. Beside the name is a wall of nine pictures, one from each project."></picture>

**English** · [简体中文](README.zh-CN.md)

<a href="https://lewisdong.com"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/btn-site-dark.webp"><img src=".github/images/btn-site-light.webp" height="44" alt="Open the site"></picture></a> <a href="https://github.com/LewisSwan24/LewisPortfolio/wiki"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/btn-wiki-dark.webp"><img src=".github/images/btn-wiki-light.webp" height="44" alt="Read the wiki"></picture></a>

<a href="https://lewisdong.com/projects/onthebeat"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-onthebeat-dark.webp"><img src=".github/images/case-onthebeat-light.webp" width="270" alt="On The Beat. Two wristbands and a phone app that help strangers at a gig start talking."></picture></a>
<a href="https://lewisdong.com/projects/lamplight"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-lamplight-dark.webp"><img src=".github/images/case-lamplight-light.webp" width="270" alt="Lamplight Nook. A café crew that plays out a running Claude task."></picture></a>
<a href="https://lewisdong.com/projects/autofill"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-autofill-dark.webp"><img src=".github/images/case-autofill-light.webp" width="270" alt="Resume Autofill. Fills a job application from your own resume."></picture></a>
<a href="https://lewisdong.com/projects/primers"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-primers-dark.webp"><img src=".github/images/case-primers-light.webp" width="270" alt="Primers. Short 3D lessons on things you can&#x27;t see or can&#x27;t practise."></picture></a>
<a href="https://lewisdong.com/projects/pencil-and-rule"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-pencil-and-rule-dark.webp"><img src=".github/images/case-pencil-and-rule-light.webp" width="270" alt="Pencil &amp; Rule. The design system behind this page and the site."></picture></a>
<a href="https://lewisdong.com/projects/maze"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-maze-dark.webp"><img src=".github/images/case-maze-light.webp" width="270" alt="MazeRunners. A real maze. The ball sets off the lights, sound and score."></picture></a>
<a href="https://lewisdong.com/projects/grassland"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-grassland-dark.webp"><img src=".github/images/case-grassland-light.webp" width="270" alt="Grassland Iron Tide. A strategy game for the browser. Chapter one has five missions."></picture></a>
<a href="https://lewisdong.com/projects/going-straight"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-going-straight-dark.webp"><img src=".github/images/case-going-straight-light.webp" width="270" alt="Going Straight. A pixel game in 70 parts, in Chinese and English."></picture></a>
<a href="https://lewisdong.com/projects/walkie"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/case-walkie-dark.webp"><img src=".github/images/case-walkie-light.webp" width="270" alt="Walkie. A wrist remote for approving what Claude Code does."></picture></a>

## What's on the site

| Page | What's there |
|---|---|
| [`/projects`](https://lewisdong.com/projects) | Nine case studies. Each one says what was decided, what was turned down, and what that cost. |
| [`/blog`](https://lewisdong.com/blog) | Six essays, in English and Chinese. |
| [`/lab`](https://lewisdong.com/lab) | Demos you can play with, and the site's own health: how fast it was for real visitors, what slowed it down, and what broke. The colours, type and components are at [`/lab/system`](https://lewisdong.com/lab/system). |
| [`/ai`](https://lewisdong.com/ai) | Ask about the work. The answers quote stored evidence. |
| [`/hire`](https://lewisdong.com/hire), [`/resume`](https://lewisdong.com/resume), [`/interview`](https://lewisdong.com/interview) | For hiring: evidence by role, a resume to print, and interview material. |
| [`/patterns`](https://lewisdong.com/patterns), [`/vault`](https://lewisdong.com/vault), [`/studio/replay`](https://lewisdong.com/studio/replay) | Six interaction patterns from the projects, seven earlier projects, and three hardware protocols to step through. |

English is at `/` and Simplified Chinese at `/zh`. The site is drawn in [Pencil & Rule](https://lewisdong.com/projects/pencil-and-rule), the same design system as the pictures on this page.

## How it's built

| Part | Made with |
|---|---|
| Pages | Next.js 15.5 (App Router), React 19 |
| Language | TypeScript 5.7 in strict mode, Zod 4 to check data |
| Look | Tailwind CSS 4 and CSS custom properties in `src/styles/` |
| Motion and 3D | GSAP 3 and Three.js 0.187, loaded only where a page needs them |
| Words | Case studies as typed records in `src/data/cases/`, essays as MDX in `content/blog/`, next-intl for the two languages |
| Visitor data | web-vitals 5, kept in Upstash Redis. The dashboards show the last 30 days |
| Tests | Vitest 4, Playwright, axe-core, Lighthouse 12 |

## Run it

You need Node 22 and pnpm 9.

```bash
git clone https://github.com/LewisSwan24/LewisPortfolio.git
cd LewisPortfolio
pnpm install
pnpm dev            # http://localhost:3000
```

It runs without any environment variables. [`.env.example`](.env.example) lists most of them, and the AI pages also read `OPENAI_API_KEY` or `GEMINI_API_KEY`. Without them:

- visitor data and errors stay in memory, and rate limits count per server;
- the contact form opens an email for you to send;
- AI search uses the local index, with no model to reorder the results.

## How a change gets in

<picture><source media="(max-width: 767px) and (prefers-color-scheme: dark)" srcset=".github/images/checks-phone-dark.webp"><source media="(max-width: 767px)" srcset=".github/images/checks-phone-light.webp"><source media="(prefers-color-scheme: dark)" srcset=".github/images/checks-dark.webp"><img src=".github/images/checks-light.webp" width="880" alt="How a change gets in. Read: types, lint and unused code, plus the size of every picture and style sheet. Test: unit tests, then the whole site in a real browser. Measure: accessibility on every page, speed on six, and the size of each route. Publish: merged to master and live on lewisdong.com. One failure stops it."></picture>

<details>
<summary><b>Every check, and what it stops</b></summary>
<br>

These run in [`ci.yml`](.github/workflows/ci.yml) on every pull request.

| Check | Command | If it fails |
|---|---|---|
| Types, lint, unused code | `pnpm typecheck`, `pnpm lint`, `pnpm knip` | Stops the pull request |
| Unit and component tests | `pnpm test:ci --coverage` | Stops it |
| Content, pictures and CSS | `pnpm automation:check`, `pnpm media:check`, `pnpm css:check`, `pnpm agent:check` | Stops it |
| Page weight | `pnpm budget:check`: at most 22 kB for the largest route chunk and 68 kB for the app's CSS, gzipped | Stops it |
| The built site, in Chromium | `pnpm exec playwright test --project=chromium` | Stops it |
| Accessibility, WCAG 2.2 AA, on every page in the sitemap: light and dark on a desktop, light on a phone | `pnpm a11y:report` | A serious or critical problem stops it |
| Lighthouse on six pages, as a phone | `pnpm lighthouse:ci` | Stops a page that got slower than the saved baseline allows |
| Size of each route against master | `pnpm bundle:compare` | Only reports |
| Lines of code that do something | `pnpm loc:report` | Only reports |

[`visual.yml`](.github/workflows/visual.yml) compares twelve pages with saved screenshots, in light and dark, on a phone and a desktop. [`webkit.yml`](.github/workflows/webkit.yml) runs the browser tests in WebKit every night.

When a page gets slower on purpose, the same pull request updates the Lighthouse baseline. The wiki explains [how](https://github.com/LewisSwan24/LewisPortfolio/wiki/Measurement).

</details>

## Numbers

Measured on master on 17 December 2026, after v7.2.0.

| | |
|---|---|
| Pages made by the build | 95 |
| Unit and component tests | 1,185 in 109 files, covering 63.4% of the lines that count |
| Browser tests, in Chromium | 589 in 53 files |
| Accessibility | 60 pages checked three ways, 0 serious or critical problems |
| Largest route chunk | 18.9 kB gzipped (`/lab`), limit 22 kB |
| Project pictures and video | 10.21 MB, limit 12 MB |
| Lines of code that do something | 72,008. It was 72,197 at v7.2.0. [How it's counted](scripts/loc-history/README.md) |

## Where things are

```text
app/[locale]/        pages, one folder per route
app/api/             visitor data, errors, contact, AI search and MCP
content/blog/        essays in English, with Chinese under zh/
src/data/cases/      case studies, checked with Zod when the site builds
src/components/      React components, grouped by area
src/lib/             shared logic, such as search and design tokens
src/messages/        interface words (en.json, zh.json)
scripts/             checks, reports and generators
tests/               unit and component tests
e2e/                 browser tests
```

The [changelog](CHANGELOG.md) has every version. The [wiki](https://github.com/LewisSwan24/LewisPortfolio/wiki) goes deeper on [architecture](https://github.com/LewisSwan24/LewisPortfolio/wiki/Architecture-and-Performance), [case records](https://github.com/LewisSwan24/LewisPortfolio/wiki/Case-Registry-and-Evidence-Model), [design and accessibility](https://github.com/LewisSwan24/LewisPortfolio/wiki/Design-System-and-Accessibility), [security and testing](https://github.com/LewisSwan24/LewisPortfolio/wiki/Security-Privacy-and-Testing) and [measurement](https://github.com/LewisSwan24/LewisPortfolio/wiki/Measurement).

## License

The code written for this site is under the [MIT license](LICENSE). The case studies, essays, pictures, video and resume are not: all rights reserved. Work by other people keeps its own license, such as the fonts in `app/fonts` ([OFL](app/fonts/OFL.txt)) and the copy of GSAP in `public/demos/stopping` ([GSAP's standard license](https://gsap.com/standard-license)).
