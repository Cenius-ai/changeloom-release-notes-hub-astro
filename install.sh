#!/usr/bin/env bash
# Changeloom Release Notes Hub — install / seed step.
# Runs unprivileged, installs only project-level npm dependencies, writes a session
# secret if one is missing, seeds/verifies the release corpus and EXITS.
# Written to POSIX sh so `sh install.sh` and `bash install.sh` behave identically.
set -eu
cd "$(dirname "$0")"

echo "install: node $(node --version), npm $(npm --version)"

# 1. Environment file (never committed).
if [ ! -f .env ]; then
  cp .env.example .env
  # generate per-install secrets (auto-added by cenius)
  _cenius_gen() { openssl rand -hex 32 2>/dev/null || (head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'); }
  for _k in SESSION_SECRET; do
    if grep -qiE "^${_k}=(<.*>|change[-_]?me.*|your[-_]secret|replace[-_]?me.*|[[:space:]]*)$" .env 2>/dev/null; then
      sed -i "s|^${_k}=.*|${_k}=$(_cenius_gen)|" .env; fi
  done
  echo "install: created .env from .env.example"
fi

# 2. Generate a real session-signing secret when .env has none.
node - <<'NODE'
const fs = require('node:fs');
const file = '.env';
const contents = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
if (/^SESSION_SECRET=.+/m.test(contents)) {
  console.log('install: SESSION_SECRET already set in .env');
} else {
  const secret = require('node:crypto').randomBytes(32).toString('hex');
  const next = /^SESSION_SECRET=/m.test(contents)
    ? contents.replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${secret}`)
    : `${contents.trimEnd()}\nSESSION_SECRET=${secret}\n`;
  fs.writeFileSync(file, next);
  console.log('install: wrote a fresh SESSION_SECRET to .env');
}
NODE

# 3. Project dependencies (no system packages, no audit auto-fix).
# node version advisory (auto-added by cenius)
if command -v node >/dev/null 2>&1; then
  _REQ_NODE="$(node -p "(require('./package.json').engines||{}).node||''" 2>/dev/null || true)"
  [ -n "$_REQ_NODE" ] && echo "-> This app requires Node $_REQ_NODE (you have $(node -v)). If install fails with EBADENGINE, upgrade Node: https://nodejs.org"
fi
npm install --no-audit --no-fund

# 4. Seed / verify the committed release corpus. Exits without starting a server.
npm run seed

echo "install: complete — start the app with: npm run dev"
