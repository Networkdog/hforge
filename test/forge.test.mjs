import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { generate } from '../src/generate.mjs';
import { lintHarness } from '../src/lint.mjs';
import { validateSpec } from '../src/spec.mjs';
import { compare, verify, writeReport } from '../src/verify.mjs';

function fixture() {
  return {
    version: 1, slug: 'example-app', name: 'Example', purpose: 'Example purpose', stack: 'Node',
    outcomes: ['Complete journey'], businessRules: ['Only owners may edit'], constraints: ['No secrets'],
    ui: { enabled: true, direction: 'Calm', journeys: ['Edit an item'] }, checks: [],
  };
}

function check(id, category, code = 'process.exit(0)') {
  return { id, category, description: id, argv: ['$node', '-e', code], timeoutMs: 2000 };
}

function temp(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'hforge-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('rejects invalid project and check contracts', () => {
  const spec = fixture();
  assert.throws(() => validateSpec({ ...spec, slug: '../outside' }), /slug/);
  assert.throws(() => validateSpec({ ...spec, checks: [check('same', 'core'), check('same', 'ui')] }), /duplicate/);
  assert.throws(() => validateSpec({ ...spec, checks: [{ ...check('bad', 'core'), argv: [] }] }), /argv/);
  assert.throws(() => validateSpec({ ...spec, ui: { enabled: false }, checks: [check('ui', 'ui')] }), /category/);
});

test('generates isolated Copilot harness without overwriting existing project', (t) => {
  const dir = temp(t);
  const dest = generate(fixture(), dir);
  const instruction = readFileSync(path.join(dest, '.github', 'copilot-instructions.md'), 'utf8');
  const skill = readFileSync(path.join(dest, '.github', 'skills', 'verify-project', 'SKILL.md'), 'utf8');
  assert.match(instruction, /UI and design/);
  assert.match(skill, /name: verify-project/);
  assert.match(readFileSync(path.join(dest, 'DESIGN.md'), 'utf8'), /desktop and mobile/);
  assert.deepEqual(JSON.parse(readFileSync(path.join(dest, 'harness.json'), 'utf8')), fixture());
  assert.throws(() => generate(fixture(), dir), /EEXIST/);
});

test('missing categories, command failure and launch errors never pass', (t) => {
  const dir = temp(t);
  const spec = fixture();
  spec.checks = [check('core', 'core'), check('business', 'business', 'process.exit(3)')];
  const report = verify(spec, dir);
  assert.equal(report.status, 'incomplete-or-failed');
  assert.deepEqual(report.missing, ['ui']);
  assert.deepEqual(report.results.map((r) => r.status), ['pass', 'fail']);
  spec.checks.push({ ...check('ui', 'ui'), argv: ['hforge-nonexistent-executable'] });
  assert.equal(verify(spec, dir).results[2].status, 'error');
});

test('a timed-out check is recorded as an error', (t) => {
  const dir = temp(t);
  const spec = fixture();
  spec.checks = [{ ...check('core', 'core', 'setInterval(() => {}, 1000)'), timeoutMs: 300 }];
  const report = verify(spec, dir);
  assert.equal(report.status, 'incomplete-or-failed');
  assert.equal(report.results[0].status, 'error');
  assert.match(report.results[0].error, /ETIMEDOUT/);
});

test('runs each configured check and does not overwrite evidence', (t) => {
  const dir = temp(t);
  const spec = fixture();
  spec.checks = [check('core', 'core'), check('business', 'business'), check('ui', 'ui')];
  const report = verify(spec, dir);
  assert.equal(report.status, 'pass');
  const file = path.join(dir, 'report.json');
  writeReport(file, report);
  assert.throws(() => writeReport(file, report), /EEXIST/);
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), report);
});

test('comparison rejects changes of contract and identifies improvements and regressions', (t) => {
  const dir = temp(t);
  const spec = fixture();
  spec.checks = [check('core', 'core'), check('business', 'business'), check('ui', 'ui')];
  const passing = verify(spec, dir);
  const failing = structuredClone(passing);
  failing.results[1].status = 'fail';
  assert.equal(compare(failing, passing).verdict, 'improved');
  assert.equal(compare(passing, failing).verdict, 'regressed');
  assert.throws(() => compare(passing, { ...passing, specHash: 'changed' }), /different specs/);
  assert.throws(() => compare(passing, { ...passing, missing: ['ui'] }), /missing/);
});

