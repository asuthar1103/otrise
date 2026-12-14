# OTRise — Development Context

Working notes for anyone (human or AI assistant) picking up this codebase. This
file is the source of truth for how the project is built, deployed, and edited.

## What this is

OTRise is a free OT/ICS cybersecurity site. Its core is a training game: six
levels take a learner from plant-floor basics to incident command, covering the
Purdue model, industrial protocols, IEC 62443, safety instrumented systems, and
real ICS incidents. The site also has a free IEC 62443-4-1 / 4-2 product
certification guide and a landing page for the OTRise Platform (early access:
obsolescence tracking, IEC 62443 / CRA / NIS2 / OTCC compliance workbenches,
team training). It is deliberately small, fast, and free of tracking.

Live at https://otrise.io

## Architecture

A static site with no build step, no bundler, no package manager, and no
backend. Three files in the repository root are the whole app:

| File | Role | Edit by hand? |
| --- | --- | --- |
| `index.html` | Head/SEO tags, the page template, and the component logic | Yes |
| `otrise-data.js` | All learning content as `window.*` globals | Yes |
| `support.js` | Generated "dc-runtime" that boots React and renders the template | **No** |

### How the page boots

1. `index.html` loads `./support.js` from the `<head>`.
2. `support.js` injects React 18.3.1 and ReactDOM 18.3.1 from `unpkg.com`, each
   with a pinned subresource-integrity hash. It hides the raw template until
   React is ready.
3. Once React is loaded, the runtime reads the `<x-dc>` element (the template)
   and the `<script type="text/x-dc" data-dc-script>` block (the logic). It
   evaluates the logic with `new Function` — no Babel is involved — and renders
   the result with React.
4. The `<helmet>` block inside `<x-dc>` is hoisted into the document head. It
   holds the theme colour, the Google Fonts links (Archivo and IBM Plex Mono),
   `<script src="./otrise-data.js">`, and the global CSS and keyframes.

`support.js` also knows how to fetch `@babel/standalone` 7.29.0 from unpkg, but
only to compile a JSX `x-import`. The current page has no `x-import`, so Babel
is never downloaded in practice. If you add one, expect a large extra download.

External requests at runtime are therefore: `unpkg.com` (React, ReactDOM),
`fonts.googleapis.com` / `fonts.gstatic.com` (fonts). If unpkg is down or
blocked, the page does not render. The favicon is an inline SVG data URL.

### About `support.js`

The first line says it is generated from `dc-runtime/src/*.ts` with
`cd dc-runtime && bun run build`. That source folder is **not** in this
repository, so treat `support.js` as a vendored binary: do not edit it, and
replace it wholesale if a newer runtime is supplied.

### Template syntax in `index.html`

The template inside `<x-dc>` is HTML with a few runtime-specific forms:

- `{{ name }}` interpolates a value returned by `renderVals()`.
- `<sc-if value="{{ flag }}">…</sc-if>` renders its children only when `flag`
  is truthy. Screens are switched this way (`isLanding`, `isMap`, `isQuiz`,
  `isResult`, `isIEC`).
- Styles are mostly inline `style="…"` attributes; there is no stylesheet
  beyond the small global block in `<helmet>`.

The `data-props` attribute on the logic script declares three editor props with
defaults: `reducedMotion` (false), `scanlines` (true) and `startScreen`
(`landing`). They are read as `this.props.*`.

### Component logic

The logic script defines `class Component extends DCLogic`. Its state holds the
current screen (`landing`, `map`, `quiz`, `result`, `iec62443`), progress, the
in-progress level, and the IEC 62443 tab and level selections. Key methods:
`startLevel`, `pick`, `next`, `finish`, `persist`, `shuffle4`, `go(screen)`,
`goSection(id)` (scrolls to a landing anchor such as `#platform` or
`#pillar-a`…`#pillar-f`), and `renderVals()`, which computes every value the
template binds to.

## The content model (`otrise-data.js`)

### Game levels

`window.OTRISE_LEVELS` is an array of six levels; `window.OTRISE_PASS = 6` is
the pass mark. Each level has this shape:

```js
{ title:"First Day at the Plant", role:"Level 1 · Rookie", diff:1, badge:"OT Aware",
  desc:"The absolute basics: what OT actually is and why it isn't just 'IT with hard hats'.",
  questions:[
    { q:"...", opts:["correct","wrong","wrong","wrong"], a:0, why:"..." },
    // 8 questions per level
  ]}
```

`title`, `role`, `desc` and `badge` drive the ladder row and the briefing panel.
`diff` (1–6) fills the difficulty bar and weights the score (10 × `diff` per
correct answer). Each question needs exactly four options and a `why` string,
shown after answering, right or wrong. The explanations are the actual teaching
mechanism, so they matter more than the questions do. A question may also set
`scenario:true` to get the scenario styling.

