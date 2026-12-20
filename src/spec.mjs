import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const evidencePattern = /^[A-Za-z0-9._-]*[A-Za-z0-9_-](?:\/[A-Za-z0-9._-]*[A-Za-z0-9_-])*$/;
const categories = ['core', 'business', 'ui'];

function requireText(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field}: non-empty string required`);
}

function requireList(value, field) {
  if (!Array.isArray(value) || !value.length) throw new Error(`${field}: non-empty array required`);
  value.forEach((item, index) => requireText(item, `${field}[${index}]`));
}

function validateEvidence(evidence, field, seen) {
  if (!Array.isArray(evidence) || !evidence.length || evidence.length > 20) throw new Error(`${field}: 1 to 20 paths required`);
  for (const [index, item] of evidence.entries()) {
    const where = `${field}[${index}]`;
    if (typeof item !== 'string' || item.length > 200 || !evidencePattern.test(item)) {
      throw new Error(`${where}: relative path inside the target directory required (letters, digits, '.', '_', '-' and '/'; no segment may end with '.')`);
    }
    if (seen.has(item.toLowerCase())) throw new Error(`${where}: duplicate evidence path`);
    seen.add(item.toLowerCase());
  }
}

export function validateSpec(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new Error('spec: object required');
  if (spec.version !== 1) throw new Error('version: expected 1');
  if (typeof spec.slug !== 'string' || !slugPattern.test(spec.slug) || spec.slug.length > 64) {
    throw new Error('slug: use 1-64 lowercase letters, numbers and single hyphens');
  }
  for (const field of ['name', 'purpose', 'stack']) requireText(spec[field], field);
  for (const field of ['outcomes', 'businessRules', 'constraints']) requireList(spec[field], field);
  if (!spec.ui || typeof spec.ui !== 'object' || Array.isArray(spec.ui) || typeof spec.ui.enabled !== 'boolean') {
    throw new Error('ui.enabled: boolean required');
  }
  if (spec.ui.enabled) {
    requireText(spec.ui.direction, 'ui.direction');
    requireList(spec.ui.journeys, 'ui.journeys');
  }
  if (!Array.isArray(spec.checks)) throw new Error('checks: array required');
  const ids = new Set();
  const evidencePaths = new Set();
  for (const [index, check] of spec.checks.entries()) {
    const field = `checks[${index}]`;
    if (!check || typeof check !== 'object' || Array.isArray(check)) throw new Error(`${field}: object required`);
    if (typeof check.id !== 'string' || !slugPattern.test(check.id)) throw new Error(`${field}.id: invalid id`);
    if (ids.has(check.id)) throw new Error(`${field}.id: duplicate id`);
    ids.add(check.id);
    if (!categories.includes(check.category) || (!spec.ui.enabled && check.category === 'ui')) {
      throw new Error(`${field}.category: invalid category`);
    }
    requireText(check.description, `${field}.description`);
    if (!Array.isArray(check.argv) || !check.argv.length || check.argv.some((s) => typeof s !== 'string' || !s.length)) {
      throw new Error(`${field}.argv: non-empty array of non-empty strings required`);
    }
    if (!Number.isInteger(check.timeoutMs) || check.timeoutMs < 100 || check.timeoutMs > 600000) {
      throw new Error(`${field}.timeoutMs: integer from 100 to 600000 required`);
    }
    if (check.evidence !== undefined) validateEvidence(check.evidence, `${field}.evidence`, evidencePaths);
  }
  return spec;
}

export function readSpec(file) {
  return validateSpec(JSON.parse(readFileSync(file, 'utf8')));
}

export function hash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

export function requiredCategories(spec) {
  return spec.ui.enabled ? categories : categories.slice(0, 2);
}
