/**
 * Gravity Forms on three pages with "AJAX" switched on, the way the live form of a landscaping company worked: all pages stand
 * in the document, the others with display:none. "Next" posts the form into a hidden frame, and the answer REPLACES the whole
 * form: every box is a new element that shows what was sent. So "the applicant changed this" cannot be remembered by element.
 * Rebuilt from memory of the public scripts: the replacement and the confirmation text. The server is played by the page itself.
 */
import { byHand, cv, mustKnow, retype, wordpress } from '../wordpress/_site.mjs';
import { HIDE, field, script } from './_form.mjs';

const YN = ['Yes', 'No'], f = 3;
const pages = [
  [{ n: 1, t: 'name', q: 'Name', req: true }, { n: 2, t: 'email', q: 'Email', req: true }, { n: 3, t: 'phone', q: 'Phone', req: true }, { n: 4, t: 'address', q: 'Address', req: true }, { n: 5, t: 'text', q: 'LinkedIn profile' }],
  [{ n: 10, t: 'text', q: 'Position applied for' }, { n: 11, t: 'radio', q: 'Are you legally authorized to work in the United States?', options: YN, req: true }, { n: 12, t: 'radio', q: 'Will you now or in the future require sponsorship for employment visa status?', options: YN, req: true }, { n: 13, t: 'select', q: 'How did you hear about this position?', options: ['', 'Indeed', 'LinkedIn', 'Sign at the gate', 'Other'] }],
  [{ n: 20, t: 'fileupload', q: 'Resume', req: true }, { n: 21, t: 'textarea', q: 'Cover letter' }, { n: 22, t: 'checkbox', q: 'Consent', options: ['I agree to the privacy policy.'], req: true }],
];
const map = { first: 'input_1.3', last: 'input_1.6', email: 'input_2', phone: 'input_3', street: 'input_4.1', apt: 'input_4.2', city: 'input_4.3', state: 'input_4.4', zip: 'input_4.5', linkedin: 'input_5', position: 'input_10', authorized: 'input_11', sponsorship: 'input_12', source: 'input_13', resume: 'input_20', letter: 'input_21', consent: 'input_22.1', trap: 'input_9' };
const footer = (n) => `<div class="gform-page-footer gform_page_footer top_label">${n ? `<button type="button" id="gform_previous_button_${f}_${n}" class="gform_previous_button gform-theme-button gform-theme-button--secondary button" onclick="gform.submission.handleButtonClick(this);">Previous</button>` : ''}${n < 2 ? `<button type="button" id="gform_next_button_${f}_${n}" class="gform_next_button gform-theme-button button" onclick="gform.submission.handleButtonClick(this);">Next</button>` : `<button type="submit" id="gform_submit_button_${f}" class="gform_button button" onclick="gform.submission.handleButtonClick(this);">Submit</button>`}</div>`;
const form = `<div class="gf_browser_chrome gform_wrapper gform-theme gform-theme--foundation gform-theme--framework gform-theme--orbital" id="gform_wrapper_${f}"><div class="gform_heading"><h2 class="gform_title">Application</h2></div>
<form method="post" enctype="multipart/form-data" target="gform_ajax_frame_${f}" id="gform_${f}" action="/jobs/groundskeeper/#gf_${f}" novalidate=""><div id="gf_progressbar_wrapper_${f}" class="gf_progressbar_wrapper" data-start-at-zero=""><p class="gf_progressbar_title">Step <span class="gf_step_current_page">1</span> of <span class="gf_step_page_count">3</span></p></div>
<div class="gform-body gform_body">${pages.map((items, n) => `<div id="gform_page_${f}_${n + 1}" class="gform_page" style="display:${n ? 'none' : 'block'}"><div class="gform_page_fields"><div id="gform_fields_${f}${n ? `_${n + 1}` : ''}" class="gform_fields top_label form_sublabel_below">${n ? '' : field(f, { n: 9, t: 'honeypot' })}${items.map((i) => field(f, i)).join('')}</div></div>${footer(n)}</div>`).join('')}</div></form></div>`;
const site = `<script>
(() => {
  const kept = {}; let at = 1;
  const read = () => { for (const el of document.getElementById('gform_${f}').elements) { if (!el.name) continue; if (el.type === 'file') { if (el.files[0]) kept[el.name] = el.files[0].name; } else if (/radio|checkbox/.test(el.type)) { if (el.checked) kept[el.name] = el.value; else if (el.type === 'checkbox') delete kept[el.name]; } else kept[el.name] = el.value; } return kept; };
  const show = (n) => {
    const box = document.createElement('div'); box.innerHTML = document.getElementById('server').innerHTML;
    for (const el of box.querySelectorAll('input,select,textarea')) { const v = kept[el.name]; if (v == null || el.type === 'file') continue; if (/radio|checkbox/.test(el.type)) el.toggleAttribute('checked', el.value === v); else if (el.localName === 'select') for (const o of el.options) o.toggleAttribute('selected', o.value === v); else if (el.localName === 'textarea') el.textContent = v; else el.setAttribute('value', v); }
    box.querySelectorAll('.gform_page').forEach((p, k) => { p.style.display = k === n - 1 ? 'block' : 'none'; });
    box.querySelector('.gf_step_current_page').textContent = n; at = n;
    document.getElementById('gform_wrapper_${f}').replaceWith(...box.childNodes);
  };
  window.gform = { submission: { handleButtonClick(button) {
    read(); button.disabled = true;
    const to = /previous/.test(button.id) ? at - 1 : at + 1;
    setTimeout(() => { if (to < 4) return show(to); window.__submitted = 1; document.getElementById('gform_wrapper_${f}').outerHTML = '<div id="gform_confirmation_wrapper_${f}" class="gform_confirmation_wrapper"><div id="gform_confirmation_message_${f}" class="gform_confirmation_message">Thanks for contacting us! We will get in touch with you shortly.</div></div>'; }, 600);
  } } };
  window.__answers = () => { if (document.getElementById('gform_${f}')) read(); return Object.fromEntries(Object.entries(${JSON.stringify(map)}).map(([k, n]) => [k, kept[n] ?? ''])); };
})();</script>`;
const next = (n) => `#gform_next_button_${f}_${n}`;
const arrives = (p, sel) => p.waitForSelector(sel, { visible: true, timeout: 5000 });

