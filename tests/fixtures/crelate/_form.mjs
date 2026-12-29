/**
 * Crelate, candidate portal: jobs.crelate.com/portal/<agency>/job/apply/<id>, without a job …/job/apply/general, also /portal/v2/<agency>/….
 * A Vue 2 app with Kendo UI: the page draws itself after loading, and the later steps change the address without loading anything.
 *
 * From live forms of three agencies (and one general form): address, title, JSON-LD, headings, the short form with its hidden
 * "Middle Name", header, footer, the big button.
 * From the portal's public script: the agency's own questions, the consent switch, the two steps for US jobs, the thank-you
 * page, the messages. What matters for filling:
 *   lists   Yes/No and pick lists are all Kendo multi-selects, those for one answer with room for one
 *   dates   Kendo's date box. A `change` event writes the widget's own date back into it, so a date that is typed and then left
 *           is lost: it takes the calendar, or the Enter key
 *   steps   two more pages follow "Continue": gender and race, then protected veteran. Both thank you for applying although
 *           nothing has been sent yet; "Finish and Submit" on the last one sends it
 *   rating  five radio buttons with one and the same id
 * Never seen on a live form: questions of an agency's own. The widgets were recorded by adding such questions to a live page in my
 * own browser, with the site's own library (_kendo.js). Invented: agency, job, ids, the words of the questions, all longer texts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';

export const JOB = '7hq2invented0job0id0tests4k', ORG = 'fernhollow', COMPANY = 'Fernhollow Staffing';
export const at = (code = JOB) => `https://jobs.crelate.com/portal/${ORG}/job/apply/${code}`;
/** The id of question n, as the portal writes them. */
export const ID = (n) => `7c1d8a5e-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;

function app({ job, company, place, org, code, questions, consent, compliance }) {
  const model = { firstName: '', lastName: '', email: '', phone: '', resume: '', terms: false, gender: '', ethnicity: '', veteran: '', answers: {} }, handlers = {};
  const main = document.querySelector('#cr-main-content'), general = code === 'general';
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const star = '<span class="cr-required-indicator"> *</span>', must = (says) => `required="required" data-message="${says}" validationmessage="${says}"`;
  const box = (key, type, name, says, more = '') => `<div class="cr-form-item cr-form-item-halves-answer${more}"><strong>${name}</strong>${star} <input type="${type}" aria-label="Enter ${says}" title="Enter ${says}" placeholder="${says}" maxlength="400" id="${key}" name="${key}" ${must(`${name} is required`)} class="cr-form-textbox"></div>`;

  // ── The agency's own questions ──
  const list = (q, kind) => `<select id="${q.id}" name="${kind}-${q.id}" class="cr-form-select multiple" ${must('This field is required')}></select>`;
  const DRAW = {
    yesno: (q) => list(q, 'yesno'), single: (q) => list(q, 'single'), multi: (q) => list(q, 'multi'),
    long: (q) => `<textarea class="cr-form-textarea" placeholder="Maximum 2,000 characters" maxlength="2000" name="long-${q.id}" id="${q.id}" ${must('This field is required')}></textarea>`,
    currency: (q) => `<input type="number" maxlength="400" placeholder="0.00" name="currency-${q.id}" id="${q.id}" class="cr-form-textbox money" ${must('This field is required')}>`,
    date: (q) => `<input id="${q.id}" name="date-${q.id}" class="cr-form-date" ${must('This field is required')}>`,
    rating: (q) => `<div class="cr-custom-form-rating">${[1, 2, 3, 4, 5].map((v) => `<input type="radio" class="cr-custom-form-star" value="${v}" id="${q.id}" name="${q.id}"><i></i>`).join('')}<div class="cr-clear-rating" title="Clear this rating"></div></div>`,
  };
  const TYPE = { yesno: 'YesorNo', single: 'Picklist', multi: 'Picklist', long: 'LongAnswer', currency: 'Currency', date: 'Date', rating: 'Rating' };
  const item = (q) => `<div class="cr-form-item ${TYPE[q.type]}"><strong>${q.name}</strong>${q.type === 'rating' ? '' : star} ${q.help ? `<span class="cr-help-text">${q.help}</span>` : ''} ${DRAW[q.type](q)}</div>`;
  const rowsOf = (q) => (q.type === 'yesno' ? [['true', 'Yes'], ['false', 'No']] : q.options.map((t, i) => [`3f0b7c22-0000-4000-8000-${q.id.slice(-4)}000000${String(i).padStart(2, '0')}`, t]));
  function wire(q) {
    const el = document.getElementById(q.id);
    if (/yesno|single|multi/.test(q.type)) {
      const many = q.type === 'multi', widget = kendo.multiSelect(el, { rows: rowsOf(q), max: many ? null : 1, autoClose: !many, hint: q.help || (many ? 'Select Multiple Items' : 'Select an Item'), changed: () => handlers[q.id](), left: () => check(el) });
      handlers[q.id] = () => { model.answers[q.id] = widget.value().length ? widget.value() : null; check(el); };
    } else if (q.type === 'date') {
      const widget = kendo.datePicker(el, { changed: () => handlers[q.id]() });
      handlers[q.id] = () => { model.answers[q.id] = widget.value(); el.value = widget.text(); check(el); };
    } else if (q.type === 'rating') el.closest('div').addEventListener('change', (e) => { model.answers[q.id] = e.target.value; });
    else el.addEventListener('input', () => { model.answers[q.id] = el.value; });
  }
  document.addEventListener('change', (e) => handlers[e.target.id]?.());

  // ── Kendo's validator: looks at a box when it is left, and at all of them before the form goes on ──
  function check(n) {
    const ok = !n.required || n.type === 'checkbox' || (n.dataset.role === 'multiselect' ? model.answers[n.id]?.length > 0 : n.value.trim() !== ''), host = n.closest('.k-input') ?? n;
    let says = document.getElementById(`${n.name}-error`);
    if (!ok && !says) host.after(says = make(`<span class="k-form-error k-invalid-msg" data-for="${n.name}" id="${n.name}-error">${n.dataset.message}</span>`));
    says?.classList.toggle('k-hidden', ok); host.classList.toggle('k-invalid', !ok); host.classList.toggle('k-valid', ok);
    return ok;
  }
  const surface = (form, ...errors) => { form.querySelector('.cr-submission-errors')?.remove(); if (errors.length) { form.querySelector('.cr-submit-area').before(make(`<div class="cr-submission-errors" role="alert" tabindex="-1"><p><b>The following error(s) occurred:</b></p> <ul>${errors.map((t) => `<li>${t}</li>`).join('')}</ul></div>`)); form.querySelector('.cr-submission-errors').focus(); } };

  // ── The pages ──
  function to(name) {
    document.querySelectorAll('body > .k-popup, body > .k-animation-container').forEach((n) => n.remove());
    history.pushState({}, '', `/portal/${org}/job/${name}/${code}${name === 'applythanks' ? '?applicationId=00000000-0000-4000-8000-000000000001' : ''}`);
    PAGES[name]();
  }
  const send = () => { window.__submitted = (window.__submitted ?? 0) + 1; to('applythanks'); };
  const title = (t) => { document.title = `${t} | ${company}`; };
  const radios = (kind, one, name, labels, more = () => '') => labels.map((t, i) => `<div class="cr-eeoc-${one}-item" aria-label="Select ${t} as ${kind}" title="Select ${t} as ${kind}"><input id="${name}${i}" type="radio" name="${name}" required="required" value="${i}"> <label for="${name}${i}">&nbsp; <strong>${t}</strong>${more(t)}</label></div>`).join('');
  /** The form of a later step: a real submit button, so the browser itself asks for what is missing. */
  function step(id, says, inner, button, next) {
    main.replaceChildren(make(`<div class="cr-wrapper cr-header"><div></div> <section aria-label="${says}" class="cr-container"><div class="cr-application-container"><form method="post" id="${id}" enctype="multipart/form-data"><h1 class="cr-h1 cr-title cr-accent">${general ? 'Applying for General Consideration.' : `Thank you for applying to ${job} at ${company}`}</h1> ${inner} <div class="cr-submit-area"><input type="submit" id="submitButton" class="cr-portal-button cr-apply-now cr-h4" value="${button}"> </div></form></div></section></div>`));
    const form = main.querySelector('form');
    form.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); next(); });
    form.addEventListener('change', (e) => { model[{ eeocGender: 'gender', eeocEthnicity: 'ethnicity', vevraaVeteran: 'veteran' }[e.target.name]] = e.target.nextElementSibling.querySelector('strong').textContent; });
  }
  const PAGES = {
    apply() {
      const heading = general ? 'Apply for General Consideration' : `Apply To ${job}`;
      title(heading);
      main.replaceChildren(make(`<div id="cr-main" class="cr-wrapper"><section aria-label="Apply to this job" class="cr-container"><form method="post" id="submitForm" enctype="multipart/form-data" data-role="validator" novalidate="novalidate"><a href="/portal/${org}/job/${general ? 'apply' : code}" class="cr-back-link cr-link"> ${general ? 'Back to All Jobs' : 'Back to Job Details'} </a>
