/**
 * Answers the applicant gave before: when may one be used again?
 *
 *   node --test specs/recall.test.mjs
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
for (const file of ['places', 'options', 'recall']) require(path.join(EXT, 'shared', `${file}.js`));
const { HasanifyRecall: R, HasanifyOptions: O } = globalThis;

const learned = (question, answer, more = {}) => ({ question, answer, source: 'learned', key: 'made by an older version', isRegex: false, updatedAt: 1, ...more });
const typed = (question, answer, more = {}) => ({ question, answer, isRegex: false, ...more });
const find = (question, answers, ctx = {}) => R.find(question, answers, { company: 'Acme', job: {}, ...ctx });
const pick = (options, text, multi = false) => { const hit = O.choose(options.map((t) => ({ text: t, value: '' })), R.toAnswer(text, { options }), { multi }); return hit ? hit.picks.map((i) => options[i]) : null; };

test('the employer in a question and an answer is a blank to fill in', async (t) => {
  await t.test('its name is taken out', () => assert.equal(R.templatize('Why do you want to work at Acme?', 'Acme'), 'Why do you want to work at {company}?'));
  await t.test('possessive and capitals', () => assert.equal(R.templatize("What do you like about ACME's products?", 'Acme'), "What do you like about {company}'s products?"));
  await t.test('only whole words', () => assert.equal(R.templatize('Acmeology is fun', 'Acme'), 'Acmeology is fun'));
  await t.test('names with signs in them', () => assert.equal(R.templatize('Why Yahoo! and not others?', 'Yahoo!'), 'Why {company} and not others?'));
  await t.test('a company called like a common word is left alone', () => assert.equal(R.templatize('Do you have remote experience?', 'Remote'), 'Do you have remote experience?'));
  await t.test('put back for the next employer', () => assert.equal(R.fillTemplate('I admire {company}.', 'Globex'), 'I admire Globex.'));
  await t.test('unknown employer', () => assert.equal(R.fillTemplate('I admire {company}.', ''), 'I admire your company.'));
  await t.test('a dollar sign in the name does no harm', () => assert.equal(R.fillTemplate('I admire {company}.', 'A$$ets & Co'), 'I admire A$$ets & Co.'));
});

const WHY = 'Why do you want to work at Salesforce?', LETTER = 'Cover letter';
test('the employer in an answer: a blank where the employer is meant, never in a fact', async (t) => {
  for (const [name, question, answer, want] of [
    ['a product that was used', 'Which CRM systems have you used?', 'Salesforce and HubSpot', 'Salesforce and HubSpot'],
    ['a certificate', 'List any vendor training you have completed', 'Salesforce Administrator (2024)', 'Salesforce Administrator (2024)'],
    ['an earlier client', 'Which company did you last work with as a consultant?', 'Salesforce', 'Salesforce'],
    ['the question names the employer', WHY, 'Salesforce builds tools that I like.', '{company} builds tools that I like.'],
    ['"us" is the employer too', 'Why would you like to work with us?', 'I have followed Salesforce for years.', 'I have followed {company} for years.'],
    ['a job title beside it', WHY, 'I am a Salesforce Administrator and would love to join Salesforce.', 'I am a Salesforce Administrator and would love to join {company}.'],
    ['a certificate beside it', WHY, 'My Salesforce certification helps, and Salesforce is growing.', 'My Salesforce certification helps, and {company} is growing.'],
    ['"I" is no title', WHY, 'At Salesforce I could learn a lot.', 'At {company} I could learn a lot.'],
    ['the legal form goes with the name', WHY, 'Salesforce, Inc. is growing. I like Salesforce Inc. a lot.', '{company} is growing. I like {company} a lot.'],
    ['a letter', LETTER, 'Dear Salesforce Team,\nI would like to join Salesforce.', 'Dear {company} Team,\nI would like to join {company}.'],
    ['a letter in another box', 'Additional information', 'Dear hiring team,\nI would like to join Salesforce.', 'Dear hiring team,\nI would like to join {company}.'],
    ['German words begin with a capital anyway', 'Warum möchten Sie bei uns arbeiten?', 'Bei Salesforce Verantwortung zu übernehmen reizt mich.', 'Bei {company} Verantwortung zu übernehmen reizt mich.'],
    ['a German job title', 'Warum möchten Sie bei uns arbeiten?', 'Ich bin Salesforce-Administrator und möchte zu Salesforce.', 'Ich bin Salesforce-Administrator und möchte zu {company}.'],
  ]) await t.test(name, () => assert.equal(R.templatizeAnswer(answer, question, 'Salesforce'), want));
  await t.test('a fact that lost its name in an older version is not used', () => assert.equal(find('List any vendor training you have completed', [learned('List any vendor training you have completed', '{company} Administrator (2024)')]), null));
  await t.test('a blank somebody wrote in the dashboard is filled', () => assert.equal(find('What are you proud of?', [learned('What are you proud of?', 'That I found {company}.', { learnedFrom: 'dashboard' })]).answer, 'That I found Acme.'));
});

/** Asked at Initech, and by Globex: the same words, another employer. */
const FACTS = [
  'Have you ever worked for {company}?', 'Have you previously been employed by {company} or one of its subsidiaries?', 'Are you a current or former {company} employee?', 'Do you currently work for {company}?', 'HAVE YOU WORKED FOR US BEFORE?', 'Have you ever worked here?', 'Are you a former employee?', 'What was your reason for leaving {company}?',
  'Have you applied to {company} before?', 'Have you previously applied for a job with us?', 'Have you applied before?', 'When did you last apply to {company}?', 'Have you interviewed with {company} in the past 12 months?', 'Preferred interview time',
  'Do you have any relatives currently working at {company}?', 'Are you related to anyone who works here?', 'Do you know anyone at our company?', 'Who do you know at {company}?', 'Were you referred by a current {company} employee? If so, who?', 'Who referred you?', 'Referred by', 'Employee referral', 'Name of the person who referred you',
  'Are you a {company} customer?', 'Do you use our products?', 'Do you own shares in {company}?', 'How do you know us?', 'How did you hear about {company}?', 'What do you know about {company}?',
  'Haben Sie schon einmal bei {company} gearbeitet?', 'Haben Sie sich bereits bei uns beworben?', 'Kennen Sie jemanden bei uns?', 'Wer hat Sie empfohlen?', 'Sind Sie Kunde von {company}?', 'Woher kennen Sie uns?', 'Sind Sie ein ehemaliger Mitarbeiter?',
  'Avez-vous déjà travaillé chez {company} ?', 'Avez-vous déjà postulé chez nous ?', 'Connaissez-vous quelqu’un dans notre entreprise ?', 'Recommandé par', 'Comment connaissez-vous {company} ?',
  '¿Ha trabajado antes en {company}?', '¿Conoce a alguien que trabaje con nosotros?', '¿Quién le ha recomendado?', '¿Se ha postulado antes a nuestra empresa?',
  'Heb je eerder bij {company} gewerkt?', 'Heb je al eens bij ons gesolliciteerd?', 'Ken je iemand die bij ons werkt?', 'Door wie ben je aanbevolen?',
  'Ha già lavorato per {company}?', 'Conosce qualcuno che lavora da noi?', 'Si è già candidato presso {company}?', 'Já trabalhou na {company}?', 'Já se candidatou à nossa empresa?', 'Quem indicou você?',
];
/** Reasons, rights, terms and skills: also when the employer is named. */
const ANYWHERE = [
  'Why do you want to work at {company}?', 'Why are you interested in joining us?', 'What excites you about {company}?', 'What motivates you to apply to {company}?', 'What interests you about working here?', 'What is your motivation for applying to {company}?',
  'What would you bring to {company}?', 'Will you require {company} to sponsor a visa?', 'Are you authorized to work for {company} in the US?', 'Have you ever worked in the US?', 'When could you start at {company}?', 'What are your salary expectations at {company}?', 'Are you willing to relocate to work for {company}?',
  'Can you work at our Austin office three days a week?', 'How many years of experience do you have with SQL?', 'How did you hear about this job?', 'May {company} contact you about other jobs?', 'What did your last employer say about you?', 'Do you have experience with our tech stack?',
  'Warum möchten Sie bei uns arbeiten?', 'Was reizt Sie an {company}?', 'Wann können Sie bei uns anfangen?', 'Pourquoi souhaitez-vous rejoindre {company} ?', '¿Por qué quiere trabajar con nosotros?', 'Waarom wil je bij ons werken?', 'Perché vuole lavorare per noi?', 'Por que você quer trabalhar na {company}?',
];
const BOARD = 'greenhouse.io';
/** The answer given at Initech, looked up at another employer. */
const asked = (question, by, given, more = {}) => R.find(question.replace('{company}', by), given, { company: by, job: { site: BOARD, employer: by }, ...more })?.answer ?? null;
const atInitech = (question, answer = 'x') => [learned(question.replace('{company}', 'Initech'), answer, { ctx: { site: BOARD, employer: 'Initech' } })];
test('a fact about one employer is used for that employer only', async (t) => {
  for (const q of FACTS) {
    await t.test(q, () => assert.deepEqual([asked(q, 'Globex', atInitech(q)), asked(q, 'Initech', atInitech(q))], [null, 'x']));
  }
  for (const q of ANYWHERE) await t.test(`everywhere: ${q}`, () => assert.equal(asked(q, 'Globex', [learned(q, 'x', { ctx: { site: BOARD, employer: 'Initech' } })]), 'x'));
  const WORKED = 'Have you ever worked for {company}?', HEARD = 'How did you hear about this position?';
  await t.test('in other words as well', () => {
    const other = 'Have you previously been employed by {company}?', now = 'Have you previously worked for {company}?';
    assert.deepEqual([asked(now, 'Globex', atInitech(other)), asked(now, 'Initech', atInitech(other))], [null, 'x']);
  });
  await t.test('Initech, Inc. is Initech', () => assert.equal(R.find('Have you ever worked for Initech, Inc.?', atInitech(WORKED), { company: 'Initech, Inc.', job: { site: 'initech.com', employer: 'Initech, Inc.' } })?.answer, 'x'));
  await t.test('Delta Dental is not Delta', () => assert.equal(asked(WORKED, 'Delta Dental', [learned('Have you ever worked for Delta?', 'Yes', { ctx: { site: BOARD, employer: 'Delta' } })]), null));
  await t.test('a site is found, a person who told them stays', () => assert.deepEqual([asked(HEARD, 'Globex', atInitech(HEARD, 'LinkedIn')), asked(HEARD, 'Globex', atInitech(HEARD, 'Company website')), asked(HEARD, 'Globex', atInitech(HEARD, 'Sam Rivera')), asked(HEARD, 'Globex', atInitech(HEARD, 'A friend at Initech told me')), asked(HEARD, 'Initech', atInitech(HEARD, 'Sam Rivera'))], ['LinkedIn', 'Company website', null, null, 'Sam Rivera']));
  await t.test('answers of an older version: only on the site of the employer itself', () => {
    const old = (site) => [learned(WORKED, 'Yes', { ctx: { site } })];
    assert.equal(R.find('Have you ever worked for Acme?', old('acme.com'), { company: 'Acme', job: { site: 'acme.com', employer: 'Acme' } })?.answer, 'Yes');
    assert.equal(R.find('Have you ever worked for Acme?', old(BOARD), { company: 'Acme', job: { site: BOARD, employer: 'Acme', shared: true } }), null);
    assert.equal(R.find('Have you ever worked for Acme?', [learned(WORKED, 'Yes')], { company: 'Acme', job: { site: 'acme.com', employer: 'Acme' } }), null);
  });
  await t.test('one written in the dashboard counts for all of them, but less than one given to this employer', () => {
    const all = learned(WORKED, 'No', { learnedFrom: 'dashboard', updatedAt: 9 });
    assert.deepEqual([asked(WORKED, 'Globex', [all, ...atInitech(WORKED, 'Yes')]), asked(WORKED, 'Initech', [all, ...atInitech(WORKED, 'Yes')])], ['No', 'Yes']);
  });
  await t.test('nobody knows whose form this is', () => assert.equal(R.find('Have you worked for us before?', [learned('Have you worked for us before?', 'Yes', { ctx: { site: BOARD, employer: '' } })], { job: { site: BOARD, employer: '', shared: true } }), null));
});

