// A version file on main never changes. about.json may, and new versions may come.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { changes, published } from '../scripts/published.mjs';

/** What is found after one commit on a branch, while main has moved on by a version. */
function after(t, change) {
  const root = mkdtempSync(join(tmpdir(), 'catalog-test-'));
  t.after(() => rmSync(root, { recursive: true }));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'pipe' });
  const commit = () => { git('add', '-A'); git('commit', '-qm', 'x'); };
  cpSync(new URL('./contract/good', import.meta.url), root, { recursive: true });
  git('init', '-qb', 'main');
  commit();
  git('switch', '-qc', 'change');
  change((path) => join(root, 'packages', path));
  commit();
  git('switch', '-q', 'main');
  writeFileSync(join(root, 'packages/tool/3.0.0.json'), '{}');
  commit();
  git('switch', '-q', 'change');
  return { problems: published('main', root), added: changes('main', root).filter(([s]) => s === 'A').map(([, p]) => p) };
}

test('a new version is fine, and is the only thing to download', (t) => {
  const { problems, added } = after(t, (at) => writeFileSync(at('tool/2.0.0.json'), '{}'));
  assert.deepEqual(problems, []);
  assert.deepEqual(added, ['packages/tool/2.0.0.json']);
});
test('about.json can change', (t) => assert.deepEqual(after(t, (at) => appendFileSync(at('tool/about.json'), '\n')).problems, []));
test('a published version cannot be edited', (t) => assert.match(after(t, (at) => appendFileSync(at('tool/1.2.0.json'), '\n')).problems[0], /1\.2\.0\.json: is published, so it can't be changed/));
test('a published version cannot be deleted', (t) => assert.match(after(t, (at) => rmSync(at('tool/1.2.0.json'))).problems[0], /can't be deleted/));
test('a published version cannot be renamed', (t) => assert.match(after(t, (at) => renameSync(at('tool/1.2.0.json'), at('tool/1.2.1.json'))).problems[0], /1\.2\.0\.json: .*renamed/));
test('a product with versions cannot be removed', (t) => assert.equal(after(t, (at) => rmSync(at('tool'), { recursive: true })).problems.length, 2));