<div class="cr-application-container"><div class="cr-job-details"><div class="cr-job-details-header"><div><h1 class="cr-h1 cr-title cr-job-details-title cr-accent"> ${heading} </h1> ${general ? '' : `<h2 class="cr-h2"> ${company} - ${place} </h2>`}</div> <div class="clear"></div></div></div> <div class="clear"></div>
<div class="cr-form-container"><div id="standardQuestions" class="cr-form-section cr-standard-questions">${box('firstName', 'text', 'First Name', 'First Name')}
<div class="cr-form-item cr-form-item-halves-answer hideme"><strong>Middle Name</strong> <input type="text" id="middleName" placeholder="Middle Name (Required)" maxlength="400" name="middleName" autocomplete="off" class="cr-form-textbox"></div>
${box('lastName', 'text', 'Last Name', 'Last Name', ' cr-no-padding')}
<div class="cr-form-item cr-form-item file cr-no-padding"><strong>Resume - Upload your PDF/DOC/DOCX</strong>${star} <div class="cr-form-file-upload-container"><input type="file" id="file-uploadResume" name="file-uploadResume" aria-label="Resume Upload - Please upload your PDF/DOC/DOCX resume" title="Resume Upload - Please upload your PDF/DOC/DOCX resume" placeholder="Resume Upload - Please upload your PDF/DOC/DOCX resume" accept="application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document, application/msword" ${must('Resume is required')} class="cr-form-file-control"></div></div>
${box('email', 'email', 'Email', 'Email Address')}${box('phone', 'text', 'Phone', 'Phone Number', ' cr-no-padding')}</div>
${questions.length ? `<div class="cr-form-section cr-custom-questions"><hr style="width: 100%;"> <h2 class="cr-form-section-header">Screening</h2> ${questions.map(item).join('\n')}</div>` : ''}</div>
${consent ? `<div class="cr-form-checkbox"><label for="consent-terms-agreement" class="cr-consent-intro">I agree to the following terms:</label> <div class="cr-consent-terms"><p>${company} may keep these details and text me about jobs.</p></div> <div class="cr-consent-toggle"><input type="checkbox" id="consent-terms-agreement" name="short-checkbox" required="required"> <span class="cr-consent-knob"></span> <span>NO</span> <span>YES</span></div></div>` : ''}
<div class="cr-submit-area"><input type="button" id="submitButton" class="cr-portal-button cr-apply-now cr-h4" value="${compliance ? 'Continue' : 'SUBMIT APPLICATION'}"></div></div></form></section></div>`));
      const form = main.querySelector('form'), text = form.querySelectorAll('#standardQuestions input:not([type=file], #middleName)');
      questions.forEach(wire);
      text.forEach((n) => n.addEventListener('input', () => { model[n.id] = n.value; setTimeout(() => text.forEach((o) => { if (o.value !== model[o.id]) o.value = model[o.id]; })); })); // Vue draws the form again
      form.addEventListener('focusout', (e) => { if (e.target.matches('input:not([type=button], [data-validate=false]), textarea')) check(e.target); });
      form.querySelector('#consent-terms-agreement')?.addEventListener('change', (e) => { model.terms = e.target.checked; });
      form.querySelector('#submitButton').addEventListener('click', () => {
        const all = [...form.querySelectorAll('[required]')].map(check).every(Boolean);
        surface(form, ...(all ? [] : ['Form is not valid. Please review form for errors and submit again.']));
        if (!all || (consent && !model.terms)) return;
        model.resume = form.querySelector('input[type=file]').files[0].name;
        if (compliance) to('applyeeoc'); else send();
      });
      form.querySelector('#firstName').focus();
    },
    applyeeoc() {
      title(`EEOC ${general ? 'Apply for General Consideration' : `Apply To ${job}`}`);
      step('submitEEOCForm', 'Please fill out EEOC Questionnaire', `<h3 class="cr-h3">Equal Opportunity</h3> <p> ${company} is an Equal Opportunity Employer. </p> <p> Answering is voluntary, and the answers are kept apart from your application. </p> <hr> <h2 class="cr-h2">Gender:</h2> <div class="cr-eeoc-genders">${radios('Gender', 'gender', 'eeocGender', ['Male', 'Female', 'Decline to Identify'])}</div> <hr>
