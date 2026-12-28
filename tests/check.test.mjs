// The catalog itself passes, and each way of breaking a file is caught.
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { layout, readCatalog, unsafePath } from '../scripts/catalog.mjs';

/** The problems of a small catalog of made-up products after one change to it. */
function broken(t, change) {
  const root = mkdtempSync(join(tmpdir(), 'catalog-test-'));
  t.after(() => rmSync(root, { recursive: true }));
  cpSync(new URL('./catalog', import.meta.url), root, { recursive: true });
  const file = (path) => ({
    edit(fn) {
      const data = JSON.parse(readFileSync(join(root, path), 'utf8'));
      fn(data);
      writeFileSync(join(root, path), layout(data));
    },
    write: (text) => { mkdirSync(join(root, path, '..'), { recursive: true }); writeFileSync(join(root, path), text); },
    text: () => readFileSync(join(root, path), 'utf8'),
    move: (to) => renameSync(join(root, path), join(root, to)),
    remove: () => rmSync(join(root, path), { recursive: true })
  });
  change(file);
  return readCatalog(root).problems;
}

test('the catalog follows the standard', () => assert.deepEqual(readCatalog('.').problems, []));
test('the catalog the tests break is good to begin with', (t) => assert.deepEqual(broken(t, () => {}), []));

test('a theme for one program is fine too', (t) => assert.deepEqual(broken(t, (file) => file('packages/skin/1.0.0.json').edit((d) => { delete d.downloads.vscode; })), []));
test('a web product that can only be opened is fine too', (t) => assert.deepEqual(broken(t, (file) => file('packages/site/about.json').edit((d) => { delete d.pwa; })), []));

const TOOL = 'packages/tool/1.2.0.json';
const ABOUT = 'packages/tool/about.json';
const LIB = 'packages/lib/0.3.0-beta.2.json';
const SKIN = 'packages/skin/1.0.0.json';
const SITE = 'packages/site/about.json';
const edit = (path, fn) => (file) => file(path).edit(fn);

