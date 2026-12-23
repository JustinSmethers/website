import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const tags = z.union([z.string(), z.array(z.string())])
    .transform(raw => [...new Set([raw].flat().map(tag => tag.trim().toLowerCase()).filter(Boolean))])
    .pipe(z.array(z.enum(['post', 'notes', 'talk', 'reading', 'wip'])).min(1));

const posts = defineCollection({
    loader: glob({
        base: './blog_posts',
        pattern: '**/*.md',
        // Don't let slugification change case or hide equal basenames in different folders.
        generateId: ({ entry }) => entry,
    }),
    schema: z.object({
        title: z.string().trim().min(1),
        date: z.union([z.iso.date(), z.date(), z.iso.datetime({ offset: true })])
            .transform(value => new Date(value)),
        tags,
        description: z.string().default(''),
        thumbnail: z.string().trim().default(''),
        draft: z.boolean().default(false),
        published: z.boolean().default(true),
    }),
});

export const collections = { posts };
