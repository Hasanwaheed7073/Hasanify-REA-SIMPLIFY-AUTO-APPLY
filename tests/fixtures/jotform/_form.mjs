/**
 * Jotform's classic form (form.jotform.com, plain HTML and scripts), rebuilt from the live DOM of three public applications.
 *
 *  • Every part of a compound question has its own sublabel; autocomplete is "section-input_4 address-line1" and the like.
 *  • A date shows one text box without a name; the site copies a complete date (MM/DD/YYYY) into three hidden boxes
 *    when it loses focus. Only those are sent. (The copying rule is from memory of Jotform's public script.)
 *  • A phone number is one masked box or, in many forms, "Area Code" + "Phone Number".
 *  • A hidden honeypot is called "website"; replaced questions stay behind as "always-hidden" rows.
 *  • The upload box sends a file as soon as it is chosen and then puts a NEW file input with the same id in place.
 *    (Seen live with uploads blocked. The uploader is qq.FileUploader, whose public source calls _button.reset(), which
 *    removes the input and creates another, at the end of every _onInputChange, whatever becomes of the upload.)
 */
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const star = '<span class="form-required" aria-hidden="true">*</span>';
const sub = (id, part, text) => `<label data-field-sublabel="sublabels-${part}" class="form-sub-label" for="${id}" id="sublabel_${id}">${text}</label>`;
/** One text box with its sublabel, as in a compound question. */
const part = (i, key, id, name, text, { ac, type = 'text', size = 10, req } = {}) => `<span class="form-sub-label-container" style="vertical-align:top"><input type="${type}" id="${id}" name="${name}" data-key="${key}" class="form-textbox${req ? ' validate[required]' : ''}" autocomplete="${ac ? `section-input_${i.n} ${ac}` : 'off'}" size="${size}" aria-labelledby="${type === 'tel' ? `label_${i.n} ` : ''}sublabel_${id}" ${req ? 'required ' : ''}value="">${sub(id, name.replace(/.*\[|\]/g, ''), text)}</span>`;