export default {
  name: 'Gravity Forms — three pages, the form is replaced at every step',
  url: 'https://www.marlowfinchgardens.com/jobs/groundskeeper/', submits: true,
  page: wordpress({ site: 'Marlow &amp; Finch Gardens', title: 'Groundskeeper', intro: '<p>Full time, Austin. You keep three parks in shape.</p>', head: HIDE, body: `${form}<iframe style="display:none;width:0;height:0" name="gform_ajax_frame_${f}" id="gform_ajax_frame_${f}" title="This iframe contains the logic required to handle Ajax powered Gravity Forms."></iframe><template id="server">${form}</template>`, foot: script(f, {}) + site }),
  expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: '(512) 555-0143', street: '1200 Barton Springs Rd', apt: 'Apt 4B', city: 'Round Rock', state: 'Texas', zip: '78704', position: 'Groundskeeper', authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn', resume: 'Jordan_Testwell_Resume.pdf', letter: /analytics team grow/, consent: 'I agree to the privacy policy.' },
  blank: ['linkedin', 'trap'],
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: { city: 'Austin', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example' } }, 'page 1');
    await mustKnow(tab, problems, { company: /^Marlow (&|and) Finch Gardens$/, title: 'Groundskeeper' });
    await retype(p, `#input_${f}_4_3`, 'Round Rock');
    await retype(p, `#input_${f}_5`, '');
    await tab.settle();
    await p.click(next(0));
    await arrives(p, `#input_${f}_10`);
    await tab.settle();
    await check({ expect: { authorized: 'Yes', source: 'LinkedIn' } }, 'page 2, by itself');
    // Back to page 1: its boxes are new elements that show what was sent.
    await p.click(`#gform_previous_button_${f}_1`);
    await arrives(p, `#input_${f}_4_3`);
    await tab.settle();
    await check({ expect: { city: 'Round Rock', linkedin: '' } }, 'back on page 1');
    await tab.fill();
    await check({ expect: { city: 'Round Rock', linkedin: '' } }, 'back on page 1, Autofill pressed again');
    await p.click(next(0));
    await arrives(p, `#input_${f}_10`);
    await tab.settle();
    await p.click(next(1));
    await arrives(p, `#input_${f}_20`);
    await tab.settle();
    await check({ expect: { resume: 'Jordan_Testwell_Resume.pdf' }, blank: ['consent'] }, 'page 3, by itself');
    await p.click(`#choice_${f}_22_1`); // the applicant agrees; without that the assistant would hold the "Submit" back
    await p.click(`#gform_submit_button_${f}`);
    await arrives(p, '.gform_confirmation_message');
    await new Promise((r) => setTimeout(r, 1500));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].title !== 'Groundskeeper') problems.push(`tracker: expected one application for Groundskeeper, got ${JSON.stringify(apps.map((a) => [a.company, a.title, a.status]))}`);
  },
  async human(p) {
    await byHand(p, { [`#input_${f}_1_3`]: 'Jordan', [`#input_${f}_1_6`]: 'Testwell', [`#input_${f}_2`]: 'jordan.testwell@example.com', [`#input_${f}_3`]: '5125550143', [`#input_${f}_4_1`]: '1200 Barton Springs Rd', [`#input_${f}_4_2`]: 'Apt 4B', [`#input_${f}_4_3`]: 'Round Rock', [`#input_${f}_4_4`]: 'Texas', [`#input_${f}_4_5`]: '78704' });
    await p.click(next(0));
    await arrives(p, `#input_${f}_10`);
    await byHand(p, { [`#input_${f}_10`]: 'Groundskeeper', [`#choice_${f}_11_0`]: true, [`#choice_${f}_12_1`]: true, [`#input_${f}_13`]: 'LinkedIn' });
    await p.click(next(1));
    await arrives(p, `#input_${f}_20`);
    await byHand(p, { [`#input_${f}_20`]: cv(), [`#input_${f}_21`]: 'I would love to help your analytics team grow.', [`#choice_${f}_22_1`]: true });
    await p.click(`#gform_submit_button_${f}`);
    await arrives(p, '.gform_confirmation_message');
  },
};
