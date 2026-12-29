/**
 * The embedded application form. A company puts <div id="grnhse_app"> on its own
 * career page; Greenhouse's script turns that into an iframe on another domain:
 * job-boards.greenhouse.io/embed/job_app?for=<company>&token=<job>. Companies also
 * link to that address directly. The employer's name is only in the query string
 * and in the title, the path is the same for everybody.
 * Third page: a normal board address. Its token is often the name run together
 * ("northpeaklabs"); the proper name is in the title "Job Application for … at …".
 */
import { htmlPage } from '../../harness/pages.mjs';
import { BASICS, basics, board, choose, services, upload, write } from './_board.mjs';

const FORM = 'https://job-boards.greenhouse.io/embed/job_app';
const why = (company) => ({ key: 'why', id: 43000003, label: `Why do you want to work at ${company}?`, type: 'textarea', required: true });
const questions = [
  { key: 'linkedin', id: 43000001, label: 'LinkedIn Profile', type: 'text' },
  { key: 'authorized', id: 43000002, label: 'Are you legally authorized to work in the United States?', required: true, options: ['Yes', 'No'] },
];
const form = board({ embedded: true, company: 'Northpeak', board: 'northpeak', location: 'required', questions: [...questions, why('Northpeak')] });
const answer = (company) => `${company} builds the maps I use every weekend.`;

const base = {
  // An answer the applicant saved earlier; {company} stands for the employer of the application at hand.
  profile: { customAnswers: [{ question: 'why do you want to work at', answer: '{company} builds the maps I use every weekend.', source: 'manual' }] },
  routes: services({ board: 'northpeak' }),
  expect: { ...BASICS, location: 'Austin, Texas, United States', resume: 'Jordan_Testwell_Resume.pdf', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', authorized: 'Yes', why: answer('Northpeak') },
};
/** "Which employer is this?" decides the wording above, the application list and the wrong-company warning. */
const employer = (company) => async (tab, { problems }) => {
  const names = (await tab.chrome.storage('hasanify.companies'))['hasanify.companies'] ?? [];
  if (names.length !== 1 || (names[0]?.name ?? names[0]) !== company) problems.push(`remembered employer: expected "${company}", got ${JSON.stringify(names)}`);
};
const byHand = async (where, company = 'Northpeak') => {
  await basics(where);
  await choose(where, 'candidate-location', 'Austin, Texas, United States', 'Austin');
  await upload(where, 'resume');
  await write(where, '43000001', base.expect.linkedin);
  await choose(where, '43000002', 'Yes');
  await write(where, '43000003', answer(company));
};

export default [
  {
    ...base, name: 'Greenhouse — form in an iframe on the company\'s own site', url: 'https://www.northpeak.example/careers/open-positions?gh_jid=5550106001',
    page: async () => {
      const inner = await form();
      return {
        html: htmlPage(`<header><a href="/">Northpeak</a> <form role="search" action="/search"><input type="search" name="q" placeholder="Search northpeak.example" aria-label="Search"></form></header>
          <main><h1>Senior Data Analyst</h1><p>Join the maps team.</p><div id="grnhse_app"></div></main>
          <footer><form action="/newsletter"><label for="nl">Get our newsletter</label><input id="nl" type="email" name="newsletter" placeholder="Email address"><button>Subscribe</button></form></footer>
          <script src="https://boards.greenhouse.io/embed/job_board/js?for=northpeak"></script>`, { title: 'Senior Data Analyst | Northpeak' }),
        routes: {
          'https://boards.greenhouse.io/embed/job_board/js': { type: 'text/javascript', body: `(() => { const f = document.createElement('iframe'); Object.assign(f, { id: 'grnhse_iframe', width: '100%', title: 'Greenhouse Job Board', allow: 'geolocation', src: '${FORM}?for=northpeak&validityToken=AbC123&token=5550106001' }); f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0'); f.style.height = '1500px'; document.getElementById('grnhse_app').append(f); })();` },
          [FORM]: { body: inner.html, type: 'text/html; charset=utf-8' }, ...inner.routes,
        },
      };
    },
    blank: ['q', 'newsletter'],
    steps: employer('Northpeak'),
    human: async (page) => { await byHand(await (await page.waitForSelector('#grnhse_iframe')).contentFrame()); },
  },
  {
    ...base, name: 'Greenhouse — embed address opened on its own', url: `${FORM}?for=northpeak&token=5550106001`,
    page: form, steps: employer('Northpeak'), human: (page) => byHand(page),
  },
  {
    ...base, name: 'Greenhouse — board address with the company name run together', url: 'https://job-boards.greenhouse.io/northpeaklabs/jobs/5550106002',
    page: board({ company: 'Northpeak Labs', board: 'northpeaklabs', location: 'required', questions: [...questions, why('Northpeak Labs')] }),
    routes: services({ board: 'northpeaklabs' }), expect: { ...base.expect, why: answer('Northpeak Labs') },
    steps: employer('Northpeak Labs'), human: (page) => byHand(page, 'Northpeak Labs'),
  },
];
