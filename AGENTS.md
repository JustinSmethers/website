# Repository guidelines

- Use Node.js 24 LTS and npm. Install with `npm ci` in CI, `npm install` for development. Start Astro with `npm run dev`. Keep the lockfile in sync.
- Publish Markdown in `blog_posts/<folder>/<slug>.md`. Preserve filename case, dated readings, relative media and historical anchors. See readme.md for front matter and image rules.
- Keep content validation in `src/content.config.ts`, rendering and data helpers in `src/lib/`, routes in `src/pages/`, shared markup in `src/components/` and layouts in `src/layouts/`. Prefer strict TypeScript, native Astro components and global styles for the existing site.
- Everything under `public/` is served. Keep source, credentials, development files, screenshots and comparison artifacts out of public and dist. Preserve Cloudflare routing and preview noindex rules.
- Run `npm run check` and `npm test` before submitting. Install Chromium with `npx playwright install chromium` for a fresh test environment. Add behavior-focused specs to `playwright/`. Verify both themes, keyboard navigation, mobile and reduced motion for UI changes. Keep traces and screenshots for failures.
- Build with `npm run build` and preview with `npm run preview`. The preview and tests both use port 8000, so run them separately. CI deploys the tested static output only from main. Never deploy production without approval.
- Use concise imperative commit subjects. Describe changes, test results, content or URL impacts and visual evidence in the PR. Leave generated output untracked.
