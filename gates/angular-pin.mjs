import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMain } from './lib.mjs';

const EXACT = /^\d+\.\d+\.\d+$/;

// POLICY.md: Angular 22 with the exact 22.x version pinned. Every @angular/* dependency must be an exact 22.x version.
export function checkAngularPin(root, major = 22) {
  const file = join(root, 'package.json');
  if (!existsSync(file)) return { name: 'angular-pin', ok: false, findings: ['no package.json'] };
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const angular = Object.entries(deps).filter(([name]) => name.startsWith('@angular/'));
  const findings = [];
  if (angular.length === 0) findings.push('no @angular/* dependency');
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
