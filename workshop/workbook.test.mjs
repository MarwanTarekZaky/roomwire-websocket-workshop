import assert from 'node:assert/strict';
import { globSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const pages = ['README.md', ...globSync(['lessons/**/*.md', 'reference/**/*.md'], { cwd: root })];
for (const page of pages) {
  test(`relative links and JSON: ${page}`, () => {
    const path = resolve(root, page);
    const text = readFileSync(path, 'utf8');
    for (const [, target] of text.matchAll(/\[[^\]\n]*\]\(([^)\s]+)\)/g)) {
      if (/^(?:https?:|#)/.test(target)) continue;
      const dest = resolve(dirname(path), decodeURIComponent(target.split('#')[0]));
      assert.ok(statSync(dest, { throwIfNoEntry: false }), `${page}: missing ${target}`);
    }
    for (const [, json] of text.matchAll(/^```json\r?\n([\s\S]*?)^```/gm)) {
      assert.doesNotThrow(() => JSON.parse(json), `${page}: invalid JSON example\n${json}`);
    }
  });
}
