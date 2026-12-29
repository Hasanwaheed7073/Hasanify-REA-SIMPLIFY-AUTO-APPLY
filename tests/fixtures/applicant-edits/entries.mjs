/**
 * Jobs that are opened with "Add experience", written into one small form and kept with "Save" (as on HiBob, SmartRecruiters, Manatal …).
 * A kept job is only shown as text. The applicant gives the first one another title, saves it, and the older job is still to come.
 * A plain page of an employer's own site; no particular system.
 */
import { htmlPage } from '../../harness/pages.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BOXES = [['title', 'Job title'], ['company', 'Company'], ['start', 'Start date (MM/YYYY)'], ['end', 'End date (MM/YYYY)']];

const page = htmlPage(`<main><h1>Senior Data Analyst</h1><p>Austin, Texas, United States</p><form>
${[['first', 'First name'], ['last', 'Last name'], ['email', 'Email']].map(([id, label]) => `<p><label for="${id}">${label} *</label><br><input id="${id}" name="${id}"></p>`).join('\n')}
<section><h3>Work experience</h3><div id="kept"></div><div id="editor"></div><button type="button" id="add">Add experience</button></section>
<p><button type="submit">Submit application</button></p></form></main>
<script>
  const jobs = [], at = (id) => document.getElementById(id), boxes = ${JSON.stringify(BOXES)};
  const shut = () => { at('editor').innerHTML = ''; at('add').hidden = false; };
  at('add').addEventListener('click', () => {
    at('add').hidden = true;
    at('editor').innerHTML = boxes.map(([k, label]) => '<p><label for="w-' + k + '">' + label + '</label><br><input type="text" id="w-' + k + '"></p>').join('')
      + '<p><label><input type="checkbox" id="w-now"> I currently work here</label></p><button type="button" id="save">Save</button> <button type="button" id="cancel">Cancel</button>';
    at('w-now').addEventListener('change', () => { at('w-end').disabled = at('w-now').checked; });
    at('cancel').addEventListener('click', shut);
    at('save').addEventListener('click', () => {
      const v = (k) => at('w-' + k).value.trim();
      if (!v('title') || !v('company')) return;
      jobs.push([v('title'), v('company'), v('start'), at('w-now').checked ? 'now' : v('end')].join(' | '));
      const card = document.createElement('div'); card.className = 'card';
      for (const text of [v('title'), v('company')]) { const line = document.createElement('p'); line.textContent = text; card.append(line); }
      at('kept').append(card); shut();
    });
  });
  document.forms[0].addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = 1; });
  window.__answers = () => ({ first: at('first').value, last: at('last').value, email: at('email').value, jobs });
</script>`, { title: 'Senior Data Analyst - Acme Observatory' });

const me = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com' };
const NOW = /^Senior Data Analyst \| Northwind Analytics \| 0?3\/2021 \| now$/, BEFORE = /^Data Analyst \| Contoso Retail \| 0?6\/2018 \| 0?2\/2021$/;
async function contact(p) { for (const [id, text] of Object.entries(me)) { await p.click(`#${id}`); await p.keyboard.type(text); } }
async function job(p, title, company, start, end) {
  await p.click('#add');
  for (const [k, text] of [['title', title], ['company', company], ['start', start]]) { await p.click(`#w-${k}`); await p.keyboard.type(text); }
  if (end) { await p.click('#w-end'); await p.keyboard.type(end); } else await p.click('#w-now');
  await p.click('#save');
}

export default [{
  name: 'The applicant changes — jobs behind "Add experience" and "Save": both are added, once each',
  url: 'https://careers.acmeobservatory.example/jobs/senior-data-analyst/apply',
  page,
  expect: { ...me, jobs: (v) => v.length === 2 && NOW.test(v[0]) && BEFORE.test(v[1]) },
  async human(p) { await contact(p); await job(p, 'Senior Data Analyst', 'Northwind Analytics', '03/2021'); await job(p, 'Data Analyst', 'Contoso Retail', '06/2018', '02/2021'); },
}, {
  name: 'The applicant changes — the title of the first job, then saves it: the next one is the older job, not the same one again',
  url: 'https://careers.acmeobservatory.example/jobs/senior-data-analyst/apply',
  page,
  // The older job may come by itself or be left to the applicant. The first one must not come twice.
  expect: { ...me, jobs: (v) => v.length > 0 && /^Lead Data Analyst \| Northwind Analytics \| 0?3\/2021 \| now$/.test(v[0]) && v.slice(1).every((x) => BEFORE.test(x)) },
  async before(tab) { await tab.page.waitForSelector('#add'); await tab.page.click('#add'); await tab.page.waitForSelector('#w-title'); },
  async steps(tab, { problems }) {
    const p = tab.page;
    await tab.settle({ quiet: 800 });
    const company = await p.$eval('#w-company', (e) => e.value);
    if (company !== 'Northwind Analytics') problems.push(`the job the applicant opened was filled with "${company}"`);
    await p.click('#w-title', { count: 3 }); await p.keyboard.type('Lead Data Analyst');
    await wait(1200);
    await tab.fill(); // pressed again with the job still open
    await tab.settle({ quiet: 800 });
    await p.click('#save');
    await tab.settle({ quiet: 2000 });
  },
  async human(p) { await contact(p); await job(p, 'Lead Data Analyst', 'Northwind Analytics', '03/2021'); await job(p, 'Data Analyst', 'Contoso Retail', '06/2018', '02/2021'); },
}];
