/**
 * Homerun's application form: https://<company>.homerun.co/<job>/<lang>/apply (AngularJS 1).
 *
 * From the real pages: the markup and class names, four panes in one <form> ("Next: Questions" and "Next: Preview" have no
 * type attribute, the last button is "Submit your application"), "?&step=2" in the address, one label for both address lines
 * (the second box only points to it with aria-labelledby), answers as buttons with a letter in front, every list of them drawn
 * twice (one column for phones, two columns for desktops), consent drawn twice with the same id, the honeypot, the ALTCHA box
 * that stays out of sight, and that nothing carries a `required` attribute: a star in the label is all.
 * From memory: how the hidden panes are hidden, what a chosen lettered button shows instead of its letter, the file list.
 *
 * AngularJS keeps the answers in its own object: a text box reaches it on `input` or `change` (trimmed), a tick box on
 * `change`, a button on `click`. The preview prints that object, not the boxes.
 *
 *   homerun({ company, title, lang, personal: [{ name, label, required, type, second }], areas: [{ name, label }], photo, resume,
 *             questions: [{ key, id, kind: text|area|yesno|one|many|file, label, required, options }], consent })
 */
import { htmlPage } from '../../harness/pages.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const star = (f) => (f.required ? ' *' : '');

const box = (f) => `<li${f.half ? ' class="input-half"' : ''}> <label${f.second ? ` id="${f.name}_label"` : ''} for="${f.name}"> ${esc(f.label)}${star(f)} </label>
  <input id="${f.name}" type="${f.type ?? 'text'}" name="${f.name}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''} ng-model="formData.${f.name}" class="ng-pristine ng-untouched ng-valid ng-empty">
  ${f.second ? `<input type="text" name="${f.second}" ng-model="formData.${f.second}" aria-labelledby="${f.name}_label" class="ng-pristine ng-untouched ng-valid ng-empty">` : ''}</li>`;

const letter = (i) => String.fromCharCode(65 + i);
const answer = (q, text, i) => `<div class="button-cell"> <button class="answer-button" name="questions[${q.id}]" data-answer="${esc(text)}" type="button"><span class="ng-scope"> <span class="button-icon"> <span class="letter">${letter(i)}</span>
  <span class="button-text">${esc(text)}</span> </span> </span></button> </div>`;
const rows = (list, n) => list.reduce((out, x, i) => { if (i % n) out.at(-1).push(x); else out.push([x]); return out; }, []).map((r) => `<div class="button-row"> ${r.join('\n')} </div>`).join('\n');

const KIND = {
  text: (q) => `<input type="text" id="questions-${q.id}" name="questions[${q.id}]" ng-model="formData.questions[${q.id}]" class="ng-pristine ng-untouched ng-valid ng-empty">`,
  area: (q) => `<textarea id="questions-${q.id}" name="questions[${q.id}]" class="short ng-pristine ng-untouched ng-valid ng-empty" ng-model="formData.questions[${q.id}]"></textarea>`,
  yesno: (q) => `<div class="button-grid yes-no"> <div class="button-row"> ${['Yes', 'No'].map((t) => `<div class="button-cell"> <button class="answer-button yes-no" name="questions[${q.id}]" data-answer="${t.toLowerCase()}" type="button"> <span>${t}<span> </span></span> </button> </div>`).join('\n')} </div> </div>`,
  one: (q) => [['one-column-table', 1], ['two-column-table', 2]].map(([c, n]) => `<div class="${c}"> <div class="button-grid"> ${rows(q.options.map((t, i) => answer(q, t, i)), n)} </div> </div>`).join('\n'),
  file: (q) => `<div class="question-container"> <div class="file-drop"> <input type="file" id="question-${q.id}_files" multiple data-files="${q.key}" aria-labelledby="question-${q.id}_files_select"> <p>Drop your files here or...</p>
    <div class="answer-button selected"> <div id="question-${q.id}_files_select" class="overlay" role="button" aria-controls="question-${q.id}_files" tabindex="0"> Select files </div> </div> </div> </div>`,
};
KIND.many = KIND.one;
const question = (q) => `<div class="question-container"> <label for="questions-${q.id}" class="question"> ${esc(q.label)}${star(q)} </label>\n ${KIND[q.kind](q)} </div>`;

