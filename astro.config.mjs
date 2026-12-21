import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import { releaseMarkdownProcessor } from './config/markdown.mjs';

// Changeloom Release Notes Hub.
// - `server` output so the guarded dashboard and /api endpoints render per request.
// - Release bodies render through the shared sanitized Markdown pipeline in
//   config/markdown.mjs, so a dashboard-authored body cannot execute raw HTML.
//
// Dev-server origin comes from the environment, never from a baked-in literal:
//   PORT      port to bind (defaults to Astro's 4321)
//   DEV_HOST  interface/host to bind and report (defaults to `true` = all interfaces,
//             which local development reaches at http://localhost:4321)
const devPort = Number(process.env.PORT) || 4321;
const devHost = process.env.DEV_HOST?.trim() || true;

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: {
    host: devHost,
    port: devPort,
  },
  devToolbar: { enabled: false },
  vite: {
    server: { allowedHosts: true },
  },
  markdown: {
    processor: releaseMarkdownProcessor,
  },
});
