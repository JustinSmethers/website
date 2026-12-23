import type { APIRoute } from 'astro';
import { readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { getPosts } from '../../../lib/posts';

const types: Record<string, string> = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
    '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml',
};

// Only publish media next to published posts. Never expose the content tree itself.
export async function getStaticPaths() {
    const folders = new Set((await getPosts()).map(post => posix.dirname(post.id)));
    return [...folders].flatMap(folder => readdirSync('blog_posts/' + folder, { withFileTypes: true })
        .filter(file => file.isFile() && !file.name.startsWith('.') && types[posix.extname(file.name).toLowerCase()])
        .map(file => ({ params: { asset: posix.join(folder, file.name) } })));
}

export const GET: APIRoute = ({ params }) => {
    const asset = params.asset!;
    return new Response(new Uint8Array(readFileSync('blog_posts/' + asset)), {
        headers: { 'Content-Type': types[posix.extname(asset).toLowerCase()] },
    });
};