const consentBox = (text) => `<label for="consent" class="checkbox-container"> <input id="consent" type="checkbox" name="consent" ng-model="formData.consent" class="ng-pristine ng-untouched ng-valid ng-empty">
  <i class="checkbox icon-filled-check-4" aria-controls="consent" tabindex="0"></i> <span>${esc(text)}</span> </label>`;
const footer = (n, text, last) => `<footer class="tab-controls"> ${n ? '<button type="button" class="tab-control prev" aria-label="Return to previous step"><span>‹</span></button>' : ''}
  <button${last ? ' type="submit"' : ''} class="tab-control ${n ? '' : 'full-width '}next"> <span>${text}</span> </button> </footer>`;
const pane = (n, inner, foot, cls = '') => `<div class="tab-pane ${n ? 'inactive' : 'active'}${cls}"> <div class="tab-transition-container"> <div class="center-container"> ${inner} </div> </div> ${foot} </div>`;

const CSS = `body{font:15px sans-serif;margin:0} .apply-form-container{width:540px;margin:40px auto} .ng-hide,.nav-tabs,.altcha,.one-column-table,.mobile-submit{display:none!important} ul{list-style:none;padding:0} li label,.question{display:block;margin-top:14px}
  .tab-pane.inactive{visibility:hidden;position:absolute;height:0;overflow:hidden} .button-row{display:flex;gap:10px;margin:8px 0} .button-cell{width:235px} .answer-button{width:100%;min-height:36px;border-radius:18px;border:1px solid #ddd;background:#fff;text-align:left} .selected{background:#0091ff;color:#fff}
  .form-layout input,textarea,.question-container>input{width:460px;height:28px;box-sizing:border-box} textarea{height:90px} .file-drop{position:relative;padding:20px;background:#fafafa;text-align:center} .file-drop input{position:absolute;opacity:0;width:0;height:0} #photo_file{display:none} .checkbox-container input{display:none} .checkbox{display:inline-block;width:18px;height:18px;border:1px solid #999} .checkbox-container.on .checkbox{background:#0091ff}`;

