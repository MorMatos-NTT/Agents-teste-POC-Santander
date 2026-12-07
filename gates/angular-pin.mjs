import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain } from './lib.mjs';

const EXACT = /^\d+\.\d+\.\d+$/;
const POLICY = fileURLToPath(new URL('../POLICY.md', import.meta.url));

// The Angular major comes from the harness POLICY.md line `Frontend: Angular N (pin the exact N.x version ...)`.
export const policyAngularMajor = (policyFile = POLICY) =>
  Number(readFileSync(policyFile, 'utf8').match(/Angular (\d+) \(pin the exact/)?.[1]);

// POLICY.md: the exact N.x Angular version is pinned. Every @angular/* dependency must be an exact N.x version.
export function checkAngularPin(root, major = policyAngularMajor()) {
  const file = join(root, 'package.json');
  if (!existsSync(file)) return { name: 'angular-pin', ok: false, findings: ['no package.json'] };
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const angular = Object.entries(deps).filter(([name]) => name.startsWith('@angular/'));
  const findings = [];
  if (angular.length === 0) return { name: 'angular-pin', ok: true, status: 'not-applicable', findings: [] };
  for (const [name, range] of angular) {
    if (!EXACT.test(range)) findings.push(`${name}: "${range}" is not an exact version`);
    else if (!range.startsWith(`${major}.`)) findings.push(`${name}: ${range} is not ${major}.x`);
  }
  return { name: 'angular-pin', ok: findings.length === 0, findings };
}

if (isMain(import.meta.url)) {
  const r = checkAngularPin(process.cwd());
  console.log(r.ok ? 'PASS angular-pin' : `FAIL\n${r.findings.join('\n')}`);
  process.exit(r.ok ? 0 : 1);
}