<h2 class="cr-h2">What is your race/ethnicity? Please select the race/ethnicity category with which you primarily identify.</h2> <div class="cr-eeoc-ethnicities">${radios('Ethnicity', 'ethnicity', 'eeocEthnicity', ['Hispanic or Latino', 'White', 'Black or African American', 'Native Hawaiian or Other Pacific Islander', 'Asian', 'American Indian or Alaska Native', 'Two or More Races', 'Decline to Self Identify'], (t) => ` <br>${/^Decline/.test(t) ? '' : `A person who says so: ${t}.`}`)}</div>`, 'Continue', () => to('applyvevraa'));
    },
    applyvevraa() {
      title(`VEVRAA ${general ? 'Apply for General Consideration' : `Apply To ${job}`}`);
      step('submitVEVRAAForm', 'VEVRAA Form', `<h3 class="cr-h3">Voluntary Self-Identification of “Protected” Veteran Status</h3> <h3 class="cr-h3">Why are you being asked to complete this form?</h3> <p> The employer works for the Government and has to ask. </p> <h3 class="cr-h3">What categories of veterans are “protected” by VEVRAA?</h3> <ol><li> disabled veterans </li><li> recently separated veterans </li><li> active duty wartime or campaign badge veterans </li><li> Armed Forces service medal veterans </li></ol> <hr> <h3 class="cr-h3">If you believe you belong to any of the categories of protected veterans please select the appropriate item below</h3>
