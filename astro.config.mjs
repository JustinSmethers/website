import { defineConfig } from 'astro/config';

export default defineConfig({
    site: 'https://justinsmethers.com',
    output: 'static',
    trailingSlash: 'always',
    compressHTML: false,
    devToolbar: { enabled: false },
    markdown: { syntaxHighlight: false },
});