const BARE = ['Details', 'Date', 'Comments', 'Reason', 'Number', 'Other', 'Other (please specify)', 'Please explain', 'Please specify:', 'Additional information', 'Message', 'MM/YYYY', 'If yes, please explain', 'If so, when?', 'If no, what is your visa status?', 'If you answered yes to the question above, please give details', 'Is there anything else you would like us to know?', 'Notes',
  'Type your reply…', 'Write a message', 'Write a reply…', 'Send a message', 'Start typing…', 'Ask a question', 'Ask me anything', 'Chat with us', 'Reply', 'Say something', 'Leave a comment', 'Type your message', 'What can we do for you?', 'How can we help you?', 'Nachricht eingeben', 'Schreiben Sie uns eine Nachricht', 'Écrivez votre message…', 'Escribe un mensaje', 'Tu mensaje', 'Schrijf een bericht', 'Scrivi un messaggio', 'Digite sua mensagem',
  'Falls ja, bitte erläutern', 'Wenn ja, wann?', 'Bemerkungen', 'Weitere Informationen', 'Datum', 'Grund', 'Si oui, précisez', 'Commentaires', 'Informations complémentaires', 'En caso afirmativo, explique', 'Comentarios', 'Motivo', 'Zo ja, licht toe', 'Opmerkingen', 'Se sì, specificare', 'Note', 'Se sim, especifique', 'Observações'];
