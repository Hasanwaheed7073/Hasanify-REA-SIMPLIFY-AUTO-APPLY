/**
 * NHS Jobs (www.jobs.nhs.uk) and Civil Service Jobs, the two large public employers of the United Kingdom. Both need an account and
 * refuse automated visits (403, December 2026), so no application of theirs was seen. What is known for certain is the public design
 * system their pages are made of (service-manual.nhs.uk and design-system.service.gov.uk, read in December 2026):
 *   - a date is three text boxes "Day", "Month", "Year" in one group; the hint says "For example, 27 3 2007"
 *   - round buttons are 40px <input>s with opacity 0 under a drawn circle; a follow-up box is hidden inside the group until its answer is chosen
 *   - the wording of the standard questions: address, phone number, National Insurance number, equality information
 * From memory: which questions stand together on a page, the header, the address of the page and the words on the button.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { inLanguage } from '../jobylon/_tools.mjs';

const group = (inside) => `<div class="nhsuk-form-group">${inside}</div>`;
const hintOf = (id, t) => (t ? `<div class="nhsuk-hint" id="${id}-hint">${t}</div>` : '');
/** A text box. */
export const text = (id, label, { hint, type = 'text', auto = '', width = 20 } = {}) => group(`<label class="nhsuk-label" for="${id}">${label}</label>${hintOf(id, hint)}<input class="nhsuk-input nhsuk-input--width-${width}" id="${id}" name="${id}" type="${type}"${auto ? ` autocomplete="${auto}"` : ''}${hint ? ` aria-describedby="${id}-hint"` : ''} spellcheck="false">`);
export const list = (id, label, options) => group(`<label class="nhsuk-label" for="${id}">${label}</label><select class="nhsuk-select" id="${id}" name="${id}"><option value=""></option>${options.map((o) => `<option value="${o.toLowerCase()}">${o}</option>`).join('')}</select>`);
const legend = (t) => `<legend class="nhsuk-fieldset__legend nhsuk-fieldset__legend--m">${t}</legend>`;
/** Day, month and year (or only some of them) as text boxes. */
export const date = (id, question, { hint = 'For example, 27 3 2007', parts = ['Day', 'Month', 'Year'], auto = '' } = {}) => group(`<fieldset class="nhsuk-fieldset" role="group" aria-describedby="${id}-hint">${legend(question)}${hintOf(id, hint)}<div class="nhsuk-date-input" id="${id}">${parts.map((p) => { const k = `${id}-${p.toLowerCase()}`; return `<div class="nhsuk-date-input__item">${group(`<label class="nhsuk-label nhsuk-date-input__label" for="${k}">${p}</label><input class="nhsuk-input nhsuk-date-input__input nhsuk-input--width-${p === 'Year' ? 4 : 2}" id="${k}" name="${k}" type="text" inputmode="numeric"${auto ? ` autocomplete="${auto}-${p.toLowerCase()}"` : ''}>`)}</div>`; }).join('')}</div></fieldset>`);
/** Round buttons; an option may be ["No", html] with a box that appears once it is chosen. "or" stands before the last one when it is a way out. */
export const radios = (id, question, options, { hint, or = false } = {}) => group(`<fieldset class="nhsuk-fieldset"${hint ? ` aria-describedby="${id}-hint"` : ''}>${legend(question)}${hintOf(id, hint)}<div class="nhsuk-radios" data-module="nhsuk-radios">${options.map((o, i) => {
  const [t, more] = [o].flat(), k = i ? `${id}-${i + 1}` : id;
  return `${or && i === options.length - 1 ? '<div class="nhsuk-radios__divider">or</div>' : ''}<div class="nhsuk-radios__item"><input class="nhsuk-radios__input" id="${k}" name="${id}" type="radio" value="${t.toLowerCase()}"${more ? ` data-aria-controls="conditional-${k}"` : ''}><label class="nhsuk-label nhsuk-radios__label" for="${k}">${t}</label></div>${more ? `<div class="nhsuk-radios__conditional nhsuk-radios__conditional--hidden" id="conditional-${k}">${more}</div>` : ''}`;
}).join('')}</div></fieldset>`);
export const fieldset = (question, inside) => group(`<fieldset class="nhsuk-fieldset">${legend(question)}${inside}</fieldset>`);

