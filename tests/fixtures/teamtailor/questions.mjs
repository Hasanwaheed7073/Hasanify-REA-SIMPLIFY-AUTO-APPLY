import { answer, choice, coverLetter, dropdown, personal, teamtailor, yesNo } from './_parts.mjs';

const typed = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: /^\+1 ?512.?555.?0143$/ };
const about = async (page) => {
  await page.type('#candidate_first_name', 'Jordan');
  await page.type('#candidate_last_name', 'Testwell');
  await page.type('#candidate_email', 'jordan.testwell@example.com');
  await page.type('#candidate_phone', '+15125550143');
};
const say = (page, n, v) => page.click(`input[name="candidate[answers_attributes][${n}][boolean]"][value="${v}"]`);

/**
 * A US job. Two "qualifying" questions unlock the rest of the form (until both
 * are "Yes" it is greyed out: aria-disabled, no mouse, tabindex -1). A question
 * with many options becomes a menu button; the real checkboxes stay hidden.
 */
const us = {
  name: 'Teamtailor — US job: qualifying questions, language menu, skill years',
  url: 'https://acme.teamtailor.com/jobs/8706432-senior-data-analyst-austin/applications/new',
  page: teamtailor({
    gate: yesNo(0, 'Are you authorized to work in the country listed?', { qualifying: true }) + yesNo(1, 'Are you based in Austin?', { qualifying: true }),
    questions: answer(2, 'How many years of B2B SaaS Experience do you have?', { kind: 'number' })
      + yesNo(3, 'Do you have experience working at a startup or fast paced working environment?')
      + answer(4, 'What are your salary expectations, including base and bonus? Are you flexible if we discuss compensation options?', { kind: 'textarea' })
      + dropdown(5, 'Please indicate the languages you speak fluently?', ['Spanish', 'Portuguese', 'French', 'Swedish', 'German', 'Dutch', 'English', 'Lithuanian', 'Latvian', 'Polish', 'Mandarin', 'Cantonese'])
      + answer(6, 'What are your relevant skills/experience for this position?', { kind: 'textarea' })
      + yesNo(7, 'Visa Sponsorship Required?', { desc: 'Do you now or will you in the future require visa sponsorship?' })
      + answer(8, 'Desired salary?', { kind: 'number', required: false })
      + answer(9, 'Referred by?', { required: false })
      + yesNo(10, 'Verify Info Accurate &amp; Complete', { desc: 'I certify that all of the above information is true and complete, and I understand that any falsification may result in denial of employment.' }),
    rest: personal() + coverLetter,
  }),
  expect: { ...typed, q0: 'true', q1: 'true', q4: /110[, ]?000/, q5: 'English', q7: 'false', q8: '110000', cover_letter: /^Dear Hiring Team/ },
  // Years of one particular experience, opinions, essays, "referred by", certifications and consents are the applicant's.
  blank: ['q2', 'q3', 'q6', 'q9', 'q10', 'consent_given', 'consent_given_future_jobs'],
  // A required question that stays empty must be on the assistant's "needs you" list. (The page says "*" and, for screen readers, "Required".)
  async steps(tab, { problems }) {
    const { attention } = await tab.summary();
    if (!attention.some((a) => /startup or fast paced/.test(a.label))) problems.push('assistant: the empty required question "Do you have experience working at a startup…" is not listed as needing the user');
  },
  async human(page) {
    await say(page, 0, 'true');
    await say(page, 1, 'true');
    await page.type('#candidate_answers_attributes_4_text', '110,000 USD per year');
    await page.click('#trigger-dropdown-08a5ee75');
    for (const item of await page.$$('#dropdown-08a5ee75 [role=menuitemcheckbox]')) if (await item.evaluate((e) => e.textContent.trim() === 'English')) await item.click();
    await page.click('h1');
    await say(page, 7, 'false');
    await page.type('#candidate_answers_attributes_8_number', '110000');
    await about(page);
    await page.type('#candidate_job_applications_attributes_0_cover_letter', 'Dear Hiring Team,\n\nI would love to help.');
  },
};