const WHOLE = ['Start date', 'Notice period', 'Reason for leaving', 'Cover letter', 'If hired, when could you start?', 'If you have a portfolio, please share the link', 'Years of experience', 'Which days suit you for a first call?', 'Tell us about yourself', 'What are your hobbies?', 'Phone number', 'Which subjects interest you most? (select all that apply)', 'Do you have other job offers?', 'Kündigungsfrist', 'Sprachkenntnisse', 'Prétentions salariales', 'Gehaltsvorstellung', '希望年収', 'Message to the hiring manager', 'What would you like to ask us?', 'What kind of help do you need at work?', 'When can you start?', 'Which languages can you write?', 'What would you ask your future team?'];
test('a label without a subject belongs to the question above it', async (t) => {
  for (const q of BARE) await t.test(`none: ${q}`, () => assert.equal(R.isBare(q), true));
  for (const q of WHOLE) await t.test(`one: ${q}`, () => assert.equal(R.isBare(q), false));
  await t.test('the name of the employer is no subject', () => assert.deepEqual(['Message Initech…', 'Ask Initech anything', 'Why Initech?', 'What do you know about Initech?'].map((q) => R.isBare(q, 'Initech')), [true, true, false, false]));
  const more = 'If yes, please explain', ADJUST = 'Do you need any adjustments for the interview?';
  const kept = [learned(more, 'I need captions', { under: { question: ADJUST, answer: 'Yes' } })];
  const under = (question, answer = 'Yes') => find(more, kept, { under: { question, answer } })?.answer ?? null;
  await t.test('under the same question', () => assert.equal(under('Do you need any adjustments for the interview? *'), 'I need captions'));
  await t.test('not under another one', () => assert.equal(under('Have you ever been dismissed from a job?'), null));
  await t.test('not when that one is answered differently', () => assert.equal(under(ADJUST, 'No'), null));
  await t.test('not when nothing is above it', () => assert.equal(find(more, kept), null));
  await t.test('and one that was kept alone, by an older version, is not used', () => assert.equal(find(more, [learned(more, 'I need captions')], { under: { question: ADJUST, answer: 'Yes' } }), null));
  await t.test('under a fact about one employer it is one too', () => {
    const why = [learned(more, 'As an intern in 2019', { under: { question: 'Have you ever worked for Initech?', answer: 'Yes' }, ctx: { site: BOARD, employer: 'Initech' } })];
    const at = (by) => R.find(more, why, { company: by, job: { site: BOARD, employer: by }, under: { question: `Have you ever worked for ${by}?`, answer: 'Yes' } })?.answer ?? null;
    assert.deepEqual([at('Globex'), at('Initech')], [null, 'As an intern in 2019']);
  });
  await t.test('the question above may name the employer', () => assert.equal(find('Details', [learned('Details', 'x', { under: { question: 'What draws you to {company}?', answer: 'The team' } })], { under: { question: 'What draws you to Acme?', answer: 'The team' } })?.answer, 'x'));
  await t.test('and so may the answer below it', () => {
    const draws = (company) => ({ question: `What draws you to ${company}?`, answer: 'Other' }), kind = [learned(more, '{company} looks after its rivers', { under: draws('{company}'), ctx: { site: BOARD, employer: 'Initech' } })];
    assert.equal(find(more, kind, { under: draws('Acme') })?.answer, 'Acme looks after its rivers');
    assert.equal(find(more, [learned(more, '{company} Administrator (2024)', { under: { question: ADJUST, answer: 'Yes' } })], { under: { question: ADJUST, answer: 'Yes' } }), null, 'a name taken for a blank by an older version');
  });
});

