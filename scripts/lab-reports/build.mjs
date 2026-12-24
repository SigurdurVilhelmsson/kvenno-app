#!/usr/bin/env node
/**
 * content/lab-reports/ -> the module the server reads, and the public part of it for the page.
 * `--check` exits 1 if either is stale.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadAll } from './load.mjs';
import { prettify, renderAppModule, renderServerModule } from './render.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SERVER_FILE = resolve(ROOT, 'server/src/lib/lab-reports-data.ts');
const APP_FILE = resolve(ROOT, 'apps/lab-reports/src/data/labs.ts');

const check = process.argv.includes('--check');
const content = loadAll();

const outputs = [
  [SERVER_FILE, renderServerModule(content)],
  [APP_FILE, renderAppModule(content)],
];

let stale = 0;
for (const [file, source] of outputs) {
  const next = await prettify(source, file);
  let current = null;
  try {
    current = readFileSync(file, 'utf8');
  } catch {
    /* not generated yet */
  }
  if (current === next) continue;
  stale += 1;
  if (check) {
    console.error(`STALE: ${file.replace(`${ROOT}/`, '')}`);
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, next, 'utf8');
    console.log(`wrote ${file.replace(`${ROOT}/`, '')}`);
  }
}

if (check && stale > 0) {
  console.error(`\n${stale} generated file(s) do not match content/lab-reports/.`);
  console.error('Run: pnpm lab-reports:build');
  process.exit(1);
}
if (stale === 0) console.log('lab-reports: generated files are up to date.');
