import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { hash, requiredCategories, validateSpec } from './spec.mjs';

const maxHashBytes = 64 * 1024 * 1024;

function locate(root, relative) {
  const file = path.join(root, ...relative.split('/'));
  try {
    return { file, stat: lstatSync(file) };
  } catch (error) {
    return { file, stat: null, code: error.code };
  }
}

function insideRoot(root, file) {
  const relative = path.relative(root, file);
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function snapshot(root, relative) {
  const { stat } = locate(root, relative);
  return stat ? { mtimeMs: stat.mtimeMs, size: stat.size } : null;
}

// An artifact counts only if this run created or changed it, so a leftover file never satisfies a check.
function assess(root, relative, before) {
  const entry = { path: relative, status: 'missing', bytes: null, sha256: null };
  try {
    const { file, stat, code } = locate(root, relative);
    if (!stat) return code === 'ENOENT' || code === 'ENOTDIR' ? entry : { ...entry, status: 'unreadable' };
    if (!stat.isFile()) return { ...entry, status: 'not-file' };
    if (!insideRoot(root, realpathSync(file))) return { ...entry, status: 'outside-target' };
    entry.bytes = stat.size;
    if (stat.size === 0) return { ...entry, status: 'empty' };
    if (before && before.mtimeMs === stat.mtimeMs && before.size === stat.size) return { ...entry, status: 'stale' };
    if (stat.size <= maxHashBytes) entry.sha256 = createHash('sha256').update(readFileSync(file)).digest('hex');
    return { ...entry, status: 'fresh' };
  } catch {
    return { ...entry, status: 'unreadable' };
  }
}

export function verify(spec, target) {
  validateSpec(spec);
  if (!statSync(target).isDirectory()) throw new Error('target must be a directory');
  const root = realpathSync(target);
  const results = [];
  for (const check of spec.checks) {
    const [executable, ...args] = check.argv;
    const before = new Map((check.evidence ?? []).map((relative) => [relative, snapshot(root, relative)]));
    const started = Date.now();
    const result = spawnSync(executable === '$node' ? process.execPath : executable, args, {
      cwd: target, shell: false, timeout: check.timeoutMs, stdio: 'ignore', windowsHide: true,
    });
    const durationMs = Date.now() - started;
    const evidence = check.evidence?.map((relative) => assess(root, relative, before.get(relative)));
    let status = result.error ? 'error' : result.status === 0 ? 'pass' : 'fail';
    if (status === 'pass' && evidence?.some((item) => item.status !== 'fresh')) status = 'fail';
    results.push({
      id: check.id, category: check.category,
      status,
      exitCode: result.status,
      signal: result.signal,
      error: result.error ? `${result.error.code ?? 'ERROR'}: ${result.error.message}` : null,
      durationMs,
      ...(evidence && { evidence }),
    });
  }
  const missing = requiredCategories(spec).filter((category) => !spec.checks.some((check) => check.category === category));
  return {
    version: 1, project: spec.slug, specHash: hash(spec),
    environment: { platform: process.platform, arch: process.arch, node: process.version },
    createdAt: new Date().toISOString(), results, missing,
    status: !missing.length && results.every((result) => result.status === 'pass') ? 'pass' : 'incomplete-or-failed',
  };
}

export function writeReport(file, report) {
  writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
}

export function compare(base, candidate) {
  for (const report of [base, candidate]) {
    if (report?.version !== 1 || typeof report.specHash !== 'string' || !Array.isArray(report.results) ||
        !Array.isArray(report.missing) || !report.environment ||
        report.results.some((item) => !item || typeof item.id !== 'string' || !['pass', 'fail', 'error'].includes(item.status)) ||
        new Set(report.results.map((item) => item.id)).size !== report.results.length) {
      throw new Error('invalid report');
    }
  }
  if (base.specHash !== candidate.specHash || hash(base.environment) !== hash(candidate.environment)) {
    throw new Error('reports have different specs or environments');
  }
  const before = new Map(base.results.map((result) => [result.id, result.status]));
  if (base.missing.length || candidate.missing.length || before.size !== candidate.results.length ||
      candidate.results.some((result) => !before.has(result.id))) {
    throw new Error('reports have missing or different checks');
  }
  const regressions = candidate.results.filter((result) => before.get(result.id) === 'pass' && result.status !== 'pass').map((result) => result.id);
  const improvements = candidate.results.filter((result) => before.get(result.id) !== 'pass' && result.status === 'pass').map((result) => result.id);
  return { regressions, improvements, verdict: regressions.length ? 'regressed' : improvements.length ? 'improved' : 'unchanged' };
}