/** Saved one after the other, as the worker does it → what is there at the end. */
function kept(...entries) {
  const all = [];
  let last = null;
  for (const [i, e] of entries.entries()) last = R.keep(all, { ...e, updatedAt: i + 1 });
  return { all, last, says: all.map((c) => c.answer) };
}
const at = (site, employer, more = {}) => ({ ctx: { site, employer, seniority: '', remote: '', country: '', ...more } });
test('what is kept when a question is answered again', async (t) => {
  const PAY = 'What are your salary expectations?', WORKED = (by) => `Have you ever worked for ${by}?`, MORE = 'If yes, please explain';
  const senior = at(BOARD, 'Globex', { seniority: 'senior' }), junior = at(BOARD, 'Initech', { seniority: 'junior' });
  await t.test('another answer for the same kind of job takes the place of the old one', () => assert.deepEqual(kept(learned(PAY, '140000', senior), learned(PAY, '150000', at(BOARD, 'Umbrella', { seniority: 'senior' }))).says, ['150000']));
  await t.test('for another kind of job it stands beside it', () => assert.deepEqual(kept(learned(PAY, '150000', senior), learned(PAY, '75000', junior)).says, ['150000', '75000']));
  await t.test('the same answer everywhere is one answer, for every kind of job', () => {
    const { all } = kept(learned('Notice period', '2 weeks', senior), learned('Notice period', '2 weeks', junior));
    assert.deepEqual(all.map((c) => [c.answer, c.ctx]), [['2 weeks', { site: BOARD, employer: '', seniority: '', remote: '', country: '' }]]);
  });
  await t.test('a star or a capital makes no new question', () => assert.deepEqual(kept(learned('Notice period*', '2 weeks', senior), learned('NOTICE PERIOD', '1 month', senior)).says, ['1 month']));
  await t.test('every employer has its own facts', () => assert.deepEqual(kept(learned(WORKED('Globex'), 'Yes', senior), learned(WORKED('Initech'), 'No', junior), learned(WORKED('Globex, Inc.'), 'No', at(BOARD, 'Globex, Inc.'))).all.map((c) => [c.ctx.employer, c.answer]).sort(), [['Globex, Inc.', 'No'], ['Initech', 'No']]));
  await t.test('two follow-ups under two questions are two', () => {
    const under = (question) => ({ under: { question, answer: 'Yes' } });
    assert.deepEqual(kept(learned(MORE, 'Captions', { ...senior, ...under('Do you need adjustments?') }), learned(MORE, 'A drone', { ...senior, ...under('Do you own a drone?') }), learned(MORE, 'Two drones', { ...junior, ...under('Do you own a drone? *'), ...at(BOARD, 'Initech', { seniority: 'senior' }) })).says, ['Captions', 'Two drones']);
  });
  await t.test('what is written in the dashboard goes for every job', () => {
    const { all } = kept(learned(PAY, '150000', senior), learned(PAY, '160000', { learnedFrom: 'dashboard' }));
    assert.deepEqual(all.map((c) => [c.answer, 'ctx' in c]), [['160000', false]]);
    assert.deepEqual(kept(learned(PAY, '150000', senior), learned(PAY, '150000', { learnedFrom: 'dashboard' })).all.map((c) => [c.answer, 'ctx' in c, c.learnedFrom]), [['150000', false, 'dashboard']]);
    assert.deepEqual(kept(learned(PAY, '150000', { learnedFrom: 'dashboard' }), learned(PAY, '150000', senior)).all.map((c) => [c.answer, 'ctx' in c, c.learnedFrom]), [['150000', false, 'dashboard']]);
  });
  await t.test('and leaves the facts about single employers alone', () => assert.deepEqual(kept(learned(WORKED('Globex'), 'Yes', senior), learned(WORKED('{company}'), 'No', { learnedFrom: 'dashboard' }), learned(WORKED('{company}'), 'Never', { learnedFrom: 'dashboard' })).says, ['Yes', 'Never']));
  await t.test('of many different answers the newest six stay', () => assert.deepEqual(kept(...['de', 'fr', 'es', 'it', 'nl', 'pt', 'us', 'ca'].map((country, i) => learned(PAY, `${i}`, at(BOARD, 'Globex', { country })))).says, ['2', '3', '4', '5', '6', '7']));
  await t.test('a phrase from the dashboard is no learned answer', () => {
    const all = [typed('what are your salary expectations', '120000')];
    R.keep(all, learned(PAY, '150000', senior));
    assert.deepEqual(all.map((c) => c.answer), ['120000', '150000']);
  });
});

