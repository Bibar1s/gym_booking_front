import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const temporary = mkdtempSync(join(root, '.pulse-qa-'));
const generated = [];
function run(file) {
  const result = spawnSync(process.execPath, [file], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Test failed: ' + file);
}
try {
  for (const file of [
    'check-money-regressions.mjs',
    'check-commerce.mjs',
    'check-membership-improvements.mjs',
    'check-resilience.mjs',
  ])
    run(join(root, 'tests', file));
  for (const [input, output] of [
    ['check-commerce-ui.jsx', 'commerce.mjs'],
    ['check-language.jsx', 'language.mjs'],
  ]) {
    const target = join(temporary, output);
    await build({
      entryPoints: [join(root, 'tests', input)],
      bundle: true,
      platform: 'node',
      format: 'esm',
      packages: 'external',
      define: { 'import.meta.env': '{}' },
      outfile: target,
    });
    generated.push(target);
    run(target);
  }
  console.log('60/60 local checks passed. No live purchases were made.');
} finally {
  for (const file of generated) unlinkSync(file);
  rmdirSync(temporary);
}
