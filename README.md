# OTRise

A free OT/ICS cybersecurity site. The core is a training game: six levels take you from plant-floor basics to incident command, covering the Purdue model, industrial protocols, IEC 62443, safety instrumented systems, and real ICS incidents. The site also carries free IEC 62443-4-1 / 4-2 product certification guidance and introduces the OTRise Platform (early access).

Live site: https://otrise.io

## How it works

It is a static site with no build step and no package manager. Three files make up the app:

| File | What it holds |
| --- | --- |
| `index.html` | The page: head/SEO tags, the component template (inside `<x-dc>`), and the component logic (the `<script type="text/x-dc">` block). |
| `otrise-data.js` | Content: the six game levels (`window.OTRISE_LEVELS`), the pass mark (`window.OTRISE_PASS`), and the IEC 62443 module (`window.OTRISE_IEC62443`). |
| `support.js` | A generated runtime ("dc-runtime") that loads React 18.3.1 and ReactDOM from unpkg.com and renders the template. Do not edit it by hand. |

At runtime the browser fetches React and ReactDOM from `unpkg.com` (pinned versions with subresource integrity hashes) and fonts from Google Fonts. `@babel/standalone` is only fetched if a page uses a JSX `x-import`; the current page does not. Progress is stored locally in the browser; there is no backend and no tracking.

To try a change locally, serve the folder (for example `python3 -m http.server`) and open http://localhost:8000. You need an internet connection for the CDN scripts.

## Deployment

AWS Amplify Hosting watches `main`. Every push to `main` publishes the repository root as static files, served over CloudFront at https://otrise.io. There is no build command and no `amplify.yml`.

See [OTRISE-CONTEXT.md](OTRISE-CONTEXT.md) for the content model, editing rules, and deployment details.

## Sources

Advanced levels draw on IEC 62443, IEC 61511, NIST SP 800-82, and the cyber-physical risk knowledge base.
