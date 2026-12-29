/**
 * From an AI's reply to the profile. An AI takes liberties with the format it was given: what it means is read, what
 * can't be read with certainty stays empty and is named, and nothing the applicant had before is lost.
 *
 *   node --test specs/reply.test.mjs
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { PROFILE, withOverrides } from '../harness/profile.mjs';

const require = createRequire(import.meta.url);
const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(import.meta.dirname, '..', '..');
for (const file of ['shared/profile-schema', 'shared/places', 'shared/options', 'shared/questions', 'shared/recall', 'options/reply']) require(path.join(EXT, `${file}.js`));
const { HasanifyReply: Reply, HasanifySchema: S } = globalThis;

const block = (o) => `\`\`\`json\n${typeof o === 'string' ? o : JSON.stringify(o, null, 2)}\n\`\`\``;
const NEW = S.DEFAULT_PROFILE; // nothing is known yet
/** What the profile says after importing this reply. */
const read = (reply, have = PROFILE) => Reply.read(typeof reply === 'string' ? reply : `Here is your Hasanify profile:\n${block(reply)}\nCopy this whole message.`, have);
const PERSON = { firstName: 'Kim', lastName: 'Muster', email: 'kim@example.com' };
const kim = (more) => ({ schemaVersion: 1, personal: PERSON, ...more });
/** Everything the applicant is told about the import, as one text. */
const told = (r, kind) => (kind ? r.notes[kind] : Object.values(r.notes).flat()).join(' · ');
const job = (more) => ({ company: 'Contoso', title: 'Analyst', startDate: '2018-06', endDate: '2021-02', current: false, ...more });
const school = (more) => ({ school: 'Lakeside College', degree: "Bachelor's", startDate: '2023-09', endDate: '', current: false, ...more });

// ── Finding the profile in the message ──────────────────────────────────────

test('the profile is found in whatever way the message was copied', async (t) => {
  const j = JSON.stringify(kim({ links: { linkedin: 'https://www.linkedin.com/in/kim' }, experience: [job({ description: 'Built reports.' })] }), null, 2);
  const shapes = {
    'with fences': block(j), 'only the profile': j, 'four backticks': `\`\`\`\`json\n${j}\n\`\`\`\``, 'tildes': `~~~json\n${j}\n~~~`, 'Windows line ends': block(j).replace(/\n/g, '\r\n'),
    'copied from the page': `Here is your Hasanify profile:\njson\nCopy code\n${j}\nCopy this whole message …`,
    'a word in braces before it': `I kept {company} as a placeholder.\njson\n${j}`, 'a word in braces after it': `json\n${j}\nI kept {company} as a placeholder.`,
    'a quotation mark in the words around it': `Your 5" screen note is left out.\n${j}\nSay "yes" if it's fine.`,
    'commas before the end': j.replace(/\n(\s*)([}\]])/g, ',\n$1$2'),
    'comments': j.replace('"schemaVersion": 1,', '// the profile\n"schemaVersion": 1, // version, always 1\n/* you */'), 'a comma before a comment': j.replace(/\n\}$/, ', // the end\n}'),
    'a line break and a tab inside a text': j.replace('Built reports.', 'Built\treports.\nTwice.'), 'hard blanks from a web page': j.replace(/\n {2}/g, '\n\u00a0\u00a0'),
    'curly quotation marks': j.replace(/"/g, '”'), 'wrapped in { profile }': JSON.stringify({ profile: JSON.parse(j) }), 'in a list': `[${j}]`,
    'after a broken one': `${block(j.slice(0, -60))}\nOnce more:\n${block(j)}`,
  };
  for (const [name, text] of Object.entries(shapes)) await t.test(name, () => { const p = read(text, NEW).merged; assert.deepEqual([p.personal.firstName, p.links.linkedin, p.experience[0].company], ['Kim', 'https://www.linkedin.com/in/kim', 'Contoso']); });
  await t.test('a line break inside a text stays one', () => assert.equal(read(shapes['a line break and a tab inside a text'], NEW).merged.experience[0].description, 'Built\treports.\nTwice.'));
});