test('CLI requires explicit trust and runs generated contract end-to-end', (t) => {
  const dir = temp(t);
  const spec = fixture();
  spec.checks = [check('core', 'core'), check('business', 'business'), check('ui', 'ui')];
  const source = path.join(dir, 'spec.json');
  writeFileSync(source, JSON.stringify(spec));
  const cli = path.resolve('src', 'cli.mjs');
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  assert.equal(run('generate', source, '--out', dir).status, 0);
  const generated = path.join(dir, spec.slug, 'harness.json');
  const report = path.join(dir, 'report.json');
  assert.equal(run('verify', generated, '--target', dir, '--report', report).status, 1);
  assert.equal(run('verify', generated, '--target', dir, '--trusted', '--report', report).status, 0);
  assert.equal(run('compare', report, report).status, 0);
});

test('CLI refuses an existing report before executing any check', (t) => {
  const dir = temp(t);
  const marker = path.join(dir, 'marker');
  const spec = fixture();
  spec.checks = [{ ...check('core', 'core'), argv: ['$node', '-e', `require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'executed')`] }];
  const source = path.join(dir, 'spec.json');
  const report = path.join(dir, 'report.json');
  writeFileSync(source, JSON.stringify(spec));
  writeFileSync(report, 'existing');
  const result = spawnSync(process.execPath, [path.resolve('src', 'cli.mjs'), 'verify', source, '--target', dir, '--trusted', '--report', report]);
  assert.equal(result.status, 1);
  assert.throws(() => readFileSync(marker), /ENOENT/);
  assert.equal(readFileSync(report, 'utf8'), 'existing');
});

test('rejects evidence declarations that could escape the target or collide', () => {
  const declare = (...evidence) => ({ ...fixture(), checks: [{ ...check('core', 'core'), evidence }] });
  for (const bad of ['../outside.png', 'a/../b.png', '/etc/passwd', 'C:/Windows/win.ini', 'a\\b.png', 'dir/', 'name.', './a.png', 'a b.png', '']) {
    assert.throws(() => validateSpec(declare(bad)), /evidence/, `accepted ${JSON.stringify(bad)}`);
  }
  assert.throws(() => validateSpec(declare('a.png', 'A.png')), /duplicate/);
  assert.throws(() => validateSpec({
    ...fixture(),
    checks: [{ ...check('one', 'core'), evidence: ['a.png'] }, { ...check('two', 'business'), evidence: ['a.png'] }],
  }), /duplicate/);
  assert.throws(() => validateSpec(declare(...Array.from({ length: 21 }, (_, index) => `f${index}.png`))), /1 to 20/);
  assert.doesNotThrow(() => validateSpec(declare('shots/home.png', '.audit/run-1.tsv')));
});

test('declared evidence must be fresh or a zero exit code still fails the check', (t) => {
  const dir = temp(t);
  const outside = temp(t);
  writeFileSync(path.join(dir, 'old.txt'), 'old');
  writeFileSync(path.join(dir, 'rewritten.txt'), 'a');
  let linked = true;
  try {
    symlinkSync(outside, path.join(dir, 'link'), 'junction');
  } catch {
    linked = false;
  }
  const write = (file, content) => `require('node:fs').writeFileSync(${JSON.stringify(file)}, ${JSON.stringify(content)})`;
  const spec = fixture();
  spec.checks = [
    { ...check('fresh', 'core', `${write('made.txt', 'proof')};${write('rewritten.txt', 'longer')}`), evidence: ['made.txt', 'rewritten.txt'] },
    { ...check('missing', 'business'), evidence: ['never-written.txt'] },
    { ...check('empty', 'ui', write('blank.txt', '')), evidence: ['blank.txt'] },
    { ...check('stale', 'core'), evidence: ['old.txt'] },
    { ...check('directory', 'core', "require('node:fs').mkdirSync('folder')"), evidence: ['folder'] },
    check('plain', 'core'),
  ];
  const expected = [['missing', 'missing'], ['empty', 'empty'], ['stale', 'stale'], ['directory', 'not-file']];
  if (linked) {
    spec.checks.push({ ...check('outside', 'core', write('link/escaped.txt', 'x')), evidence: ['link/escaped.txt'] });
    expected.push(['outside', 'outside-target']);
  }
  const report = verify(spec, dir);
  const byId = Object.fromEntries(report.results.map((result) => [result.id, result]));
  assert.equal(byId.fresh.status, 'pass');
  assert.deepEqual(byId.fresh.evidence.map((item) => item.status), ['fresh', 'fresh']);
  assert.equal(byId.fresh.evidence[0].bytes, 5);
  assert.equal(byId.fresh.evidence[0].sha256, createHash('sha256').update('proof').digest('hex'));
  for (const [id, state] of expected) {
    assert.equal(byId[id].exitCode, 0, id);
    assert.equal(byId[id].status, 'fail', id);
    assert.equal(byId[id].evidence[0].status, state, id);
  }
  assert.equal('evidence' in byId.plain, false);
  assert.equal(report.status, 'incomplete-or-failed');
});

