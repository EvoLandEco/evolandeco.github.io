import { test, expect } from '@playwright/test';
import { openAtlasView } from './atlas-select-actions';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { routeBrowserFixture } from './atlas-browser-fixture.mjs';
import { bundle } from './atlas-fixture';
import presentation from './atlas-presentation-fixture.json';

test('Independent release attachments load together and preserve verification failures', async ({ page }) => {
  const fixture = await routeBrowserFixture(page, bundle, JSON.parse(readFileSync('.cache/atlas-fixture/map.json', 'utf8')));
  const watch = Buffer.from(JSON.stringify({ ...presentation.watch, source_export_id: fixture.release.export_id,
    source_site_sha256: fixture.release.assets['atlas-site.json'].sha256, map_snapshot_sha256: fixture.release.assets['map.json'].sha256, items: [] }));
  const release = { ...fixture.release,
    watch: { ...presentation.release.watch, source_export_id: fixture.release.export_id,
      sha256: createHash('sha256').update(watch).digest('hex'), bytes: watch.length },
    intelligence: { experiment_id: 'a'.repeat(64), schema_version: '0.2.0', asset: { sha256: 'b'.repeat(64), bytes: 1 } },
  };
  fixture.bodies['/current.json'] = Buffer.from(JSON.stringify(release));
  let unblock!: () => void;
  const gate = new Promise<void>(resolve => { unblock = resolve; });
  const requested = new Set<string>();
  await page.route('**/watch.json', async route => { requested.add('watch'); await gate; await route.fulfill({ contentType: 'application/json', body: watch }); });
  await page.route('**/intelligence/*/intelligence.json', async route => { requested.add('intelligence'); await gate; await route.fulfill({ status: 503, body: 'Unavailable' }); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  try {
    await page.goto('/atlas/');
    await expect.poll(() => [...requested].sort()).toEqual(['intelligence', 'watch']);
    await expect(page.getByRole('heading', { name: 'Reporting activity', exact: true })).toHaveCount(0);
  } finally { unblock(); }
  await expect(page.getByRole('heading', { name: 'Reporting activity', exact: true })).toBeVisible();
  await openAtlasView(page, 'risk');
  await expect(page.getByRole('region', { name: 'Source risk assessments', exact: true })).toContainText('Analysis could not be verified. Reload to try again.');
});

test('Trends waits for a detailed view before requesting the full research data', async ({ page }) => {
  const { project } = await import('../atlas-worker/overview.mjs');
  const fixture = await routeBrowserFixture(page, bundle, JSON.parse(readFileSync('.cache/atlas-fixture/map.json', 'utf8')));
  const core = Object.entries(fixture.bodies).find(([key]) => key.endsWith('/core.json'))![1] as Buffer;
  const projection = project('overview');
  projection.write(core);
  const bytes = Buffer.from(JSON.stringify(projection.result()));
  const hash = (data: Buffer) => createHash('sha256').update(data).digest('hex');
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': '*' };
  await page.route(/\/current\.json$/, route => {
    if (route.request().url().includes('/daily/')) return route.fallback();
    return route.fulfill({ json: fixture.release, headers: { ...headers, 'X-Atlas-Views': 'trends-v1' } });
  });
  await page.route('**/overview-v1.json', route => route.fulfill({ body: bytes, headers: {
    ...headers, 'X-Atlas-Bytes': String(bytes.length), 'X-Atlas-SHA256': hash(bytes),
    'X-Atlas-Source': hash(core), 'X-Atlas-Source-Bytes': String(core.length),
  } }));
  const requests: string[] = [];
  page.on('request', request => requests.push(new URL(request.url()).pathname.split('/').pop()!));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/atlas/');
  await expect(page.getByRole('heading', { name: 'Reporting activity', exact: true })).toBeVisible();
  expect(requests).toContain('overview-v1.json');
  expect(requests).not.toContain('core.json');
  const reports = page.getByRole('tab', { name: 'Reports', exact: true });
  await reports.click();
  await expect(page.locator('.atlas-report').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Trends', exact: true }).click();
  await reports.click();
  await expect(page.locator('.atlas-report').first()).toBeVisible();
  expect(requests.filter(path => path === 'core.json')).toHaveLength(1);
});
