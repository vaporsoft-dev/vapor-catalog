// npm run check:downloads [-- --since <commit>]: downloads what the version
// files name and compares it with them: size, SHA-256, what is in the archive,
// and that each package is on its registry. With --since, only new versions.
import { createHash } from 'node:crypto';
import { createWriteStream, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { list } from 'tar';
import yauzl from 'yauzl';
import { readCatalog, unsafePath } from './catalog.mjs';
import { changes } from './published.mjs';

const MAX_UNPACKED = 4 * 1024 ** 3;
const MAX_ENTRIES = 100_000;

/** Every entry of a .zip, .vsix or .tar.gz: its path with forward slashes, kind, size and Unix mode. */
async function entriesOf(file, isTar) {
  const entries = [];
  if (isTar) {
    await list({ file, strict: true, onEntry: (e) => { entries.push({ path: e.path, type: e.type === 'File' ? 'file' : e.type === 'Directory' ? 'folder' : 'link', size: e.size, mode: e.mode }); } });
  } else {
    const zip = await yauzl.openPromise(file);
    for await (const e of zip.eachEntry()) {
      const mode = e.externalFileAttributes >>> 16;
      const link = (mode & 0o170000) === 0o120000;
      entries.push({ path: e.fileName, type: link ? 'link' : e.fileName.endsWith('/') ? 'folder' : 'file', size: e.uncompressedSize });
    }
  }
  return entries.map((e) => ({ ...e, path: e.path.replace(/\/$/, '') }));
}

/** What is wrong with a downloaded file, given its entry, its platform or editor, and its version file. */
export async function fileProblems(file, target, download, version) {
  const problems = [];
  const isTar = download.url.endsWith('.tar.gz');
  let entries;
  try { entries = await entriesOf(file, isTar); } catch (error) { return [`can't be opened: ${error.message}`]; }
  if (entries.length > MAX_ENTRIES || entries.reduce((n, e) => n + e.size, 0) > MAX_UNPACKED) problems.push('unpacks to too much');
  const seen = new Set();
  for (const { path, type } of entries) {
    const key = path.toLowerCase();
    if (unsafePath(path)) problems.push(`${path} ${unsafePath(path)}`);
    if (type === 'link') problems.push(`${path} is a link`);
    if (type === 'file' && seen.has(key)) problems.push(`${path} is there twice`);
    seen.add(key);
  }
  if (target === 'vscode') {
    if (!seen.has('extension/package.json')) problems.push('is not a VS Code extension');
    return problems;
  }
  const top = download.folder ? download.folder + '/' : '';
  const files = new Map(entries.filter((e) => e.type === 'file').map((e) => [e.path, e]));
  if (top && ![...files.keys()].some((path) => path.startsWith(top))) problems.push(`has no folder ${download.folder}`);
  for (const program of [...Object.values(version.commands ?? {}), ...Object.values(version.shortcuts ?? {})]) {
    const path = top + program + (target.startsWith('win-') ? '.exe' : '');
    if (!files.has(path)) problems.push(`has no ${path}`);
    else if (isTar && !(files.get(path).mode & 0o100)) problems.push(`${path} is not marked as a program`);
  }
  for (const folder of version.keep ?? []) {
    if (entries.some((e) => `${e.path}/`.startsWith(`${top}${folder}/`))) problems.push(`already has ${folder}, which belongs to the person who uses it`);
  }
  return problems;
}

/** Downloads to a file and says what differs from the entry. */
export async function fetchProblems(download, file, get = fetch) {
  const response = await get(download.url);
  if (!response.ok) return [`answers ${response.status}`];
  if (response.url && !response.url.startsWith('https://')) return ['leads to an address without https'];
  const hash = createHash('sha256');
  let size = 0;
  try {
    await pipeline(Readable.fromWeb(response.body), async function* (source) {
      for await (const chunk of source) {
        size += chunk.length;
        if (size > download.size) throw new Error(`is larger than ${download.size} bytes`);
        hash.update(chunk);
        yield chunk;
      }
    }, createWriteStream(file));
  } catch (error) { return [error.message]; }
  const problems = [];
  if (size !== download.size) problems.push(`is ${size} bytes, not ${download.size}`);
  const sha256 = hash.digest('hex');
  if (sha256 !== download.sha256) problems.push(`has SHA-256 ${sha256}, not ${download.sha256}`);
  return problems;
}

/** Whether a package is on its registry under this version. */
export async function packageProblems({ registry, name }, version, get = fetch) {
  const url = registry === 'npm'
    ? `https://registry.npmjs.org/${name.replace('/', '%2f')}`
    : `https://api.nuget.org/v3-flatcontainer/${name.toLowerCase()}/index.json`;
  const response = await get(url);
  if (!response.ok) return [`is not on ${registry} (${response.status})`];
  const { versions } = await response.json();
  const found = registry === 'npm' ? Object.hasOwn(versions, version) : versions.includes(version);
  return found ? [] : [`has no version ${version} on ${registry}`];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const since = process.argv.indexOf('--since');
  const only = since < 0 ? null : new Set(changes(process.argv[since + 1]).map(([, path]) => path));
  const { products, problems } = readCatalog('.');
  if (problems.length) throw new Error('Run npm run check first.');
  const folder = mkdtempSync(join(tmpdir(), 'catalog-'));
  let failed = 0;
  const report = (what, found) => {
    failed += found.length;
    console.log(`${found.length ? 'FAIL' : 'ok  '} ${what}`);
    for (const text of found) console.error(`     ${text}`);
  };
  for (const { path, data } of products.flatMap((p) => p.versions)) {
    if (only && !only.has(path)) continue;
    for (const [target, download] of Object.entries(data.downloads ?? {})) {
      const file = join(folder, 'download');
      const found = await fetchProblems(download, file);
      report(`${path} ${target}`, found.length ? found : await fileProblems(file, target, download, data));
      rmSync(file, { force: true });
    }
    for (const item of data.packages ?? []) report(`${path} ${item.registry} ${item.name}`, await packageProblems(item, data.version));
  }
  rmSync(folder, { recursive: true });
  if (failed) process.exit(1);
}
