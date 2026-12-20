import { closeSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { generate } from './generate.mjs';
import { lintHarness } from './lint.mjs';
import { readSpec } from './spec.mjs';
import { compare, verify } from './verify.mjs';

const usage = `Usage:
  node src/cli.mjs generate <spec.json> [--out <directory>]
  node src/cli.mjs lint <project-directory> [--strict]
  node src/cli.mjs verify <spec.json> --target <directory> --trusted --report <new-report.json>
  node src/cli.mjs compare <baseline.json> <candidate.json>

Lint reads files only. It checks structure and draft state, not whether a harness works.
Verify executes commands from the spec with your permissions, without a sandbox.
Review the spec and use --trusted only if you trust every command.`;

function options(args, allowed) {
  const result = {};
  while (args.length) {
    const key = args.shift();
    if (!allowed.includes(key) || key in result) throw new Error(`unknown or repeated option: ${key}`);
    if (key === '--trusted' || key === '--strict') result[key] = true;
    else {
      const value = args.shift();
      if (!value || value.startsWith('--')) throw new Error(`missing value for ${key}`);
      result[key] = value;
    }
  }
  return result;
}

function main(args) {
  const command = args.shift();
  if (!command || command === '--help') { console.log(usage); return; }
  if (command === 'generate') {
    const file = args.shift();
    if (!file || file.startsWith('--')) throw new Error('spec path required');
    const opts = options(args, ['--out']);
    console.log(`Generated: ${generate(readSpec(file), path.resolve(opts['--out'] ?? 'projects'))}`);
  } else if (command === 'verify') {
    const file = args.shift();
    if (!file || file.startsWith('--')) throw new Error('spec path required');
    const opts = options(args, ['--target', '--trusted', '--report']);
    if (!opts['--trusted'] || !opts['--target'] || !opts['--report']) throw new Error('verify requires --target, --trusted and --report');
    const spec = readSpec(file);
    const fd = openSync(opts['--report'], 'wx');
    let report;
    try {
      report = verify(spec, path.resolve(opts['--target']));
      writeFileSync(fd, `${JSON.stringify(report, null, 2)}\n`);
    } catch (error) {
      closeSync(fd);
      unlinkSync(opts['--report']);
      throw error;
    }
    closeSync(fd);
    console.log(JSON.stringify(report, null, 2));
    if (report.status !== 'pass') process.exitCode = 1;
  } else if (command === 'lint') {
    const directory = args.shift();
    if (!directory || directory.startsWith('--')) throw new Error('project directory required');
    const opts = options(args, ['--strict']);
    const { errors, warnings, summary } = lintHarness(path.resolve(directory));
    for (const item of errors) console.log(`error   ${item.file}: ${item.message}`);
    for (const item of warnings) console.log(`warning ${item.file}: ${item.message}`);
    console.log(`lint: ${errors.length} error(s), ${warnings.length} warning(s); ${summary.markdownFiles} Markdown file(s), ${summary.skills} skill(s), ${summary.agents} agent(s), ${summary.localLinks} local link(s); skill descriptions total ${summary.skillDescriptionChars} characters`);
    if (errors.length || (opts['--strict'] && warnings.length)) process.exitCode = 1;
  } else if (command === 'compare') {
    if (args.length !== 2) throw new Error('compare requires two report paths');
    const comparison = compare(...args.map((file) => JSON.parse(readFileSync(file, 'utf8'))));
    console.log(JSON.stringify(comparison, null, 2));
    if (comparison.verdict === 'regressed') process.exitCode = 1;
  } else throw new Error(`unknown command: ${command}`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
