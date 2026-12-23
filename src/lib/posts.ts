import { getCollection } from 'astro:content';
import { existsSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import { renderPost } from './markdown';

const dateLabel = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
});

export async function getPosts() {
    const entries = await getCollection('posts');
    const ids = new Set(entries.map(entry => entry.id));
    const sources = readdirSync('blog_posts', { recursive: true, encoding: 'utf8' })
        .map(path => path.replaceAll('\\', '/'))
        .filter(path => path.endsWith('.md') && !path.split('/').some(part => part.startsWith('.')));
    const missing = sources.filter(path => !ids.has(path));
    if (missing.length || entries.length !== sources.length) {
        throw Error('Markdown collection differs from blog_posts. Missing: ' + missing.join(', '));
    }

    const urls = new Set<string>();
    const posts = entries.filter(({ data }) => !data.draft && data.published).map(({ id, data, body }) => {
        const slug = posix.basename(id, '.md');
        const url = '/blog/post/' + slug + '/';
        if (!/^[a-zA-Z0-9_-]+$/.test(slug) || urls.has(url)) {
            throw Error('Invalid or duplicate post URL: ' + url);
        }
        urls.add(url);
        if (!body?.trim()) throw Error('Missing post body: ' + id);
        const assetBase = posix.join('/static/blog_posts', posix.dirname(id), '/');
        const thumbnail = /^(?:https?:|\/|$)/i.test(data.thumbnail)
            ? data.thumbnail : assetBase + data.thumbnail;
        return {
            slug, url, id, title: data.title, description: data.description,
            tags: data.tags as string[], thumbnail,
            timestamp: data.date.getTime(),
            date: data.date.toISOString().slice(0, 10),
            dateLabel: dateLabel.format(data.date),
            ...renderPost(body, data.title, assetBase),
        };
    });
    if (!posts.length) throw Error('No published posts');
    return posts.sort((a, b) => b.timestamp - a.timestamp || (a.slug < b.slug ? -1 : 1));
}

export type Post = Awaited<ReturnType<typeof getPosts>>[number];

export function recordedTalks(posts: Post[]) {
    const seen = new Set<string>();
    const youtube = /href=["']https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})(?=["'&?#])/;
    return posts.flatMap(post => {
        const videoId = post.tags.includes('talk') && youtube.exec(post.html)?.[1];
        if (!videoId || seen.has(videoId)) return [];
        seen.add(videoId);
        const still = '/static/blog/terminal/stills/' + videoId + '.jpg';
        const poster = existsSync('public' + still) ? still
            : post.thumbnail || 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg';
        return [{ post, videoId, poster }];
    });
}