const CONTROL = {
  name: (i) => `<div aria-labelledby="label_${i.n}" role="group" data-wrapper-react="true">${part(i, i.key[0], `first_${i.n}`, `q${i.n}_name[first]`, 'First Name', { ac: 'given-name', req: i.req })}${part(i, i.key[1], `last_${i.n}`, `q${i.n}_name[last]`, 'Last Name', { ac: 'family-name', size: 15, req: i.req })}</div>`,
  phone: (i) => `<span class="form-sub-label-container"><input type="tel" id="input_${i.n}_full" name="q${i.n}_phoneNumber[full]" data-key="${i.key}" data-type="mask-number" class="mask-phone-number form-textbox" autocomplete="section-input_${i.n} tel-national" placeholder="(000) 000-0000" aria-label="${i.q}" aria-labelledby="label_${i.n} sublabel_${i.n}_masked"><label class="form-sub-label" for="input_${i.n}_full" id="sublabel_${i.n}_masked">Please enter a valid phone number.</label></span>`,
  splitPhone: (i) => `<div role="group" aria-labelledby="label_${i.n}" data-wrapper-react="true">${part(i, i.key[0], `input_${i.n}_area`, `q${i.n}_phoneNumber[area]`, 'Area Code', { ac: 'tel-area-code', type: 'tel', size: 6, req: i.req })}<span class="phone-separate" aria-hidden="true">&nbsp;-</span>${part(i, i.key[1], `input_${i.n}_phone`, `q${i.n}_phoneNumber[phone]`, 'Phone Number', { ac: 'tel-local', type: 'tel', size: 12, req: i.req })}</div>`,
  address: (i) => `<div role="group" aria-labelledby="label_${i.n}" class="form-address-table">${[['addr_line1', 'Street Address', 'address-line1'], ['addr_line2', 'Street Address Line 2', 'address-line2'], ['city', 'City', 'address-level2'], ['state', 'State / Province', 'address-level1'], ['postal', 'Postal / Zip Code', 'postal-code']]
    .map(([p, text, ac], k) => `<div class="form-address-line-wrapper"><span class="form-address-line">${part(i, i.key[k], `input_${i.n}_${p}`, `q${i.n}_address${i.n}[${p}]`, text, { ac, size: 30, req: i.req && p !== 'addr_line2' })}</span></div>`).join('')}
    <div class="form-address-line-wrapper"><span class="form-address-line"><span class="form-sub-label-container"><select class="form-dropdown form-address-country" name="q${i.n}_address${i.n}[country]" id="input_${i.n}_country" data-key="${i.key[5]}" autocomplete="section-input_${i.n} country" aria-labelledby="sublabel_input_${i.n}_country"><option value="">Please Select</option>${['Afghanistan', 'Canada', 'Mexico', 'United Arab Emirates', 'United Kingdom', 'United States', 'United States Minor Outlying Islands'].map((c) => `<option value="${c}">${c}</option>`).join('')}</select>${sub(`input_${i.n}_country`, 'country', 'Country')}</span></span></div></div>`,
  choice: (i, type) => `<div class="form-single-column" role="${type === 'radio' ? 'radiogroup' : 'group'}" aria-labelledby="label_${i.n}" data-component="${type}">${i.options.map((o, k) => `<span class="form-${type}-item" style="clear:left"><span class="dragger-item"></span><input type="${type}" class="form-${type}" id="input_${i.n}_${k}" name="q${i.n}_${i.key}${type === 'checkbox' ? '[]' : ''}" data-key="${i.key}" aria-labelledby="label_input_${i.n}_${k}" value="${o}"><label aria-hidden="true" id="label_input_${i.n}_${k}" for="input_${i.n}_${k}">${o}</label></span>`).join('')}</div>`,
  radio: (i) => CONTROL.choice(i, 'radio'),
  checkbox: (i) => CONTROL.choice(i, 'checkbox'),
  dropdown: (i) => `<select class="form-dropdown" id="input_${i.n}" name="q${i.n}_${i.key}" data-key="${i.key}" style="width:310px" data-component="dropdown" aria-label="${i.q}"><option value="">Please Select</option>${i.options.map((o) => `<option value="${o}">${o}</option>`).join('')}</select>`,
  text: (i) => `<input type="text" id="input_${i.n}" name="q${i.n}_${i.key}" data-key="${i.key}" data-type="input-textbox" class="form-textbox" size="310" style="width:310px" data-component="textbox" aria-labelledby="label_${i.n}" value="">`,
  email: (i) => `<span class="form-sub-label-container"><input type="email" id="input_${i.n}" name="q${i.n}_email${i.n}" data-key="${i.key}" class="form-textbox validate[Email]" autocomplete="section-input_${i.n} email" size="30" data-component="email" aria-labelledby="label_${i.n} sublabel_input_${i.n}" value=""><label class="form-sub-label" for="input_${i.n}" id="sublabel_input_${i.n}">example@example.com</label></span>`,
  textarea: (i) => `<textarea id="input_${i.n}" class="form-textarea" name="q${i.n}_${i.key}" data-key="${i.key}" style="width:648px;height:163px" data-component="textarea" aria-labelledby="label_${i.n}"></textarea>`,
  birthdate: (i) => `<div role="group" aria-labelledby="label_${i.n}" data-wrapper-react="true">${['month', 'day', 'year'].map((p, k) => `<span class="form-sub-label-container"><select name="q${i.n}_birthDate${i.n}[${p}]" id="input_${i.n}_${p}" data-key="${i.key[k]}" class="form-dropdown" aria-labelledby="label_${i.n} sublabel_input_${i.n}_${p}"><option value="">Please select a ${p}</option>${Array.from({ length: k === 0 ? 12 : k === 1 ? 31 : 90 }, (_, n) => `<option>${k === 0 ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][n] : k === 1 ? n + 1 : 2026 - n}</option>`).join('')}</select>${sub(`input_${i.n}_${p}`, p, p[0].toUpperCase() + p.slice(1))}</span>`).join('')}</div>`,
  date: (i) => `<div data-wrapper-react="true" role="group" aria-labelledby="label_${i.n}"><div style="display:none">${[['month', 2], ['day', 2], ['year', 4]].map(([p, len]) => `<span class="form-sub-label-container"><input class="form-textbox validate[limitDate]" id="${p}_${i.n}" name="q${i.n}_${i.key}[${p}]" type="tel" size="${len}" maxlength="${len}" autocomplete="off" aria-labelledby="label_${i.n} sublabel_${i.n}_${p}" value=""><span class="date-separate" aria-hidden="true">/</span><label class="form-sub-label" for="${p}_${i.n}" id="sublabel_${i.n}_${p}">${p[0].toUpperCase() + p.slice(1)}</label></span>`).join('')}</div>
    <span class="form-sub-label-container"><input class="form-textbox validate[limitDate, validateLiteDate]" id="lite_mode_${i.n}" data-date="${i.key}" type="text" size="12" data-maxlength="12" aria-labelledby="label_${i.n} sublabel_${i.n}_litemode" aria-describedby="dateFormatHint_${i.n}" data-format="mmddyyyy" data-seperator="/" placeholder="MM/DD/YYYY" autocomplete="off" value="" inputmode="numeric"><span class="sr-only" id="dateFormatHint_${i.n}">2 digit month, 2 digit day, 4 digit year</span>
    <button type="button" class="newDefaultTheme-dateIcon focusable icon-liteMode" id="input_${i.n}_pick" data-component="datetime" aria-label="Choose Date" aria-controls="calendar_${i.n}" aria-haspopup="dialog" aria-expanded="false"></button><label class="form-sub-label" for="lite_mode_${i.n}" id="sublabel_${i.n}_litemode">Date</label></span></div>`,
  upload: (i) => `<div class="jfQuestion-fields" data-wrapper-react="true"><div class="jfField"><div class="jfUpload-wrapper"><div class="jfUpload-files-container"><div class="validate[multipleUpload]"><div class="qq-uploader" role="group" aria-labelledby="label_${i.n}" data-upload="${i.key}"><div class="qq-upload-drop-area" style="display:none"><span>Drop files here to upload</span></div>
    <div class="qq-upload-button" aria-hidden="true" style="position:relative;overflow:hidden;direction:ltr">Upload a File<div class="jfUpload-heading forDesktop">Drag and drop files here</div></div><div class="inputContainer"><input multiple="multiple" class="fileupload-input" id="input_${i.n}" type="file" name="file" aria-label="Upload a FileDrag and drop files here Choose a file"></div>
    <label class="form-sub-label" aria-hidden="true" for="input_${i.n}" id="sublabel_${i.n}"></label><ul class="qq-upload-list" aria-label="Uploaded files"></ul></div></div></div></div></div></div>`,
};
const FOR = { name: (i) => `first_${i.n}`, phone: (i) => `input_${i.n}_full`, splitPhone: (i) => `input_${i.n}_area`, address: (i) => `input_${i.n}_addr_line1` };
const SPAN = ['radio', 'checkbox', 'date', 'birthdate', 'widget'];

