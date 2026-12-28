// The catalog itself passes, and each way of breaking a file is caught.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { layout, readCatalog, unsafePath } from '../scripts/catalog.mjs';

const contract = new URL('./contract/', import.meta.url);
const cases = JSON.parse(readFileSync(new URL('cases.json', contract), 'utf8'));

function sample(t) {
  const root = mkdtempSync(join(tmpdir(), 'catalog-test-'));
  t.after(() => rmSync(root, { recursive: true }));
  cpSync(new URL('good/', contract), root, { recursive: true });
  return root;
}

test('the catalog follows the standard', () => assert.deepEqual(readCatalog('.').problems, []));
test('the shared sample follows the standard', (t) => assert.deepEqual(readCatalog(sample(t)).problems, []));

test('every case has its own folder', () => {
  const folders = readdirSync(contract, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  assert.deepEqual(folders.sort(), ['good', ...cases.map((entry) => entry.folder)].sort());
});

for (const { folder, reason, path, catalog } of cases) {
  test(`refuses ${reason}`, (t) => {
    const root = sample(t);
    const change = new URL(folder + '/', contract);
    for (const name of readdirSync(change)) {
      const source = new URL(name, change);
      if (name === 'remove.txt') {
        for (const file of readFileSync(source, 'utf8').trim().split('\n')) rmSync(join(root, file));
      } else if (name === 'rename.txt') {
        const [from, to] = readFileSync(source, 'utf8').trim().split('\n');
        renameSync(join(root, from), join(root, to));
      } else {
        cpSync(source, join(root, name), { recursive: true });
      }
    }
    const { problems } = readCatalog(root);
    const expected = new RegExp(catalog);
    assert.ok(problems.some((p) => p.startsWith(path + ': ') && expected.test(p)),
      `expected ${path}: ${expected}, got:\n${problems.join('\n') || 'no problem'}`);
  });
}

for (const [name, file, change] of [
  ['a theme for one program', 'packages/skin/1.0.0.json', (data) => { delete data.downloads.vscode; }],
  ['a web product that can only be opened', 'packages/site/about.json', (data) => { delete data.pwa; }]
]) {
  test(`${name} is fine too`, (t) => {
    const root = sample(t);
    const path = join(root, file);
    const data = JSON.parse(readFileSync(path, 'utf8'));
    change(data);
    writeFileSync(path, layout(data));
    assert.deepEqual(readCatalog(root).problems, []);
  });
}

test('a path is safe on every system, or not', () => {
  for (const path of ['a', '.nfty', 'cli/Nfty.Cli', 'My App/tool', 'console/x']) assert.equal(unsafePath(path), null, path);
  for (const path of ['', '/a', 'a//b', 'a/../b', './a', 'a\\b', 'C:a', 'a:stream', 'a.', 'a /b', 'NUL', 'x/com1.txt', 'a\u0000']) assert.ok(unsafePath(path), path);
});

test('SPEC.md, about.json and the version files have the same rule for a version', () => {
  const schema = (name) => JSON.parse(readFileSync(`schema/${name}.v1.json`, 'utf8')).properties;
  const rule = schema('app').version.pattern;
  assert.equal(schema('library').version.pattern, rule);
  assert.equal(schema('theme').version.pattern, rule);
  assert.equal(schema('about').pulled.propertyNames.pattern, rule);
  assert.ok(readFileSync('SPEC.md', 'utf8').includes(`\n${rule}\n`));
});