/** Runs in the page. */
function controller(cfg) {
  const $ = (s, root = document) => [...root.querySelectorAll(s)], form = document.forms.applyForm;
  const data = { questions: {}, files: { resume: [] } }, panes = $('.tab-pane');
  for (const q of cfg.questions) { data.questions[q.id] = q.kind === 'many' ? [] : ''; if (q.kind === 'file') data.files[q.key] = []; }
  const at = (m) => /questions\[(\d+)\]/.exec(m)?.[1];
  const get = (m) => (at(m) ? data.questions[at(m)] : data[m.split('.')[1]]);
  const set = (m, v) => { if (at(m)) data.questions[at(m)] = v; else data[m.split('.')[1]] = v; digest(); };
  /** What AngularJS does after every change: every binding on the page follows the object. */
  function digest() {
    for (const e of $('[ng-model]')) {
      const v = get(e.getAttribute('ng-model'));
      if (e.type === 'checkbox') { e.checked = !!v; e.parentElement.classList.toggle('on', !!v); } else if ((v ?? '') !== e.value.trim()) e.value = v ?? '';
    }
    for (const b of $('.answer-button[data-answer]')) {
      const on = [].concat(data.questions[at(b.name)]).includes(b.dataset.answer), icon = b.querySelector('.letter');
      b.classList.toggle('selected', on);
      if (icon) icon.textContent = on ? '✓' : String.fromCharCode(65 + cfg.questions.find((q) => String(q.id) === at(b.name)).options.indexOf(b.dataset.answer));
    }
    for (const [k, n] of Object.entries({ name: `${data.first_name ?? ''} ${data.last_name ?? ''}`, mail: data.email, place: [data.city, data.country].filter(Boolean).join(', ') })) for (const e of $(`[data-bind=${k}]`)) e.textContent = n ?? '';
    for (const [k, list] of Object.entries(data.files)) for (const e of $(`[data-list=${k}]`)) e.innerHTML = list.map((f) => `<p class="file"><span>${f}</span> <a href="javascript:void(0)">remove</a></p>`).join('');
  }
  for (const e of $('[ng-model]')) {
    const model = e.getAttribute('ng-model');
    if (e.type === 'checkbox') e.addEventListener('change', () => set(model, e.checked));
    else for (const type of ['input', 'change']) e.addEventListener(type, () => { if (get(model) !== e.value.trim()) set(model, e.value.trim()); e.classList.replace('ng-pristine', 'ng-dirty'); });
  }
  let step = 0;
  const go = (n) => { step = n; panes.forEach((p, i) => { p.classList.toggle('active', i === n); p.classList.toggle('inactive', i !== n); }); history.replaceState(null, '', `${location.pathname}?&step=${n + 1}`); scrollTo(0, 0); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, [role=button], .btn-change');
    if (!b) return;
    if (b.dataset.answer) {
      const id = at(b.name), many = Array.isArray(data.questions[id]), had = [].concat(data.questions[id]).includes(b.dataset.answer);
      data.questions[id] = many ? (had ? data.questions[id].filter((x) => x !== b.dataset.answer) : [...data.questions[id], b.dataset.answer]) : b.dataset.answer;
      digest();
    } else if (b.matches('.next:not([type=submit])')) { e.preventDefault(); go(step + 1); } else if (b.matches('.prev')) go(step - 1); else if (b.matches('.btn-change')) go(0); else if (b.getAttribute('aria-controls')?.endsWith('_files')) document.getElementById(b.getAttribute('aria-controls')).click();
  });
  // The file goes to the server at once; the box is empty again before the answer comes.
  for (const e of $('input[type=file]')) e.addEventListener('change', () => {
    const names = [...e.files].map((f) => f.name), k = e.dataset.files;
    e.value = '';
    if (!names.length) return;
    if (!k) { data.photo = names[0]; return; }
    setTimeout(() => { data.files[k].push(...names); digest(); }, 350);
  });
  go(0); digest();
  window.__answers = () => {
    const out = {};
    for (const e of $('[ng-model]')) { const m = e.getAttribute('ng-model'); if (!at(m)) out[m.split('.')[1]] = get(m) ?? ''; }
    for (const q of cfg.questions) out[q.key] = q.kind === 'file' ? data.files[q.key] : data.questions[q.id];
    return { ...out, resume: data.files.resume, photo: data.photo ?? '', step: step + 1, trap: form.querySelector('#homerun_required').value, robot: form.querySelector('altcha-widget input').checked ? 'ticked' : '' };
  };
}

