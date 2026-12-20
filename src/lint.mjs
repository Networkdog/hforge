import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { filesFor } from './generate.mjs';
import { validateSpec } from './spec.mjs';

const skillRoots = ['.github/skills', '.claude/skills', '.agents/skills'];
const agentRoot = '.github/agents';
const verifySkillPath = '.github/skills/verify-project/SKILL.md';
const skipDirectories = new Set(['node_modules', '.git']);
const maxMarkdownFiles = 1000;
const maxFileBytes = 2 * 1024 * 1024;
const maxDescription = 1024;
const maxAgentPrompt = 30000;
const namePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
const posix = (root, file) => path.relative(root, file).split(path.sep).join('/');

function inside(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

// Reads only top-level scalar fields; nested maps and lists are skipped.
function frontmatter(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (lines[0]?.trim() !== '---') return null;
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end < 0) return null;
  const fields = {};
  let key = null;
  for (const line of lines.slice(1, end)) {
    const top = /^([A-Za-z0-9_-]+):(?:[ \t]+(.*))?$/.exec(line);
    if (top) {
      key = top[1];
      fields[key] = { raw: (top[2] ?? '').trim(), more: [] };
    } else if (key && (/^\s/.test(line) || !line.trim())) fields[key].more.push(line.trim());
    else key = null;
  }
  return { fields, body: lines.slice(end + 1).join('\n') };
}