const cases = {
  // The files themselves
  'not JSON': [(f) => f(TOOL).write('{,}'), /is not JSON/],
  'a comment': [(f) => f(ABOUT).write('// hi\n' + f(ABOUT).text()), /is not JSON/],
  'a name that is there twice': [(f) => f(ABOUT).write(f(ABOUT).text().replace('"name":', '"name": "Other",\n  "name":')), /name twice/],
  'Windows line ends': [(f) => f(ABOUT).write(f(ABOUT).text().replaceAll('\n', '\r\n')), /laid out/],
  'a byte order mark': [(f) => f(ABOUT).write('\ufeff' + f(ABOUT).text()), /is not JSON|laid out/],
  'a newer format': [edit(TOOL, (d) => { d.format = 2; }), /format must be equal to constant/],
  'no format': [edit(TOOL, (d) => { delete d.format; }), /required property 'format'/],
  'a field nobody knows': [edit(TOOL, (d) => { d.postinstall = 'rm -rf /'; }), /additional properties \(postinstall\)/],
  'the wrong schema': [edit(TOOL, (d) => { d.$schema = '../../schema/theme.v1.json'; }), /\$schema must be/],
  'no catalog.json': [(f) => f('catalog.json').remove(), /catalog\.json: is missing/],
  'a catalog name with a slash': [edit('catalog.json', (d) => { d.name = 'a/b'; }), /name must match/],
  'a stray file': [(f) => f('packages/tool/install.ps1').write('x'), /only about\.json and version files/],
  'a file beside the products': [(f) => f('packages/notes.md').write('x'), /only folders belong here/],

  // about.json
  'an id that is not the folder': [edit(ABOUT, (d) => { d.id = 'other'; }), /id is other, but the folder is tool/],
  'an id in capitals': [edit(ABOUT, (d) => { d.id = 'Tool'; }), /id must match/],
  'a folder that Windows does not allow': [(f) => f('packages/tool').move('packages/con'), /Windows does not allow/],
  'a kind nobody knows': [edit(ABOUT, (d) => { d.kind = 'driver'; }), /kind must be equal to one of/],
  'the wrong kind': [edit(ABOUT, (d) => { d.kind = 'library'; }), /required property 'packages'/],
  'no license': [edit(ABOUT, (d) => { delete d.license; }), /required property 'license'/],
  'a summary that repaints the terminal': [edit(ABOUT, (d) => { d.summary = 'Fine\u001b[2J'; }), /summary must match/],
  'a summary with an Arabic letter mark': [edit(ABOUT, (d) => { d.summary = 'Fine\u061cgpj'; }), /summary must match/],
  'a shortcut that runs backwards': [edit(TOOL, (d) => { d.shortcuts = { 'Tool\u202egpj': 'Tool' }; }), /shortcuts/],
  'an address with a letter that only looks right': [edit(ABOUT, (d) => { d.homepage = 'https://example.com/\u0430'; }), /homepage must match/],
  'a summary that runs backwards': [edit(ABOUT, (d) => { d.summary = 'Fine \u202egpj.exe'; }), /summary must match/],
  'a summary that is too long': [edit(ABOUT, (d) => { d.summary = 'x'.repeat(101); }), /summary must NOT have more than 100/],
  'a homepage without https': [edit(ABOUT, (d) => { d.homepage = 'http://example.com'; }), /homepage must match/],
  'a homepage that runs code': [edit(ABOUT, (d) => { d.homepage = 'javascript:alert(1)'; }), /homepage must match/],
  'an app with a url': [edit(ABOUT, (d) => { d.url = 'https://example.com'; }), /url boolean schema is false/],
  'a web product without a url': [edit(SITE, (d) => { delete d.url; }), /required property 'url'/],
  'a web product with a version': [(f) => f('packages/site/1.0.0.json').write('{}'), /a web product has no versions/],
  'an app that is also a web app': [edit(ABOUT, (d) => { d.pwa = { manifest: 'https://example.com/m.json', id: 'https://example.com/' }; }), /pwa boolean schema is false/],
  'a web app without its id': [edit(SITE, (d) => { delete d.pwa.id; }), /pwa must have required property 'id'/],
  'a web app of another site': [edit(SITE, (d) => { d.pwa.manifest = 'https://evil.example/app.webmanifest'; }), /pwa > manifest is on another site/],
  'a web app id the browser writes another way': [edit(SITE, (d) => { d.pwa.id = 'https://example.com'; }), /pwa > id must be written as the browser writes it.*https:\/\/example\.com\/$/],
  'a web app id with a #': [edit(SITE, (d) => { d.pwa.id = 'https://example.com/#top'; }), /without a #: https:\/\/example\.com\/$/],
  'a pulled version that is not there': [edit(ABOUT, (d) => { d.pulled = { '9.9.9': 'Gone' }; }), /pulled names 9\.9\.9/],
  'a pulled version without a reason': [edit(ABOUT, (d) => { d.pulled = { '1.2.0': '' }; }), /pulled > 1\.2\.0 must NOT have fewer/],
  'an app without a version': [(f) => { f(TOOL).remove(); f('packages/tool/1.10.0.json').remove(); }, /has no version/],

  // Versions
  'a version that is not the file name': [edit(TOOL, (d) => { d.version = '1.2.1'; }), /version is 1\.2\.1, but the file is/],
  ...Object.fromEntries(['v1.2.0', '1.2', '1.2.0.0', '01.2.0', '1.2.0-', '1.2.0-01', '1.2.0-a..b', '1.2.0+build', '1.2.0-Beta', '1.2.0 ', 'latest', '1.2.0\n', '١.2.0']
    .map((v) => [`the version ${JSON.stringify(v)}`, [edit(TOOL, (d) => { d.version = v; }), /version must match/]])),

  // Apps
  'a download without https': [edit(TOOL, (d) => { d.downloads['win-x64'].url = 'http://example.com/tool.zip'; }), /url must match/],
  'a download with a sign-in in it': [edit(TOOL, (d) => { d.downloads['win-x64'].url = 'https://me:pw@example.com/tool.zip'; }), /url must match/],
  'an installer': [edit(TOOL, (d) => { d.downloads['win-x64'].url = 'https://example.com/setup.exe'; }), /url must match/],
  'a download of another release': [edit(TOOL, (d) => { d.downloads['win-x64'].url = 'https://github.com/a/tool/releases/download/v1.1.0/tool.zip'; }), /is from release v1\.1\.0/],
  'no hash': [edit(TOOL, (d) => { delete d.downloads['win-x64'].sha256; }), /required property 'sha256'/],
  'a hash that is cut short': [edit(TOOL, (d) => { d.downloads['win-x64'].sha256 = 'abc'; }), /sha256 must match/],
  'a size of nothing': [edit(TOOL, (d) => { d.downloads['win-x64'].size = 0; }), /size must be >= 1/],
  'a platform nobody knows': [edit(TOOL, (d) => { d.downloads['windows'] = d.downloads['win-x64']; }), /additional properties \(windows\)/],
  'an app nobody can start': [edit(TOOL, (d) => { delete d.commands; delete d.shortcuts; }), /needs commands or shortcuts/],
  'a program outside the product': [edit(TOOL, (d) => { d.commands.tool = '../../evil'; }), /commands > tool must match/],
  'a program at a fixed place': [edit(TOOL, (d) => { d.commands.tool = '/bin/sh'; }), /commands > tool must match/],
  'a program on a drive': [edit(TOOL, (d) => { d.commands.tool = 'C:/Windows/cmd'; }), /commands > tool must match/],
  'a script as a program': [edit(TOOL, (d) => { d.commands.tool = 'run.CMD'; }), /never a script/],
  'a program with .exe': [edit(TOOL, (d) => { d.commands.tool = 'bin/tool.exe'; }), /without its \.exe/],
  'a command with a space': [edit(TOOL, (d) => { d.commands['tool x'] = 'bin/tool'; }), /commands property name must be valid|must match pattern/],
  'a command of another product': [edit('packages/other/1.0.0.json', (d) => { d.commands = { tool: 'other' }; }), /the command tool already belongs to other/],
  'the command vapor': [edit(TOOL, (d) => { d.commands.vapor = 'bin/tool'; }), /vapor's own/],
  'a shortcut that climbs out': [edit(TOOL, (d) => { d.shortcuts = { '../Startup/x': 'bin/tool' }; }), /shortcuts/],
  'keeping everything': [edit(TOOL, (d) => { d.keep = ['.']; }), /keep > 0 must match/],
  'keeping a folder with the program in it': [edit(TOOL, (d) => { d.keep = ['bin']; }), /keep bin holds a program/],
  'keeping a folder twice': [edit(TOOL, (d) => { d.keep = ['data', 'data/cache']; }), /is inside another folder/],

  // Libraries and themes
  'a registry nobody knows': [edit(LIB, (d) => { d.packages[0].registry = 'pypi'; }), /registry must be equal to one of/],
  'a package name that is an option': [edit(LIB, (d) => { d.packages[0].name = '--source'; }), /name must match/],
  'an npm name that is an option': [edit(LIB, (d) => { d.packages[1].name = '--registry=x'; }), /name must match/],
  'two packages and no way to choose': [edit(LIB, (d) => { delete d.packages[0].for; }), /every package needs a for/],
  'two packages for the same thing': [edit(LIB, (d) => { d.packages[0].for = d.packages[1].for; }), /the same for/],
  'a program nobody knows': [edit(SKIN, (d) => { d.downloads.emacs = d.downloads.vscode; }), /additional properties \(emacs\)/],
  'a theme that is not an extension': [edit(SKIN, (d) => { d.downloads.vscode.url = 'https://example.com/skin.zip'; }), /vscode > url must match/],
  'a Zed theme that is an extension': [edit(SKIN, (d) => { d.downloads.zed.url = 'https://example.com/skin.vsix'; }), /zed > url must match/],
  'a Zed theme that is far too big': [edit(SKIN, (d) => { d.downloads.zed.size = 10485761; }), /zed > size must be <= 10485760/],
  'a theme for no program': [edit(SKIN, (d) => { d.downloads = {}; }), /downloads must NOT have fewer than 1/]
};
for (const [name, [change, expected]] of Object.entries(cases)) {
  test(`refuses ${name}`, (t) => {
    const problems = broken(t, change);
    assert.ok(problems.some((p) => expected.test(p)), `expected ${expected}, got:\n${problems.join('\n') || 'no problem'}`);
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