export function homerun({ company, title, lang = 'en', personal, areas = [], photo = false, resume = '*', questions, consent = '' }) {
  const files = resume ? `<div class="resume-files"> <label for="resume_files" class="label"> Upload your resume ${resume} </label> <div class="question-container"> <div data-list="resume"></div> <div class="file-drop"> <input type="file" id="resume_files" multiple data-files="resume" aria-labelledby="resume_files_select">
    <p>Drop your files here or...</p> <div class="answer-button selected"> <div id="resume_files_select" class="overlay" role="button" aria-controls="resume_files" tabindex="0"> Select files </div> </div> </div> </div> </div>` : '';
  const picture = photo ? `<div class="profile-photo-box"> <figure class="avatar"></figure> <div> <label for="photo_file" class="interface"> <input type="file" accept="image/png, image/jpeg" id="photo_file"> <i class="button" role="button" aria-controls="photo_file" tabindex="0">Select a file</i> </label> </div> <p class="interface">Add your photo</p> </div>` : '';
  const preview = `<h1>Preview</h1> <p class="intro">Is the information you have submitted correct?</p> <article class="preview-block"> <header class="preview-header"> <h2>Personal information</h2> <a href="javascript:void(0);" class="button btn-light btn-change">change</a> </header>
    <div class="preview-content"> <p class="name" data-bind="name"></p> <p class="interface" data-bind="mail"></p> <p class="interface" data-bind="place"></p> </div> </article> <article class="preview-block"> <header class="preview-header"> <h2>Questions</h2> </header>
    <div class="preview-content"> ${questions.map((q) => `<div class="preview-question"> <p class="question"> ${esc(q.label)}${star(q)} </p> </div>`).join('\n')} </div> </article> ${consent ? consentBox(consent) : ''}`;
  const body = `<nav class="progressbar questions"> <ul class="nav nav-tabs"> <li class="active"><a>1 Personal info</a></li> <li><a>2 Questions</a></li> <li><a>3 Preview</a></li> <li><a>4 Submit</a></li> </ul> </nav>
  <main> <a href="mailto:?subject=${encodeURIComponent(title)}" class="btn btn-default apply-later"> Apply later: e-mail this link </a> <div class="apply-form-container"> <figure class="logo"></figure>
  <form novalidate class="tab-content apply-form show has-logo ng-valid" name="applyForm" method="post">
    <div id="homerun_required_SgHGixDbX5s8xXZL_wrap" style="display:none" aria-hidden="true"> <input id="homerun_required" name="homerun_required_SgHGixDbX5s8xXZL" type="text" value="" autocomplete="nope" tabindex="-1"> <input id="homerun_valid_form" name="valid_from" type="text" value="eyJpdiI6IkdBZk9KQnR1" autocomplete="off" tabindex="-1"> </div>
    <altcha-widget auto="off"> <div class="altcha"> <div class="altcha-checkbox"><input type="checkbox" id="altcha-checkbox-e060972691" name=""></div> <label for="altcha-checkbox-e060972691">I’m not a robot</label> </div> </altcha-widget>
    ${pane(0, `<h1>${esc(title)}</h1> <p class="intro">Let us get to know you a bit better by sharing your basic info.</p> <ul class="form-layout"> ${personal.filter((f) => !f.late).map(box).join('\n')} </ul> ${picture} <ul class="form-layout"> ${personal.filter((f) => f.late).map(box).join('\n')} </ul>
      ${areas.map((f) => `<div class="question-container"> <label for="${f.name}" class="label"> ${esc(f.label)}${star(f)} </label> <textarea id="${f.name}" name="${f.name}" class="short ng-pristine ng-untouched ng-valid ng-empty" ng-model="formData.${f.name}"></textarea> </div>`).join('\n')} ${files}`, footer(0, 'Next: Questions'))}
    ${pane(1, `<h1>Questions</h1> <p class="intro">Here are some questions for you.</p> ${questions.map(question).join('\n')}`, footer(1, 'Next: Preview'))}
    ${pane(2, preview, footer(2, 'Submit your application', true), ' preview-pane')}
    ${pane(3, '<div class="ng-hide"> <h1>Your application<br> has been submitted!</h1> <p class="intro">Expect a response shortly after we have reviewed your application.</p> </div>', '')}
    <div class="mobile-submit tab-controls"> <div class="center-container"> ${consent ? consentBox(consent) : ''} </div> <button type="submit" class="tab-control next"> <span>Submit your application</span> </button> </div>
  </form> </div> </main>
  <div id="homerun-cookie-banner"><div role="region" aria-label="Cookie Consent notice"><p id="cookie-banner-description">We use cookies. <a tabindex="0">Learn more</a></p> <button class="CookieBanner__btn CookieBanner__btnDecline">Decline</button> <button class="CookieBanner__btn CookieBanner__btnAccept">Accept</button></div></div>
  <script>(${controller})(${JSON.stringify({ questions })})</script>`;
  return htmlPage(body, { title: `${title} - ${company}`, head: `<style>${CSS}</style>` }).replace('<html lang="en">', `<html lang="${lang.slice(0, 2)}">`);
}

/** The boxes most employers keep; Homerun lets them switch each one on, off or to required. */
export const BASIC = [
  { name: 'first_name', label: 'First name', required: true, half: true }, { name: 'last_name', label: 'Last name', required: true, half: true }, { name: 'email', label: 'E-mail address', required: true, type: 'email' },
];

/** What a person does (fairness checks). */
export const by = {
  async type(page, name, text) { const e = await page.$(`.tab-pane.active [name="${name}"]`); await e.click(); await page.keyboard.type(text); },
  async pick(page, id, text) { const e = (await page.evaluateHandle((n, t) => [...document.querySelectorAll(`.answer-button[name="questions[${n}]"]`)].find((b) => b.getClientRects().length && b.dataset.answer === t), id, text)).asElement(); await e.click(); },
  async next(page) { await page.click('.tab-pane.active .next'); },
};
