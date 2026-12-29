import { htmlPage } from '../../harness/pages.mjs';

/**
 * JazzHR application page (<company>.applytojob.com/apply/<id>/<slug>).
 *
 * A server-rendered page with jQuery. Markup, names, option values and the
 * behaviour below were read from live postings and from the site's public
 * /js/apply/submit-resume.js:
 *  - boxes are called resumator-<thing>-value, employer questions
 *    resumator-questionnaire[<number>] with the option "-- No answer --" whose
 *    value is "resumator_no_selection" (not empty);
 *  - the resume input is hidden until "Attach resume" is clicked;
 *  - date boxes are jQuery UI date pickers in the format yyyy-mm-dd: only
 *    digits and "-" can be typed;
 *  - the page's own check only looks for empty values, so "-- No answer --"
 *    in a required question is sent as it is.
 * Not reproduced: the reCAPTCHA at the end and the calendar pop-up.
 */
const star = (required) => (required ? '<i class="asterisk">*</i>' : '');
const label = (id, text, required) => `<label id='${id}-label' for='${id === 'resumator-resume' ? 'resumator-resume-value' : id.startsWith('resumator-questionnaire') ? id : `${id}-value`}' class='control-label'>${text}${star(required)}</label>`;
const row = (inner) => `<div class='form-group'> ${inner} </div>`;

/** A built-in question: resumator-<key>-value. */
export function box(key, text, { type = 'text', required, long, date, max } = {}) {
  const id = `resumator-${key}`;
  const attrs = `id='${id}-value' name='${id}-value' data-test='${id}-value'`;
  return row(label(id, text, required) + (long
    ? `<textarea ${attrs} class='form-control resumator-field resumator-textarea-medium' rows='5'></textarea>`
    : `<input type='${type}' ${attrs} value='' ${max ? `maxlength='${max}'` : ''} class='form-control${date ? ' resumator-datepicker' : ''}'/>`));
}

/** options: [value, text] pairs, or { group, options } for an optgroup. The first one is selected. */
const optionList = (options) => options.map((o) => (Array.isArray(o) ? `<option value='${o[0]}'>${o[1]}</option>` : `<optgroup label='${o.group}'>${optionList(o.options)}</optgroup>`)).join('');
export function menu(key, text, options, { required } = {}) {
  const id = `resumator-${key}`;
  return row(`${label(id, text, required)}<select id='${id}-value' name='${id}-value' class='form-control'>${optionList(options)}</select>`);
}

/** An employer question. */
export function ask(n, text, { options, long, required } = {}) {
  const id = `resumator-questionnaire-q${n}`;
  const attrs = `id="${id}" name="resumator-questionnaire[${n}]"`;
  const control = options
    ? `<select ${attrs} class="form-control resumator-select-field">${optionList([['resumator_no_selection', '-- No answer --'], ...options.map((o) => [o, o])])}</select>`
    : long ? `<textarea ${attrs} class="form-control resumator-field resumator-textarea-medium" rows="5"></textarea>`
      : `<input type="text" ${attrs} value="" class="form-control resumator-field resumator-textfield-small"/>`;
  return row(label(id, text, required) + control);
}

export const CONTACT = [
  box('firstname', 'First Name', { required: true }), box('lastname', 'Last Name', { required: true }),
  box('email', 'Email Address', { type: 'email', required: true }), box('phone', 'Phone', { type: 'tel', required: true, max: 50 }),
].join('\n');

export const ADDRESS = `<div class="form-group" id="resumator-address"><label id='resumator-address-label' for='resumator-address-value' class='control-label'>Address</label>
  <div class="resumator-input" id="resumator-address-field"><input type='text' id="resumator-address-value" name="resumator-address-value" placeholder="Address" class="form-control">
  <div class="row"><div class="col col-xs-5"><input type='text' id='resumator-city-value' name='resumator-city-value' placeholder="City" class="form-control"></div>
  <div class="col col-xs-4"><input type='text' id='resumator-state-value' name='resumator-state-value' placeholder="State/Province" class="form-control"></div>
  <div class="col col-xs-3"><input type='text' id='resumator-postal-value' name='resumator-postal-value' placeholder="Postal" class="form-control"></div></div></div></div>`;

