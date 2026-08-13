import path from 'node:path';

export function moduleDirectories(skillRoot, cwd = process.cwd()) {
  return [...new Set([
    path.join(skillRoot, 'node_modules'),
    process.env.SKILL_NODE_MODULES,
    process.env.CODEX_NODE_MODULES,
    path.join(cwd, 'node_modules'),
  ].filter(Boolean))];
}

export function loadPackage(name, { skillRoot, requireFn, cwd = process.cwd() }) {
  for (const base of moduleDirectories(skillRoot, cwd)) {
    try {
      return requireFn(path.join(base, name));
    } catch {}
  }
  try {
    return requireFn(name);
  } catch {
    throw new Error(`Cannot load ${name}. Run npm ci in the skill directory, or set SKILL_NODE_MODULES to a compatible node_modules directory.`);
  }
}
