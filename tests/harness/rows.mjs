/**
 * One test per row of a question table: [question, control, expected, more].
 *
 *   expected   the text typed or the option chosen · an array when several are fine · a RegExp
 *              · BLANK (null) when any automatic entry would be a mistake · { leave: reason or reasons }
 *   more       what else the page says about the box ({ section, sectionIndex, attrs, … }), and
 *                job      the job on the page: { country, place, title }
 *                before   the answer to the question above
 *                review   true: the applicant must be told to check it · false: nothing to check
 */
import assert from 'node:assert/strict';
import { ask } from './ask.mjs';

export const NOW = new Date(2026, 11, 29);
const textOf = (o) => (typeof o === 'string' ? o : o.text);
const same = (v) => v;

export function checkRow([question, control, expected, more = {}], { profile, job: usual, now = NOW, expand = same } = {}) {
  const { job = usual, before, review, company, ...field } = more;
  const got = ask(question, control, { now, field, before, ...(profile && { profile }), ...(job && { job }), ...(company && { company }) });
  const how = `${got.status}${got.key ? `, ${got.key}` : ''}${got.review ? `, note "${got.review}"` : ''}`;
  if (expected === null) assert.equal(got.text, '', `must stay blank, got "${got.text}" (${how})`);
  else if (expected?.leave) assert.ok(got.text === '' && [expected.leave].flat().includes(got.reason), `must be left as ${[expected.leave].flat().join(' or ')}, got "${got.text}" (${how}, reason "${got.reason}")`);
  else if (expected instanceof RegExp) assert.match(got.text, expected, how);
  else {
    const accepted = [expected].flat().map(expand);
    assert.ok(accepted.includes(got.text), `expected ${accepted.map((a) => JSON.stringify(a)).join(' or ')}, got ${JSON.stringify(got.text)} (${how})`);
  }
  if (review !== undefined && got.text) assert.equal(!!got.review, review, review ? `nothing tells the applicant to check "${got.text}"` : `needless note: "${got.review}"`);
  return got;
}

export async function runRows(t, rows, options = {}) {
  for (const row of rows) {
    const [question, control, , more] = row;
    const list = Array.isArray(control) ? ` {${control.slice(0, 3).map(textOf).join(' / ').slice(0, 60)}…}` : '';
    const where = more?.section ? ` (${more.section}${more.sectionIndex ? ` ${more.sectionIndex + 1}` : ''})` : more?.job?.country ? ` (job in ${more.job.country})` : '';
    await t.test(`${question.slice(0, 110)}${list}${where}`, () => { checkRow(row, options); });
  }
}