export const RESUME_CHOICE = `<div id="resumator-resume" class='form-group'>${label('resumator-resume', 'Resume', true)}
  <div class="resumator-input" id="resumator-resume-field">
    <div id="resumator-resume-options" class="resumator-resume-text"><a id="resumator-choose-upload" class="resumator-resume-action" href="#">Attach resume</a> or <a id="resumator-choose-paste" class="resumator-resume-action" href="#">Paste resume</a></div>
    <div id="resumator-resume-upload-wrapper" class="none"><div class="resumator-resume-text">Attach resume file or <a id="resumator-resume-switch-paste" href="#">Paste resume</a></div>
      <input type="hidden" name="MAX_FILE_SIZE" value="20971520"><input type="file" id="resumator-resume-value" name="resumator-resume-value" class="form-control"></div>
    <div id="resumator-resume-paste-wrapper" class="resumator-resume-text none">Paste your resume here or <a id="resumator-resume-switch-upload" href="#">Attach resume file</a>
      <textarea name="resumator-resumetext-value" id="resumator-resumetext-value" class="form-control resumator-field" rows='5'></textarea></div>
  </div></div><textarea name="resumator-xml-value" id="resumator-xml-value" class="none"></textarea>`;

const SCRIPT = `
const $ = (id) => document.getElementById('resumator-' + id);
const show = (id, on) => $(id).classList.toggle('none', !on);
const on = (id, fn) => $(id).addEventListener('click', (e) => { e.preventDefault(); fn(); });
const upload = () => { show('resume-options', false); show('resume-paste-wrapper', false); show('resume-upload-wrapper', true); $('resumetext-value').value = ''; };
const paste = () => { show('resume-options', false); show('resume-upload-wrapper', false); show('resume-paste-wrapper', true); $('resume-value').value = ''; };
on('choose-upload', upload); on('resume-switch-upload', upload); on('choose-paste', paste); on('resume-switch-paste', paste);
// jQuery UI: "constrainInput" lets a person type only the characters of the date format.
for (const d of document.querySelectorAll('.resumator-datepicker')) d.addEventListener('keypress', (e) => { if (!/[0-9-]/.test(e.key) && e.key.length === 1) e.preventDefault(); });
document.getElementById('resumator-submit-resume').addEventListener('click', (e) => { e.preventDefault(); window.__submitted = 1; });
// What the employer will read: the chosen text; "No answer" and "Decline to answer" are no answers.
window.__answers = () => {
  const out = {};
  for (const el of document.getElementById('form_submit_new_resume').elements) {
    if (!el.name || el.type === 'hidden' || el.classList.contains('none')) continue;
    const key = el.name.replace(/^resumator-/, '').replace(/-value$/, '').replace(/^questionnaire\\[(.*)\\]$/, 'q$1');
    if (el.type === 'radio') { if (!(key in out)) out[key] = ''; if (el.checked) out[key] = el.value; }
    else if (el.type === 'file') out[key] = [...el.files].map((f) => f.name).join();
    else if (el.tagName === 'SELECT') out[key] = /^(0|resumator_no_selection)$/.test(el.value) ? '' : el.selectedOptions[0].textContent.trim();
    else out[key] = el.value;
  }
  return out;
};`;

export function jazzPage(fields, title) {
  return htmlPage(`
  <div class="container"><div class="job-header"><h1>${title}</h1><div id="resumator-job-location">Austin, TX</div><div id="resumator-job-employment">Full Time</div></div>
  <div id="job-description"><p>We are looking for a ${title} to join our team.</p></div>
  <div id="resumator-application"><h2>Apply for this Position</h2>
  <form action="/apply/a1B2c3D4e5/x" method="POST" data-test="form_submit_new_resume" id="form_submit_new_resume" enctype="multipart/form-data">
    <input type="hidden" id="dv_deputy" name="dv_deputy" value=""/><input type="hidden" name="form_id" value="submit_new_resume"/>
    <input type="hidden" name="resumator-job-value" id="resumator-job-value" value="a1B2c3D4e5"/><input type="hidden" name="resumator-source-value" id="resumator-source-value" value=""/>
    <div class='job-form-fields'>${fields}</div>
    <a href="#" id="resumator-submit-resume" class="btn btn-primary">Submit Application</a>
  </form></div></div><script>${SCRIPT}</script>`, {
    title: `${title} - Acme Analytics - Career Page`,
    head: `<style>body{font:15px sans-serif;margin:0}.container{width:640px;margin:24px auto}.form-group{margin:14px 0}.control-label{display:block;font-weight:bold}.form-control{width:100%;box-sizing:border-box;padding:6px}
    .row{display:flex;gap:8px;margin-top:8px}.none{display:none}.asterisk{color:#c00}#eeoc-fields label{display:inline}</style>`,
  });
}
