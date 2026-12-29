/**
 * What an AI replies to the questions of a form, and what is made of it (shared/ai.js). Models don't always keep to
 * the format they are asked for: whatever is clear counts, whatever isn't is left to the applicant.
 *
 *   node --test specs/ai-replies.test.mjs
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import '../harness/ask.mjs'; // loads the question reader

const require = createRequire(import.meta.url);
const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
globalThis.HasanifyStore = { inTurn: (_, work) => work() }; // nothing here is stored
globalThis.HasanifyAiProvider = {}; // and nobody is asked
for (const file of ['address', 'recall', 'ai-rules', 'ai']) require(path.join(EXT, 'shared', `${file}.js`));
const { entriesIn, reading, factsOf, filled, earlier } = globalThis.HasanifyAi;

/** What goes into the form: a choice, a list of choices or a text. null: it doesn't know · 'nothing': nothing that could be used */
const read = (entry, q = {}) => { const r = reading(entry, { question: 'Which one?', help: '', placeholder: '', type: '', choices: [], several: false, longest: 0, ...q }); return r ? r.answer : 'nothing'; };
const table = (name, rows) => test(name, async (t) => { for (const [entry, q, want] of rows) await t.test(`${JSON.stringify(entry)} → ${JSON.stringify(want)}`, () => assert.deepEqual(read(entry, q), want)); });

const YEARS = { choices: ['< 5 years', '5+ years'] }, GRADES = { choices: ['A+', 'A', 'A-', 'B+', 'B', 'B-'] }, TEAM = { choices: ['10', '10+', '<10'] }, YN = { choices: ['Yes', 'No'] }, FIELDS = { choices: ['Retail', 'Analytics, data and research', 'Nursing', 'None of these'], several: true };

table('one of the choices: by its number, or in its words', [
  [{ choice: 2 }, YEARS, '5+ years'], [{ choice: '1' }, YEARS, '< 5 years'], [{ choice: [2] }, YEARS, '5+ years'], [{ answer: '5+ years' }, YEARS, '5+ years'], [{ answer: 'yes' }, YN, 'Yes'], [{ answer: ' No. ' }, YN, 'No'],
  [{ choice: 'Yes' }, YN, 'Yes'], [{ answer: true }, YN, 'Yes'], [{ answer: false }, YN, 'No'], [{ choice: 3 }, YN, 'nothing'], [{ choice: 0 }, YN, 'nothing'], [{ answer: 'Maybe' }, YN, 'nothing'], [{ choice: [1, 2] }, YN, 'nothing'],
]);
table('choices that differ only in a sign are not mixed up', [
  [{ answer: '< 5 years' }, YEARS, '< 5 years'], [{ answer: '5 years' }, YEARS, 'nothing'], [{ answer: 'A-' }, GRADES, 'A-'], [{ answer: 'b-' }, GRADES, 'B-'], [{ answer: 'A' }, GRADES, 'A'], [{ answer: '<10' }, TEAM, '<10'], [{ answer: '10+' }, TEAM, '10+'],
  [{ choice: 2 }, TEAM, '10+'], [{ answer: 2 }, { choices: ['1', '2', '3'] }, '2'], [{ choice: 2 }, { choices: ['0', '1', '2'] }, '1'], [{ answer: 'A+, A-' }, { ...GRADES, several: true }, ['A+', 'A-']],
]);
table('several of the choices', [
  [{ choice: [1, 2] }, FIELDS, ['Retail', 'Analytics, data and research']], [{ choice: 2 }, FIELDS, ['Analytics, data and research']], [{ answer: 'Retail, Analytics, data and research' }, FIELDS, ['Retail', 'Analytics, data and research']],
  [{ answer: ['Retail', 'Nursing'] }, FIELDS, ['Retail', 'Nursing']], [{ answer: 'Retail and Nursing' }, FIELDS, ['Retail', 'Nursing']], [{ answer: ['Retail', 'Banking'] }, FIELDS, 'nothing'], [{ choice: [1, 9] }, FIELDS, 'nothing'],
]);
table('it doesn’t know, whatever words it takes for that', [
  ...['N/A', 'n/a', 'null', 'None given', 'Unknown', 'Not specified in the profile', 'Not applicable.', 'Cannot determine from the profile', 'No information available', ''].map((answer) => [{ answer }, {}, null]),
  [{ answer: null }, {}, null], [{ choice: null }, YN, null], [{ choice: [] }, FIELDS, null], [{ answer: 'None of these' }, FIELDS, ['None of these']], [{ answer: 'N/A' }, { choices: ['Yes', 'No', 'N/A'] }, 'N/A'], [{ answer: 'Not applicable' }, YN, null],
]);
table('a box takes a text that fits', [
  [{ answer: 'Tableau' }, {}, 'Tableau'], [{ answer: ['SQL', 'Python'] }, {}, 'SQL, Python'], [{ answer: 7 }, {}, '7'], [{ answer: 'Notion' }, {}, 'Notion'], [{ answer: 'Unity' }, {}, 'Unity'],
  [{ answer: { value: 'Tableau' } }, {}, 'nothing'], [{ answer: 'A text that is too long' }, { longest: 10 }, 'nothing'], [{ confidence: 0.9 }, {}, 'nothing'], [undefined, {}, 'nothing'], [null, {}, 'nothing'],
  [{ answer: '102 months' }, { type: 'number', question: 'Months of experience' }, '102'], [{ answer: '8 years' }, { type: 'number', question: 'Months of experience' }, 'nothing'], [{ answer: '$1,200,000' }, { type: 'number' }, '1200000'], [{ answer: '3-5' }, { type: 'number' }, 'nothing'], [{ answer: 'many' }, { type: 'number' }, 'nothing'],
]);