test('of two versions the last one counts, however long the draft was', () => {
  const draft = kim({ personal: { ...PERSON, phone: '5125550100' }, experience: [job({ description: 'Owned weekly sales reporting.\nRan tests.\nTrained two colleagues.' })] });
  assert.equal(read(`Draft:\n${block(draft)}\nYou said the number is wrong:\n${block(kim({ personal: { ...PERSON, phone: '5125550143' } }))}\nTell me if {anything} is missing.`).merged.personal.phone, '5125550143');
});

test('what isn’t a profile is refused, with what to do next', async (t) => {
  const prompt = `${Reply.OPENING}, a browser extension …\n${Reply.FORMAT}\n… ${Reply.CLOSING}`, mine = `${Reply.OPENING} …\n${Reply.FORMAT}\n${block(kim())}\n… ${Reply.CLOSING}`;
  const refused = (text, why) => assert.throws(() => read(text, NEW), (err) => { assert.match(err.message, why); assert.doesNotMatch(err.message, /position|token|JSON\.|\bat \d/i); return true; });
  await t.test('the prompt itself', () => refused(prompt, /this is the prompt/i));
  await t.test('the prompt with the present profile in it', () => refused(mine, /this is the prompt/i));
  await t.test('only its beginning', () => refused(prompt.slice(0, 3000), /this is the prompt/i));
  await t.test('the whole conversation is fine', () => assert.equal(read(`${mine}\n\nWhich e-mail address?\n\n${block(kim({ personal: { ...PERSON, firstName: 'Kimberly' } }))}`, NEW).merged.personal.firstName, 'Kimberly'));
  await t.test('a reply that ends in the middle', () => refused(block(JSON.stringify(kim({ experience: [job()] }), null, 2)).slice(0, 200), /ends in the middle/i));
  await t.test('a question of the AI', () => refused('I still need your phone number. What is it?', /no profile/i));
  await t.test('something with a mistake in it', () => refused('{ "personal": { "firstName": "Kim" "lastName": "Muster" } }', /mistake/i));
  await t.test('nothing but empty values', () => refused(block({ personal: { firstName: '', email: null }, experience: [] }), /nothing in/i));
});

test('the descriptions of the format are no answers', () => {
  const r = read(kim({ personal: { ...PERSON, phone: 'digits only, no country code, e.g. 4155550123', address: { line1: 'street', city: 'Graz' } }, links: { github: 'full URL' }, workAuthorization: { visaStatus: 'e.g. US Citizen, Green Card, H-1B, F-1 OPT, Not applicable' }, skills: { technical: ['individual skills and tools, most relevant first, max 30'] } }), NEW).merged;
  assert.deepEqual([r.personal.phone, r.personal.address.line1, r.personal.address.city, r.links.github, r.workAuthorization.visaStatus, r.skills.technical], ['', '', 'Graz', '', '', []]);
});

// ── Words that say nothing ──────────────────────────────────────────────────

test('words for "unknown" are nothing: what is known stays, and the preview says so', async (t) => {
  const r = read({ personal: { middleName: 'N/A', preferredName: 'null', address: { line2: 'none' } }, links: { linkedin: 'Not provided', portfolio: 'None', github: '[Your GitHub URL]' }, education: [{ ...PROFILE.education[0], gpa: 'n/a', minor: '-' }], preferences: { desiredSalary: 'Not specified', noticePeriod: 'Unknown' }, workAuthorization: { citizenship: 'TBD' } });
  const p = r.merged;
  await t.test('stored values stay', () => assert.deepEqual([p.personal.middleName, p.personal.preferredName, p.personal.address.line2, p.links.linkedin, p.links.portfolio, p.links.github, p.education[0].gpa, p.preferences.desiredSalary, p.preferences.noticePeriod, p.workAuthorization.citizenship], ['Lee', 'Jo', 'Apt 4B', PROFILE.links.linkedin, PROFILE.links.portfolio, PROFILE.links.github, '3.8', '110000', '2 weeks', 'United States']));
  await t.test('they are named', () => { assert.match(told(r, 'none'), /middle name \(“N\/A”\)/); assert.match(told(r, 'none'), /LinkedIn \(“Not provided”\)/); });
  await t.test('nothing of it reaches a new profile', () => assert.doesNotMatch(JSON.stringify(read({ personal: { ...PERSON, middleName: 'N/A', preferredName: 'null' }, links: { portfolio: 'None' } }, NEW).merged), /N\/A|"null"|"None"/));
});

