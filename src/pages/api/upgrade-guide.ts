import type { APIRoute } from 'astro';
import { jsonError, jsonResponse } from '../../lib/http';
import { listReleases } from '../../lib/releaseFiles';
import { findPackage, packageVersionsDescending } from '../../lib/query';
import { buildUpgradeGuide, defaultVersionRange } from '../../lib/upgrade';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const url = new URL(request.url);
  const requestedPackage = url.searchParams.get('package')?.trim() ?? '';

  let all;
  try {
    all = listReleases();
  } catch (error) {
    console.error('GET /api/upgrade-guide failed to read the corpus', error);
    return jsonError(500, 'The release corpus could not be read.');
  }

  const packages = [...new Set(all.map((release) => release.package))].sort();
  const packageName = requestedPackage || packages[0] || '';
  const summary = findPackage(all, packageName);

  if (!summary) {
    return jsonError(400, `Choose a package: ${packages.join(', ') || 'no packages yet'}.`, {
      packages,
    });
  }

  const versions = packageVersionsDescending(all, packageName);
  const defaults = defaultVersionRange(all, packageName);
  const from = url.searchParams.get('from')?.trim() ?? defaults.from;
  const to = url.searchParams.get('to')?.trim() ?? defaults.to;

  const unknownVersion = [from, to].find((version) => !versions.includes(version));
  if (unknownVersion) {
    return jsonError(400, `"${unknownVersion}" is not a release of ${packageName}.`, {
      package: packageName,
      versions,
    });
  }

  const scoped = all.filter((release) => release.package === packageName);
  const guide = buildUpgradeGuide(scoped, packageName, from, to);

  return jsonResponse({
    ok: true,
    package: summary,
    from: guide.from,
    to: guide.to,
    swapped: guide.swapped,
    changeCount: guide.changeCount,
    scannedVersions: guide.scannedVersions,
    releases: guide.releases,
  });
};