test('every complete entry of a reply counts, whatever stands around it', async (t) => {
  const A = '{"id":0,"answer":"Tableau","confidence":0.9}', B = '{"id":"1","choice":2,"confidence":0.8}';
  const rows = {
    'as asked': [`{"answers":[${A},${B}]}`, true], 'a list of its own': [`[${A},${B}]`, true], 'in a block, with chatter': [`Here {you} go:\n\`\`\`json\n{"answers": [\n${A},\n${B}\n]}\n\`\`\`\nAnything else?`, true],
    'one line each': [`${A}\n${B}`, true], 'cut off after the second': [`{"answers":[${A},${B},{"id":2,"ans`, false], 'cut off in a text with brackets': [`{"answers":[${A},${B},{"id":2,"answer":"a } b { c`, false],
  };
  for (const [name, [text, whole]] of Object.entries(rows)) await t.test(name, () => { const res = entriesIn(text); assert.deepEqual([[...res.found.keys()], res.found.get('0')?.answer, res.found.get('1')?.choice, res.whole], [['0', '1'], 'Tableau', 2, whole]); });
  await t.test('brackets and quotes inside an answer', () => assert.equal(entriesIn('{"answers":[{"id":0,"answer":"a \\"quoted\\" } thing {"}]}').found.get('0').answer, 'a "quoted" } thing {'));
  await t.test('nothing of it', () => { for (const text of ['', 'Sorry, I can’t help with that.', '{"answers":[]}', '{{{{', '"id":0']) assert.equal(entriesIn(text).found.size, 0, text); });
  await t.test('a long reply is read at once', () => { const from = performance.now(); entriesIn(`{"answers":[${'{"id":1,"answer":"x"},'.repeat(20000)}`); entriesIn('{"a":'.repeat(20000)); assert.ok(performance.now() - from < 1500, `${performance.now() - from} ms`); });
});

test('what it is told: what somebody can do, and nothing that is empty', () => {
  const profile = { personal: { firstName: 'Jordan', email: 'j@x.example', phone: '5125550143', phoneCountryCode: '+1', address: { line1: '1 Main St', city: 'Austin', state: '', country: 'United States' } }, experience: [{ company: 'Northwind', title: '', bullets: [] }], education: [{ school: 'UT', schoolType: 'state' }], preferences: { desiredSalary: '$1', noticePeriod: '2 weeks' }, screening: { convicted: false, travel: false }, diversity: { gender: 'Female' }, customAnswers: [{ question: 'Why {company}?', answer: 'Call Jordan on 512-555-0143 about {company}.' }, { question: 'Gender', answer: 'Female' }] };
  assert.deepEqual(factsOf(profile), { livesIn: { city: 'Austin', country: 'United States' }, experience: [{ company: 'Northwind' }], education: [{ school: 'UT' }], preferences: { noticePeriod: '2 weeks' }, availability: { travel: false } });
  assert.deepEqual(earlier(profile, 'why us', 'Acme'), [{ q: 'Why Acme?', a: 'Call Jordan on … about Acme.' }]);
  assert.deepEqual(earlier(profile, 'why us', 'Acme', { name: true }), [{ q: 'Why Acme?', a: 'Call … on … about Acme.' }]);
  assert.equal(filled({ a: '', b: [null, {}], c: undefined }), undefined);
});
