import { createMarkdownProcessor, unified } from '@astrojs/markdown-remark';
import rehypeSanitize from 'rehype-sanitize';

/**
 * The single Markdown pipeline for Changeloom release bodies.
 *
 * `releaseMarkdownProcessor` is wired into `astro.config.mjs`, so every entry in the
 * releases content collection renders through it. `renderReleaseMarkdown()` runs the
 * same sanitized pipeline for a body read straight from disk, which the release detail
 * page uses when Astro's content store has not indexed a freshly written file yet.
 *
 * rehype-sanitize runs on every tree, so a release body can never execute raw
 * <script> HTML or a javascript: link.
 */
export const releaseMarkdownProcessor = unified({ rehypePlugins: [rehypeSanitize] });

let rendererPromise;

export async function renderReleaseMarkdown(source) {
  rendererPromise ??= createMarkdownProcessor({
    rehypePlugins: [rehypeSanitize],
    // No syntax highlighter on this path: the fallback only runs for a file written
    // seconds ago, and pulling Shiki in would cost more than it is worth.
    syntaxHighlight: false,
  });
  const renderer = await rendererPromise;
  const { code } = await renderer.render(source);
  return code;
}