test('taking back what was just kept', async (t) => {
  const PAY = 'What are your salary expectations?', senior = at(BOARD, 'Globex', { seniority: 'senior' });
  const stored = (x) => JSON.parse(JSON.stringify(x)); // both went through the browser's storage
  await t.test('the answer from before is there again', () => {
    const { all, last } = kept(learned(PAY, '140000', senior), learned(PAY, '150000', senior));
    assert.equal(R.forget(all, stored(last)), true);
    assert.deepEqual(all.map((c) => [c.answer, c.updatedAt]), [['140000', 1]]);
  });
  await t.test('the first answer is gone', () => { const { all, last } = kept(learned(PAY, '140000', senior)); R.forget(all, stored(last)); assert.deepEqual(all, []); });
  await t.test('two that were made one are two again', () => {
    const { all, last } = kept(learned(PAY, '140000', at(BOARD, 'Globex', { seniority: 'junior' })), learned(PAY, '140000', senior));
    R.forget(all, stored(last));
    assert.deepEqual(all.map((c) => c.ctx.seniority), ['junior']);
  });
  await t.test('one that was changed since then stays', () => {
    const { all, last } = kept(learned(PAY, '140000', senior), learned(PAY, '150000', senior)), saved = stored(last);
    Object.assign(all[0], { answer: '155000', updatedAt: 9 });
    assert.equal(R.forget(all, saved), false);
    assert.deepEqual(all.map((c) => c.answer), ['155000']);
  });
  await t.test('a message can bring nothing in that is no learned answer to this question', () => {
    const { all, last } = kept(learned(PAY, '140000', senior));
    R.forget(all, { ...stored(last), was: [typed('salary', '1'), learned('Why do you want to work here?', 'Because')] });
    assert.deepEqual(all, []);
  });
  await t.test('nonsense does no harm', () => { const all = [learned(PAY, '140000', senior)]; for (const x of [null, {}, { is: null }, { is: {}, was: 'x' }]) assert.equal(R.forget(all, x), false); assert.equal(all.length, 1); });
});

test('answers written in the dashboard', async (t) => {
  const why = typed('why do you want to work', 'Because of {company}.');
  await t.test('part of the question is enough', () => assert.deepEqual([find('Why do you want to work at Acme?*', [why])].map((x) => [x.how, x.answer]), [['phrase', 'Because of Acme.']]));
  await t.test('only whole words: "cat" is not in "location"', () => assert.equal(find('Location', [typed('cat', 'dog')]), null));
  await t.test('the longest phrase wins', () => assert.equal(find('What is your notice period in days?', [typed('notice period', '2 weeks'), typed('notice period in days', '14')]).answer, '14'));
  await t.test('it wins over learned answers', () => assert.equal(find('Notice period', [learned('Notice period', '1 month'), typed('notice period', '2 weeks')]).answer, '2 weeks'));
  for (const [phrase, label] of [['tiktok', 'TikTok URL'], ['TikTok', 'Your tiktok profile'], ['youtube', 'YouTube channel'], ['stackoverflow', 'StackOverflow profile'], ['hackerrank', 'HackerRank username'], ['HackerRank', 'hackerrank_username'], ['ios', 'Years of iOS experience'], ['JavaScript', 'Years of Javascript experience'], ['stack overflow', 'StackOverflow']])
    await t.test(`names written in one or two words: "${phrase}" in "${label}"`, () => assert.equal(find(label, [typed(phrase, 'x')])?.answer, 'x'));
  await t.test('two words run together by chance are no name', () => assert.equal(find('Is it OK to call you?', [typed('ktoca', 'x')]), null));
  await t.test('patterns', () => assert.equal(find('Desired hourly rate (USD)', [typed('hourly\\s+rate', '60', { isRegex: true })]).answer, '60'));
  await t.test('a broken pattern is ignored', () => assert.equal(find('Rate', [typed('rate(', '60', { isRegex: true })]), null));
  await t.test('a pattern that can take for ever is never tried', () => {
    for (const slow of ['^(\\w+\\s?)+$', '(a*)*b', '((\\w+) ?)+$', '(?:[a-z]+){2,}!', '^((x|\\d+),?)*$']) for (const question of ['Rate', 'Please tell us in your own words about the last team you worked with?']) assert.equal(find(question, [typed(slow, '60', { isRegex: true })]), null, slow);
    for (const quick of ['(?:hourly|daily)+ rate', '^.*(rate).*$', 'rate [(]+?', '\\(?rate\\)?', '(hourly )?rate{1,3}', '[(+*)]*rate']) assert.equal(find('Hourly rate (USD)', [typed(quick, '60', { isRegex: true })])?.answer, '60', quick);
  });
  await t.test('other alphabets', () => assert.equal(find('Очікувана зарплата *', [typed('Очікувана зарплата', '110000 USD')]).answer, '110000 USD'));
  await t.test('Japanese has no spaces', () => assert.equal(find('希望年収を入力してください', [typed('希望年収', '800万円')]).answer, '800万円'));
  await t.test('an empty answer answers nothing', () => assert.equal(find('Notice period', [typed('notice period', '')]), null));
  await t.test('an empty question matches nothing', () => assert.equal(find('Notice period', [typed('  ', 'x')]), null));
  await t.test('"nicht mehr" is another question', () => assert.equal(find('Warum möchtest du nicht mehr bei uns arbeiten?', [typed('warum möchtest du bei uns arbeiten', 'Weil …')]), null));
});

