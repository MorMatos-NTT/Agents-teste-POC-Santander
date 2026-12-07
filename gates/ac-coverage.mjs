import { join } from 'node:path';
import { walk, read, isMain } from './lib.mjs';

// Every AC id declared in the US must appear in at least one test file.
// When the US has an id in its title (`# US-006: ...`) the reference must be qualified (`US-006/AC-01` or
// `US-006-FE/AC-01` style: same id), so equal AC numbers of different stories cannot cover each other.
export function checkAcCoverage(root, usFile) {
  const text = read(usFile);
  const acs = [...new Set(text.match(/\bAC-\d+\b/g) ?? [])];
  const usId = text.match(/^#\s+(US-[A-Za-z0-9-]+?)\s*:/m)?.[1];
  const tests = [
    ...walk(join(root, 'src'), ['.java', '.spec.ts', '.test.ts']),
  ].filter((f) => /Test|\.spec\.|\.test\./.test(f));
  const corpus = tests.map(read).join('\n');
  const wanted = (ac) => (usId ? `${usId}/${ac}` : ac);
  const missing = acs.filter((ac) => !corpus.includes(wanted(ac)));
  return { name: 'ac-coverage', ok: acs.length > 0 && missing.length === 0, findings: missing.map((a) => `no test references ${wanted(a)}`), total: acs.length };
}

if (isMain(import.meta.url)) {
  const us = process.argv[2];
  if (!us) { console.error('usage: ac-coverage.mjs <path-to-US.md>'); process.exit(2); }
  const r = checkAcCoverage(process.cwd(), us);
  console.log(r.ok ? `PASS ac-coverage (${r.total} ACs)` : `FAIL\n${r.findings.join('\n')}`);
  process.exit(r.ok ? 0 : 1);
}
