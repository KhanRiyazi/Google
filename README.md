# PromptShelf

![CI](https://github.com/YOUR-USERNAME/rizwan-promptshelf/actions/workflows/ci.yml/badge.svg)

A personal workspace for prompts, data and learning. One HTML file, one Google Sheet, no build step.

**KISS:** plain HTML, CSS, Bootstrap and vanilla JS. Google Sheets is the database.
**Kaizen:** small, steady improvements. One change per commit, logged in `docs/KAIZEN.md`.

## What it does
- **Home like Google's:** wordmark, your vision, one big search bar with keyword suggestions, **Find best** and **Open top match**. The nine-dot launcher opens every other screen
- **Keyword library:** 100 built-in keywords for AI in education, for students, teachers, principals and college faculty. Each has a lesson, a **real-world problem**, a 10-minute activity, official resources and a training prompt. A keyword is assigned once and never reused, even when retired
- **Agent projects (project-based learning):** 30 projects, 10 each for students, teachers and principals. Every project is a real problem plus a one-page design for an agentic AI: goal, agent loop, tools, memory, guardrails, human approval, tests and a four-week plan you can tick off
- **Agent design studio:** pick any keyword and an audience and get an agent design canvas. Edit, save, copy as a brief, or open an AI co-design prompt
- **Practice (sharpen the saw):** spaced review cards that return after 1, 2, 4, 8, 16 and 32 days, a practice streak, and four weekly renewal commitments: body, brain, heart and soul
- **My channel and photos:** links to your YouTube channel and photos, your latest videos and a photo preview inside the page, and a "find this keyword on my channel" link on every keyword
- **Search shows your whole domain:** a keyword search opens a knowledge panel plus every prompt, idea, chapter, project, experience entry and NAS file linked to it
- **Real SEO on the public site:** one crawlable page per keyword and per project, with title, description, canonical link and schema.org markup, plus `keywords.html`, `projects.html`, `sitemap.xml` and `robots.txt`
- **NAS search index, Idea vault, Write my book, Training console, Google Sheet database** with automatic daily sync
- Dashboard, prompt CI/CD, experiments, book rack, experience log, light and dark mode, phone friendly

## The keyword rule
Keywords live in `index.html` between `/*KW:START*/` and `/*KW:END*/`. `data/keyword-ledger.txt` records every keyword and project id ever assigned. CI fails if one is removed or renamed, or if a new one is missing from the ledger. To retire one, add `|x` as a ninth field. To add one, add its line, then run `npm run keywords -- --ledger`.

Lists to share: `data/keywords.csv`, `data/projects.csv` and `docs/KEYWORDS.md`. Resource links go to official site home pages: check them from time to time, because addresses can change.

## Quick start (5 minutes)
1. Create a Google Sheet. Name the first tab `Prompts`. Every tab is one shelf, and new tabs can be added from the page.
2. Open Extensions > Apps Script. Paste `apps-script/Code.gs`. Change `SECRET` to your own value.
3. Deploy > New deployment > Web app. Execute as: Me. Access: Anyone. Copy the `/exec` URL.
4. Open `index.html` (or your GitHub Pages link). Press **Connect your Google Sheet** and enter the URL, the secret and the Sheet link.
5. Press **Sync**. Sync runs by itself after changes and once a day (switch it off in Sheet settings).

## CI/CD for this repo
| Trigger | What runs |
|---------|-----------|
| Pull request | `npm test`: static check, then a smoke test that clicks through the app in a fake browser |
| Push to `main` | the same tests, then build the keyword site and deploy it to GitHub Pages |
| Tag `v*` | tests, then a GitHub Release with notes from `CHANGELOG.md`, `index.html` and `Code.gs` attached |
| Weekly | Dependabot proposes updates to actions and dev dependencies |

One-time setup: Settings > Pages > Source: **GitHub Actions**.

### Ship a release
1. Add a `## 0.3.1` section to `CHANGELOG.md` and bump `version` in `package.json`.
2. Commit, then run:
```
git tag v0.3.1
git push origin main --tags
```

### Run the tests locally
```
npm install
npm test
```
Needs Node 20 or newer.

## Repo layout
```
index.html            the whole app
apps-script/Code.gs   Google Sheet backend (keep SECRET as a placeholder here)
scripts/check.js      static quality gate
scripts/smoke.js      click-through test (jsdom)
scripts/kw-lib.js     reads the keyword block from index.html
scripts/build-seo.js  builds the public site: keyword pages, sitemap, robots.txt
scripts/export-keywords.js  writes the CSV and Markdown lists, appends to the ledger
data/                 keyword-ledger.txt (append only) and keywords.csv
docs/KAIZEN.md        log of small improvements
CHANGELOG.md          release notes
.github/              workflows, Dependabot, PR template, issue template
```

## Rules
- **Never commit your real secret.** Change `SECRET` only inside the Apps Script editor. The check fails if `Code.gs` holds anything but the placeholder.
- Keep it simple: no frameworks, no build tools, until a real problem needs them.
- After you change `Code.gs`, deploy a **new version**. Apps Script is updated by hand (paste, then Deploy > New version). Automating it needs Google credentials, so it is left out on purpose.

## Licence
MIT
