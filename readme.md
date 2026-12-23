# Justin Smethers’ website

Astro generates static HTML from the Markdown in `blog_posts/`. Cloudflare Workers Static Assets serves `dist/`. Only Node.js 24 LTS and npm are needed for development.

## Develop

```sh
npm install
npm run dev
```

Open the local URL printed by Astro. No account, credentials or browser installation is required. Astro serves live edits. Use the Wrangler preview for hosting behavior such as redirects, headers and missing pages.

## Publish a post

Create `blog_posts/my_topic/my-topic.md`. The **filename** determines the case-sensitive URL, here `/blog/post/my-topic/`. Keep published filenames stable and use letters, digits, hyphens and underscores. Each post should have its own directory.

```markdown
---
title: My topic
date: 2026-12-23
description: A short summary for the index.
tags: [post]
thumbnail: cover.webp
---

Start the article here.
```

- Title, ISO date, tags and body are required. Description and thumbnail are optional. Tags are trimmed, lowercased and deduplicated. Use `post`, `notes`, `talk`, `wip` or `reading`. The `wip` tag is public. Use `draft: true` or `published: false` to omit a page from the export. This is a public repository, so keep private material out of Git.
- For a weekly reading, use a dated filename like `reading-2026-12-30.md`, a unique title like `Reading · Dec 30, 2026`, a summary and `tags: [reading]`. Use one Markdown list item per link. The three latest issues appear first. Earlier issues appear in the archive starting with issue four.
- Put images beside the Markdown file. Use `![Description](chart.png)` or an external HTTPS URL. Published folders serve PNG, JPEG, WebP, GIF, AVIF and SVG images at `/static/blog_posts/<folder>/<filename>`. Shared assets go under `public/static/blog/`. Only add trusted content and HTML.
- For a talk, use `tags: [talk]`. The first standard YouTube watch or youtu.be link is the recording. The newest occurrence wins. Save an optional cover at `public/static/blog/terminal/stills/<video-id>.jpg`. The fallback is the post thumbnail, then YouTube.
- The template supplies the title. A matching first H1 is suppressed while retaining its anchor. The Markdown renderer preserves historical list rules, tables, HTML and the existing Python code palette.

## Validate and preview

```sh
npm run check
npm run build
npm run preview
```

Visit http://127.0.0.1:8000/ and stop the preview before running Playwright. Install Chromium once and again when upgrading Playwright.

```sh
npx playwright install chromium
npm test
```

The test command rebuilds the site and starts Wrangler. For an existing build use `npm run test:e2e`, `npm run test:e2e:headed` or `npm run test:e2e:ui`. Failure screenshots and traces go in `test-results/`. To review a trace, run `npx playwright show-trace <path-to-trace.zip>`.

## Structure

- `src/content.config.ts` defines the Astro collection and validates front matter. `src/lib/` handles ordering, recording selection and Markdown compatibility.
- `src/pages/` defines the public routes, image endpoints and sitemap. The two index URLs share `src/components/Home.astro` and canonicalize to the root. `src/layouts/Site.astro` supplies the shared blog shell. About retains its separate layout.
- `public/` is copied as-is, including robots.txt, _headers and _redirects. Update the redirects when moving a published URL. Never put Markdown sources or credentials here.
- `public/static/blog/terminal/` contains the original artwork, animation, theme and article styles. Add a slug to the cast in art.js to customize a traveler. Unassigned travelers are cats.
- `playwright/` holds behavioral tests. The optional [migration comparison](verification/README.md) writes outside the deployment.

## Deploy and roll back

Open a pull request. GitHub Actions runs validation, a static build and Chromium tests against Wrangler. A successful push or manual run on main deploys that tested build. PRs never deploy production. The existing Worker, account and both custom domains are defined in `wrangler.jsonc`. Cloudflare injects Web Analytics for the custom domains. Do not add a second beacon.

Only maintainers publishing an approved release need a Cloudflare login or the existing `CLOUDFLARE_API_TOKEN`. To publish manually from a clean checkout of approved main, run `npm ci`, `npm run check`, `npm test` and then `npm run deploy:cloudflare`. The deploy command uploads the tested dist directory. To create a review URL without moving traffic, use `npx wrangler versions upload` instead of the deploy command.

For immediate rollback, select the last known good version of **justinsmethers-blog** under Workers & Pages → Deployments and roll back to it. Verify both domains, the homepage, articles, redirects and both view preferences. Revert the offending change through a PR before the next main deployment so the source matches the restored site.

## Dependency maintenance

Dependabot checks npm on Mondays and GitHub Actions on Tuesdays. Routine releases wait seven days. Enable security updates separately under the repository's security settings. The daily audit includes build tools.

Dependency PRs and branches under `ops/` also run a full npm audit and compare the candidate to the exact main commit used for testing, including 60 screenshot pairs. Run the maintenance tests locally with `node --test .github/scripts/*.test.mjs`.

After CI, the review workflow runs trusted code from main without checking out the PR. It squash-merges signed Dependabot patch and minor updates only. It checks the changed files, versions, successful steps, current base and head, then starts the production workflow explicitly. A draft PR or a `hold` label pauses merging. A blocked update gets a review comment. For a stale base, comment `@dependabot rebase` and wait for fresh checks. Review major updates, overrides and unusual lockfile changes manually.

Automatic deployments check both domains before and after publishing. Repeated bad responses trigger rollback only if the newly published version is still live. Investigate failed or rolled-back runs and revert the source change before deploying again.
