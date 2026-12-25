import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Android Chrome PWA requirements: valid manifest, 192px & 512px PNG icons, and service worker', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /rel="manifest"\s+href="\.\/manifest\.webmanifest"/);
  assert.match(html, /name="theme-color"/);

  const manifestRaw = fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(manifest.name && manifest.short_name);

  const sizes = manifest.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192'), 'manifest must include 192x192 PNG icon');
  assert.ok(sizes.includes('512x512'), 'manifest must include 512x512 PNG icon');
  assert.ok(
    manifest.icons.some((i) => (i.purpose || '').includes('maskable')),
    'manifest must include a maskable icon for Android adaptive icons',
  );

  for (const icon of manifest.icons) {
    assert.ok(!icon.src.startsWith('/'), `icon src must be relative: ${icon.src}`);
    const iconPath = path.join(ROOT, icon.src.replace(/^\.\//, ''));
    const bytes = fs.readFileSync(iconPath);
    // PNG magic header bytes: 89 50 4E 47 0D 0A 1A 0A
    assert.deepEqual(
      Array.from(bytes.subarray(0, 8)),
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      `${icon.src} must be a valid PNG file`,
    );
  }

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(sw, /addEventListener\(['"]install['"]/);
  assert.match(sw, /addEventListener\(['"]fetch['"]/);
  assert.doesNotMatch(sw, /['"]\/(?!\/)/, 'sw.js must use relative paths for GitHub Pages subpath');

  const mainJs = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  assert.match(mainJs, /serviceWorker\.register\(['"]\.\/sw\.js['"]\)/);
  assert.match(mainJs, /beforeinstallprompt/);
});