test('generated harness encodes the verification protocol, feature map and verifier', (t) => {
  const dir = temp(t);
  const spec = fixture();
  spec.businessRules = ['Only owners may edit | or delete'];
  spec.checks = [{ ...check('core', 'core'), evidence: ['shots/home.png'] }];
  const dest = generate(spec, dir);
  const read = (...parts) => readFileSync(path.join(dest, ...parts), 'utf8');
  const skill = read('.github', 'skills', 'verify-project', 'SKILL.md');
  for (const heading of ['Launch', 'Doctor', 'Drive', 'Evidence', 'Cleanup', 'Verdict']) {
    assert.match(skill, new RegExp(`^## ${heading}$`, 'm'));
  }
  assert.match(skill, /^Status: draft/m);
  assert.match(read('verification', 'feature-map.md'), /\| Only owners may edit \\\| or delete \| TODO\(forge\)/);
  assert.match(read('verification', 'feature-map.md'), /^### Edit an item$/m);
  assert.match(read('.github', 'agents', 'verifier.agent.md'), /Never edit application code, tests, gates/);
  assert.match(read('.github', 'agents', 'forge-builder.agent.md'), /verifier agent/);
  assert.match(read('PROJECT.md'), /Evidence: shots\/home\.png/);
});

test('lint treats a new harness as a draft and accepts it once resolved', (t) => {
  const dir = temp(t);
  const cli = path.resolve('src', 'cli.mjs');
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  for (const spec of [fixture(), { ...fixture(), slug: 'plain-app', ui: { enabled: false } }]) {
    const dest = generate(spec, dir);
    const draft = lintHarness(dest);
    assert.deepEqual(draft.errors, [], spec.slug);
    assert.match(draft.warnings.map((item) => item.message).join('\n'), /Status is draft/);
    assert.equal(draft.warnings.filter((item) => /unresolved TODO/.test(item.message)).length, 2);
    assert.equal(run('lint', dest).status, 0);
    assert.equal(run('lint', dest, '--strict').status, 1);
    const skillFile = path.join(dest, '.github', 'skills', 'verify-project', 'SKILL.md');
    const mapFile = path.join(dest, 'verification', 'feature-map.md');
    for (const file of [skillFile, mapFile]) writeFileSync(file, readFileSync(file, 'utf8').replaceAll('TODO(forge)', 'Confirmed'));
    writeFileSync(skillFile, readFileSync(skillFile, 'utf8').replace(/^Status: draft.*$/m, 'Status: verified 2026-01-01 against abc123 — ran the real application'));
    assert.deepEqual(lintHarness(dest).warnings, []);
    assert.equal(run('lint', dest, '--strict').status, 0);
  }
});

test('lint reports structural damage as errors', (t) => {
  const dir = temp(t);
  const dest = generate(fixture(), dir);
  const cli = path.resolve('src', 'cli.mjs');
  const skillFile = path.join(dest, '.github', 'skills', 'verify-project', 'SKILL.md');
  writeFileSync(skillFile, readFileSync(skillFile, 'utf8').replace('name: verify-project', 'name: Verify_Project'));
  rmSync(path.join(dest, '.github', 'agents', 'verifier.agent.md'));
  writeFileSync(path.join(dest, '.github', 'agents', 'forge-builder.agent.md'), '---\nname: forge-builder\n---\nBody\n');
  writeFileSync(path.join(dest, '.github', 'agents', 'design-review.agent.md'), '---\nname: design-review\ndescription: Use when: it fails\n---\nBody\n');
  writeFileSync(path.join(dest, 'README.md'), '[gone](missing/file.md) [kept](DESIGN.md#top) `[code](ignored.md)`\n\n```\n[fenced](ignored-too.md)\n```\n');
  const result = lintHarness(dest);
  const errors = result.errors.map((item) => `${item.file}: ${item.message}`).join('\n');
  assert.match(errors, /verify-project\/SKILL\.md: name must be/);
  assert.match(errors, /verifier\.agent\.md: missing generated file/);
  assert.match(errors, /forge-builder\.agent\.md: frontmatter description is required/);
  assert.match(errors, /README\.md: broken link: missing\/file\.md/);
  assert.doesNotMatch(errors, /ignored|DESIGN/);
  assert.match(result.warnings.map((item) => `${item.file}: ${item.message}`).join('\n'), /design-review\.agent\.md: unquoted description/);
  assert.equal(spawnSync(process.execPath, [cli, 'lint', dest], { encoding: 'utf8' }).status, 1);
  writeFileSync(path.join(dest, 'harness.json'), '{ not json');
  assert.deepEqual(lintHarness(dest).errors[0].file, 'harness.json');
});