const CSS = `body{font:19px/1.5 Arial;margin:0}.nhsuk-header{background:#005eb8;color:#fff;padding:14px 40px}.nhsuk-width-container{max-width:760px;margin:20px auto}.nhsuk-form-group{margin-bottom:24px}.nhsuk-form-group .nhsuk-form-group{margin-bottom:12px}.nhsuk-label{display:block;margin-bottom:4px}.nhsuk-hint{color:#4c6272;margin-bottom:8px}
.nhsuk-input,.nhsuk-select{height:40px;padding:5px;border:2px solid #4c6272;font-size:19px;box-sizing:border-box}.nhsuk-input--width-20{width:460px}.nhsuk-input--width-10{width:230px}.nhsuk-input--width-4{width:90px}.nhsuk-input--width-2{width:66px}.nhsuk-fieldset{border:0;padding:0;margin:0}.nhsuk-fieldset__legend{font-weight:bold;padding:0;margin-bottom:8px}.nhsuk-date-input__item{display:inline-block;margin-right:20px}
.nhsuk-radios__item{position:relative;min-height:40px;padding-left:40px;margin-bottom:8px;clear:left}.nhsuk-radios__input{position:absolute;top:0;left:0;z-index:1;width:40px;height:40px;margin:0;opacity:0;cursor:pointer}.nhsuk-radios__label{display:inline-block;padding:5px 12px;margin:0;cursor:pointer}.nhsuk-radios__label::before{content:"";position:absolute;top:0;left:0;width:36px;height:36px;border:2px solid #4c6272;border-radius:50%}.nhsuk-radios__input:checked+.nhsuk-radios__label::after{content:"";position:absolute;top:10px;left:10px;border:10px solid #212b32;border-radius:50%}
.nhsuk-radios__conditional{margin:0 0 16px 18px;padding-left:33px;border-left:4px solid #4c6272}.nhsuk-radios__conditional--hidden{display:none}.nhsuk-radios__divider{width:40px;text-align:center}.nhsuk-button{background:#007f3b;color:#fff;border:0;padding:12px 16px;font-size:19px}`;
const JS = `
for (const box of document.querySelectorAll('[data-module="nhsuk-radios"]')) { // as the design system does it: aria-controls, shown on click
  const inputs = [...box.querySelectorAll('input[type="radio"][name]')], sync = () => { for (const i of inputs) { const id = i.getAttribute('aria-controls'), more = id && document.getElementById(id); if (more) { i.setAttribute('aria-expanded', String(i.checked)); more.classList.toggle('nhsuk-radios__conditional--hidden', !i.checked); } } };
  for (const i of inputs) if (i.dataset.ariaControls) { i.setAttribute('aria-controls', i.dataset.ariaControls); i.removeAttribute('data-aria-controls'); }
  box.addEventListener('click', (e) => { if (e.target.matches?.('input[type="radio"]')) sync(); }); sync();
}
window.__answers = () => {
  const out = {};
  for (const e of document.querySelector('main form').elements) {
    if (!e.name) continue;
    const part = /^(.+)-(day|month|year)$/.exec(e.name);
    if (part) out[part[1]] = [out[part[1]], e.value.trim()].filter((x) => x != null).join('/'); // "15/3/2027"
    else if (e.type === 'radio') { out[e.name] ??= ''; if (e.checked) out[e.name] = e.labels[0].textContent; }
    else out[e.name] = e.localName === 'select' ? e.selectedOptions[0].text : e.value;
  }
  for (const k of Object.keys(out)) if (/^\\/+$/.test(out[k])) out[k] = '';
  return out;
};`;
export const page = (heading, form) => inLanguage(htmlPage(`<header class="nhsuk-header" role="banner"><a href="/candidate" style="color:#fff">NHS Jobs</a></header><div class="nhsuk-width-container"><main class="nhsuk-main-wrapper" id="maincontent" role="main"><h1 class="nhsuk-heading-l"><span class="nhsuk-caption-l">Data Analyst</span> ${heading}</h1><form method="post" novalidate>${form}<button class="nhsuk-button" data-module="nhsuk-button" type="submit">Save and continue</button></form></main></div><script>${JS}</script>`, { title: `${heading} - NHS Jobs`, head: `<style>${CSS}</style>` }), 'en-GB');
