import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const ignored = new Set(['node_modules', 'dist', '.git', 'coverage']);
const patterns = [
  ['fixed local account credential', new RegExp(['admin', 'admin'].join(''), 'i')],
  ['BCrypt credential hash', /\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/],
  ['GitHub access token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/],
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['JWT value', /\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\b/],
];
const issues = [];
function scan(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name),
      name = relative(root, path);
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name) && !entry.name.startsWith('.pulse-qa-')) scan(path);
      continue;
    }
    if (entry.name.startsWith('.env') && entry.name !== '.env.example') continue;
    if (/\.(?:sql|dump|pem|key|p12|pfx)$/i.test(entry.name))
      issues.push(name + ' — private database/key file');
    if (!/\.(?:js|jsx|mjs|cjs|json|md|html|css|yml|yaml|example)$/.test(entry.name)) continue;
    const text = readFileSync(path, 'utf8');
    for (const [label, pattern] of patterns)
      if (pattern.test(text)) issues.push(name + ' — ' + label);
    if (/\b[A-Z]:\\Users\\/i.test(text)) issues.push(name + ' — machine-specific home path');
  }
}
scan(root);
const required = [
  'README.md',
  'AI_USAGE.md',
  '.env.example',
  '.gitignore',
  'src/main.jsx',
  'seed/fixtures.json',
  'docs/AIM.md',
  'docs/TASKS.md',
  'docs/COMPETITORS.md',
  'docs/SWOT.md',
  'docs/USE_CASES.md',
  'docs/ER.md',
];
for (const file of required) {
  try {
    readFileSync(join(root, file));
  } catch {
    issues.push(file + ' — missing');
  }
}
const readme = readFileSync(join(root, 'README.md'), 'utf8');
for (const id of ['24B032018', '24B031915', '24B031770', '24B031845', '24B032022'])
  if (!readme.includes(id)) issues.push('README — missing student ID ' + id);
if (issues.length) {
  for (const issue of issues) console.error(issue);
  process.exitCode = 1;
} else
  console.log(
    'Public-file scan and required structure passed. This scan does not replace a manual secret review.',
  );
