import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { formatReport, parseEvents, summarize, tableRow } from './lib/usage.mjs';

const USAGE = 'usage: usage.mjs <session-id-or-events.jsonl-path> [--sessions-dir <dir>] [--since <ISO>] [--until <ISO>] [--json]';
const args = process.argv.slice(2);
const flagsWithValue = ['--sessions-dir', '--since', '--until'];
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const positional = args.filter((a, i) => !a.startsWith('--') && !flagsWithValue.includes(args[i - 1]));
const target = positional[0];
if (!target || flagsWithValue.some((f) => args.includes(f) && (opt(f) === undefined || opt(f).startsWith('--')))) {
  console.error(USAGE);
  process.exit(2);
}

const sessionsDir = resolve(opt('--sessions-dir') ?? join(homedir(), '.copilot', 'session-state'));
const file = /\.jsonl$/i.test(target) || (existsSync(target) && !existsSync(join(sessionsDir, target)))
  ? resolve(target)
  : join(sessionsDir, target, 'events.jsonl');
if (!existsSync(file)) { console.error(`FAIL: events log not found: ${file}`); process.exit(1); }

const { events, skipped } = parseEvents(readFileSync(file, 'utf8'));
let summary;
try {
  summary = summarize(events, { since: opt('--since'), until: opt('--until') });
} catch (e) {
  console.error(`FAIL: ${e.message}`);
  process.exit(2);
}

if (args.includes('--json')) {
  console.log(JSON.stringify({ source: file, skippedLines: skipped, ...summary, tableRow: tableRow(summary) }, null, 2));
} else {
  console.log(formatReport(summary, { skippedLines: skipped, source: file }));
}
