import { ashby, system } from './_form.mjs';

/**
 * Ashby's education history control. It is built from the site's public script
 * (class names, ids, texts, placeholders and logic are the script's own); no
 * live form that shows it was found, so the nesting of the plain wrappers is
 * approximate. School is an autocomplete, each date is a month menu and a year
 * menu without any label of their own, and "+ Add Education" adds an entry
 * whose boxes repeat the ids of the first one.
 */
const questions = [
  system('name', { type: 'text', title: 'Full Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
  system('email', { type: 'email', title: 'Email', want: 'jordan.testwell@example.com' }),
  { key: 'education', type: 'education', title: 'Education', required: false },
];

const SCHOOLS = [
  { school: 'University of Texas at Austin', degree: 'Master of Science', major: 'Statistics', start: '2016-08', end: '2018-05' },
  { school: 'Texas State University', degree: 'Bachelor of Science', major: 'Mathematics', start: '2012-08', end: '2016-05' },
];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const add = (page) => page.click('.ashby-application-form-input-education-add');

const human = (count) => async (page) => {
  await page.type('#_systemfield_name', 'Jordan Testwell');
  await page.type('#_systemfield_email', 'jordan.testwell@example.com');
  for (const [n, want] of SCHOOLS.slice(0, count).entries()) {
    if (n) await add(page);
    await wait(100);
    const entry = (await page.$$('.ashby-application-form-input-education-entry'))[n];
    await (await entry.$('input[role=combobox]')).type(want.school);
    await page.waitForFunction((t) => document.querySelector('[role=option]')?.textContent === t, {}, want.school);
    await page.click('[role=option]');
    await (await entry.$('input[id$=-degree]')).type(want.degree);
    await (await entry.$('input[id$=-major]')).type(want.major);
    const menus = await entry.$$('select');
    for (const [i, v] of [...want.start.split('-').reverse(), ...want.end.split('-').reverse()].entries()) { await menus[i].select(String(+v)); await wait(60); }
  }
  await wait(700);
};

const page = (name, count, rest) => {
  const base = ashby({ name, url: 'https://jobs.ashbyhq.com/acme/5e7f2a90-3b4c-4b1a-8d6f-1f2e3d4c5b6a/application', questions });
  const answers = SCHOOLS.slice(0, count).flatMap((s, i) => Object.entries(s).map(([k, v]) => [`education${i + 1}_${k}`, v]));
  return { ...base, expect: { ...base.expect, ...Object.fromEntries(answers) }, blank: [...base.blank, ...SCHOOLS.slice(0, count).map((_, i) => `education${i + 1}_current`)], human: human(count), ...rest };
};

export default [
  page('Ashby — education history', 1),
  page('Ashby — education history, second entry added by the user', 2, { before: async (tab) => { await add(tab.page); await wait(200); } }),
];