const PLACES = [
  { place_id: 'gp-austin-1200', description: '1200 Barton Springs Road, Austin, TX, USA', address: '1200 Barton Springs Road', city: 'Austin', state: 'Texas', zip: '78704', country: 'United States' },
  { place_id: 'gp-creek-1200', description: '1200 Barton Creek Boulevard, Austin, TX, USA', address: '1200 Barton Creek Boulevard', city: 'Austin', state: 'Texas', zip: '78735', country: 'United States' },
  { place_id: 'gp-austin', description: 'Austin, TX, USA', address: '', city: 'Austin', state: 'Texas', zip: '', country: 'United States' },
];
/** Like the real lookup: every typed word must start a word of the place; "Rd" finds "Road". */
const words = (s) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w === 'rd' ? 'road' : w));
const find = (q) => PLACES.filter((p) => { const have = words(p.description); return words(q).every((w) => have.some((h) => h.startsWith(w))); });
const json = (data, delay) => ({ type: 'application/json', delay, body: JSON.stringify(data) });

/**
 * A job in Switzerland: the phone widget starts at +41, so the number needs its
 * country code; the address is looked up on the server while typing, and the
 * site only learns the place when a suggestion is chosen.
 */
const europe = {
  name: 'Teamtailor — European job: foreign phone default, address lookup, EU questions',
  url: 'https://career.acme.example/jobs/8895255-data-analyst-zurich/applications/new',
  page: teamtailor({
    questions: choice(0, 'Locations', ['Gothenburg', 'London', 'Zurich'], { multi: true, name: 'candidate[location_ids][]' })
      + answer(1, 'What is your current country of residence?')
      + yesNo(2, 'Do you currently possess the legal right to work in the EU?')
      + choice(3, 'Are you currently an Acme employee?', ['Yes, I currently work at Acme', 'No, but I have previously worked at Acme', 'No, I have never worked at Acme'])
      + choice(4, 'How did you learn about this opportunity?', ['Social media ad (Instagram/Facebook)', 'LinkedIn', 'Friends/Family', 'Current employee shared personally or via social network post', 'Looked for on job boards', 'Other'])
      + yesNo(5, 'Are you comfortable working with English as primary language?')
      + answer(6, 'Why are you applying for this particular position?', { kind: 'textarea' }),
    rest: personal({ country: 'ch', address: true }) + coverLetter,
  }),
  routes: {
    '/location_suggestions/autocomplete': (req) => json({ predictions: find(JSON.parse(req.postData()).input).map((p) => ({ place_id: p.place_id, description: p.description })) }, 180),
    '/location_suggestions/place_details': (req) => json(PLACES.find((p) => p.place_id === JSON.parse(req.postData()).place_id), 120),
  },
  expect: {
    ...typed, q1: /^United States/, q4: 'LinkedIn', cover_letter: /^Dear Hiring Team/,
    q3: (v) => !v || v === 'No, I have never worked at Acme', q5: (v) => !v || v === 'true',
    location_place_id: 'gp-austin-1200', location_city: 'Austin', location_country: 'United States',
  },
  // A named place outside the USA: a legal statement the profile doesn't cover. Which office: the applicant's choice.
  blank: ['q2', 'location_ids', 'q6', 'phone_invalid', 'consent_given', 'consent_given_future_jobs'],
  async human(page) {
    await page.type('#candidate_answers_attributes_1_text', 'United States');
    await page.click('#candidate_answers_attributes_4_choice_2');
    await about(page);
    await page.type('#candidate_location', '1200 Barton Spr', { delay: 25 });
    await (await page.waitForSelector('#id_74432344-location-listbox [role=option]', { visible: true })).click();
    await page.waitForFunction(() => document.querySelector('#candidate_city').value);
    await page.type('#candidate_job_applications_attributes_0_cover_letter', 'Dear Hiring Team,\n\nI would love to help.');
  },
};

export default [us, europe];
