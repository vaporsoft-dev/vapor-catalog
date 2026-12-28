// GitHub's own check of a tag's name, in .github/rulesets/version-tags-only.json.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const patterns = JSON.parse(readFileSync('.github/rulesets/version-tags-only.json', 'utf8')).conditions.ref_name.exclude;
const allowed = (tag) => patterns.some((pattern) => new RegExp(`^${pattern.replaceAll('.', '\\.')}$`).test(`refs/tags/${tag}`));

test('the patterns hold only plain characters and sets of digits, as a * would let anything through', () => {
  for (const pattern of patterns) assert.match(pattern, /^refs\/tags\/v([a-z.-]|\[[012]-9\])+$/);
});

for (const tag of ['v0.0.0-alpha', 'v1.0.0', 'v1.2.0-beta.2', 'v1.0.0-rc.12', 'v10.20.30', 'v1.2.100', 'v99.999.999-rc.99']) {
  test(`${tag} can be made`, () => assert.ok(allowed(tag)));
}

for (const tag of ['1.2.3', 'V1.2.3', 'v1', 'v1.2', 'v1.2.3.4', 'v01.2.3', 'v1.02.3', 'v1.2.03', 'v1a.2.3-alpha', 'v1.2.3-preview', 'v1.2.3-beta.0', 'v1.2.3-beta.1', 'v1.2.3-beta.02', 'v1.2.3-beta.2x', 'v1.2.3-alpha-beta', 'v1.2.3-alpha.2.3', 'v1.2.3+1', 'release/v1.0.0', 'latest']) {
  test(`${tag} can't be made`, () => assert.ok(!allowed(tag)));
}
