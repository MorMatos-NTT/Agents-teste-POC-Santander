// Pure logic to aggregate token usage from a GitHub Copilot CLI events.jsonl log.
export const TOKEN_TYPES = ['input', 'output', 'cache_read', 'cache_write'];

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const emptyBucket = () => ({ calls: 0, input: 0, output: 0, cache_read: 0, cache_write: 0, otherTokens: 0, nanoAiu: 0, requestCost: 0, apiDurationMs: 0 });

export function parseTime(value) {
  if (typeof value !== 'string') return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

// Parses JSON Lines; malformed or non-object lines are skipped and counted.
export function parseEvents(text) {
  const events = [];
  let skipped = 0;
  for (const line of String(text).split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const o = JSON.parse(line);
      if (o && typeof o === 'object' && !Array.isArray(o)) events.push(o); else skipped++;
    } catch { skipped++; }
  }
  return { events, skipped };
}

function addUsage(bucket, usage) {
  bucket.calls++;
  bucket.requestCost += num(usage.cost);
  bucket.apiDurationMs += num(usage.duration);
  const details = usage.copilotUsage?.tokenDetails;
  if (Array.isArray(details) && details.length) {
    for (const d of details) {
      if (!d || typeof d !== 'object') continue;
      const count = num(d.tokenCount);
      if (TOKEN_TYPES.includes(d.tokenType)) bucket[d.tokenType] += count; else bucket.otherTokens += count;
      const batch = num(d.batchSize);
      if (batch > 0) bucket.nanoAiu += (count / batch) * num(d.costPerBatch);
    }
    return;
  }
  // No token details: flat totals report inputTokens including cache tokens.
  const cr = num(usage.cacheReadTokens);
  const cw = num(usage.cacheWriteTokens);
  bucket.cache_read += cr;
  bucket.cache_write += cw;
  bucket.input += Math.max(0, num(usage.inputTokens) - cr - cw);
  bucket.output += num(usage.outputTokens);
  bucket.nanoAiu += num(usage.copilotUsage?.totalNanoAiu);
}

export function summarize(events, { since, until } = {}) {
  const from = since == null ? null : parseTime(since);
  const to = until == null ? null : parseTime(until);
  if (since != null && from === null) throw new Error(`invalid --since timestamp: ${since}`);
  if (until != null && to === null) throw new Error(`invalid --until timestamp: ${until}`);
  const filtering = from !== null || to !== null;

  const perModel = {};
  let first = null;
  let last = null;
  let undated = 0;
  let usageRecords = 0;
  for (const e of events) {
    const t = parseTime(e.timestamp);
    if (filtering && t === null) { undated++; continue; }
    if (t !== null && ((from !== null && t < from) || (to !== null && t > to))) continue;
    if (t !== null) {
      if (first === null || t < first) first = t;
      if (last === null || t > last) last = t;
    }
    if (e.type !== 'session.usage_record') continue;
    const usage = e.data?.usage;
    if (!usage || typeof usage !== 'object') continue;
    usageRecords++;
    const model = typeof usage.model === 'string' && usage.model ? usage.model : 'unknown';
    addUsage((perModel[model] ??= emptyBucket()), usage);
  }

  const totals = emptyBucket();
  for (const b of Object.values(perModel)) for (const k of Object.keys(totals)) totals[k] += b[k];
  const durationMs = first !== null && last !== null ? last - first : 0;
  return {
    models: perModel,
    totals,
    usageRecords,
    window: { start: first === null ? null : new Date(first).toISOString(), end: last === null ? null : new Date(last).toISOString(), durationMs },
    undatedExcluded: undated,
  };
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const aiu = (nano) => (nano / 1e9).toFixed(4);
const minutes = (ms) => (ms / 60000).toFixed(1);

// "in" counts every prompt-side token (fresh input + cache read + cache write).
export const promptTokens = (b) => b.input + b.cache_read + b.cache_write;

export function tableRow(summary) {
  const names = Object.keys(summary.models).join(', ') || 'none';
  const t = summary.totals;
  return `| ${names} | ${t.calls} | ${fmt(promptTokens(t))} / ${fmt(t.output)} | ${minutes(summary.window.durationMs)} |`;
}

function bucketLines(b, indent) {
  return [
    `${indent}api calls: ${b.calls}`,
    `${indent}tokens: input ${fmt(b.input)} | output ${fmt(b.output)} | cache_read ${fmt(b.cache_read)} | cache_write ${fmt(b.cache_write)}${b.otherTokens ? ` | other ${fmt(b.otherTokens)}` : ''}`,
    `${indent}cost: ${fmt(b.nanoAiu)} nanoAIU (${aiu(b.nanoAiu)} AIU, as reported by tokenDetails) | request multiplier sum: ${b.requestCost}`,
    `${indent}api time: ${minutes(b.apiDurationMs)} min`,
  ];
}

export function formatReport(summary, { skippedLines = 0, source = '' } = {}) {
  const lines = [`Copilot session usage${source ? ` - ${source}` : ''}`, ''];
  for (const [model, b] of Object.entries(summary.models)) lines.push(`Model: ${model}`, ...bucketLines(b, '  '), '');
  lines.push('Totals', ...bucketLines(summary.totals, '  '), '');
  lines.push(`Window: ${summary.window.start ?? 'n/a'} -> ${summary.window.end ?? 'n/a'}`);
  lines.push(`Wall-clock duration: ${minutes(summary.window.durationMs)} min`);
  lines.push(`Skipped (malformed) lines: ${skippedLines}`);
  if (summary.undatedExcluded) lines.push(`Events without a valid timestamp excluded by time filter: ${summary.undatedExcluded}`);
  lines.push('', 'Metrics row (tokens in = input + cache_read + cache_write):', tableRow(summary));
  return lines.join('\n');
}
