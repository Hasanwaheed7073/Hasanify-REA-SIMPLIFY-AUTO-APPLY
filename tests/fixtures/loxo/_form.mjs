/**
 * Loxo (staffing CRM): app.loxo.co/job/<base64 of "<agency number>-<random>">/form?source_type=app
 *
 * Seen on three live forms: the address, "<job> | <agency>" as document title and no heading at all, the order and the
 * tags of every question (labels without `for`, the text of a choice loose behind its box), the consent block, and
 * <better-file-input> with its second, never shown file box of the same name. Read from the page's public script: that
 * element is a React component in an open shadow root. Its onChange ADDS the chosen files to its own list and empties the
 * box at once, and only when the form is sent are the files of that list added to the form data. So the box always looks
 * empty, and every further "change" adds one more copy of the file.
 */
import { appPage } from '../../harness/pages.mjs';

const STAR = '<span style="color:#F05854">*</span>';
let n = 804900;
const q = (label, inner, { required = true, id = '' } = {}) => `<div><label${id ? ` for="${id}"` : ''}>${label}</label> ${required ? STAR : ''}${inner}</div><br>`;
export const text = (name, label) => q(label, `<br><input ${'required'} type="text" name="${name}" value="">`);
export const area = (name, label, o = {}) => q(label, `<textarea ${o.required === false ? '' : 'required'} name="${name}" id="${name}" rows="4"></textarea>`, { ...o, id: name });
const choices = (type, name, label, options) => q(label, `<br><div class="options">${options.map((o) => `<input ${type === 'radio' ? 'required' : ''} type="${type}" name="${name}${type === 'checkbox' ? '[]' : ''}" id="${name}_option_${++n}" value="${n}" data-says="${o}">\n ${o} <br>`).join('')}</div>`);
export const radios = (name, label, options) => choices('radio', name, label, options);
export const boxes = (name, label, options) => choices('checkbox', name, label, options);

const APP = `
import React from 'react';
import { createRoot } from 'react-dom/client';
class Files extends React.Component {
  state = { files: [] };
  box = React.createRef();
  componentDidUpdate() { this.props.onChange(this.state.files); }
  add(list) { this.setState((s) => ({ files: [...s.files, ...list] })); }
  render() {
    return <><div className="_3hmsj">{this.state.files.map((f, i) => <div className="_ueaka" style={{ display: 'inline-block', margin: 8, padding: '4px 0', border: '1px solid #ccc' }} key={i}><i className="fa fa-file-text-o" />{f.name}<button className="fa fa-times-circle" style={{ minWidth: 18, minHeight: 18 }} onClick={() => this.setState((s) => ({ files: s.files.filter((x, j) => j !== i) }))} /></div>)}</div>
      <button className="_4i5kng" style={{ width: '100%', minHeight: 60 }} onClick={() => this.box.current.click()} onDrop={(e) => { e.preventDefault(); this.add([...e.dataTransfer.files]); }} onDragOver={(e) => e.preventDefault()}><div className="_3hmsj"><i className="fa fa-lg fa-file-text-o" />Upload File{this.props.isRequired && <span className="_arah5c">*</span>}</div></button>
      <input type="file" ref={this.box} style={{ display: 'none' }} multiple onChange={(e) => { const chosen = [...(e.target.files ?? [])]; this.add(chosen); e.target.value = ''; }} /></>;
  }
}
customElements.define('better-file-input', class extends HTMLElement {
  static formAssociated = true;
  constructor() { super(); this.inside = this.attachInternals(); }
  connectedCallback() {
    const root = this.attachShadow({ mode: 'open' }), host = document.createElement('span');
    let files = [];
    root.appendChild(host);
    createRoot(host).render(<Files isRequired={this.getAttribute('required') !== null} onChange={(f) => { files = f; }} />);
    this.inside.form.addEventListener('formdata', (e) => files.forEach((f) => e.formData.append(this.getAttribute('name'), f)));
  }
});
const old = document.querySelector('better-file-input input[type=file]'); // the page's older script: the button takes the name of the file
old.addEventListener('change', () => { old.previousElementSibling.value = old.files[0]?.name ?? ''; });
const form = document.querySelector('form');
form.addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1; });
window.__answers = () => {
  const out = {};
  for (const [k, v] of new FormData(form)) { // choices are sent as numbers: here by their words
    const says = typeof v === 'string' ? form.querySelector('[name="' + k + '"][value="' + CSS.escape(v) + '"][data-says]')?.dataset.says ?? v : v.name;
    if (says) (out[k.replace('[]', '')] ??= []).push(says);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length > 1 ? v : v[0]]));
};
`;

export const loxo = ({ agency = 'Fernwood Talent', job = 'Senior Data Analyst', questions = [], short = 'Fernwood' } = {}) => () => appPage(APP, {
  title: `${job} | ${agency}`,
  head: '<link rel="stylesheet" href="https://d33yba6thzipq8.cloudfront.net/legacy_application-8f978e9f.css"><style>.hidden{display:none}.form-control{display:block;width:420px;padding:8px}textarea{width:420px}.job-apply-form{max-width:640px;margin:30px auto;padding:20px;font:15px sans-serif}</style>',
  body: `<section><div class="job-apply-form-wrapper"><div><img class="logo" src="data:," alt=""></div><div class="job-apply-form">
<form action="/job/MTIzNDUtZmVybndvb2RhYmNkZWZnaA==/finish?source_type=app" autocomplete="off" enctype="multipart/form-data" method="POST" onsubmit="document.querySelector('.job-apply-button').disabled = true;">
<div style="display:flex;flex-direction:column;gap:.5rem"><input type="hidden" name="authenticity_token" value="x"><input type="hidden" name="source_type_id" value="386169">
<input class="form-control input-lg" type="text" name="name" placeholder="Your Full Name" title="Your Full Name" value="">
<input class="form-control input-lg" type="text" name="email" placeholder="Your Email Address" title="Your Email Address" value="">
<input class="form-control input-lg" type="text" name="phone" placeholder="Your Phone Number" title="Your Phone Number" value="">
<better-file-input name="resume_uploaded_file[]" required><input class="btn btn-file-upload btn-success" type="button" value="Upload Resume"><input class="hidden" name="resume_uploaded_file[]" type="file" multiple="true"><input class="hidden" name="resume_source_type_id" type="hidden" value="386169"></better-file-input></div>
${questions.length ? `<div class="custom-questions"><input type="hidden" name="form_template_id" value="17285">${questions.join('')}</div>` : ''}
<div style="position:relative"><div style="display:flex;gap:.5rem"><input type="checkbox" name="contact_consent" id="contact-consent-box"><label for="contact-consent-box" id="contact-consent-label"><span style="display:flex;align-items:center">Yes, ${short} can contact me about job opportunities.</span></label></div>
<div style="font-size:.75rem;opacity:50%">I may receive phone/text communications about career opportunities. Message and data rates may apply. I can opt-out at any time by texting STOP. See <a href="https://loxo.co/privacy-policy" target="_blank">the privacy policy</a>.</div></div>
<input type="submit" value="Apply" class="job-apply-button"></form></div><div class="powered-by-loxo"><span>Powered by</span></div></div></section>`,
});

export const AT = 'https://app.loxo.co/job/MTIzNDUtZmVybndvb2RhYmNkZWZnaA==/form?source_type=app';