/** items: { n, t, key (or keys of the parts), q, req, options, hidden, html } */
const line = (i) => `<li class="form-line${i.req ? ' jf-required' : ''}${i.hidden ? ' always-hidden' : ''}" data-type="control_${i.t}" id="id_${i.n}">${SPAN.includes(i.t) ? `<span class="form-label form-label-top form-label-auto" id="label_${i.n}"> ${i.q}${i.req ? star : ''} </span>` : `<label class="form-label form-label-top form-label-auto" id="label_${i.n}" for="${FOR[i.t]?.(i) ?? `input_${i.n}`}"> ${i.q}${i.req ? star : ''} </label>`}
  <div id="cid_${i.n}" class="form-input-wide" data-layout="full">${i.html ?? CONTROL[i.t](i)}</div></li>`;

const CSS = `<style>body{font-family:sans-serif}.form-all{max-width:752px;margin:auto}ul{padding:0}.form-line{list-style:none;margin:16px 0}.always-hidden,.sr-only{display:none}.form-sub-label-container{display:inline-block;margin-right:12px}.form-sub-label{display:block;font-size:12px}
.form-radio,.form-checkbox{opacity:0;position:absolute}.form-radio+label,.form-checkbox+label{display:inline-block;padding:4px 0 4px 24px;cursor:pointer;border-left:14px solid #ccd}input:checked+label{border-color:#0a5}.inputContainer input{opacity:0;position:absolute;width:300px;height:60px;margin-top:-60px}</style>`;

