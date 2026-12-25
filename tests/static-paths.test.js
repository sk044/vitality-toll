import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Review Focus #5: index.html uses strictly relative asset paths and zero external CDN links', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/src\/main\.js"/);
  assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/, 'found root-relative path that breaks on github.io subpath');
  assert.doesNotMatch(html, /https?:\/\/(?:cdn|unpkg|cdnjs|fonts\.googleapis)/i, 'found external CDN dependency');
});