test('the same question again', async (t) => {
  await t.test('for another employer', () => assert.deepEqual([find('Why do you want to work at Acme? *', [learned('Why do you want to work at {company}?', 'I love {company}.')])].map((x) => [x.how, x.answer]), [['same', 'I love Acme.']]));
  await t.test('stars, capitals and spaces do not matter', () => assert.equal(find('how  many people have you managed ?', [learned('How many people have you managed?*', '4')]).how, 'same'));
  await t.test('of several answers, the one given to this site', () => assert.equal(find('Salary expectations', [
    learned('Salary expectations', '90000', { ctx: { site: 'globex.com' }, updatedAt: 9 }), learned('Salary expectations', '120000', { ctx: { site: 'acme.com' }, updatedAt: 1 })], { job: { site: 'acme.com' } }).answer, '120000'));
  await t.test('of several answers, the one for this kind of job', () => assert.equal(find('Salary expectations', [
    learned('Salary expectations', '90000', { ctx: { seniority: 'mid', remote: 'onsite' }, updatedAt: 9 }), learned('Salary expectations', '140000', { ctx: { seniority: 'senior', remote: 'remote' }, updatedAt: 1 })], { job: { seniority: 'senior', remote: 'remote' } }).answer, '140000'));
  await t.test('the kind of job counts before the site', () => assert.equal(find('Salary expectations', [
    learned('Salary expectations', '75000', { ctx: { site: 'acme.com', employer: 'Acme', seniority: 'junior', remote: 'onsite', country: 'us' }, updatedAt: 9 }), learned('Salary expectations', '150000', { ctx: { site: 'globex.com', employer: 'Globex', seniority: 'senior', remote: 'onsite', country: 'us' }, updatedAt: 1 }),
  ], { job: { site: 'acme.com', employer: 'Acme', seniority: 'senior', remote: 'onsite', country: 'us' } }).answer, '150000'));
  await t.test('two employers on one job board are two sites', () => assert.equal(find('Salary expectations', [
    learned('Salary expectations', '90000', { ctx: { site: BOARD, employer: 'Initech' }, updatedAt: 1 }), learned('Salary expectations', '95000', { ctx: { site: BOARD, employer: 'Globex' }, updatedAt: 5 }), learned('Salary expectations', '99000', { ctx: { site: BOARD, employer: 'Umbrella' }, updatedAt: 9 }),
  ], { job: { site: BOARD, employer: 'Initech' } }).answer, '90000'));
  await t.test('otherwise the newest', () => assert.equal(find('Hobbies', [learned('Hobbies', 'Chess', { updatedAt: 1 }), learned('Hobbies', 'Climbing', { updatedAt: 5 })]).answer, 'Climbing'));
  await t.test('a right to work answer from another country is no answer', () => assert.equal(find('Are you legally authorized to work?', [learned('Are you legally authorized to work?', 'Yes', { ctx: { country: 'us' } })], { job: { country: 'Canada' } }), null));
  await t.test('the same country under another name is fine', () => assert.equal(find('Are you legally authorized to work?', [learned('Are you legally authorized to work?', 'Yes', { ctx: { country: 'us' } })], { job: { country: 'United States' } }).answer, 'Yes'));
  await t.test('where a job is does not matter for hobbies', () => assert.equal(find('Hobbies', [learned('Hobbies', 'Chess', { ctx: { country: 'us' } })], { job: { country: 'Canada' } }).answer, 'Chess'));
});

/** [asked before, asked now, may the old answer be used?] */
const PAIRS = [
  ['Will you require visa sponsorship?', 'Will you now or in the future require visa sponsorship?', true],
  ['Are you legally permitted to work in the US?', 'Do you have US work authorization?', true],
  ['Why do you want to work at {company}?', 'Why are you interested in working at Acme?', true],
  ['Why do you want to join {company}?', 'Why do you want to work for Acme?', true],
  ['How did you hear about this job?', 'How did you find out about this position?', true],
  ['Do you have experience managing a team?', 'Do you have any experience in managing teams?', true],
  ['What is your greatest strength?', 'What are your greatest strengths?', true],
  ['Do you have a valid driving licence?', "Do you have a valid driver's license?", true],

  ['How many years of experience do you have with SQL?', 'How many years of experience do you have with Java?', false],
  ['How many years of Python experience do you have?', 'How many years of management experience do you have?', false],
  ['Do you have experience with Salesforce?', 'Do you have experience with HubSpot?', false],
  ['Are you authorized to work in the United States?', 'Are you authorized to work in Canada?', false],
  ['Can you commute to our Austin office?', 'Can you commute to our Denver office?', false],
  ['Are you willing to travel up to 25%?', 'Are you willing to travel up to 50%?', false],
  ['Are you 18 or older?', 'Are you 21 or older?', false],
  ['What is your current salary?', 'What is your expected salary?', false],
  ['What is your greatest strength?', 'What is your greatest weakness?', false],
  ['Why do you want to work at {company}?', 'Why do you no longer want to work at your current company?', false],
  ['Have you ever been employed by {company}?', 'Have you never been employed by Acme?', false],
  ['Englischkenntnisse', 'Deutschkenntnisse', false],
  ['Welches Niveau hast du in Englisch?', 'Welches Niveau hast du in Deutsch?', false],
  ['Do you live in Texas?', 'Do you live in California?', false],
  ['Name of your first manager', 'Name of your last manager', false],
  ['Are you able to work remotely?', 'Are you able to work on site?', false],
  ['What is the minimum salary you would accept?', 'What is the maximum salary you have earned?', false],
  ['Do you agree to the privacy policy?', 'Do you agree to the drug test policy?', false],
];
test('a similar question', async (t) => {
  for (const [before, now, same] of PAIRS) {
    await t.test(`"${before}" ${same ? '≈' : '≠'} "${now}"`, () => {
      const hit = find(now, [learned(before, 'x')]);
      if (same) return assert.equal(hit?.how, 'similar', `similarity ${R.similarity(before, now).toFixed(2)}`);
      return assert.equal(hit, null, `similarity ${R.similarity(before, now).toFixed(2)}`);
    });
  }
});

