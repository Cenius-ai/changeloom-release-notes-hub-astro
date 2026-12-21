import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST as createReleaseEndpoint } from '../src/pages/api/releases/index';
import {
  DELETE as deleteReleaseEndpoint,
  GET as getReleaseEndpoint,
  POST as slugPostEndpoint,
  PUT as putReleaseEndpoint,
} from '../src/pages/api/releases/[slug]';
import { POST as signinEndpoint } from '../src/pages/api/auth/signin';
import { SESSION_COOKIE, createSessionToken } from '../src/lib/session';

type EndpointContext = Parameters<typeof createReleaseEndpoint>[0];

const BASE = 'http://localhost:4321';

let workDir: string;
const originalDir = process.env.CHANGELOOM_RELEASES_DIR;

function context(
  request: Request,
  params: Record<string, string> = {},
): EndpointContext {
  return { request, params, url: new URL(request.url) } as unknown as EndpointContext;
}

function jsonRequest(path: string, method: string, body: unknown, authenticated = false): Request {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (authenticated) headers.cookie = `${SESSION_COOKIE}=${createSessionToken()}`;
  return new Request(`${BASE}${path}`, {
    method,
    headers,
    body: method === 'GET' ? undefined : JSON.stringify(body),
  });
}

const frontmatter = {
  package: 'changeloom-core',
  version: '4.0.0',
  releaseDate: '2026-11-20',
  title: 'API created release',
  labels: ['feature'],
  changes: [{ type: 'feature', description: 'A change created over the API.' }],
};

beforeEach(() => {
  workDir = mkdtempSync(path.join(tmpdir(), 'changeloom-api-'));
  process.env.CHANGELOOM_RELEASES_DIR = workDir;
});

afterEach(() => {
  rmSync(workDir, { recursive: true, force: true });
  if (originalDir === undefined) delete process.env.CHANGELOOM_RELEASES_DIR;
  else process.env.CHANGELOOM_RELEASES_DIR = originalDir;
});

describe('POST /api/releases', () => {
  it('returns 401 and writes nothing without a session', async () => {
    const response = await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '## Notes\n' })),
    );
    expect(response.status).toBe(401);
    expect(readdirSync(workDir)).toHaveLength(0);
  });

  it('returns 401 for a tampered session cookie', async () => {
    const request = jsonRequest('/api/releases', 'POST', { frontmatter, body: '## Notes\n' });
    request.headers.set('cookie', `${SESSION_COOKIE}=eyJzdWIiOiJjZW5pdXMifQ.forged`);
    const response = await createReleaseEndpoint(context(request));
    expect(response.status).toBe(401);
    expect(readdirSync(workDir)).toHaveLength(0);
  });

  it('creates the release file with a valid session', async () => {
    const response = await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '## Notes\n' }, true)),
    );
    expect(response.status).toBe(201);
    const payload = (await response.json()) as { release: { slug: string } };
    expect(payload.release.slug).toBe('changeloom-core-4.0.0');
    expect(readdirSync(workDir)).toEqual(['changeloom-core-4.0.0.md']);
  });

  it('returns field errors for an invalid release', async () => {
    const response = await createReleaseEndpoint(
      context(
        jsonRequest(
          '/api/releases',
          'POST',
          { frontmatter: { ...frontmatter, version: 'v4' }, body: '' },
          true,
        ),
      ),
    );
    expect(response.status).toBe(422);
    const payload = (await response.json()) as { fieldErrors: Record<string, string> };
    expect(payload.fieldErrors.version).toMatch(/semver/);
    expect(readdirSync(workDir)).toHaveLength(0);
  });

  it('rejects a duplicate package + version', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '' }, true)),
    );
    const response = await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '' }, true)),
    );
    expect(response.status).toBe(409);
  });
});

describe('GET /api/releases/[slug]', () => {
  it('returns the release with its Markdown body', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '## Notes\n\nBody.\n' }, true)),
    );
    const response = await getReleaseEndpoint(
      context(jsonRequest('/api/releases/changeloom-core-4.0.0', 'GET', {}, false), {
        slug: 'changeloom-core-4.0.0',
      }),
    );
    expect(response.status).toBe(200);
    const payload = (await response.json()) as { release: { body: string; version: string } };
    expect(payload.release.version).toBe('4.0.0');
    expect(payload.release.body).toContain('Body.');
  });

  it('returns 404 for an unknown slug', async () => {
    const response = await getReleaseEndpoint(
      context(jsonRequest('/api/releases/nope', 'GET', {}, false), { slug: 'nope' }),
    );
    expect(response.status).toBe(404);
  });
});

