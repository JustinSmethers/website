import { defineConfig } from 'astro/config';

export default defineConfig({
    site: 'https://justinsmethers.com',
    output: 'static',
    // Wrangler enforces page slashes. Astro dev must also accept extension-bearing image routes.
    trailingSlash: 'ignore',
    compressHTML: false,
    devToolbar: { enabled: false },
    markdown: { syntaxHighlight: false },
});
