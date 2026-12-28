// Downloads that differ from their entry, or that would be unsafe to unpack, are caught.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { crc32 } from 'node:zlib';
import { create } from 'tar';
import { fetchProblems, fileProblems, packageProblems, pwaProblems } from '../scripts/downloads.mjs';

function folder(t) {
  const path = mkdtempSync(join(tmpdir(), 'catalog-test-'));
  t.after(() => rmSync(path, { recursive: true }));
  return path;
}

/** A zip of empty files with exactly these names, which no ordinary tool would write. */
function zip(names, mode = 0) {
  const parts = [], directory = [];
  let offset = 0;
  for (const name of names) {
    const n = Buffer.from(name), local = Buffer.alloc(30), entry = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50); local.writeUInt32LE(crc32(''), 14); local.writeUInt16LE(n.length, 26);
    entry.writeUInt32LE(0x02014b50); entry.writeUInt16LE(n.length, 28); entry.writeUInt32LE((mode << 16) >>> 0, 38); entry.writeUInt32LE(offset, 42);
    parts.push(local, n); directory.push(entry, n);
    offset += 30 + n.length;
  }
  const end = Buffer.alloc(22), body = Buffer.concat(directory);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(names.length, 8); end.writeUInt16LE(names.length, 10); end.writeUInt32LE(body.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, body, end]);
}

const version = { commands: { tool: 'bin/tool' }, keep: ['data'] };
const win = { url: 'https://example.com/tool.zip' };
async function zipProblems(t, names, { download = win, target = 'win-x64', mode } = {}) {
  const file = join(folder(t), 'x');
  writeFileSync(file, zip(names, mode));
  return (await fileProblems(file, target, download, version)).join('\n');
}