describe('PUT and DELETE /api/releases/[slug]', () => {
  it('refuses an unauthenticated update and leaves the file alone', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '## Keep me\n' }, true)),
    );
    const response = await putReleaseEndpoint(
      context(
        jsonRequest(
          '/api/releases/changeloom-core-4.0.0',
          'PUT',
          { frontmatter: { ...frontmatter, title: 'Hijacked' } },
          false,
        ),
        { slug: 'changeloom-core-4.0.0' },
      ),
    );
    expect(response.status).toBe(401);

    const read = await getReleaseEndpoint(
      context(jsonRequest('/api/releases/changeloom-core-4.0.0', 'GET', {}, false), {
        slug: 'changeloom-core-4.0.0',
      }),
    );
    const payload = (await read.json()) as { release: { title: string; body: string } };
    expect(payload.release.title).toBe('API created release');
    expect(payload.release.body).toContain('Keep me');
  });

  it('updates frontmatter and keeps the body', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '## Keep me\n' }, true)),
    );
    const response = await putReleaseEndpoint(
      context(
        jsonRequest(
          '/api/releases/changeloom-core-4.0.0',
          'PUT',
          { frontmatter: { ...frontmatter, title: 'Renamed over the API' } },
          true,
        ),
        { slug: 'changeloom-core-4.0.0' },
      ),
    );
    expect(response.status).toBe(200);
    const payload = (await response.json()) as { release: { title: string } };
    expect(payload.release.title).toBe('Renamed over the API');

    const read = await getReleaseEndpoint(
      context(jsonRequest('/api/releases/changeloom-core-4.0.0', 'GET', {}, false), {
        slug: 'changeloom-core-4.0.0',
      }),
    );
    const stored = (await read.json()) as { release: { body: string } };
    expect(stored.release.body).toContain('Keep me');
  });

  it('refuses an unauthenticated delete and keeps the file', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '' }, true)),
    );
    const response = await deleteReleaseEndpoint(
      context(
        jsonRequest('/api/releases/changeloom-core-4.0.0', 'DELETE', {}, false),
        { slug: 'changeloom-core-4.0.0' },
      ),
    );
    expect(response.status).toBe(401);
    expect(readdirSync(workDir)).toEqual(['changeloom-core-4.0.0.md']);
  });

  it('deletes with a valid session', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '' }, true)),
    );
    const response = await deleteReleaseEndpoint(
      context(jsonRequest('/api/releases/changeloom-core-4.0.0', 'DELETE', {}, true), {
        slug: 'changeloom-core-4.0.0',
      }),
    );
    expect(response.status).toBe(200);
    expect(readdirSync(workDir)).toHaveLength(0);
  });
});

describe('POST /api/releases/[slug] (form-style writes)', () => {
  it('answers 401 JSON without a session, before any write', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '## Keep me\n' }, true)),
    );
    const before = readdirSync(workDir);

    const deleteResponse = await slugPostEndpoint(
      context(
        jsonRequest('/api/releases/changeloom-core-4.0.0', 'POST', { _method: 'DELETE' }, false),
        { slug: 'changeloom-core-4.0.0' },
      ),
    );
    expect(deleteResponse.status).toBe(401);
    const payload = (await deleteResponse.json()) as { ok: boolean; error: string };
    expect(payload.ok).toBe(false);
    expect(payload.error).toMatch(/sign in/i);

    const updateResponse = await slugPostEndpoint(
      context(
        jsonRequest(
          '/api/releases/changeloom-core-4.0.0',
          'POST',
          { frontmatter: { ...frontmatter, title: 'Hijacked' } },
          false,
        ),
        { slug: 'changeloom-core-4.0.0' },
      ),
    );
    expect(updateResponse.status).toBe(401);
    expect(readdirSync(workDir)).toEqual(before);
  });

  it('answers 401 JSON for a tampered cookie and keeps the file', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '' }, true)),
    );
    const request = jsonRequest(
      '/api/releases/changeloom-core-4.0.0',
      'POST',
      { _method: 'DELETE' },
      false,
    );
    request.headers.set('cookie', `${SESSION_COOKIE}=eyJzdWIiOiJjZW5pdXMifQ.tampered`);
    const response = await slugPostEndpoint(
      context(request, { slug: 'changeloom-core-4.0.0' }),
    );
    expect(response.status).toBe(401);
    expect(readdirSync(workDir)).toEqual(['changeloom-core-4.0.0.md']);
  });

  it('deletes through _method=DELETE with a valid session', async () => {
    await createReleaseEndpoint(
      context(jsonRequest('/api/releases', 'POST', { frontmatter, body: '' }, true)),
    );
    const response = await slugPostEndpoint(
      context(
        jsonRequest('/api/releases/changeloom-core-4.0.0', 'POST', { _method: 'DELETE' }, true),
        { slug: 'changeloom-core-4.0.0' },
      ),
    );
    expect(response.status).toBe(200);
    expect(readdirSync(workDir)).toHaveLength(0);
  });
});

describe('POST /api/auth/signin', () => {
  it('rejects wrong credentials with one generic message and no cookie', async () => {
    const request = new Request(`${BASE}/api/auth/signin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ username: 'cenius', password: 'nope' }),
    });
    const response = await signinEndpoint(context(request));
    expect(response.status).toBe(401);
    expect(response.headers.get('set-cookie')).toBeNull();
    const payload = (await response.json()) as { error: string };
    expect(payload.error).toMatch(/do not match/);
  });

  it('accepts the demo credential and sets an HttpOnly session cookie', async () => {
    const request = new Request(`${BASE}/api/auth/signin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ username: 'cenius@cenius.ai', password: 'cenius' }),
    });
    const response = await signinEndpoint(context(request));
    expect(response.status).toBe(200);
    const cookie = response.headers.get('set-cookie') ?? '';
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    const payload = (await response.json()) as { redirect: string };
    expect(payload.redirect).toBe('/dashboard');
  });

  it('redirects a plain HTML form post to /dashboard with a 303', async () => {
    const request = new Request(`${BASE}/api/auth/signin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'text/html',
        Origin: BASE,
      },
      body: new URLSearchParams({ username: 'cenius', password: 'cenius', next: '/dashboard' }),
    });
    const response = await signinEndpoint(context(request));
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/dashboard');
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
  });
});
