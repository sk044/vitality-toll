import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Review Focus #5: index.html, styles.css, and all src/*.js use strictly relative paths and zero external runtime CDN URLs', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/src\/main\.js"/);

  const srcDir = path.join(ROOT, 'src');
  const files = [
    path.join(ROOT, 'index.html'),
    path.join(ROOT, 'styles.css'),
    ...fs
      .readdirSync(srcDir)
      .filter((f) => f.endsWith('.js'))
      .map((f) => path.join(srcDir, f)),
  ];
  assert.ok(files.length >= 7, 'expected index.html, styles.css, and all src/*.js modules');

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    assert.doesNotMatch(
      content,
      /(?:href|src)\s*=\s*["']\/(?!\/)/,
      `root-relative href/src in ${rel}`,
    );
    assert.doesNotMatch(
      content,
      /url\(\s*["']?\/(?!\/)/,
      `root-relative CSS url() in ${rel}`,
    );
    assert.doesNotMatch(
      content,
      /\bfrom\s+["']\/(?!\/)/,
      `root-relative ES import in ${rel}`,
    );
    const withoutXmlns = content.replace(/https?:\/\/www\.w3\.org\/2000\/svg/gi, '');
    assert.doesNotMatch(
      withoutXmlns,
      /https?:\/\/[^\s"'`)>]+/i,
      `external URL dependency found in ${rel}`,
    );
  }
});

test('Review fixes: collapsed avatar rig scales inside viewport and main.js guards modal timer, collapse pose, and mode-switch multiplier', () => {
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  assert.match(
    css,
    /\.avatar-svg\[data-collapsed="true"\]\s+\.avatar-rig\s*\{[^}]*scale\(/s,
    'collapsed avatar rig must scale down to stay inside viewBox',
  );

  const mainJs = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  assert.match(mainJs, /clearTimeout\(endModalTimer\)/, 'resetGame must cancel pending endModalTimer');
  assert.match(mainJs, /clearActionPose\(/, 'fatal action must clear active pose so collapse topple plays cleanly');
  assert.match(mainJs, /selectedMultiplier\s*=\s*1/, 'mode switch must reset dose multiplier to 1x');
});
