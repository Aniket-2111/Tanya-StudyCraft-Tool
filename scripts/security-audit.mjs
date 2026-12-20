import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['node_modules', '.next', '.git', '.expo', 'dist', 'build', 'coverage']);

const FORBIDDEN_PATTERNS = [
  { regex: /dangerouslySetInnerHTML/g, label: 'Forbidden dangerouslySetInnerHTML usage' },
  { regex: /\beval\s*\(/g, label: 'Forbidden eval() call' },
  { regex: /new\s+Function\s*\(/g, label: 'Forbidden new Function() call' },
  { regex: /NEXT_PUBLIC_[A-Z0-9_]*(API_KEY|SECRET|TOKEN)/g, label: 'Exposed secret in NEXT_PUBLIC_ variable' },
  {
    regex: /(from\s+|require\s*\(\s*)['"](@supabase\/|firebase|mongoose|pg|mysql2|mongodb|@prisma\/client)/g,
    label: 'Forbidden database dependency import',
  },
  { regex: /sk-[a-zA-Z0-9]{20,}/g, label: 'Possible hardcoded API key (sk-...)' },
  { regex: /AIza[0-9A-Za-z_-]{30,}/g, label: 'Possible hardcoded Google API key (AIza...)' },
];

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const FINDINGS = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      if (
        full.includes('security-audit.mjs') ||
        full.includes('__tests__') ||
        entry.name === 'pdf.worker.min.mjs'
      ) continue;
      const raw = fs.readFileSync(full, 'utf8');
      const code = stripComments(raw);
      for (const rule of FORBIDDEN_PATTERNS) {
        rule.regex.lastIndex = 0;
        if (rule.regex.test(code)) {
          FINDINGS.push({ file: path.relative(ROOT, full), issue: rule.label });
        }
      }
    }
  }
}

walk(path.join(ROOT, 'apps'));
walk(path.join(ROOT, 'packages'));

if (FINDINGS.length > 0) {
  console.error('SECURITY AUDIT FAILED:');
  for (const f of FINDINGS) {
    console.error(`  - ${f.file}: ${f.issue}`);
  }
  process.exit(1);
}

console.log('Security audit passed: no unsafe patterns, exposed secrets, or forbidden database imports found.');
