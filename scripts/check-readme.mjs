// Type-checks every ```ts block in README.md against the SDK source, so the
// documented calls can't drift from what the package exports.
//
// Usage: node scripts/check-readme.mjs

import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(rootDir, '.readme-check');

// Names that the README introduces in one block and reuses in later ones.
const shared = {
  client: 'declare const client: import("../src/index.js").JiraClient;',
  createJiraClient: 'import { createJiraClient } from "../src/index.js";',
  throwIfJiraError: 'import { throwIfJiraError } from "../src/index.js";',
  accessToken: 'declare const accessToken: string;',
  rotated: 'declare const rotated: string;',
};

const blocks = [...readFileSync(join(rootDir, 'README.md'), 'utf8').matchAll(/^```ts\n([\s\S]*?)^```$/gm)];
if (blocks.length === 0) throw new Error('No ```ts blocks found in README.md.');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir);
try {
  blocks.forEach(([, code], index) => {
    const isDeclared = (name) => new RegExp(`(import \\{[^}]*|const )\\b${name}\\b`).test(code);
    const preamble = Object.entries(shared)
      .filter(([name]) => new RegExp(`\\b${name}\\b`).test(code) && !isDeclared(name))
      .map(([, declaration]) => declaration);
    const source = code.replaceAll("'jira-cloud-v3-sdk'", "'../src/index.js'");
    writeFileSync(join(outDir, `block-${index + 1}.ts`), `${preamble.join('\n')}\n${source}\nexport {};\n`);
  });
  writeFileSync(
    join(outDir, 'tsconfig.json'),
    JSON.stringify({ extends: '../tsconfig.json', compilerOptions: { rootDir: '..', noEmit: true }, include: ['*.ts'], exclude: [] }),
  );
  const tsc = join(rootDir, 'node_modules', 'typescript', 'bin', 'tsc');
  const result = spawnSync(process.execPath, [tsc, '-p', outDir], { stdio: 'inherit' });
  if (result.status !== 0) process.exitCode = 1;
  else console.log(`README: ${blocks.length} TypeScript snippets type-check.`);
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