test('“None” and “Not applicable” are answers where the format offers them', () => {
  const p = read(kim({ workAuthorization: { securityClearance: 'None', visaStatus: 'Not applicable' }, customAnswers: [{ question: 'which allergies should we know of', answer: 'None' }] }), NEW).merged;
  assert.deepEqual([p.workAuthorization.securityClearance, p.workAuthorization.visaStatus, p.customAnswers[0].answer], ['None', 'Not applicable', 'None']);
});

// ── Other shapes ────────────────────────────────────────────────────────────

test('values of another shape are read for what they mean', async (t) => {
  const skills = (v) => read(kim({ skills: v }), NEW).merged.skills;
  for (const [name, technical, want] of [
    ['groups', { Languages: ['SQL', 'Python'], Tools: ['Tableau', 'dbt'] }, ['SQL', 'Python', 'Tableau', 'dbt']], ['groups in words', { languages: 'SQL, Python', tools: 'Tableau' }, ['SQL', 'Python', 'Tableau']],
    ['named groups', [{ category: 'Languages', items: ['SQL', 'Python'] }, { name: 'Tools', keywords: ['dbt'] }], ['SQL', 'Python', 'dbt']], ['groups in one line each', ['Languages: SQL, Python', 'Tools: Excel (pivot tables, macros)'], ['SQL', 'Python', 'Excel (pivot tables, macros)']],
    ['skills with a level', [{ name: 'SQL', level: 'expert' }, { skill: 'Python', years: 5 }], ['SQL', 'Python']], ['levels by skill', { SQL: 'expert', Python: 5 }, ['SQL', 'Python']], ['one text', 'SQL, Python; dbt', ['SQL', 'Python', 'dbt']], ['twice the same', ['SQL', 'sql', 'N/A', ''], ['SQL']],
  ]) await t.test(`skills: ${name}`, () => assert.deepEqual(skills({ technical }).technical, want));
  await t.test('skills without sections', () => assert.deepEqual(skills(['SQL', 'Python']).technical, ['SQL', 'Python']));
  await t.test('certifications with an issuer; a comma belongs to the name', () => assert.deepEqual(skills({ certifications: [{ name: 'AWS Certified Data Analytics', issuer: 'Amazon', date: '2023-04' }, 'Solutions Architect, Associate'] }).certifications, ['AWS Certified Data Analytics', 'Solutions Architect, Associate']));
  for (const [name, spoken] of [['words', ['English (Native)', 'Spanish - conversational', 'German']], ['one text', 'English (Native), Spanish: conversational, German'], ['other names', [{ name: 'English', level: 'Native' }, { language: 'Spanish', fluency: 'conversational' }, { language: 'German' }]], ['by language', { English: 'Native', Spanish: 'conversational', German: null }]])
    await t.test(`languages: ${name}`, () => assert.deepEqual(skills({ spokenLanguages: spoken }).spokenLanguages.map((l) => [l.language, l.proficiency.toLowerCase()]), [['English', 'native'], ['Spanish', 'conversational'], ['German', '']]));
  const p = read(kim({
    experience: { Contoso: job({ description: ['Built dashboards used by 40 stores.', 'Cut reporting time by 60%.'], location: { city: 'Graz', country: 'Austria' } }) },
    preferences: { desiredSalary: { min: 100000, max: 120000, currency: 'EUR', period: 'yearly' }, currentSalary: { amount: 90000 } }, workAuthorization: { citizenship: ['Austria', 'Italy'] },
    personal: [{ ...PERSON, email: '[kim@example.com](mailto:kim@example.com)', phone: 5125550143 }], links: { linkedin: '[Profile](https://linkedin.com/in/kim)', website: '<https://kim.example.com>', other: ['https://blog.example.com/kim', { name: 'Talks', link: 'https://talks.example.com' }] },
    customAnswers: { 'greatest strength': 'Clear writing', 'a project you are proud of': ['The store report.', 'It is still in use.'] },
  }), NEW).merged;
  await t.test('the lines of a description stay lines', () => assert.equal(p.experience[0].description, 'Built dashboards used by 40 stores.\nCut reporting time by 60%.'));
  await t.test('a job under the name of its employer, a place in parts', () => assert.deepEqual([p.experience.length, p.experience[0].company, p.experience[0].location], [1, 'Contoso', 'Graz, Austria']));
  await t.test('a salary with its currency', () => assert.deepEqual([p.preferences.desiredSalary, p.preferences.salaryCurrency, p.preferences.salaryPeriod, p.preferences.currentSalary], ['100000 - 120000', 'EUR', '', '90000']));
  await t.test('links written as links', () => assert.deepEqual([p.personal.email, p.personal.phone, p.links.linkedin, p.links.website, p.links.other], ['kim@example.com', '5125550143', 'https://linkedin.com/in/kim', 'https://kim.example.com', [{ label: '', url: 'https://blog.example.com/kim' }, { label: 'Talks', url: 'https://talks.example.com' }]]));
  await t.test('several countries', () => assert.equal(p.workAuthorization.citizenship, 'Austria, Italy'));
  await t.test('answers as a map', () => assert.deepEqual(p.customAnswers.map((c) => [c.question, c.answer]), [['greatest strength', 'Clear writing'], ['a project you are proud of', 'The store report.\nIt is still in use.']]));
  await t.test('no trace of the shape', () => assert.doesNotMatch(JSON.stringify(p), /object Object/));
});