test('an old answer, chosen from a list', async (t) => {
  const row = (name, options, text, want, multi) => t.test(name, () => assert.deepEqual(pick(options, text, multi), want));
  await row('the same words', ['LinkedIn', 'Indeed'], 'LinkedIn', ['LinkedIn']);
  await row('yes, in other words', ['Yes, I do', 'No, I do not'], 'Yes', ['Yes, I do']);
  await row('no', ['Yes', 'No'], 'No', ['No']);
  await row('a number in a range', ['0-2 years', '3-5 years', '6-10 years', '10+ years'], '8', ['6-10 years']);
  await row('several, although one has a comma', ['Mon, Tue', 'Wed', 'Fri'], 'Mon, Tue, Fri', ['Mon, Tue', 'Fri'], true);
  await row('several, separated by commas', ['SQL', 'Python', 'Java'], 'Python, SQL', ['SQL', 'Python'], true);
  await row('nothing alike', ['Red', 'Blue'], 'Climbing', null);
  await row('a decline', ['Male', 'Female', 'I do not wish to answer'], 'Prefer not to say', ['I do not wish to answer']);
  await row('a long answer is not squeezed into a list', ['Very interested', 'Somewhat interested'], 'I have followed the company for years and would like to help its team grow.', null);
});

test('a day that has passed', async (t) => {
  const now = new Date(2026, 11, 29), on = (y, m, d) => new Date(y, m - 1, d).getTime();
  const START = 'When could you start a new job?', said = (question, answer, at = on(2026, 1, 5)) => find(question, [learned(question, answer, { updatedAt: at })], { now })?.answer ?? null;
  for (const a of ['January 12, 2026', '2026-01-12', '12.01.2026', '1/12/2026', '12 January 2026', 'Monday, 12 January 2026', 'from January 12, 2026', 'Jan 2026', '01/2026', '2026-01', 'mid-January', 'Q1 2026', '12. Januar 2026', 'Mitte Februar 2026', '12 janvier 2026', '12 de enero de 2026', '12 januari 2026', '12 gennaio 2026', '12 de março de 2026'])
    await t.test(`"${a}" is not given again`, () => assert.equal(said(START, a), null));
  for (const a of ['2027-03-15', 'March 15, 2027', '03/2027', 'December 29, 2026', '29/12/2026', 'Immediately', '2 weeks', 'As soon as you like', 'After my notice period of 3 months', 'March']) await t.test(`"${a}" is`, () => assert.equal(said(START, a, on(2026, 12, 1)), a));
  await t.test('whatever the question: it was ahead when they wrote it', () => assert.equal(said('Which day suits you for the assessment?', 'November 3, 2026', on(2026, 10, 20)), null));
  await t.test('a day that lay behind them already stays', () => assert.equal(said('When did you finish your training?', 'May 2019'), 'May 2019'));
  await t.test('unless the question asks for a day to come', () => assert.equal(said('Earliest possible start date', '2026-01-12', on(2026, 1, 13)), null));
  await t.test('"start" about the past', () => assert.equal(said('When did you start your current job?', '2021-03-01'), '2021-03-01'));
  await t.test('a text with a date in it is no date', () => { const text = 'I led the churn project until May 2026: I built the data model, trained two colleagues and presented the results.'; assert.equal(said('What are you proud of?', text), text); });
  await t.test('the next best answer takes its place', () => assert.equal(find(START, [learned(START, 'January 12, 2026', { updatedAt: on(2026, 1, 5) }), learned(START, '2 weeks after an offer', { updatedAt: on(2025, 1, 5) })], { now }).answer, '2 weeks after an offer'));
});

