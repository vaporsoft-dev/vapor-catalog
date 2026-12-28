// What is wrong with the file of a theme, for each program one can be for (SPEC.md).
const ADDS = ['themes', 'iconThemes', 'productIconThemes'];
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** The JSON object in a text, or null. */
function object(text) {
  try { const data = JSON.parse(text); return isObject(data) ? data : null; } catch { return null; }
}

/** VS Code: the extension/package.json of a .vsix, which must be a theme and nothing more. */
export function vscodeProblems(text, version) {
  const about = object(text);
  if (!about) return ['extension/package.json is not JSON'];
  const problems = [];
  if (!about.publisher || !about.name) problems.push('has no publisher or name, so VS Code has no id for it');
  if (about.version !== version) problems.push(`is version ${about.version}, not ${version}`);
  if (about.main || about.browser || about.scripts?.['vscode:uninstall']) problems.push('runs code, and a theme never does');
  if (about.extensionDependencies?.length || about.extensionPack?.length) problems.push('brings in other extensions');
  const adds = Object.keys(about.contributes ?? {});
  for (const name of adds) if (!ADDS.includes(name)) problems.push(`adds ${name}, which is more than a theme`);
  if (!ADDS.some((name) => about.contributes?.[name]?.length)) problems.push('has no theme');
  return problems;
}

/** Zed: a theme family. Zed only notes a bad one in its log, so nobody would see that it is missing. */
export function zedProblems(text) {
  const family = object(text);
  if (!family) return ['is not JSON'];
  const problems = [];
  for (const field of ['name', 'author']) if (typeof family[field] !== 'string' || !family[field]) problems.push(`has no ${field}`);
  if (!Array.isArray(family.themes) || !family.themes.length) return [...problems, 'has no theme'];
  for (const [i, theme] of family.themes.entries()) {
    const name = theme?.name || `theme ${i + 1}`;
    if (!theme?.name) problems.push(`${name} has no name`);
    if (theme?.appearance !== 'light' && theme?.appearance !== 'dark') problems.push(`${name} must be light or dark`);
    if (!isObject(theme?.style)) problems.push(`${name} has no style`);
  }
  return problems;
}
