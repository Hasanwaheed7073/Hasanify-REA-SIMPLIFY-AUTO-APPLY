import { withoutExtension } from '../ashby/_form.mjs';
import { concludis, fill, JOB, next, URL_FORM } from './_form.mjs';

const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
const me = { FirstName: 'Jordan', LastName: 'Testwell', email: 'jordan.testwell@example.com' }, person = { ...me, tel: '+1 512 555 0143' };
const consents = ['datenschutzok', 'application_plus', 'handicap_flag', 'handicap_text'];
const url = (lang) => `${URL_FORM}&lang=${lang}`;
/** The place of work isn't in the profile: nothing, or the applicant's own city; a state alone is no answer to "Stadt/Region". */
const wish = { where: (v) => v === '' || /Austin/.test(v), salary: /110[.,' ]?000/, start: /15\.0?3\.2027|15\. März 2027|2027-03-15|March 15,? 2027/, german: (v) => ['', 'Keine'].includes(v) };

export default [{
  name: 'concludis — German form, step by step',
  url: url('de_DE'), ...concludis('de'),
  async steps(tab, { check, problems }) {
    const { page } = tab, [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.title !== JOB || !/^Kornfeld/i.test(info.company) || !/concludis/i.test(info.ats)) problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
    await check({ expect: { ...me, tel: callable, whatsapp_consent: '0' }, blank: ['sex', 'title', ...consents] }, 'step 1, personal data');
    await next(page); await tab.fill(); await tab.settle({ quiet: 2000 });
    await check({ expect: { step: '2', documents: 'Jordan_Testwell_Resume.pdf', documentType: 'Lebenslauf' } }, 'step 2, documents');
    const now = await tab.answers();
    if (!now.documents) await fill(page, { document: 'Lebenslauf' }); else if (now.documentType !== 'Lebenslauf') { await page.focus('.ipt-filetype'); await page.keyboard.type('Lebe'); await page.keyboard.press('Tab'); }
    await next(page); await tab.fill(); await tab.settle({ quiet: 1500 });
    await check({ expect: { step: '3', ...wish } }, 'step 3, questions');
    await fill(page, { where: 'Berlin' }); await next(page); await tab.fill(); await tab.settle({ quiet: 1500 });
    await check({ expect: { step: '4', where: 'Berlin', is_employee_referral: (v) => v === '' || v === '0', check_underage: '1', whatsapp_consent: '0' }, blank: consents }, 'step 4, sending');
    await fill(page, { is_employee_referral: 'Nein' }); await tab.settle({ quiet: 1500 }); await tab.fill(); await tab.settle({ quiet: 1500 }); // now the site asks for the source
  },
  expect: { quelle: '15', shown_quelle: 'LinkedIn', documents: 'Jordan_Testwell_Resume.pdf', documentType: 'Lebenslauf', is_employee_referral: '0', whatsapp_consent: '0' }, blank: consents,
  async human(page) {
    await fill(page, person); await next(page); await fill(page, { document: 'Lebenslauf' }); await next(page);
    await fill(page, { where: 'Austin, Texas', salary: '110000', start: '15.03.2027', german: 'Keine' }); await next(page);
    await fill(page, { is_employee_referral: 'Nein', quelle: 'LinkedIn', check_underage: 'Ja, ich bin' });
  },
}, {
  name: 'concludis — English form: "Title" beside "Salutation" is an academic title, not the job',
  url: url('en_GB'), ...concludis('en'),
  async steps(tab, { check, problems }) {
    const { page } = tab, [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.title !== JOB || !/^Kornfeld/i.test(info.company)) problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
    await check({ expect: { ...me, tel: callable }, blank: ['sex', 'title'] }, 'step 1, personal data');
    await next(page); await fill(page, { document: 'Lebenslauf' }); await next(page); await fill(page, { where: 'Berlin' }); await next(page);
    await fill(page, { is_employee_referral: 'No' }); await tab.settle({ quiet: 1500 }); await tab.fill(); await tab.settle({ quiet: 1500 });
  },
  expect: { step: '4', quelle: '15', shown_quelle: 'LinkedIn', check_underage: '1', whatsapp_consent: '0' }, blank: ['title', ...consents],
  async human(page) {
    await fill(page, person); await next(page); await fill(page, { document: 'Lebenslauf' }); await next(page); await fill(page, { where: 'Austin, Texas' }); await next(page);
    await fill(page, { is_employee_referral: 'No', quelle: 'LinkedIn', check_underage: 'Yes, I am' });
  },
}, {
  name: 'concludis — what the applicant changes afterwards stays that way, also in the steps before',
  url: url('de_DE'), ...concludis('de'),
  async steps(tab, { check }) {
    const { page } = tab;
    await fill(page, { FirstName: 'Jo', tel: '' }); await next(page); await fill(page, { document: 'Anschreiben' }); await page.focus('.ipt-filetype'); await page.keyboard.type('Lebe'); await page.keyboard.press('Tab');
    await next(page); await tab.fill(); await fill(page, { where: 'Berlin', salary: '60000', start: '' }); await next(page);
    await fill(page, { is_employee_referral: 'Nein' }); await tab.fill(); await tab.settle({ quiet: 1200 }); await fill(page, { quelle: 'XING.de' });
    const mine = { FirstName: 'Jo', tel: '', email: me.email, documents: 'Jordan_Testwell_Resume.pdf', documentType: 'Lebenslauf', where: 'Berlin', salary: '60000', start: '', quelle: '14', shown_quelle: 'XING.de', is_employee_referral: '0' };
    await tab.settle({ quiet: 2500 }); await check({ expect: mine }, 'changed by the applicant');
    await tab.fill(); await tab.settle({ quiet: 1200 }); await check({ expect: mine }, 'filled again in the last step');
    for (let i = 0; i < 3; i++) { await page.click('.concludis-headline'); await page.click('.prev'); await tab.fill(); }
    await tab.settle({ quiet: 1200 }); await check({ expect: { ...mine, step: '1' } }, 'back in the first step, filled again');
    const sent = await tab.chrome.storage('hasanify.applications'); if ((sent ?? []).length) throw new Error(`nothing was sent, but the tracker has ${JSON.stringify(sent).slice(0, 200)}`);
  },
  expect: {}, human: (page) => fill(page, person),
}, {
  name: 'concludis — a list that was opened but not answered has no answer in the next step, and none is remembered',
  url: url('de_DE'), ...concludis('de'), settings: { learningMode: 'auto' },
  async steps(tab, { problems }) {
    const { page } = tab;
    await next(page); await fill(page, { document: 'Lebenslauf' }); await next(page); await tab.fill(); await fill(page, { where: 'Berlin' });
    await page.click('.selectize-input'); await new Promise((r) => setTimeout(r, 250)); // looks at the choices and picks none
    await next(page); await tab.settle({ quiet: 1800 }); // the step with the list is hidden now
    const row = (await tab.summary()).report.find((r) => /Deutschkenntnisse/.test(r.label));
    if (row?.answered) problems.push(`assistant: "Haben Sie Deutschkenntnisse?" was not answered, but counts as answered${row.learn ? `, to be remembered: ${JSON.stringify(row.learn)}` : ''}`);
    const kept = JSON.stringify((await tab.chrome.storage('hasanify.profile'))['hasanify.profile'] ?? {}).match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)?"question":"Haben Sie Deutschkenntnisse\?"[^{}]*\}/)?.[0];
    if (kept) problems.push(`remembered for later applications: ${kept.slice(0, 160)}`);
  },
  expect: { german: '', where: 'Berlin' },
  async human(page) { await fill(page, person); await next(page); await fill(page, { document: 'Lebenslauf' }); await next(page); await fill(page, { where: 'Berlin' }); await page.click('.selectize-input'); await next(page); },
}, {
  name: 'concludis — the form is filled without pressing the button',
  url: url('de_DE'), ...concludis('de'), auto: true, expect: me,
  async human(page, tab) { await withoutExtension(page, tab); await fill(page, me); },
}];
