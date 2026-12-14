# OTRise

A free OT/ICS cybersecurity training game. Six levels take you from plant-floor basics to incident command, covering the Purdue model, industrial protocols, IEC 62443, safety instrumented systems, and real ICS incidents.

Live site: https://otrise.io

## How it works

The whole app is a single self-contained `index.html` file — no build step, no dependencies, no tracking. Progress is stored locally in the browser.

## Checks on pull requests

Every pull request runs `.github/workflows/pr-checks.yml`:

- **Lint (HTML + JS)**: HTMLHint on `index.html`, ESLint on `otrise-data.js` and the game logic inside `index.html`.
- **Validate quiz data**: `scripts/validate-quiz-data.mjs` checks there are 6 levels of 8 questions, each with 4 options, the correct answer first (`a:0`) and a `why` explanation.
- **Smoke test (Playwright)**: loads the site, plays level 1 to the debrief and checks progress is saved.

Run them locally with `npm ci && npx playwright install chromium && npm run check`. The npm packages are only for these checks; the site itself still has no build step.

## Deployment

Pushes to `main` are built and deployed automatically by AWS Amplify Hosting, which serves the site over CloudFront at https://otrise.io.

## Sources

Advanced levels draw on IEC 62443, IEC 61511, NIST SP 800-82, and the cyber-physical risk knowledge base.