<div class="cr-vevraa-veterans">${['I identify as one or more of the classifications of protected veteran listed above', 'I am not a protected veteran', 'Decline to Self Identify'].map((t, i) => `<div class="cr-vevraa-disability-item" aria-label="Select undefined as Disability" title="Select undefined as Disability"><input id="vevraaVeteran${t}" type="radio" name="vevraaVeteran" required="required" value="${i}"><label for="vevraaVeteran${t}">&nbsp; <strong>${t}</strong></label></div>`).join('')}</div>`, 'Finish and Submit', send);
    },
    applythanks() {
      title(general ? 'Thank you for applying for General Consideration' : `Thanks for Applying to ${job}`);
      main.replaceChildren(make(`<div class="cr-wrapper"><section class="cr-container" aria-label="Thank you"><a href="/portal/${org}" class="cr-back-link cr-link"> Back to All Jobs </a> <div class="cr-application-container"><h1 class="cr-h1 cr-title cr-accent"> ${general ? 'Thank you for applying for General Consideration' : `Thank you for applying to the ${job} position.`} </h1> <h3 class="cr-h3">Keep this application ID for future references:</h3> <strong>00000000-0000-4000-8000-000000000001</strong></div></section></div>`));
    },
  };
  setTimeout(PAGES.apply, 350);

  const words = (q) => { const v = model.answers[q.id]; return v instanceof Date ? [v.getFullYear(), v.getMonth() + 1, v.getDate()].map((n) => String(n).padStart(2, '0')).join('-') : Array.isArray(v) ? v.map((x) => rowsOf(q).find((r) => r[0] === x)[1]).join(', ') : v ?? ''; };
  /** What the site would send: its own model, not what the boxes show. */
  window.__answers = () => {
    const { answers, terms, resume, ...own } = model;
    return { ...own, resume: document.querySelector('#file-uploadResume')?.files[0]?.name ?? resume, middleName: document.querySelector('#middleName')?.value ?? '', ...Object.fromEntries(questions.map((q) => [q.key, words(q)])), ...(consent ? { terms: terms || '' } : {}) };
  };
}

const CSS = `<style>body{margin:0;font:14px/20px "Source Sans Pro",Arial,sans-serif}.cr-wrapper{max-width:940px;margin:0 auto;padding:10px}.hideme{display:none}.k-hidden{display:none!important}.cr-form-item{margin:12px 0}.cr-form-item strong{display:inline-block}.cr-form-textbox,.cr-form-textarea{display:block;width:420px;height:32px;box-sizing:border-box}.cr-form-textarea{height:80px}.cr-help-text{display:block;color:#666}
.k-input{display:inline-flex;align-items:center;width:450px;min-height:32px;border:1px solid #aaa;border-radius:4px;box-sizing:border-box}.k-input-values{display:flex;flex-wrap:wrap;flex:1 1 0%;gap:4px;padding:2px;min-width:0}.k-input-inner{flex:1;border:0;outline:0;min-width:40px;height:24px;font:inherit;background:none}.k-readonly{color:#777}.k-chip-list{display:inline-flex}.k-chip{display:inline-flex;border:1px solid #ccc;border-radius:4px;padding:2px 6px}.k-icon{display:inline-block;width:16px;height:16px}.k-clear-value{width:24px;text-align:center;cursor:default}.k-input-button{width:30px;height:28px}.k-form-error{display:block;color:#b00}.k-invalid{border-color:#b00}
.k-popup{background:#fff;border:1px solid #bbb;font-size:14px}.k-list-content{max-height:200px;overflow:auto;position:relative}.k-list-ul{list-style:none;margin:0;padding:0}.k-list-item{padding:4px 8px;cursor:pointer}.k-list-item.k-focus{outline:1px dotted #333}.k-list-item.k-selected{background:#cde}.k-calendar{width:266px}.k-hstack{display:flex}.k-calendar .k-button{cursor:pointer;padding:4px 8px}.k-calendar-nav-fast{flex:1;text-align:center}.k-calendar-view{overflow:hidden}.k-calendar-table{width:266px}.k-link{display:block;padding:4px;text-align:center;cursor:pointer}.k-other-month{color:#999}
.cr-custom-form-star{width:20px;height:20px}.cr-consent-toggle{position:relative;display:inline-block;width:120px;height:28px;border:1px solid #999}.cr-consent-toggle input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;z-index:1}.cr-eeoc-ethnicity-item,.cr-eeoc-gender-item,.cr-vevraa-disability-item{margin:8px 0}.cr-portal-button{padding:10px 24px}</style>`;

/** questions: { key, type, name, options?, help? }. compliance: a US job of an agency that asks for EEOC and VEVRAA. */
export const crelate = ({ job = 'Senior Data Analyst', company = COMPANY, place = 'Austin, TX, United States', org = ORG, code = JOB, questions = [], consent = false, compliance = false } = {}) => () => {
  const facts = { job, company, place, org, code, questions: questions.map((q, i) => ({ id: ID(i + 1), ...q })), consent, compliance };
  const known = code === 'general' ? '' : `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org/', '@type': 'JobPosting', title: job, hiringOrganization: { '@type': 'Organization', name: company }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: 'Austin', addressRegion: 'TX', addressCountry: 'United States' } } })}</script>`;
  return {
    html: htmlPage(`<header aria-label="Page Header"><div class="cr-wrapper cr-header"><span></span> <div id="cr-headerMain" class="cr-header-logo-image-only cr-container"><a href="/portal/${org}"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="${company}" width="120" height="40"></a></div></div></header>
<main aria-label="Page Content" id="cr-main-content"></main>
<footer aria-label="Page Footer" class="cr-footer"><div id="cr-footer" class="cr-wrapper"><hr class="cr-container"> <div id="cr-footerMain" class="cr-footer-container"><div class="cr-container"><div class="cr-footer-crelate"><a href="/portal/${org}/rss" title="Subscribe to an RSS feed of available jobs" class="cr-rss-button icon-rss cr-icon"></a> <span class="cr-powered-text">Powered by </span><a href="https://www.crelate.com/for-job-seekers" title="Crelate Recruiting Platform" class="cr-link cr-powered-link">Crelate Recruiting Platform</a></div></div></div></div></footer>
<script src="/dist/candidateportal/kendo.all.bundle.js"></script><script src="/dist/candidateportal/main.bundle.js"></script>`, { title: `${code === 'general' ? 'Apply for General Consideration' : `Apply To ${job}`} | ${company}`, head: `<meta name="viewport" content="width=device-width">${known}${CSS}` }).replace('<body>', '<body aria-label="Page Body" id="cr-app">'),
    routes: {
      '/dist/candidateportal/kendo.all.bundle.js': { body: fs.readFileSync(path.join(import.meta.dirname, '_kendo.js'), 'utf8'), type: 'text/javascript' },
      '/dist/candidateportal/main.bundle.js': { body: `(${app})(${JSON.stringify(facts)})`, type: 'text/javascript' },
    },
  };
};
