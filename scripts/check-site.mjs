// `npm run check`: finds broken links before your visitors do. It checks that every local page,
// script, image, module import and icon that the code mentions really exists.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const pages = readdirSync(root).filter((name) => name.endsWith('.html'));
const scripts = readdirSync(join(root, 'js'), { recursive: true }).filter((name) => name.endsWith('.js')).map((name) => join('js', name));
const icons = new Set([...readFileSync(join(root, 'images/icons.svg'), 'utf8').matchAll(/<symbol id="([^"]+)"/g)].map((match) => match[1]));

const problems = [];
const check = (from, target, base = root) => {
  if (!existsSync(join(base, target))) problems.push(`${from}: "${target}" does not exist`);
};
const checkIcon = (from, name) => {
  if (!icons.has(name)) problems.push(`${from}: there is no icon called "${name}"`);
};

for (const file of [...pages, ...scripts]) {
  const code = readFileSync(join(root, file), 'utf8');
  for (const [, target] of code.matchAll(/(?:href|src|action)="([\w./-]+\.\w+)/g)) check(file, target);
  for (const [, target] of code.matchAll(/'([a-z0-9-]+\.html)/g)) check(file, target);
  for (const [, target] of code.matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) check(file, target, join(root, dirname(file)));
  for (const [, name] of code.matchAll(/icons\.svg#([\w-]+)"/g)) checkIcon(file, name);
  for (const [, name] of code.matchAll(/(?:\bicon\(|iconName: )'([\w-]+)'/g)) checkIcon(file, name);
}

for (const { slug, icon } of JSON.parse(readFileSync(join(root, 'data/categories.json'), 'utf8'))) checkIcon(`category ${slug}`, icon);

if (problems.length > 0) {
  console.error(problems.map((problem) => `✗ ${problem}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${pages.length} pages and ${scripts.length} scripts checked: no broken links, imports or icons.`);
