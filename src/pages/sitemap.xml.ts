import type { APIRoute } from 'astro';
import { getPosts } from '../lib/posts';

export const GET: APIRoute = async ({ site }) => {
    const images: Record<string, string> = { '/': 'headshot', '/about/': 'portrait' };
    const pages = Object.keys(images).concat((await getPosts()).map(post => post.url).sort());
    const urls = pages.map(path => {
        const image = images[path];
        const location = new URL(path, site);
        const media = image
            ? `<image:image><image:loc>${site}static/blog/images/justin-smethers-${image}.jpg</image:loc></image:image>`
            : '';
        return `<url><loc>${location}</loc>${media}</url>`;
    });
    return new Response(`<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${urls.join('')}</urlset>`, {
        headers: { 'Content-Type': 'application/xml' },
    });
};
