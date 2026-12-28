// A theme file is a theme and nothing more, for each program.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { vscodeProblems, zedProblems } from '../scripts/themes.mjs';

const extension = { publisher: 'example', name: 'skin', version: '1.0.0', contributes: { themes: [{ label: 'Skin', uiTheme: 'vs-dark', path: './skin.json' }] } };
const vscode = (change) => vscodeProblems(JSON.stringify({ ...extension, ...change }), '1.0.0').join('\n');
const family = { name: 'Skin', author: 'Example', themes: [{ name: 'Skin Dark', appearance: 'dark', style: {} }] };
const zed = (change) => zedProblems(JSON.stringify({ ...family, ...change })).join('\n');

test('a VS Code extension with only themes passes', () => {
  assert.equal(vscode(), '');
  assert.equal(vscode({ scripts: { package: 'vsce package' }, extensionPack: [] }), '');
  assert.equal(vscode({ contributes: { iconThemes: [{ id: 'skin' }] } }), '');
});
for (const [name, change, expected] of [
  ['runs code', { main: './x.js' }, /runs code/],
  ['runs code in a browser', { browser: './x.js' }, /runs code/],
  ['runs code when it is removed', { scripts: { 'vscode:uninstall': 'node x' } }, /runs code/],
  ['brings in another extension', { extensionPack: ['a.b'] }, /other extensions/],
  ['needs another extension', { extensionDependencies: ['a.b'] }, /other extensions/],
  ['changes settings', { contributes: { ...extension.contributes, configurationDefaults: {} } }, /adds configurationDefaults/],
  ['has no theme', { contributes: { themes: [] } }, /has no theme/],
  ['adds nothing', { contributes: undefined }, /has no theme/],
  ['is another version', { version: '1.0.1' }, /is version 1\.0\.1, not 1\.0\.0/],
  ['has no publisher', { publisher: undefined }, /has no publisher/]
]) test(`refuses an extension that ${name}`, () => assert.match(vscode(change), expected));
test('refuses an extension without readable facts', () => assert.match(vscodeProblems('[]', '1.0.0')[0], /not JSON/));

test('a Zed theme family passes', () => assert.equal(zed(), ''));
for (const [name, change, expected] of [
  ['has no author', { author: undefined }, /has no author/],
  ['has no themes', { themes: [] }, /has no theme/],
  ['has a theme without a name', { themes: [{ appearance: 'dark', style: {} }] }, /theme 1 has no name/],
  ['has a theme that is neither light nor dark', { themes: [{ name: 'A', appearance: 'Dark', style: {} }] }, /A must be light or dark/],
  ['has a theme without colours', { themes: [{ name: 'A', appearance: 'dark' }] }, /A has no style/],
  ['has nothing where a theme belongs', { themes: [null] }, /theme 1 has no name/]
]) test(`refuses a Zed file that ${name}`, () => assert.match(zed(change), expected));
test('refuses a Zed file that is a web page', () => assert.match(zedProblems('<html>')[0], /not JSON/));
