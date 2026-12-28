// Reads a catalog folder and says what breaks the standard (SPEC.md).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import Ajv from 'ajv';

const SCHEMAS = ['catalog', 'about', 'app', 'library', 'theme'];
const ajv = new Ajv({ allErrors: true, strictTypes: false });
for (const name of SCHEMAS) {
  ajv.addSchema(JSON.parse(readFileSync(new URL(`../schema/${name}.v1.json`, import.meta.url), 'utf8')), name);
}

/** The one way a catalog file is written, which also shows a name that is there twice. */
export const layout = (data) => JSON.stringify(data, null, 2) + '\n';

/** Windows can't have a file or folder with one of these names, whatever follows a dot. */
const DEVICE = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i;
const SCRIPT = /\.(exe|com|cmd|bat|ps1|vbs|js|sh)$/i;

/** Why a path inside a product is not safe on every system, or null. */
export function unsafePath(path) {
  if (path.startsWith('/') || /[\\:*?"<>|\u0000-\u001f\u007f]/.test(path)) return 'is not a plain relative path';
  for (const part of path.split('/')) {
    if (part === '' || part === '.' || part === '..') return 'is not a plain relative path';
    if (/[. ]$/.test(part) || DEVICE.test(part)) return 'has a name that Windows does not allow';
  }
  return null;
}

const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const inside = (path, folder) => same(path, folder) || path.toLowerCase().startsWith(folder.toLowerCase() + '/');

/** Every product and version of a catalog, and every problem found in it. */
export function readCatalog(root) {
  const problems = [];
  const products = [];
  const commands = new Map();

  function read(path, schema) {
    const say = (text) => problems.push(`${path}: ${text}`);
    if (!existsSync(join(root, path))) return say('is missing'), null;
    const text = readFileSync(join(root, path), 'utf8');
    let data;
    try { data = JSON.parse(text); } catch (error) { return say(`is not JSON: ${error.message}`), null; }
    if (text !== layout(data)) say('is not laid out the standard way, or has a name twice; run npm run format');
    const validate = ajv.getSchema(schema);
    if (!validate(data)) {
      for (const e of validate.errors) {
        if (e.keyword === 'if' || e.keyword === 'anyOf') continue;
        const field = e.instancePath.slice(1).replaceAll('/', ' > ') || 'the file';
        const detail = e.params.additionalProperty ?? e.params.allowedValues?.join(', ') ?? e.params.allowedValue;
        say(`${field} ${e.message}${detail === undefined ? '' : ` (${detail})`}`);
      }
      if (schema === 'app' && !data?.commands && !data?.shortcuts) say('needs commands or shortcuts, or nobody can start it');
      return null;
    }
    const expected = `${'../'.repeat(path.split('/').length - 1)}schema/${schema}.v1.json`;
    if (data.$schema !== expected) say(`$schema must be ${expected}`);
    return data;
  }

  const catalog = read('catalog.json', 'catalog');

  const folder = join(root, 'packages');
  for (const entry of existsSync(folder) ? readdirSync(folder, { withFileTypes: true }) : []) {
    const id = entry.name;
    const at = `packages/${id}`;
    const say = (text) => problems.push(`${at}: ${text}`);
    if (!entry.isDirectory()) { say('only folders belong here'); continue; }
    if (DEVICE.test(id)) say('is a name that Windows does not allow');

    const about = read(`${at}/about.json`, 'about');
    if (!about) continue;
    if (about.id !== id) problems.push(`${at}/about.json: id is ${about.id}, but the folder is ${id}`);

    if (about.pwa) {
      const { origin } = new URL(about.url);
      for (const [field, value] of Object.entries(about.pwa)) {
        if (new URL(value).origin !== origin) problems.push(`${at}/about.json: pwa > ${field} is on another site than url`);
      }
      const { href, hash } = new URL(about.pwa.id);
      if (href !== about.pwa.id || hash) problems.push(`${at}/about.json: pwa > id must be written as the browser writes it, without a #: ${href.replace(hash, '')}`);
    }

    const versions = [];
    for (const file of readdirSync(join(root, at), { withFileTypes: true })) {
      if (file.name === 'about.json') continue;
      const path = `${at}/${file.name}`;
      if (!file.isFile() || !file.name.endsWith('.json')) { problems.push(`${path}: only about.json and version files belong here`); continue; }
      if (about.kind === 'web') { problems.push(`${path}: a web product has no versions`); continue; }
      const data = read(path, about.kind);
      if (!data) continue;
      if (`${data.version}.json` !== file.name) problems.push(`${path}: version is ${data.version}, but the file is ${file.name}`);
      for (const text of versionProblems(data)) problems.push(`${path}: ${text}`);
      for (const command of Object.keys(data.commands ?? {})) {
        const owner = commands.get(command) ?? id;
        if (owner !== id) problems.push(`${path}: the command ${command} already belongs to ${owner}`);
        if ((command === 'vapor' || command === 'vaporsoft') && id !== 'vapor') problems.push(`${path}: the command ${command} is vapor's own`);
        commands.set(command, owner);
      }
      versions.push({ path, data });
    }
    if (about.kind !== 'web' && !versions.length) say('has no version that can be used');
    for (const version of Object.keys(about.pulled ?? {})) {
      if (!existsSync(join(root, at, `${version}.json`))) problems.push(`${at}/about.json: pulled names ${version}, which is not here`);
    }
    products.push({ id, about, versions });
  }
  return { catalog, products, problems };
}

/** What a schema can't say about one version file. */
function* versionProblems(data) {
  for (const [target, download] of Object.entries(data.downloads ?? {})) {
    const tag = /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\/([^/]+)\//.exec(download.url)?.[1];
    if (tag && decodeURIComponent(tag).replace(/^v/, '') !== data.version) yield `the ${target} download is from release ${tag}, not ${data.version}`;
    if (download.folder && unsafePath(download.folder)) yield `folder ${download.folder} ${unsafePath(download.folder)}`;
  }
  const programs = [...Object.values(data.commands ?? {}), ...Object.values(data.shortcuts ?? {})];
  for (const program of programs) {
    if (unsafePath(program)) yield `${program} ${unsafePath(program)}`;
    if (SCRIPT.test(program)) yield `${program} must be a program without its .exe, never a script`;
  }
  for (const name of Object.keys(data.shortcuts ?? {})) if (unsafePath(name)) yield `the shortcut ${name} ${unsafePath(name)}`;
  const keep = data.keep ?? [];
  for (const [i, folder] of keep.entries()) {
    if (unsafePath(folder)) yield `keep ${folder} ${unsafePath(folder)}`;
    if (programs.some((program) => inside(program, folder))) yield `keep ${folder} holds a program, so an upgrade could never replace it`;
    if (keep.some((other, j) => i !== j && inside(folder, other))) yield `keep ${folder} is inside another folder that is kept`;
  }
  const packages = data.packages ?? [];
  const labels = packages.map((p) => p.for);
  if (packages.length > 1 && labels.includes(undefined)) yield 'every package needs a for when there is more than one';
  if (new Set(labels).size !== labels.length) yield 'two packages have the same for';
}
