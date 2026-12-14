# Deploying otrise.io with AWS Amplify

## How it works

- AWS Amplify Hosting watches the `main` branch of this repo. Every push to `main` builds and deploys to https://otrise.io (CloudFront).
- Build settings live in [`amplify.yml`](../amplify.yml) at the repo root. When that file exists, Amplify uses it and ignores the build settings saved in the console, so changes to the build are reviewed in pull requests like any other change.
- The build has no install or compile step. It copies `index.html`, `otrise-data.js` and `support.js` into `dist/` and publishes only that folder. If one of those files is missing or empty, the build fails and the live site stays on the last good version.
- If you add a new file the site needs (an image, a stylesheet, another script), add it to the file list in `amplify.yml`, or it will not be published.

## One-time console steps

### 1. Check that Amplify picks up amplify.yml

1. Open the Amplify console, choose the otrise app, then **Hosting > Build settings**.
2. After this change is merged and deployed, the page should show the contents of `amplify.yml` from the repo. If the console still has its own build spec saved, the repo file takes precedence; you can leave the console one or delete it.
3. Open the latest build under the `main` branch and confirm the **Build** step log lists `dist/` with the three site files.

### 2. Turn on pull request previews

Previews give every pull request against `main` its own temporary URL, so a change can be checked before it reaches otrise.io.

1. In the Amplify console, choose the otrise app, then **Hosting > Previews**.
2. Choose **Enable previews**. If asked, install or update the **AWS Amplify GitHub App** for the `asuthar1103/otrise` repository. Previews need it to see pull request events.
3. Select the `main` branch, choose **Manage**, turn on **Pull request previews**, and save.
4. Open a test pull request. Amplify adds a check to the PR and posts the preview URL when the build finishes. The preview is removed when the PR is closed or merged.

### Security notes for a public repo

This repo is public, so anyone can open a pull request from a fork.

- Amplify does not build pull requests from forks automatically, because a fork can carry untrusted code. Keep it that way. Only enable fork previews if you plan to review each commit first; AWS then requires you to authorize each fork commit before it builds.
- Do not put secrets in Amplify environment variables for this app. The site does not need any, and preview builds run the code in the pull request.
- AWS has historically limited previews on apps connected to a public repo when the app uses an IAM service role. If the **Enable previews** option is unavailable, check **App settings > General** for a service role; this static site does not need one.

## Troubleshooting

- **A push to main did not deploy.** Renaming or transferring the GitHub repo silently breaks the Amplify connection. Reconnect the repo in **App settings > General > Repository**. To force a deploy, push a new commit or choose **Redeploy this version** in the console.
- **Build fails with "Missing or empty site file".** One of the three site files was deleted, renamed or emptied. Restore it, or update the file list in `amplify.yml`.

Reference: [Web previews for pull requests (AWS docs)](https://docs.aws.amazon.com/amplify/latest/userguide/pr-previews.html)
