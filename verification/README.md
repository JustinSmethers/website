# Compare the migration

This is an optional historical comparison. Normal development, testing and deployment only use Node and npm. Run the comparison against the migration commit, before publishing new content. The two builds must contain the same Markdown and assets.

1. Retrieve the original [Django baseline artifact](https://github.com/JustinSmethers/website/actions/runs/51398498628/artifacts/17690014271) and extract it outside this checkout. Use its dist directory as the first argument.
2. In the Astro checkout, run the following commands.

```sh
npm ci
npx playwright install chromium
npm run build
npm run compare -- /path/to/reference/dist dist
```

If the artifact has expired, rebuild the reference from history in a disposable directory. This one-time operation requires Python 3.11 and the original requirements. It uses in-memory SQLite and no production settings.

```sh
ref=$(mktemp -d)
git archive c1b1032c74ded8a546dfeb6a7b871b4040a38320 | tar -x -C "$ref"
(
  cd "$ref"
  python3.11 -m venv .venv
  .venv/bin/python -m pip install -r requirements.txt
  .venv/bin/python scripts/build_static.py
)
npm run compare -- "$ref/dist" dist
```

The script serves both directories on ephemeral loopback ports. It checks the URL and file inventories, index order, browser text, links, named anchors, metadata, images, scripts, static asset bytes, robots, sitemap, headers and redirects. Playwright tests the actual HTTP rules separately through Wrangler. The comparison records load times and rejects new requests or an increase in gzipped HTML of more than 5% plus 100 bytes per page.

It captures six full pages for each stored theme at 1440×1000, 1280×800, 768×1024, 390×844 and 375×667. About retains its independent layout. Both passes use the same browser installation, font environment and cached About CDN responses. The script waits for fonts and images, uses reduced motion and pauses animations without masking the artwork. Live motion is covered by the regular browser suite. Every changed pixel counts, including antialiasing. If every file in both exports is byte-identical, a mismatched screenshot pair gets one fresh capture to rule out transient browser rendering differences. The retry must match exactly.

Inspect `verification-output/report.json` and matching filenames in `before/`, `after/` and `diff/`. Keep them outside Git and the public build.
