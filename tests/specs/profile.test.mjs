/**
 * The profile as a whole: two places change it at the same time, how complete
 * it is, and which years somebody can mean.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
createRequire(import.meta.url)(path.join(EXT, 'shared', 'profile-schema.js'));
const { mergeChanges, computeCompleteness, fullYear, mergeWithDefaults, DEFAULT_PROFILE } = globalThis.HasanifySchema;

// ── Two places change a list ────────────────────────────────────────────────
//
// A job is written as "title@place": the title says which one it is, the place is what somebody changes.
const job = (said) => { const [title, location = ''] = said.split('@'); return { title, company: title && `${title} Inc`, location, startDate: '', endDate: '', current: false, description: '' }; };
const jobs = (said) => said.split(' ').filter((s) => s !== '.').map((s) => job(s === '_' ? '' : s));
const told = (list) => list.map((e) => (e.title || '_') + (e.location ? `@${e.location}` : '')).join(' ') || '.';
for (const [what, base, mine, now, want] of [
  ['nothing here, a change there', 'A B', 'A B', 'A@x B', 'A@x B'],
  ['a change here, nothing there', 'A B', 'A@x B', 'A B', 'A@x B'],
  ['another entry changed in each', 'A B', 'A@x B', 'A B@y', 'A@x B@y'],
  ['the same entry changed in both: the last one says', 'A B', 'A@x B', 'A@y B', 'A@x B'],
  ['a new one on top here, a change there', 'A B', '_ A B', 'A@x B', '_ A@x B'],
  ['a change here, a new one on top there', 'A B', 'A@x B', '_ A B', '_ A@x B'],
  ['a new one in each', 'A B', 'C A B', 'A B D', 'C A B D'],
  ['the same new one in both', 'A', 'C A', 'C A', 'C A'],
  ['one removed here, the other changed there', 'A B', 'B', 'A B@y', 'B@y'],
  ['one changed here, the other removed there', 'A B', 'A@x B', 'A', 'A@x'],
  ['one removed in each', 'A B C', 'B C', 'A B', 'B'],
  ['removed here, changed there: what was written stays', 'A B', 'B', 'A@x B', 'A@x B'],
  ['changed here, removed there: what was written stays', 'A B', 'A@x B', 'B', 'A@x B'],
  ['moved here, changed there', 'A B', 'B A', 'A@x B', 'B A@x'],
  ['changed here, moved there', 'A B', 'A@x B', 'B A', 'B A@x'],
  ['moved and changed here, a new one there: it stays behind the one it stood behind', 'A B', 'B@y A', 'A B C', 'B@y C A'],
  ['all removed here, one added there', 'A B', '.', 'A B C', 'C'],
  ['the empty card is written in here, a change there', '_ A', 'C A', '_ A@x', 'C A@x'],
  ['two that look the same, one of them removed', 'A A', 'A', 'A A', 'A'],
]) test(`a list of jobs, ${what}`, () => assert.equal(told(mergeChanges({ experience: jobs(base) }, { experience: jobs(mine) }, { experience: jobs(now) }).experience), want));

test('the same job is changed in two places, each another part of it', () => {
  const was = job('A'), merged = mergeChanges({ experience: [was] }, { experience: [{ ...was, location: 'Austin' }, job('B')] }, { experience: [{ ...was, startDate: '2020-01' }] });
  assert.deepEqual(merged.experience.map((e) => [e.title, e.location, e.startDate]), [['A', 'Austin', '2020-01'], ['B', '', '']]);
});

// ── How complete ────────────────────────────────────────────────────────────
test('a card that was added and left empty makes no profile more complete', () => {
  const profile = mergeWithDefaults(DEFAULT_PROFILE, {}), before = computeCompleteness(profile);
  assert.deepEqual(computeCompleteness({ ...profile, experience: [job('')], education: [{ school: '', degree: '', gpa: '' }] }), before);
  assert.ok(computeCompleteness({ ...profile, experience: [job('A')] }).percent > before.percent);
});

// ── Years ───────────────────────────────────────────────────────────────────
test('a year is completed when it is plain what is meant, and refused when nobody can mean it', () => {
  for (const [typed, want] of [[21, 2021], [87, 1987], [0, 2000], [30, 2030], [60, 1960], [2019, 2019], [1940, 1940], [2060, 2060], [201, null], [1820, null], [20199, null], [2090, null]]) assert.equal(fullYear(typed), want, String(typed));
});