test('what can’t be used is left out and named', () => {
  const r = read(kim({ personal: { ...PERSON, address: '1200 Barton Springs Rd, Austin, TX 78704', nickname: 'Kimmy' }, experience: ['Analyst at Contoso, 2018 to 2021', job()], links: { linkedin: { id: 7 } }, hobbies: ['chess'], notes: '', customAnswers: [{ answer: 'x' }] }));
  assert.equal(r.merged.experience.length, PROFILE.experience.length + 1, 'no empty job');
  assert.deepEqual([r.merged.personal.address, r.merged.links.linkedin], [PROFILE.personal.address, PROFILE.links.linkedin]);
  assert.equal('hobbies' in r.merged || 'nickname' in r.merged.personal, false);
  for (const what of [/address \(“1200 Barton Springs Rd, Austin, TX 78704”\)/, /job 1 \(“Analyst at Contoso, 2018 to 2021”\)/, /LinkedIn/, /hobbies/, /nickname/]) assert.match(told(r, 'unused'), what);
  assert.doesNotMatch(told(r), /\bnotes\b|undefined|\[object/);
});

test('yes and no in the AI’s own words; a condition is no answer', async (t) => {
  const said = (key, v, section = 'workAuthorization') => read(kim({ [section]: { [key]: v } }), NEW).merged[section][key];
  for (const [key, v, want] of [
    ['authorizedToWork', 'Yes', true], ['authorizedToWork', 'Yes, U.S. citizen', true], ['authorizedToWork', 'true', true], ['authorizedToWork', 'no', false], ['authorizedToWork', 'N/A', null], ['authorizedToWork', 'Not sure', null], ['authorizedToWork', 'null', null],
    ['authorizedToWork', 'Yes, but only with sponsorship', null], ['authorizedToWork', 'No sponsorship needed', null], ['requiresSponsorship', 'No sponsorship needed', false], ['requiresSponsorship', 'Not required', false], ['requiresSponsorship', 'No (citizen)', false], ['requiresSponsorship', 'Yes, in 2028', true],
    ['requiresSponsorship', 'No preference', null],
  ]) await t.test(`${key} “${v}” → ${want}`, () => assert.equal(said(key, v), want));
  await t.test('relocation with a condition', () => assert.equal(said('willingToRelocate', 'Yes, if the pay is right', 'preferences'), null));
  await t.test('what stays open is named', () => assert.match(told(read(kim({ workAuthorization: { authorizedToWork: 'Yes, but only with sponsorship' } }), NEW), 'open'), /authorized to work \(“Yes, but only with sponsorship”\)/));
  await t.test('an answer that is known stays when the new one can’t be read', () => assert.equal(read({ personal: { firstName: 'Jordan' }, workAuthorization: { authorizedToWork: 'depends' } }).merged.workAuthorization.authorizedToWork, true));
});

// ── Dates ───────────────────────────────────────────────────────────────────

test('dates of jobs', async (t) => {
  for (const [said, want, why] of [
    ['2021-03', '2021-03'], ['2021-3', '2021-03'], ['2021/3', '2021-03'], ['2021-03-15', '2021-03'], ['2021-03-15T00:00:00Z', '2021-03'], ['03/2021', '2021-03'], ['06.2018', '2018-06'], ['May 2021', '2021-05'], ['Sept. 2021', '2021-09'], ['June 1, 2021', '2021-06'], ['1st June 2021', '2021-06'], ['March 2021 (approx.)', '2021-03'], ["Mar '21", '2021-03'], ['03/21', '2021-03'],
    ['Mai 2021', '2021-05'], ['März 2021', '2021-03'], ['juillet 2021', '2021-07'],
    ['15/06/2018', '2018-06'], ['15.05.2021', '2021-05'], ['06/15/2018', '2018-06'], ['05/05/2018', '2018-05'],
    ['01/06/2018', '', /day or the month/], ['03.02.2021', '', /day or the month/], ['03/09', '', /can’t be read/], ['2018', '', /month/], ['Spring 2021', '', /month/], ['2021-13', '', /can’t be read/], ['31/31/2021', '', /can’t be read/], ['0202-03', '', /can’t be read/], ['long ago', '', /can’t be read/],
  ]) await t.test(`${said} → ${want || 'empty, and named'}`, () => {
    const r = read(kim({ experience: [job({ startDate: said, endDate: '2024-02' })] }), NEW);
    assert.deepEqual([r.merged.experience[0].startDate, r.merged.experience[0].endDate], [want, '2024-02'], 'one date costs only itself');
    if (why) { assert.match(told(r, 'open'), why); assert.match(told(r, 'open'), /start date of job 1/); assert.ok(told(r, 'open').includes(`“${said}”`)); } else assert.equal(told(r, 'open'), '');
  });
  await t.test('a date that is known isn’t lost to one that can’t be read', () => assert.equal(read({ personal: {}, experience: [{ ...PROFILE.experience[1], endDate: '03/02/2021' }] }).merged.experience[1].endDate, '2021-02'));
});

test('the earliest start date has a day', async (t) => {
  for (const [said, want] of [['2027-03-15', '2027-03-15'], ['2027-03', '2027-03-01'], ['March 2027', '2027-03-01'], ['June 1, 2027', '2027-06-01'], ['1 June 2027', '2027-06-01'], ['15.06.2027', '2027-06-15'], ['01/06/2027', ''], ['2027-02-31', ''], ['2027', ''], ['Immediately', '']])
    await t.test(`${said} → ${want || 'empty, and named'}`, () => { const r = read(kim({ preferences: { earliestStartDate: said } }), NEW); assert.equal(r.merged.preferences.earliestStartDate, want); assert.equal(/earliest start date/.test(told(r, 'open')), !want); });
});

test('“Present” as the end of a job makes it the present one', async (t) => {
  for (const [end, current] of [['Present', undefined], ['Present', false], ['present', true], ['Current', undefined], ['now', undefined], ['ongoing', undefined], ['to date', undefined], ['Present (remote)', undefined], ['heute', undefined], ['Actualidad', undefined], ['', true]])
    await t.test(`${end || 'no end'}, current: ${current}`, () => { const e = read(kim({ experience: [job({ endDate: end, current }), job({ company: 'Old', startDate: '2015-01', endDate: '2018-05' })] }), NEW).merged.experience; assert.deepEqual(e.map((x) => [x.current, x.endDate]), [[true, ''], [false, '2018-05']]); });
  await t.test('a job of the profile that ended', () => { const [e] = read({ personal: {}, experience: [{ company: 'Northwind Analytics', startDate: '2021-03', endDate: '2026-10' }] }).merged.experience; assert.deepEqual([e.company, e.current, e.endDate], ['Northwind Analytics', false, '2026-10']); });
  await t.test('“current: false” without an end says nothing: the job goes on', () => assert.equal(read({ personal: {}, experience: [{ company: 'Northwind Analytics', startDate: '2021-03', endDate: '', current: false }] }).merged.experience[0].current, true));
  await t.test('an end before the start is named', () => assert.match(told(read(kim({ experience: [job({ endDate: '2017-02' })] }), NEW), 'open'), /end date of job 1 at Contoso \(“2017-02”: before the start\)/));
  await t.test('an end beside “current: true” is named', () => { const r = read(kim({ experience: [job({ current: true })] }), NEW); assert.equal(r.merged.experience[0].endDate, ''); assert.match(told(r, 'open'), /end date of job 1 at Contoso \(“2021-02”/); });
  await t.test('a new job without an end is named', () => assert.match(told(read(kim({ experience: [job({ endDate: '' })] }), NEW), 'open'), /end date of job 1/));
});

test('a student keeps the date they expect to finish', async (t) => {
  for (const [name, more] of [['still studying', { current: true, endDate: '2055-05' }], ['only the date says so', { current: undefined, endDate: 'May 2055' }], ['with a remark', { current: true, endDate: 'Expected May 2055' }]])
    await t.test(name, () => { const [e] = read(kim({ education: [school(more)] }), NEW).merged.education; assert.deepEqual([e.current, e.endDate], [true, '2055-05']); });
  await t.test('“Present” without a date', () => { const [e] = read(kim({ education: [school({ endDate: 'Present', current: undefined })] }), NEW).merged.education; assert.deepEqual([e.current, e.endDate], [true, '']); });
  await t.test('without a date it is named', () => assert.match(told(read(kim({ education: [school({ endDate: '' })] }), NEW), 'open'), /end date of school 1, Lakeside College \(missing\)/));
  await t.test('finished', () => { const [e] = read(kim({ education: [school({ endDate: '2025-05', current: undefined })] }), NEW).merged.education; assert.deepEqual([e.current, e.endDate], [false, '2025-05']); });
});

// ── What was there before ───────────────────────────────────────────────────

const LEARNED = [
  { question: 'Why do you want to work at {company}?', answer: 'Because {company} works with real data.', isRegex: false, source: 'learned', key: 'why do you want to work at company', kind: 'text', learnedFrom: 'jobs.lever.co', updatedAt: 5, ctx: { site: 'lever.co' } },
  { question: 'How many direct reports have you had?', answer: '4', isRegex: false, source: 'learned', key: 'how many direct reports have you had', kind: 'text', updatedAt: 6 },
];

test('jobs and schools: known ones are updated, new ones added, and what the reply leaves out stays', async (t) => {
  const jobs = (experience, have) => { const r = read({ personal: {}, experience }, have); return { r, e: r.merged.experience }; };
  await t.test('only the newest job is in the reply', () => {
    const { r, e } = jobs([{ company: 'Fabrikam', title: 'Head of Data', startDate: '2026-11', endDate: '', current: true }]);
    assert.deepEqual(e.map((x) => x.company), ['Fabrikam', 'Northwind Analytics', 'Contoso Retail']);
    assert.deepEqual(r.kept.experience.map((x) => x.company), ['Northwind Analytics', 'Contoso Retail']);
  });
  await t.test('the same job in other words', () => {
    const { r, e } = jobs([{ company: 'Northwind Analytics, Inc.', title: 'Lead Data Analyst', startDate: '2021-03', endDate: '', current: true, description: '' }]);
    assert.deepEqual(e.map((x) => [x.company, x.title, x.location, x.description]), [['Northwind Analytics, Inc.', 'Lead Data Analyst', 'Austin, TX', PROFILE.experience[0].description], ['Contoso Retail', 'Data Analyst', 'Dallas, TX', PROFILE.experience[1].description]]);
    assert.deepEqual(r.kept.experience.map((x) => x.company), ['Contoso Retail']);
  });
  await t.test('a corrected start date', () => assert.deepEqual(jobs([{ ...PROFILE.experience[1], startDate: '2018-07' }]).e.map((x) => [x.company, x.startDate]), [['Northwind Analytics', '2021-03'], ['Contoso Retail', '2018-07']]));
  await t.test('the employer’s name in short', () => assert.deepEqual(jobs([{ company: 'Northwind', title: 'Senior Data Analyst', startDate: '2021-03', endDate: '', current: true }]).e.map((x) => [x.company, x.location]), [['Northwind', 'Austin, TX'], ['Contoso Retail', 'Dallas, TX']]));
  await t.test('another employer in the same month', () => assert.equal(jobs([{ company: 'Fabrikam', title: 'Senior Data Analyst', startDate: '2021-03', endDate: '2021-06' }]).e.length, 3));
  await t.test('two stays at one employer, in any order', () => assert.deepEqual(jobs([job({ company: 'Contoso Retail', title: 'Data Analyst', startDate: '2023-01', endDate: '2023-06' }), { ...PROFILE.experience[1], description: '' }]).e.map((x) => [x.startDate, x.description]), [['2021-03', PROFILE.experience[0].description], ['2023-01', ''], ['2018-06', PROFILE.experience[1].description]]));
  await t.test('two jobs at one employer', () => assert.deepEqual(jobs([{ company: 'Northwind Analytics', title: 'Junior Analyst', startDate: '2017-01', endDate: '2018-05' }]).e.map((x) => x.title), ['Senior Data Analyst', 'Data Analyst', 'Junior Analyst']));
  await t.test('the same reply twice changes nothing', () => { const once = jobs([job({ company: 'Fabrikam' })]).r.merged; assert.deepEqual(jobs([job({ company: 'Fabrikam' })], once).r.merged, once); });
  await t.test('a card with only a place on it stays, an empty one is no job', () => {
    const card = (more) => ({ company: '', title: '', location: '', employmentType: '', startDate: '', endDate: '', current: false, description: '', ...more });
    assert.deepEqual(jobs([job({ company: 'Fabrikam', startDate: '2026-11', endDate: '', current: true })], { ...PROFILE, experience: [card(), card({ location: 'Houston, TX' }), ...PROFILE.experience] }).e.map((x) => x.company || x.location), ['Fabrikam', 'Northwind Analytics', 'Contoso Retail', 'Houston, TX']);
  });
  await t.test('schools', () => {
    const r = read({ personal: {}, education: [{ school: 'The University of Texas at Austin', degree: "Master's", startDate: '2016-08', endDate: '2018-05' }, { school: 'Lakeside College', degree: 'PhD', startDate: '2024-09', endDate: '2055-05', current: true }] });
    assert.deepEqual(r.merged.education.map((x) => [x.school, x.fieldOfStudy]), [['Lakeside College', ''], ['The University of Texas at Austin', 'Statistics'], ['Texas State University', 'Mathematics']]);
    assert.deepEqual(r.kept.education.map((x) => x.school), ['Texas State University']);
  });
});

test('skills, languages and links are added to the ones there are', () => {
  const have = withOverrides(PROFILE, { links: { other: [{ label: 'Blog', url: 'https://blog.example.com' }] } });
  const p = read({ personal: {}, skills: { technical: ['Python', 'sql', 'Excel'], certifications: ['CBAP'], spokenLanguages: [{ language: 'spanish', proficiency: 'Fluent' }, { language: 'German', proficiency: 'Basic' }] }, links: { other: [{ label: 'My blog', url: 'https://blog.example.com/' }, { label: 'Talks', url: 'https://talks.example.com' }] } }, have).merged;
  assert.deepEqual(p.skills.technical, ['Python', 'SQL', 'Excel', 'Tableau', 'dbt']);
  assert.deepEqual(p.skills.certifications, ['CBAP', 'AWS Certified Data Analytics']);
  assert.deepEqual(p.skills.spokenLanguages.map((l) => `${l.language} ${l.proficiency}`), ['English Native', 'Spanish Fluent', 'German Basic']);
  assert.deepEqual(p.links.other, [{ label: 'My blog', url: 'https://blog.example.com' }, { label: 'Talks', url: 'https://talks.example.com' }]);
});

test('saved answers: learned ones stay as they are, with where they were learned', async (t) => {
  const have = withOverrides(PROFILE, { customAnswers: LEARNED });
  await t.test('a new one comes in', () => { const r = read({ personal: {}, customAnswers: [{ question: 'greatest strength', answer: 'I explain numbers clearly.' }] }, have); assert.deepEqual(r.merged.customAnswers, [...LEARNED, { question: 'greatest strength', answer: 'I explain numbers clearly.', isRegex: false }]); assert.deepEqual(r.questions, ['greatest strength']); });
  await t.test('returned as they are', () => assert.deepEqual(read({ personal: {}, customAnswers: LEARNED.map(({ question, answer }) => ({ question, answer })) }, have).merged.customAnswers, LEARNED));
  await t.test('changed', () => assert.deepEqual(read({ personal: {}, customAnswers: [{ question: 'How many direct reports have you had?', answer: '6' }] }, have).merged.customAnswers, [LEARNED[0], { ...LEARNED[1], answer: '6' }]));
  await t.test('a thousand of them take no time', () => { const many = Array.from({ length: 1500 }, (_, i) => ({ question: `question number ${i} about something`, answer: `Answer ${i}. `.repeat(40) })), from = performance.now(); assert.equal(read({ personal: {}, customAnswers: many }, have).merged.customAnswers.length, 1502); assert.ok(performance.now() - from < 1500); });
});

test('phrases that are part of many questions, and what the profile answers anyway, don’t become saved answers', async (t) => {
  const bring = (question, have) => read({ personal: {}, customAnswers: [{ question, answer: 'Something' }] }, have);
  for (const phrase of ['start date', 'company', 'location', 'experience', 'job title', 'Current company', 'work history', 'why', 'visa', 'date', 'other', 'years of experience', 'willing to relocate', 'desired salary']) await t.test(`“${phrase}” is left out and named`, () => { const r = bring(phrase); assert.deepEqual(r.merged.customAnswers, []); assert.ok(told(r, 'general').includes(`“${phrase}”`)); assert.deepEqual(r.questions, []); });
  for (const phrase of ['greatest strength', 'why do you want to work', 'why this company', 'tell me about yourself', 'a project you are proud of', 'management style', 'experience with SQL', 'hobbies']) await t.test(`“${phrase}” comes in`, () => assert.deepEqual(bring(phrase).questions, [phrase]));
  await t.test('one the applicant already has is updated all the same', () => assert.deepEqual(bring('desired salary', withOverrides(PROFILE, { customAnswers: [{ question: 'desired salary', answer: 'Negotiable', isRegex: false }] })).merged.customAnswers, [{ question: 'desired salary', answer: 'Something', isRegex: false }]));
  await t.test('a question the profile has no answer for yet', () => assert.deepEqual(bring('notice period', withOverrides(PROFILE, { preferences: { noticePeriod: '' } })).questions, ['notice period']));
});

test('what a reply replaces is named, with what it was', async (t) => {
  const have = withOverrides(PROFILE, { diversity: { gender: 'Female' }, documents: { coverLetterText: 'Dear team' } });
  const r = read({ personal: { phone: '5125550199', middleName: PROFILE.personal.middleName, address: { city: 'Dallas', country: 'United States' } }, workAuthorization: { requiresSponsorship: true }, diversity: { gender: 'Decline to self-identify', race: 'Asian' }, documents: { coverLetterText: 'Dear hiring team' },
    experience: [{ ...PROFILE.experience[0], title: 'Lead Data Analyst', description: 'Other words.' }, { ...PROFILE.experience[1], endDate: 'Present' }] }, have);
  await t.test('all of it', () => assert.deepEqual(r.notes.changed, ['phone (“5125550143” → 5125550199)', 'city (“Austin” → Dallas)', 'requires sponsorship (“No” → Yes)', 'gender (“Female” → Decline to self-identify)', 'cover letter text',
    'title of job 1 at Northwind Analytics (“Senior Data Analyst” → Lead Data Analyst)', 'description of job 1 at Northwind Analytics', 'end date of job 2 at Contoso Retail (“2021-02” → present)']));
  await t.test('what was empty before isn’t', () => assert.deepEqual(read(kim({ preferences: { noticePeriod: '1 month' } }), NEW).notes.changed, []));
  await t.test('the same again isn’t', () => assert.deepEqual(read({ ...PROFILE, customAnswers: [] }).notes.changed, []));
});

test('files stay out of it: an AI can neither add nor remove one', () => {
  const p = read(kim({ documents: { resume: { fileName: 'x.pdf', size: 5, dataUrl: 'https://example.com/x.pdf' }, coverLetter: null, coverLetterText: 'Dear team' } })).merged;
  assert.deepEqual([p.documents.resume.fileName, p.documents.coverLetterText], [PROFILE.documents.resume.fileName, 'Dear team']);
  assert.equal(read(kim({ documents: { resume: { fileName: 'x.pdf', size: 5 } } }), NEW).merged.documents.resume, null);
});

test('whatever comes back can be stored', () => {
  for (const odd of [{ personal: 'Kim' }, { personal: { firstName: ['Kim'], email: 7 } }, { experience: 'none', personal: PERSON }, { personal: PERSON, experience: [null, 3, [], {}, { company: null }] }, { personal: PERSON, skills: 'SQL', education: { school: 'X' }, diversity: { gender: 3, hispanicOrLatino: false }, screening: [], customAnswers: 'none', preferences: null }]) {
    let r = null;
    try { r = read(odd, NEW); } catch (err) { assert.match(err.message, /nothing in/i); continue; }
    assert.deepEqual(S.validateProfile(r.merged).errors, [], JSON.stringify(odd));
  }
});
