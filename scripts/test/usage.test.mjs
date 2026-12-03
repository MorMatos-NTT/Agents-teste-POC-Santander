import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseEvents, summarize, tableRow } from '../lib/usage.mjs';

const detail = (tokenType, tokenCount, costPerBatch, model) => ({ tokenType, tokenCount, batchSize: 1000000, costPerBatch, model });
const rec = (timestamp, model, input, output, cacheRead = 0, cacheWrite = 0) => ({
  type: 'session.usage_record',
  timestamp,
  data: {
    usage: {
      model,
      cost: 1,
      duration: 1000,
      copilotUsage: {
        tokenDetails: [
          detail('input', input, 200000000000, model),
          detail('output', output, 1000000000000, model),
          detail('cache_read', cacheRead, 10000000000, model),
          detail('cache_write', cacheWrite, 250000000000, model),
        ],
      },
    },
  },
});

const events = [
  { type: 'session.start', timestamp: '2026-01-01T10:00:00.000Z', data: {} },
  rec('2026-01-01T10:01:00.000Z', 'model-a', 100, 50, 1000, 0),
  rec('2026-01-01T10:02:00.000Z', 'model-a', 10, 5, 0, 2000),
  rec('2026-01-01T10:10:00.000Z', 'model-b', 1000000, 1000000),
  { type: 'hook.end', timestamp: '2026-01-01T10:30:00.000Z', data: {} },
];
const jsonl = (list, extra = '') => list.map((e) => JSON.stringify(e)).join('\n') + extra;

test('aggregates per model, totals, cost and duration', () => {
  const s = summarize(events);
  assert.equal(s.models['model-a'].calls, 2);
  assert.equal(s.models['model-a'].input, 110);
  assert.equal(s.models['model-a'].output, 55);
  assert.equal(s.models['model-a'].cache_read, 1000);
  assert.equal(s.models['model-a'].cache_write, 2000);
  assert.equal(s.models['model-b'].nanoAiu, 200000000000 + 1000000000000);
  assert.equal(s.totals.calls, 3);
  assert.equal(s.totals.output, 1000055);
  assert.equal(s.window.durationMs, 30 * 60000);
  assert.equal(tableRow(s), `| model-a, model-b | 3 | ${(1000110 + 1000 + 2000).toLocaleString('en-US')} / 1,000,055 | 30.0 |`);
});

test('since/until filter restricts the window', () => {
  const s = summarize(events, { since: '2026-01-01T10:05:00Z',   until: '2026-01-01T10:35:00Z' });
  assert.deepEqual(Object.keys(s.models), ['model-b']);
  assert.equal(s.totals.calls, 1);
    assert.equal(s.window.durationMs, 20 * 60000);
  assert.throws(() => summarize(events, { since: 'nope' }), /invalid --since/);
});

test('malformed lines are skipped and counted', () => {
  const { events: parsed, skipped } = parseEvents(jsonl(events, '\n{not json\n\n[1]\n'));
  assert.equal(skipped, 2);
  assert.equal(summarize(parsed).totals.calls, 3);
});

test('tolerates records without token details or usage', () => {
  const s = summarize([
    { type: 'session.usage_record', timestamp: '2026-01-01T10:00:00Z', data: { usage: { model: 'm', inputTokens: 30, cacheReadTokens: 20, cacheWriteTokens: 5, outputTokens: 7 } } },
    { type: 'session.usage_record', timestamp: '2026-01-01T10:01:00Z', data: {} },
  ]);
  assert.equal(s.models.m.input, 5);
  assert.equal(s.models.m.output, 7);
  assert.equal(s.totals.calls, 1);
});

test('CLI resolves a session id under --sessions-dir and emits JSON', () => {
  const dir = mkdtempSync(join(tmpdir(), 'usage-test-'));
  try {
    mkdirSync(join(dir, 'abc'));
    writeFileSync(join(dir, 'abc', 'events.jsonl'), jsonl(events, '\nbroken\n'));
    const script = fileURLToPath(new URL('../usage.mjs', import.meta.url));
    const r = spawnSync(process.execPath, [script, 'abc', '--sessions-dir', dir, '--json'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.skippedLines, 1);
    assert.equal(out.totals.calls, 3);
    const missing = spawnSync(process.execPath, [script, 'nope', '--sessions-dir', dir], { encoding: 'utf8' });
    assert.equal(missing.status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
