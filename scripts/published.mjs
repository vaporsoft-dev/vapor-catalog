// npm run check:published -- <commit>: no version file that was there at that
// commit has been changed, renamed or deleted since.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const VERSION_FILE = /^packages\/[^/]+\/(?!about\.json$)[^/]+\.json$/;

/** [status, path] of every catalog file that differs from the commit, renames as a delete and an add. */
export function changes(commit, cwd = '.') {
  const out = execFileSync('git', ['diff', '--name-status', '--no-renames', '-z', '--merge-base', commit, '--', 'packages'], { cwd, encoding: 'utf8' });
  const parts = out.split('\0').slice(0, -1);
  return Array.from({ length: parts.length / 2 }, (_, i) => [parts[2 * i], parts[2 * i + 1]]).filter(([, path]) => VERSION_FILE.test(path));
}

export const published = (commit, cwd) =>
  changes(commit, cwd).filter(([status]) => status !== 'A').map(([status, path]) => `${path}: is published, so it can't be ${status === 'D' ? 'deleted or renamed' : 'changed'}; pull it in about.json and add a new version`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('Name the commit to compare with, such as origin/main.');
  const problems = published(process.argv[2]);
  for (const problem of problems) console.error(problem);
  if (problems.length) process.exit(1);
  console.log('No published version has changed.');
}
