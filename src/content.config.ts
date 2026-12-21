import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { releaseSchema } from './lib/schema';

/**
 * The `releases` collection is the single source of truth for the corpus.
 * One Markdown file per release under src/content/releases, validated by the same
 * schema the dashboard write path uses.
 */
const releases = defineCollection({
  loader: glob({
    pattern: '*.md',
    base: './src/content/releases',
    // Keep the file name verbatim (`changeloom-core-2.1.0`) as the entry id so the
    // /releases/[slug] URL matches the file on disk; the default generator strips dots.
    generateId: ({ entry }) => entry.replace(/\.mdx?$/, ''),
  }),
  schema: releaseSchema,
});

export const collections = { releases };
