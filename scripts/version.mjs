// npm run check:version [-- <tag>]: this repository's own version follows
// Semantic Versioning 2.0.0 with an optional alpha, beta or rc label, has its
// section in CHANGELOG.md and, given a tag, is the version that the tag names.
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const tag = process.argv[2];
const problems = [];
if (!/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-(alpha|beta|rc)(\.([2-9]|[1-9][0-9]+))?)?$/.test(version)) problems.push(`package.json: ${version} is not MAJOR.MINOR.PATCH with an optional -alpha, -beta or -rc, and .2, .3 and so on to repeat one`);
if (lock.version !== version || lock.packages[''].version !== version) problems.push(`package-lock.json: is not at ${version}; run npm install`);
if (!readFileSync('CHANGELOG.md', 'utf8').split('\n').includes(`## ${version}`)) problems.push(`CHANGELOG.md: has no section ## ${version}`);
if (tag && tag !== `v${version}`) problems.push(`the tag is ${tag}, but the version is v${version}`);
for (const problem of problems) console.error(problem);
if (problems.length) process.exit(1);
console.log(`v${version}`);