/** Numbers of papers, cards and accounts, passwords and codes. In every language Hasanify reads. */
const SECRETS = [
  'Enter the 6-digit code we sent to your email', 'Enter the code', 'Verify code', 'Confirmation code', 'Authentication code', 'Access code', 'One-time PIN', '2FA code', 'Two-step verification', 'Code from your authenticator app', 'Login code', 'Backup code', 'Bestätigungscode', 'Sicherheitscode', 'Code de vérification', 'Code de confirmation', 'Código de verificación', 'Código de verificação', 'Codice di verifica', 'Verificatiecode',
  'Passphrase', 'Pass phrase', 'Your PIN', '4-digit PIN', 'Passwort', 'Kennwort', 'Mot de passe', 'Contraseña', 'Senha', 'Palavra-passe', 'Wachtwoord', 'Parola d’ordine', 'Secret word', 'API key', 'Secret answer', 'What is your favorite teacher’s name?', 'What was the name of your first pet?', 'Mother’s maiden name',
  'Social #', 'SS#', 'SIN', 'SIN number', 'NI number', 'Identity number', 'Government-issued ID number', 'UAN number', 'DNI / NIE', 'NIF', 'TIN', 'TFN', 'A-Number', 'I-94 number', 'Work permit number', 'SEVIS ID', 'Steuernummer', 'Steuer-ID', 'Sozialversicherungsnummer', 'Personalausweisnummer', 'Numéro de sécurité sociale', 'Numéro fiscal', 'Número de la seguridad social', 'Número de identificación', 'Número de contribuinte', 'Codice fiscale', 'Burgerservicenummer', 'Rijksregisternummer', 'Numero della carta d’identità', 'CPF', 'Número de identidade',
  'Passport ID', 'Passport details', 'Reisepassnummer', 'Reisepass-Nr.', 'Numéro de passeport', 'Número de pasaporte', 'Número do passaporte', 'Numero di passaporto', 'Paspoortnummer', 'Driver license ID', 'DL number', 'DL #', 'License plate', 'Führerscheinnummer', 'Numéro de permis de conduire', 'Número de licencia de conducir', 'Rijbewijsnummer', 'Numero della patente', 'Número da carta de condução',
  'Geburtsort', 'Geburtsdatum', 'Date de naissance', 'Fecha de nacimiento', 'Geboortedatum', 'Data di nascita', 'Data de nascimento',
  'Debit card', 'Card no.', 'Card #', 'Card details', 'CVV2', 'CSC', 'MM/YY', 'Valid thru', 'Account no.', 'Account #', 'Acct #', 'BIC / SWIFT', 'UPI ID', 'IFSC code', 'PayPal email', 'Seed phrase', 'Recovery phrase', 'Kontonummer', 'Bankverbindung', 'Kreditkartennummer', 'Numéro de compte', 'Numéro de carte bancaire', 'Coordonnées bancaires', 'Número de cuenta', 'Número de tarjeta', 'Rekeningnummer', 'Creditcardnummer', 'Coordinate bancarie', 'Numero di conto', 'Número da conta', 'Número do cartão',
  'Please describe your disability', 'Health insurance number', 'Criminal record details', 'Krankenversicherungsnummer',
];
/** They have a word in common with those, and are ordinary questions. */
const NO_SECRETS = ['Do you have a valid passport?', 'Haben Sie einen Führerschein?', 'Haben Sie ein Auto?', '¿Puede trabajar sin patrocinio?', 'Waren Sie nie im Ausland?', 'Which languages do you code in?', 'How did you learn to code?', 'Do you know Swift?', 'Have you worked on pan-European projects?', 'Do you have experience in banking?', 'Do you have experience with PayPal integrations?', 'A number of our teams work in shifts. Is that fine?', 'How many accounts have you managed?', 'Do you agree to a dress code?', 'Combien d’années d’expérience avez-vous ?', '¿Cuántos años de experiencia tiene?'];
/** The number of a question, when its words were not found: the next form has another one under it. */
const NUMBERS = ['10.', '10)', '(a)', '1.2.3', 'Q10', 'Question 10', 'Question 3 of 8', 'Question #4', 'Frage 4', 'Pregunta 2', 'Vraag 7:', 'Task 12', 'Item 3b', 'No. 5'];
const NUMBERED = ['10. Prepares briefing papers for managers.', 'Question 3: Which tools do you use?', 'Level 3 support?', 'Do you know Office 365?', 'GCSE', '希望年収'];
/** What says which job this is, is true for this job alone. */
const THIS_JOB = ['Job ID', 'Job reference number', 'Requisition number', 'Requisition ID', 'Reference number', 'Position applied for', 'Which position are you applying for?', 'Stellennummer', 'Referenznummer', 'Kennziffer', 'Référence de l’offre'];

test('what an AI may know of all this', () => {
  const now = new Date(2026, 11, 29), ctx = { site: BOARD, employer: 'Initech' };
  const all = [typed('notice period', '2 weeks'), learned('Hobbies', 'Chess', { ctx }), learned('Have you ever worked for Initech?', 'Yes', { ctx }), learned('Details', 'Knee surgery'), learned('Reisepassnummer', 'C01X00T47'), learned('When could you start?', '2026-01-12'), learned('Which tools do you use?', '{company} reports')];
  assert.deepEqual(R.general(all, { company: 'Globex', job: { site: BOARD, employer: 'Globex' }, now }).map((c) => c.answer), ['2 weeks', 'Chess']);
  assert.deepEqual(R.general(all, { company: 'Initech', job: { site: BOARD, employer: 'Initech' }, now }).map((c) => c.answer), ['2 weeks', 'Chess', 'Yes']);
});

test('what must never be remembered', async (t) => {
  for (const q of SECRETS) await t.test(q, () => assert.equal(R.learnable(q), false));
  for (const q of THIS_JOB) await t.test(`about this job: ${q}`, () => assert.equal(R.learnable(q), false));
  for (const q of NUMBERS) await t.test(`only a number: ${q}`, () => assert.equal(R.learnable(q), false));
  for (const q of NUMBERED) await t.test(`a question with a number: ${q}`, () => assert.equal(R.learnable(q), true));
  for (const q of NO_SECRETS) await t.test(`fine: ${q}`, () => assert.equal(R.learnable(q), true));
  for (const a of ['4111 1111 1111 1111', '4111-1111-1111-1111', '078-05-1120', 'DE89 3704 0044 0532 0130 00']) await t.test(`the answer says it: ${a}`, () => assert.equal(R.learnable('Anything we should know?', a), false));
  for (const a of ['+1 512 555 0143', '110000', '2026-12-29', '12 34 56 78', '40-60 hours']) await t.test(`an ordinary number: ${a}`, () => assert.equal(R.learnable('Anything we should know?', a), true));
  await t.test('one that was remembered by an older version is not used', () => assert.equal(find('Reisepassnummer', [learned('Reisepassnummer', 'C01X00T47')]), null));
  for (const q of ['Password', 'Social Security Number', 'Date of birth', 'Bank account number', 'Passport number', "Driver's license number", 'Signature', 'Verification code', 'Credit card number', 'Captcha', 'Search jobs', 'Expiration date (MM/YY)']) await t.test(q, () => assert.equal(R.learnable(q), false));
  for (const q of ['Why do you want to work here?', 'Notice period', 'Do you have a driving licence?', 'What is your nationality?', 'How many people have you managed?']) await t.test(q, () => assert.equal(R.learnable(q), true));
});
