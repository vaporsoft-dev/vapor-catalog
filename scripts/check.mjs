// npm run check: every file follows its schema and the rules between files.
import { readCatalog } from './catalog.mjs';

const { products, problems } = readCatalog(process.argv[2] ?? '.');
for (const problem of problems) console.error(problem);
if (problems.length) process.exit(1);
console.log(`${products.length} products, ${products.reduce((n, p) => n + p.versions.length, 0)} versions: all good.`);