export const jotform = ({ title, items, foot = '' }) => htmlPage(`<form class="jotform-form" action="https://submit.jotform.com/submit/240000000000001" method="post" enctype="multipart/form-data" name="form_240000000000001" id="240000000000001" autocomplete="on" novalidate><input type="hidden" name="formID" value="240000000000001">
<div role="main" class="form-all"><ul class="form-section page-section" role="presentation"><li id="cid_1" class="form-input-wide" data-type="control_head"><div class="form-header-group header-large"><div class="header-text httal htvam"><h1 id="header_1" class="form-header" data-component="header">${title}</h1></div></div></li>
${items.map(line).join('\n')}<li class="form-line" data-type="control_button" id="id_2"><div id="cid_2" class="form-input-wide"><div class="form-buttons-wrapper"><button id="input_2" type="submit" class="form-submit-button submit-button jf-form-buttons">Submit</button></div></div></li>
<li style="display:none">Should be Empty: <input type="text" name="website" data-key="honeypot" value=""></li></ul></div></form>${foot}<script>${SITE}</script>`, { title, head: CSS });

const SITE = `(${function site() {
  const digits = (v) => v.replace(/\D/g, '');
  for (const el of document.querySelectorAll('.mask-phone-number')) el.addEventListener('input', () => { const d = digits(el.value).slice(0, 10); el.value = d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d; });
  for (const el of document.querySelectorAll('[id^=lite_mode_]')) el.addEventListener('blur', () => {
    const n = el.id.slice(10), m = /^(\d\d)[/-](\d\d)[/-](\d{4})$/.exec(el.value.trim());
    ['month', 'day', 'year'].forEach((p, k) => { document.getElementById(`${p}_${n}`).value = m ? m[k + 1] : ''; });
  });
  const uploads = window.__uploads = {};
  for (const box of document.querySelectorAll('.qq-uploader')) {
    const list = uploads[box.dataset.upload] = [], ul = box.querySelector('ul');
    const watch = (input) => input.addEventListener('change', () => {
      for (const file of input.files) {
        const li = ul.appendChild(document.createElement('li')); li.setAttribute('actual-filename', file.name); li.innerHTML = '<span class="qq-upload-file"></span> <span class="qq-upload-size"></span>'; li.firstChild.textContent = file.name;
        const body = new FormData(); body.append('file', file);
        fetch('https://upload.jotform.com/upload', { method: 'POST', body }).then(() => { li.className = 'qq-upload-success'; list.push(file.name); });
      }
      // The button is reset after every choice. (A real page goes on for ever; this one stops after 8 so that the test ends.)
      if (ul.children.length >= 8) return;
      const next = document.createElement('input'); for (const a of input.attributes) next.setAttribute(a.name, a.value); input.replaceWith(next); watch(next);
    });
    watch(box.querySelector('input'));
  }
  window.__answers = () => {
    const out = {};
    for (const el of document.querySelectorAll('[data-key]')) {
      if (/radio|checkbox/.test(el.type)) { if (el.checked) out[el.dataset.key] = el.type === 'radio' ? el.value : [...(out[el.dataset.key] ?? []), el.value]; } else out[el.dataset.key] = el.value;
    }
    for (const el of document.querySelectorAll('[data-date]')) { const v = (p) => document.getElementById(`${p}_${el.id.slice(10)}`).value; out[el.dataset.date] = v('year') && `${v('year')}-${v('month')}-${v('day')}`; }
    return { ...out, ...uploads };
  };
}})()`;

export const uploadRoute = { 'https://upload.jotform.com/upload': { body: '{"success":true}', type: 'application/json' } };

/** Real mouse and keyboard; values: { key: text | [options] }. */
export async function byHand(page, values, resume) {
  for (const [key, want] of Object.entries(values)) {
    const el = await page.$(`[data-key="${key}"], [data-date="${key}"]`);
    const kind = await el.evaluate((e) => e.tagName + e.type);
    if (/radio|checkbox/.test(kind)) for (const w of [].concat(want)) await page.click(`input[data-key="${key}"][value="${w}"] + label`);
    else if (/SELECT/.test(kind)) await el.select(want);
    else { await el.click(); await page.keyboard.type(want); await page.keyboard.press('Tab'); }
  }
  if (resume) await (await page.$('.fileupload-input')).uploadFile(resume);
}
export { RESUME };