function scalar(fields, key) {
  const entry = fields[key];
  if (!entry) return null;
  if (/^[>|][+-]?\d?$/.test(entry.raw)) {
    return { text: entry.more.filter(Boolean).join(entry.raw[0] === '>' ? ' ' : '\n'), unsafePlain: false };
  }
  const joined = [entry.raw, ...entry.more].filter(Boolean).join(' ');
  if (joined.length >= 2 && /^(["']).*\1$/.test(joined)) return { text: joined.slice(1, -1), unsafePlain: false };
  // YAML 1.2 forbids ": " and " #" inside plain scalars.
  return { text: joined.replace(/\s#.*$/, '').trim(), unsafePlain: /:(\s|$)|\s#/.test(joined) };
}

function withoutCode(text) {
  let fence = null;
  return text.split(/\r?\n/).map((line) => {
    const opening = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (opening && opening[1][0] === fence[0] && opening[1].length >= fence.length && /^ {0,3}[`~]+\s*$/.test(line)) fence = null;
      return '';
    }
    if (opening) {
      fence = opening[1];
      return '';
    }
    return line.replace(/`[^`\n]*`/g, '');
  }).join('\n');
}

function linkTargets(text) {
  const prose = withoutCode(text);
  const targets = [];
  const inline = /!?\[[^\]\n]*\]\(\s*(<[^>\n]*>|[^)\s]*)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)/g;
  const definition = /^ {0,3}\[[^\]\n]+\]:[ \t]*(<[^>\n]*>|\S+)/gm;
  for (const pattern of [inline, definition]) for (const match of prose.matchAll(pattern)) targets.push(match[1]);
  return targets;
}

function localPath(raw) {
  let target = raw.startsWith('<') ? raw.slice(1, -1) : raw;
  if (!target || target.startsWith('#') || target.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(target)) return null;
  target = target.split('#')[0].split('?')[0];
  if (!target) return null;
  try {
    target = decodeURIComponent(target);
  } catch {
    // Keep the undecoded path when the escape sequence is malformed.
  }
  return target;
}

function markdownFiles(root, warn) {
  const found = [];
  const pending = [root];
  while (pending.length) {
    const directory = pending.pop();
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort(byName)) {
      if (entry.isDirectory()) {
        if (!skipDirectories.has(entry.name)) pending.push(path.join(directory, entry.name));
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) found.push(path.join(directory, entry.name));
    }
  }
  found.sort();
  if (found.length > maxMarkdownFiles) {
    warn('.', `scan limited to the first ${maxMarkdownFiles} of ${found.length} Markdown files`);
    found.length = maxMarkdownFiles;
  }
  return found;
}

export function lintHarness(directory) {
  const root = path.resolve(directory);
  if (!statSync(root).isDirectory()) throw new Error('project must be a directory');
  const errors = [];
  const warnings = [];
  const error = (file, message) => errors.push({ file, message });
  const warn = (file, message) => warnings.push({ file, message });
  const summary = { markdownFiles: 0, skills: 0, agents: 0, localLinks: 0, skillDescriptionChars: 0 };
  const read = (relative) => {
    try {
      return readFileSync(path.join(root, ...relative.split('/')), 'utf8');
    } catch {
      return null;
    }
  };

  const specText = read('harness.json');
  let spec = null;
  if (specText === null) error('harness.json', 'missing');
  else {
    try {
      spec = validateSpec(JSON.parse(specText));
    } catch (cause) {
      error('harness.json', `invalid: ${cause.message}`);
    }
  }
  if (spec) {
    for (const relative of Object.keys(filesFor(spec))) {
      if (!existsSync(path.join(root, ...relative.split('/')))) error(relative, 'missing generated file');
    }
    const project = read('PROJECT.md');
    if (project !== null) {
      for (const { id } of spec.checks) if (!project.includes(id)) warn('PROJECT.md', `does not mention check ${id}`);
    }
  }

  for (const file of markdownFiles(root, warn)) {
    const relative = posix(root, file);
    let text;
    try {
      if (statSync(file).size > maxFileBytes) {
        warn(relative, 'skipped: larger than 2 MiB');
        continue;
      }
      text = readFileSync(file, 'utf8');
    } catch (cause) {
      warn(relative, `unreadable: ${cause.code ?? cause.message}`);
      continue;
    }
    summary.markdownFiles += 1;
    const unresolved = text.match(/TODO\(forge\)/g)?.length ?? 0;
    if (unresolved) warn(relative, `${unresolved} unresolved TODO marker(s); the file is still a draft`);
    for (const raw of linkTargets(text)) {
      const target = localPath(raw);
      if (target === null) continue;
      summary.localLinks += 1;
      const resolved = target.startsWith('/') ? path.join(root, target) : path.resolve(path.dirname(file), target);
      if (!existsSync(resolved)) error(relative, `broken link: ${raw}`);
      else if (!inside(root, resolved)) warn(relative, `link leaves the project directory: ${raw}`);
    }
  }

  for (const base of skillRoots) {
    const folder = path.join(root, ...base.split('/'));
    if (!existsSync(folder)) continue;
    for (const entry of readdirSync(folder, { withFileTypes: true }).filter((item) => item.isDirectory()).sort(byName)) {
      const relative = `${base}/${entry.name}/SKILL.md`;
      if (!readdirSync(path.join(folder, entry.name)).includes('SKILL.md')) {
        error(`${base}/${entry.name}`, 'skill directory has no SKILL.md (the file name is case-sensitive)');
        continue;
      }
      summary.skills += 1;
      const parsed = frontmatter(read(relative) ?? '');
      if (!parsed) {
        error(relative, 'missing YAML frontmatter delimited by ---');
        continue;
      }
      const name = scalar(parsed.fields, 'name');
      if (!name?.text) error(relative, 'frontmatter name is required');
      else if (name.text.length > 64 || !namePattern.test(name.text)) {
        error(relative, 'name must be 1-64 lowercase letters, digits and single hyphens, without a leading or trailing hyphen');
      } else if (name.text !== entry.name) error(relative, `name "${name.text}" must match the directory name "${entry.name}"`);
      const description = scalar(parsed.fields, 'description');
      if (!description?.text) error(relative, 'frontmatter description is required');
      else {
        summary.skillDescriptionChars += description.text.length;
        if (description.text.length > maxDescription) error(relative, `description has ${description.text.length} characters; the limit is ${maxDescription}`);
        if (description.unsafePlain) warn(relative, "unquoted description contains ': ' or ' #', which YAML parsers reject or cut off; quote it");
      }
    }
  }

  const agentFolder = path.join(root, ...agentRoot.split('/'));
  if (existsSync(agentFolder)) {
    for (const entry of readdirSync(agentFolder, { withFileTypes: true }).filter((item) => item.isFile() && item.name.endsWith('.md')).sort(byName)) {
      const relative = `${agentRoot}/${entry.name}`;
      summary.agents += 1;
      const parsed = frontmatter(read(relative) ?? '');
      if (!parsed) {
        error(relative, 'missing YAML frontmatter delimited by ---');
        continue;
      }
      const description = scalar(parsed.fields, 'description');
      if (!description?.text) error(relative, 'frontmatter description is required for a custom agent');
      else if (description.unsafePlain) warn(relative, "unquoted description contains ': ' or ' #', which YAML parsers reject or cut off; quote it");
      if (parsed.body.length > maxAgentPrompt) error(relative, `prompt has ${parsed.body.length} characters; the limit is ${maxAgentPrompt}`);
    }
  }

  const verifySkill = read(verifySkillPath);
  if (verifySkill !== null) {
    const status = /^Status:[ \t]*(.*)$/m.exec(verifySkill);
    if (!status) warn(verifySkillPath, 'no Status line; record whether the skill was ever run against the real application');
    else if (/^draft\b/i.test(status[1])) warn(verifySkillPath, 'Status is draft: the skill was never run against the real application');
  }

  return { errors, warnings, summary };
}
