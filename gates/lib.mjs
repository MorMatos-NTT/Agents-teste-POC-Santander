import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

// True when the module is run directly. `file://${argv[1]}` is wrong on Windows (C:\... vs file:///C:/...).
export const isMain = (metaUrl, argv1 = process.argv[1]) => Boolean(argv1) && metaUrl === pathToFileURL(argv1).href;

export function walk(dir, exts, ignore = ['node_modules', 'target', 'dist', '.git', '.angular']) {
  const out = [];
  let entries = [];
  try { entries = readdirSync(dir); } catch { return out; }
  for (const name of entries) {
    if (ignore.includes(name)) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p, exts, ignore));
    else if (exts.some((e) => name.endsWith(e))) out.push(p);
  }
  return out;
}

export const read = (p) => readFileSync(p, 'utf8');

// `./mvnw` is not valid in cmd.exe, so Windows needs the .cmd wrapper.
export const mavenWrapper = (platform = process.platform) => (platform === 'win32' ? 'mvnw.cmd' : './mvnw');

// Relative path with / separators, so messages and comparisons are the same on every OS.
export const relPosix = (from, to) => relative(from, to).split(sep).join('/');
