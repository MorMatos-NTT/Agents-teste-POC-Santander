import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gatesLauncher } from '../lib/adapters.mjs';

test('gates launcher keeps a Windows harness path intact', async () => {
  const harness = 'C:\\Agents Test\\dev-harness-main';
  const dir = mkdtempSync(join(tmpdir(), 'launcher-'));
  const file = join(dir, 'gates.mjs');
  // Replace the spawn with a capture so the generated module can be imported and its arguments inspected.
  const src = gatesLauncher(harness, 'java')
    .replace("import { spawnSync } from 'node:child_process';", 'const spawnSync = (c, a) => { globalThis.__spawn = [c, a]; return { status: 0 }; };')
    .replace('process.exit(r.status ?? 1);', '');
  writeFileSync(file, src);
  await import(pathToFileURL(file).href);
  assert.deepEqual(globalThis.__spawn[1].slice(0, 3), [`${harness}/gates/run.mjs`, '--stack', 'java']);
});
