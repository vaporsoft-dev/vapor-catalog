// npm run format: lays out every catalog file the standard way.
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { layout } from './catalog.mjs';

for (const path of ['catalog.json', ...globSync('packages/*/*.json')]) {
  writeFileSync(path, layout(JSON.parse(readFileSync(path, 'utf8'))));
}