test('a good zip passes, also with the backslashes that PowerShell writes', async (t) => {
  assert.equal(await zipProblems(t, ['bin/tool.exe', 'readme.md']), '');
  assert.equal(await zipProblems(t, ['bin\\tool.exe', 'readme.md']), '');
  assert.equal(await zipProblems(t, ['tool-1/bin/tool.exe'], { download: { ...win, folder: 'tool-1' } }), '');
});
for (const [name, names, expected, options] of [
  ['climbs out of its folder', ['bin/tool.exe', '../evil'], /can't be opened|not a plain relative path/],
  ['climbs out with backslashes', ['bin/tool.exe', '..\\evil'], /can't be opened|not a plain relative path/],
  ['has a file at a fixed place', ['bin/tool.exe', '/etc/x'], /can't be opened|not a plain relative path/],
  ['has a name Windows does not allow', ['bin/tool.exe', 'nul.txt'], /Windows does not allow/],
  ['has two files that Windows sees as one', ['bin/tool.exe', 'BIN/Tool.exe'], /there twice/],
  ['has a link', ['bin/tool.exe'], /is a link/, { mode: 0o120777 }],
  ['misses the program', ['tool.exe'], /has no bin\/tool\.exe/],
  ['misses the folder', ['bin/tool.exe'], /has no folder tool-1/, { download: { ...win, folder: 'tool-1' } }],
  ['brings its own kept folder', ['bin/tool.exe', 'data/settings.json'], /already has data/],
  ['is no VS Code extension', ['bin/tool.exe'], /not a VS Code extension/, { target: 'vscode' }]
]) test(`refuses a zip that ${name}`, async (t) => assert.match(await zipProblems(t, names, options), expected));

test('refuses a file that is no archive', async (t) => {
  const file = join(folder(t), 'x');
  writeFileSync(file, '<html>Not found</html>');
  assert.match((await fileProblems(file, 'win-x64', win, version))[0], /can't be opened/);
  assert.match((await fileProblems(file, 'linux-x64', { url: 'https://example.com/tool.tar.gz' }, version))[0], /can't be opened/);
});

test('a tar.gz needs its program marked as one, and no links', async (t) => {
  const root = folder(t), file = join(root, 'x.tar.gz');
  const linux = { url: 'https://example.com/tool.tar.gz' };
  const pack = async () => { await create({ cwd: root, gzip: true, file }, ['bin']); return (await fileProblems(file, 'linux-x64', linux, version)).join('\n'); };
  mkdirSync(join(root, 'bin'));
  writeFileSync(join(root, 'bin/tool'), 'x');
  chmodSync(join(root, 'bin/tool'), 0o755);
  assert.equal(await pack(), '');
  symlinkSync('/etc/passwd', join(root, 'bin/link'));
  assert.match(await pack(), /bin\/link is a link/);
  rmSync(join(root, 'bin/link'));
  chmodSync(join(root, 'bin/tool'), 0o644);
  assert.match(await pack(), /not marked as a program/);
});

test('the size and the hash are compared', async (t) => {
  const file = join(folder(t), 'x');
  const sha256 = createHash('sha256').update('hello').digest('hex');
  const run = (entry, answer = new Response('hello')) => fetchProblems({ url: 'https://example.com/x.zip', size: 5, sha256, ...entry }, file, async () => answer);
  assert.deepEqual(await run({}), []);
  assert.equal(readFileSync(file, 'utf8'), 'hello');
  assert.match((await run({ size: 6 }))[0], /is 5 bytes, not 6/);
  assert.match((await run({ size: 4 }))[0], /larger than 4 bytes/);
  assert.match((await run({ sha256: 'a'.repeat(64) }))[0], /has SHA-256 2cf24/);
  assert.match((await run({}, new Response('', { status: 404 })))[0], /answers 404/);
  assert.match((await run({}, Object.defineProperty(new Response('hello'), 'url', { value: 'http://example.com/x.zip' })))[0], /without https/);
});

test('a package must be on its registry under the same version', async () => {
  const nuget = async () => Response.json({ versions: ['1.0.0-beta'] });
  const npm = async () => Response.json({ versions: { '1.0.0': {} } });
  assert.deepEqual(await packageProblems({ registry: 'nuget', name: 'A' }, '1.0.0-beta', nuget), []);
  assert.deepEqual(await packageProblems({ registry: 'npm', name: '@a/b' }, '1.0.0', npm), []);
  assert.match((await packageProblems({ registry: 'nuget', name: 'A' }, '1.0.0', nuget))[0], /has no version 1\.0\.0 on nuget/);
  assert.match((await packageProblems({ registry: 'npm', name: 'b' }, 'constructor', npm))[0], /has no version/);
  assert.match((await packageProblems({ registry: 'npm', name: 'b' }, '1.0.0', async () => new Response('', { status: 404 })))[0], /is not on npm/);
});

// The manifest of Kata, as it was on December 27, 2026, without what the check doesn't read.
const kata = {
  name: 'Kata', start_url: '/', display: 'standalone', scope: '/', id: '/',
  icons: [{ src: 'kata-icon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: 'kata-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' }]
};
const pwa = { manifest: 'https://kata.vaporsoft.dev/manifest.webmanifest', id: 'https://kata.vaporsoft.dev/' };
async function webProblems(change = {}, { type = 'application/manifest+json', status = 200, body, icon = 'image/svg+xml' } = {}) {
  const get = async (url) => url === pwa.manifest
    ? new Response(body ?? JSON.stringify({ ...kata, ...change }), { status, headers: { 'content-type': type } })
    : new Response(url === 'https://kata.vaporsoft.dev/kata-icon.svg' ? '<svg/>' : '', { status: url.endsWith('kata-icon.svg') ? 200 : 404, headers: { 'content-type': icon } });
  return (await pwaProblems(pwa, get)).join('\n');
}
test('a web app that browsers can install passes', async () => {
  assert.equal(await webProblems(), '');
  assert.equal(await webProblems({ id: undefined }), '');
  assert.equal(await webProblems({}, { type: 'application/json; charset=utf-8' }), '');
});
for (const [name, change, expected, answer] of [
  ['has moved', {}, /answers 301/, { status: 301 }],
  ['has a manifest that is a web page', {}, /sent as text\/html, not as JSON\n.*not JSON/, { type: 'text/html', body: '<html>' }],
  ['has no name', { name: '' }, /no name/],
  ['has no start_url', { start_url: undefined }, /no start_url/],
  ['starts on another site', { start_url: 'https://evil.example/' }, /start_url is on another site/],
  ['goes by another id', { id: '/v2' }, /know it as https:\/\/kata\.vaporsoft\.dev\/v2, not/],
  ['has no id and starts elsewhere', { id: undefined, start_url: '/?from=app#top' }, /know it as https:\/\/kata\.vaporsoft\.dev\/\?from=app, not/],
  ['opens in a browser tab', { display: 'browser' }, /no window of its own/],
  ['has only a maskable icon', { icons: [kata.icons[1]] }, /no icon for any purpose/],
  ['has an icon that is missing', { icons: [{ src: 'gone.png' }] }, /gone\.png is not a picture/]
]) test(`refuses a web app that ${name}`, async () => assert.match(await webProblems(change, answer), expected));
