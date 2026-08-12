import os from 'node:os';
import path from 'node:path';

const BOOLEAN_ARGS = new Set(['debug', 'public-safe', 'allow-binary']);
const PATH_MODES = new Set(['basename', 'relative', 'absolute']);

export function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) throw new Error(`Unexpected argument: ${key}`);
    const name = key.slice(2);
    if (BOOLEAN_ARGS.has(name)) {
      out[name] = true;
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for --${name}`);
    out[name] = value;
    i += 1;
  }
  return out;
}

export function pathMode(args) {
  const mode = args['path-mode'] ?? 'basename';
  if (!PATH_MODES.has(mode)) throw new Error(`Invalid --path-mode: ${mode}`);
  return mode;
}

export function displayPath(value, mode = 'basename', base = process.cwd()) {
  if (!value) return value;
  const absolute = path.resolve(value);
  if (mode === 'absolute') return absolute;
  if (mode === 'relative') {
    const relative = path.relative(base, absolute);
    if (relative && !relative.startsWith('..') && !path.isAbsolute(relative)) return relative;
  }
  return path.basename(absolute);
}

export function formatError(error, debug = false) {
  const raw = debug && error?.stack ? error.stack : (error?.message ?? String(error));
  if (debug) return String(raw);
  const home = os.homedir();
  return String(raw)
    .replaceAll(home, '[HOME]')
    .replace(/\/Users\/[A-Za-z0-9._-]+/g, '[HOME]')
    .replace(/\/home\/[A-Za-z0-9._-]+/g, '[HOME]')
    .replace(/[A-Za-z]:\\Users\\[A-Za-z0-9._-]+/g, '[HOME]')
    .replace(/\[HOME\](?:\/[A-Za-z0-9._~%+\-\u4e00-\u9fff ]+)+/g, '[private path]')
    .replace(/(['"])(?:\/[A-Za-z0-9._~%+\-\u4e00-\u9fff ]+)+\1/g, "'[private path]'")
    .replace(/(['"])[A-Za-z]:\\[^'"\n]+\1/g, "'[private path]'");
}
