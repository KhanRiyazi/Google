# Changelog

## 0.8.0
- A real-world problem for each of the 100 keywords
- 30 agent projects (10 each for students, teachers and principals) with a full agent design canvas and a four-week plan
- Agent design studio: a design for any keyword and audience, saved and synced
- Practice view: spaced review cards, practice streak and four weekly renewal commitments; a fifth step on Today
- My channel and photos view, links on Home and in the footer, and a "find on my channel" link for each keyword
- Public site: crawlable project pages and projects.html, agent designs on keyword pages
- CI checks problems, projects and the extended ledger

## 0.7.0
- Keyword library: 100 unique keywords with lessons, activities, official resources and training prompts for students, teachers, principals and faculty
- Keywords are assigned once and never reused: enforced in the app (retired keywords stay taken) and in CI with an append-only ledger
- Google-style knowledge panel for keyword searches, with counts of my own linked work, plus keyword suggestions as you type
- Keyword pages inside the app, learned-progress tracking per audience, and my own keywords, all synced to the Google Sheet
- Public site build: one crawlable page per keyword with schema.org markup, sitemap.xml and robots.txt
- Exports: data/keywords.csv and docs/KEYWORDS.md

## 0.6.0
- Home is now a Google-home-style page: wordmark, vision, one big search bar, Find best and Open top match
- Side navigation and the 12-link strip removed; the app launcher (nine dots) holds every destination
- Dashboard, Today's voyage and the Mind and AI rings moved to their own Dashboard view
- Universal search: prompts, ideas, chapters, books, experience and NAS files, ranked by title, tags, path, body, coverage, freshness and source
- NAS search index: import a PowerShell file list, search it, copy network paths
- Idea vault and Write my book: capture idea bits, break paragraphs into bits, group into chapters, draft, export Markdown
- Training console: database browser, search-ranking explainer, content SEO audit, session mode
- Everything syncs to the Google Sheet (Data and NAS_Index tabs), last write wins, automatic after changes and once a day, with a daily sync log
- Apps Script writes plain text so cells are never run as formulas

## 0.5.0
- Workspace-style shell: collapsible side rail, app launcher, account menu with Auto/Light/Dark theme, New prompt button, keyboard shortcuts
- Mobile bottom navigation (Home, Shelf, Find best, NAS, Books)
- Home built around the tagline: Mind and AI pillars, daily intention, Today's voyage panel
- NAS bay: profile card, six-phase build plan, read-only audit commands, NAS mentor prompt
- Voyage widget now includes NAS progress

## 0.4.0
- Thin 48 px header with a visible Find best button (press / anywhere to search)
- Ship-style side navigation: Bridge, Cargo hold, Engine room, Training deck, Library and logbook, Harbour
- Voyage progress widget in the side nav
- Control deck on Home: Prompt Shelf, Book Rack, My Experience, Google Sheet with tab menu, Connect
- My experience (captain's log) with skills chart, portfolio summary and AI career-coach prompt
- Fixed low-contrast placeholder text in dark mode

## 0.3.0
- Removed the top search bar. Search is now large and visible on Home, Prompt Shelf and the dashboard table
- Analyst dashboard: slicers, strength distribution, weekly activity, filtered CSV export
- Experiments view for logging, comparing and ranking prompt runs
- CI/CD: smoke test, release workflow, Dependabot, PR template

## 0.2.0
- Single-page app with hash routing and a hero with four main buttons
- Sheet dropdown for n tabs, per-tab sync, Open Google Sheet jumps to the chosen tab
- Find best: ranked search across all sheets

## 0.1.0
- Prompt rack with Google Sheet sync and search
- Dashboard, prompt table and CSV export
- Prompt CI/CD pipeline (lint, tests, gate, release)
- Book rack, AI trainer path, UX trainer, Kaizen log
- Visible Google Sheet menu (open, sync, find, settings)
- GitHub Actions check and Pages deploy
