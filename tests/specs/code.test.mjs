/**
 * Mistakes a test page only finds by luck: names that don't exist, values nobody
 * uses, conditions that can never be true. Every script of the extension is read,
 * together with the ones it shares a page with.
 *
 *   node --test specs/code.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ESLint } from 'eslint';
import globals from 'globals';
import { REPO } from '../harness/browser.mjs';
import { filesIn } from '../harness/files.mjs';

const rules = {
  'no-undef': 'error', 'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none', ignoreRestSiblings: true }],
  'no-dupe-keys': 'error', 'no-dupe-args': 'error', 'no-dupe-else-if': 'error', 'no-duplicate-case': 'error', 'no-redeclare': 'error', 'no-const-assign': 'error',
  'no-constant-condition': ['error', { checkLoops: false }], 'no-constant-binary-expression': 'error', 'no-unreachable': 'error', 'no-self-compare': 'error', 'no-self-assign': 'error',
  'no-unsafe-negation': 'error', 'no-unsafe-optional-chaining': 'error', 'no-unsafe-finally': 'error', 'no-sparse-arrays': 'error', 'use-isnan': 'error', 'valid-typeof': 'error',
  'no-empty-character-class': 'error', 'no-control-regex': 'error', 'no-invalid-regexp': 'error', 'no-useless-backreference': 'error', 'no-async-promise-executor': 'error',
  'no-cond-assign': ['error', 'except-parens'], 'no-loss-of-precision': 'error', 'no-global-assign': 'error', 'no-func-assign': 'error', 'getter-return': 'error', 'no-setter-return': 'error',
  'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error', 'no-debugger': 'error', 'no-unexpected-multiline': 'error', 'no-ex-assign': 'error', 'array-callback-return': 'error',
};
const lint = (names) => new ESLint({
  cwd: REPO, overrideConfigFile: true,
  overrideConfig: [{ files: ['**/*.js'], languageOptions: { ecmaVersion: 2025, sourceType: 'script', globals: { ...names, chrome: 'readonly' } }, rules }],
});
const page = lint(globals.browser), worker = lint(globals.serviceworker);

const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const scriptsOf = (html) => [...read(html).matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => path.posix.join(path.posix.dirname(html), m[1]));
const manifest = JSON.parse(read('manifest.json')), background = manifest.background.service_worker;
/** What runs together, in the order the browser loads it. Classic scripts of one page see each other's names. */
const programs = {
  [background]: [worker, [...(/importScripts\(([^)]*)\)/.exec(read(background))?.[1].match(/[\w./-]+\.js/g) ?? []), background]],
  ...Object.fromEntries(manifest.content_scripts.map((s) => [s.all_frames ? 'every frame of a page' : 'the job page', [page, s.js]])),
  ...Object.fromEntries(['options/options.html', 'popup/popup.html', 'sidepanel/sidepanel.html'].map((html) => [html, [page, scriptsOf(html)]])),
};

for (const [name, [eslint, files]] of Object.entries(programs)) test(`${name} (${files.length} scripts)`, async () => {
  const starts = [];
  let text = '';
  for (const f of files) { starts.push(text.split('\n').length); text += `${read(f)}\n`; }
  const [{ messages }] = await eslint.lintText(text, { filePath: 'program.js' });
  const where = (line) => { const i = starts.findLastIndex((s) => s <= line); return `${files[i]}:${line - starts[i] + 1}`; };
  assert.deepEqual(messages.map((m) => `${where(m.line)} ${m.message} (${m.ruleId})`), []);
});

test('every script belongs to a page', () => {
  const all = filesIn(REPO, '.js', ['tests']);
  const used = new Set(Object.values(programs).flatMap(([, files]) => files));
  assert.deepEqual(all.filter((f) => !used.has(f)), []);
});
