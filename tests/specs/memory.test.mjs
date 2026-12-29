/**
 * Pages are loaded again in the middle of an application: after "Continue", when a site refuses the form, when a
 * country is chosen. What the applicant changed, emptied or deleted before stays theirs, in this application only.
 *
 *   node --test specs/memory.test.mjs
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
for (const file of ['address', 'memory']) createRequire(import.meta.url)(path.join(EXT, 'shared', `${file}.js`));
const M = globalThis.HasanifyMemory;

const APPLY = 'https://careers.acme.com/jobs/1042/apply', MINUTE = 60000;
/** Everything a page can leave behind, as the worker keeps it. */
function leave(page, { at = Date.now() - 5 * MINUTE, more = () => {} } = {}) {
  let notes;
  M.start({ page, save: (key, n) => { assert.equal(key, page); notes = structuredClone(n); } });
  M.filled('salary', '110,000', {});
  M.filled('city', 'Austin', {});
  M.filled('country', 'United States', { before: 'Afghanistan' });
  M.filled('letter', 'Dear Acme, …', { review: 'AI suggestion — please check' });
  M.changed('source', 'Indeed');
  M.changed('notice', 'x'); M.changed('notice', '');
  M.held('gender');
  more();
  M.flush();
  return { [page]: { notes, at } };
}
const ask = (rows) => M.about(Object.entries(rows)).map((v) => v.is);