Six levels, eight questions each, forty-eight questions total. The logic
assumes both numbers (`next()` stops at 8, the ladder and `best` array assume 6),
so changing either means changing `index.html` too.

### The one rule that is easy to get wrong

**Every question stores its correct answer first in `opts`, with `a:0`.** All 48
questions follow this. The options are shuffled at render time by `shuffle4()`,
which produces a fresh permutation per question, so learners never see a fixed
order. If you add a question with the correct answer anywhere other than index
0, it will silently be graded wrong. Write the correct option first, always set
`a:0`, and let the shuffle do the work.

### IEC 62443 module

`window.OTRISE_IEC62443` feeds the `iec62443` screen. It holds `kicker`,
`title`, `intro`, then `p41` (62443-4-1: `levels` ML 1–4 and the eight
`practices`) and `p42` (62443-4-2: `levels` SL-C 1–4, the seven `frs`, and
`components`), and `cert` (the combined 4-1 + 4-2 certification path: `heading`,
`steps` and a closing `note`). It
is summarised guidance for training; the normative text is the IEC standard.

### Progress and storage

Progress is stored in `localStorage` under the key `otrise-v1`, holding
`unlocked`, `best` (per-level best scores) and `totalScore`. The read path also
falls back to the legacy key `ot-academy-v2` so returning learners keep their
progress from before the rename; leave that fallback in place. All storage
access is wrapped in try/catch, so the game still works with storage disabled.

## Editing guide

- Wording, questions, explanations, IEC content: edit `otrise-data.js`.
- Layout, copy on the landing page, colours: edit the template in `index.html`.
  Colours are literal hex values in inline styles (amber accent `#ffa62b`,
  background `#0b0c0e`), not CSS variables, so search and replace with care.
- Behaviour: edit the logic script at the bottom of `index.html`.
- SEO and link previews: edit the `<head>` of `index.html`. If the canonical
  URL ever changes, update `<link rel="canonical">` and `og:url` together.
- Never edit `support.js`.

The phrases "OT Cyber Expert" (the level 6 badge) and "OT Cyber Professional"
(the completion title) are descriptive qualifications rather than brand names,
and are intentionally left as they are.

Avoid adding a build step or an npm dependency without a good reason. The
no-build design is what makes this project trivial to host, audit, and hand to
someone else.

### Testing changes

Serve the folder over HTTP rather than opening it as `file://`, so the scripts
load the same way they do in production:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

You need network access for unpkg and Google Fonts. Worth checking on any
change: the landing page renders, all six ladder rows render, a level can be
started and completed, the explanation appears after each answer, the pass
threshold unlocks the next level, the IEC 62443 screen switches between 4-1 and
4-2 and between levels, and a page reload preserves progress. To test the
first-run experience, clear the `otrise-v1` key from localStorage. Check the
browser console for `[dc-runtime]` or `[dc]` errors.

## Deployment

Pushing to `main` is the deploy. AWS Amplify Hosting watches the branch via a
GitHub webhook and, on every commit, publishes the repository root as static
files over CloudFront at https://otrise.io. There is no build command and no
`amplify.yml` in the repository; the build settings live in the Amplify
console. All three files are served as they are, so a broken `index.html` or
`otrise-data.js` on `main` goes straight to production.

Both the apex domain and `www` are mapped to `main`, with no redirect between
them. The apex is canonical, matching `<link rel="canonical" href="https://otrise.io/">`
in the head. If you ever add a `www`→apex redirect or flip the canonical,
change both together or search engines will see a split signal.

### A failure mode worth knowing about

Amplify stores the Git repository URL as a literal string. **Renaming the GitHub
repository silently orphans that connection**: the webhook stops matching, and
pushes appear to succeed while deploying nowhere. Every dashboard keeps showing
green; the only symptom is that the live site does not change. This has already
happened once on this project, during the rename from the original repo name.

If a commit lands but the site does not update, check the source repository URL
in the Amplify app's branch settings before assuming anything else, and use
"Reconnect Repository" to repair it. Reconnecting does not itself trigger a
build, and "Redeploy this version" replays the previous artifact rather than
building the latest commit. The reliable way to force a deploy is to push a new
commit.

The DNS records and TLS certificate are managed by Amplify. The Amplify
console's domain-status tracker lags reality by a wide margin; it can still read
"SSL configuration in progress" long after the domain is serving valid HTTPS.
Trust an actual page load over the tracker.

## Sources

Advanced levels draw on IEC 62443, IEC 61511, NIST SP 800-82, and the
cyber-physical risk knowledge base.