test('the same page again', () => {
  const kept = leave(APPLY);
  M.start({ page: APPLY, kept });
  assert.deepEqual(ask({ salary: '110000', city: 'Dallas', country: 'Afghanistan', source: 'Indeed', notice: '', gender: '', letter: '', phone: '555' }), ['ours', 'returned', '', 'changed', 'emptied', 'held', '', '']);
  assert.deepEqual(ask({ source: '', notice: '2 weeks', country: 'Canada' }), ['changed', 'emptied', 'returned'], 'lost, or filled in by the site');
  assert.equal(M.about([['letter', 'Dear Acme, …']])[0].review, 'AI suggestion — please check');
});
test('no answer can be read in what is kept', () => {
  const said = JSON.stringify(leave(APPLY, { more: () => M.changed('phone', '512 555 0143') }));
  for (const word of ['110', 'Austin', 'United', 'Afghanistan', 'Indeed', 'Dear', '0143']) assert.ok(!said.includes(word), word);
});
test('another step of the same application', () => {
  M.start({ page: 'https://careers.acme.com/jobs/1042/questions', kept: leave(APPLY) });
  assert.deepEqual(ask({ source: '', notice: '' }), ['changed', 'emptied']);
  assert.deepEqual(ask({ country: 'Albania', salary: '' }), ['', ''], 'the same words, another box: it came with a value of its own');
});
test('the form comes back under another address', () => {
  M.start({ page: 'https://careers.acme.com/jobs/1042/apply/check', kept: leave(APPLY) });
  assert.deepEqual(ask({ salary: '110,000', country: 'United States', city: 'Dallas', source: 'Indeed' }), ['ours', 'ours', 'returned', 'changed']);
});
test('another job, or another site', () => {
  const kept = leave(APPLY, { at: Date.now() - 1000 });
  for (const page of ['https://careers.acme.com/jobs/1043/apply', 'https://careers.other.com/apply']) { M.start({ page, kept }); assert.deepEqual(ask({ source: '', salary: '110000' }), ['', ''], page); }
});
test('the addresses don’t say whether it is the same job', () => {
  const page = 'https://careers.acme.com/application/contact', is = (at, referrer) => { M.start({ page, kept: leave(APPLY, { at }), referrer }); return ask({ source: '' })[0]; };
  assert.equal(is(Date.now() - 40 * MINUTE), '');
  assert.equal(is(Date.now() - 40 * MINUTE, `${APPLY}?step=1#top`), 'changed', 'it led here');
  assert.equal(is(Date.now() - MINUTE), 'changed', 'a moment ago');
});
test('the next step without a page load, and back', () => {
  const saved = [], step2 = 'https://careers.acme.com/jobs/1042/work';
  M.start({ page: APPLY, save: (page) => saved.push(page) });
  M.changed('source', 'Indeed');
  M.turnTo(step2);
  assert.deepEqual(saved, [APPLY], 'kept under the page it was changed on');
  M.changed('title', 'Analyst');
  M.turnTo(APPLY);
  assert.deepEqual(ask({ source: 'Indeed', title: '' }), ['changed', 'changed']);
  M.turnTo('https://careers.acme.com/jobs/1043/apply');
  assert.deepEqual(ask({ source: '', title: '' }), ['', '']);
});
test('lists: deleted entries count for the application, sent files for the page', () => {
  const kept = leave(APPLY, { more: () => { M.add('closed', 'experience'); M.add('sent', 'file|resume|0'); } }), next = 'https://careers.acme.com/jobs/1042/work';
  M.start({ page: APPLY, kept });
  assert.deepEqual([M.has('closed', 'experience'), M.has('sent', 'file|resume|0')], [true, true]);
  M.start({ page: next, kept });
  assert.deepEqual([M.has('closed', 'experience'), M.has('sent', 'file|resume|0')], [true, false]);
  M.start({ page: APPLY, kept });
  M.remove('sent', 'file|resume|0');
  assert.deepEqual(M.all('sent'), []);
});
test('nothing is left when the application has arrived, or the box is used for the next job', () => {
  M.start({ page: APPLY, kept: leave(APPLY) });
  M.forget('source');
  assert.deepEqual(ask({ source: 'Indeed', salary: '110000' }), ['', 'ours']);
  M.clear();
  assert.deepEqual(ask({ salary: '110000' }), ['']);
});
test('questions that move, or are called something else', () => {
  M.start({ page: APPLY });
  M.changed('phone|0', '1'); M.changed('phone|1', '');
  M.rename([['phone|0', 'phone|1'], ['phone|1', 'phone|2'], ['email|0', 'e-mail|0']]);
  assert.deepEqual(ask({ 'phone|0': '1', 'phone|1': '1', 'phone|2': '', 'e-mail|0': '' }), ['', 'changed', 'emptied', '']);
});
test('the copy that takes over after an update of the extension knows as much', () => {
  leave(APPLY);
  const handed = JSON.parse(JSON.stringify(M.notes()));
  assert.ok(M.isNotes(handed));
  M.start({ page: APPLY });
  assert.deepEqual(ask({ source: 'Indeed', notice: '' }), ['', '']);
  M.start({ page: APPLY, kept: handed });
  assert.deepEqual(ask({ salary: '110000', source: 'Indeed', notice: '', gender: '' }), ['ours', 'changed', 'emptied', 'held']);
});
test('a page can say anything in its place: only notes are taken', () => {
  for (const x of [null, 'x', 7, [], { a: 1 }, { [APPLY]: null }, { [APPLY]: { at: 1 } }, { [APPLY]: { at: 'x', notes: {} } }, { [APPLY]: { at: 1, notes: { answers: 'x', closed: [], added: [], sent: [] } } }, { [APPLY]: { at: 1, notes: { answers: {}, closed: 'x', added: [], sent: [] } } }]) assert.equal(M.isNotes(x), false, JSON.stringify(x));
  assert.equal(M.isNotes({}), true);
});
test('many changes are sent together', async () => {
  let times = 0;
  M.start({ page: APPLY, save: () => times++ });
  for (let i = 0; i < 40; i++) M.filled(`q${i}`, 'x', {});
  assert.equal(times, 0);
  await new Promise((r) => setTimeout(r, 400));
  assert.equal(times, 1);
  M.flush();
  assert.equal(times, 1, 'nothing new');
});
