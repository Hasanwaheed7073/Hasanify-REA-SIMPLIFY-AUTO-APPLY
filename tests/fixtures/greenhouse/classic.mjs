/**
 * The classic board (boards.greenhouse.io/<company>/jobs/<id>), server-rendered with
 * jQuery. Greenhouse now redirects these addresses to the new board, so this page is
 * rebuilt from a public 2023 crawl of the markup and from the board's own script:
 *   - every question sits INSIDE its <label>, with its help text and hidden inputs;
 *   - dropdowns are Select2 version 3: the real <select> is display:none, mousedown on
 *     .select2-choice toggles a list that is appended to <body>, mouseup picks an entry.
 *     An invisible text box ("focusser") only exists to receive keyboard focus;
 *   - the file input is not in the form: the page fetches an upload form, "Attach" clicks
 *     its input, the file goes to storage and only then becomes part of the application;
 *   - #dev-fields is a trap for robots: whatever is typed there marks the application.
 * From memory: the inner markup of the upload form (the server sent it encoded).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';
import { maybe, sleep, uploads } from './_board.mjs';

const star = '<span class="asterisk">*</span>';
const own = (id, label, complete) => `<div class="field"><label for="${id}">${label} ${star}</label><input type="text" id="${id}" name="job_application[${id}]" aria-required="true" maxlength="255" autocomplete="${complete}"></div>`;
const attach = (name, label, need) => `<div class="field"><fieldset id="${name}_fieldset" aria-describedby="validate_${name}"><legend><label id="${name}"> ${label} ${need ? star : ''}</label></legend>
  <div class="attach-or-paste" ${need ? 'required="required"' : ''} data-allow-s3="true" data-field="${name}" data-model="job_application"><div class="drop-zone hidden"> Drop files here </div>
  <div id="${name}_chosen" class="chosen"><span id="${name}_filename"></span><button name="button" type="button" class="unstyled-button remove" aria-label="Remove attachment">x</button></div>
  <div class="link-container"><button name="button" type="button" data-source="attach" class="unstyled-button link-button" aria-describedby="${name}-allowable-file-types">Attach</button> <a data-source="dropbox" href="#">Dropbox</a> <button name="button" type="button" data-source="paste" class="unstyled-button link-button" aria-pressed="false">or enter manually</button></div>
  <div id="${name}-allowable-file-types" class="file-types"> (File types: pdf, doc, docx, txt, rtf) </div><textarea name="job_application[${name}_text]" id="${name}_text" class="paste" title="Enter manually"></textarea></div></fieldset></div>`;
const question = (n, label, control, { need, help } = {}) => {
  const id = `job_application_answers_attributes_${n}`, name = `job_application[answers_attributes][${n}]`;
  const options = Array.isArray(control) && `<option value="">Please select</option>${control.map((o, i) => `<option value="${23658940 + 10 * n + i}">${o}</option>`).join('')}`;
  return `<div class="field"><label>${label}${need ? `<span class="asterisk">&nbsp;*</span>` : ''} <br>${help ? `<span><p>${help}</p></span>` : ''}
    <input type="hidden" name="${name}[question_id]" id="${id}_question_id" value="${7968430 + n}"><input type="hidden" name="${name}[priority]" id="${id}_priority" value="${n}">
    ${options ? `<select name="${name}[answer_selected_options_attributes][${n}][question_option_id]" id="${id}_answer_selected_options_attributes_${n}_question_option_id" aria-required="${!!need}" style="width: 200px;">${options}</select>`
    : control === 'textarea' ? `<textarea name="${name}[text_value]" id="${id}_text_value" aria-required="${!!need}"></textarea>` : `<input type="text" name="${name}[text_value]" id="${id}_text_value" aria-required="${!!need}" maxlength="255">`}</label></div>`;
};
const eeoc = (id, label, options) => `<div class="field" id="${id}_dropdown_container"><label for="job_application_${id}">${label}</label><select name="job_application[${id}]" id="job_application_${id}"><option value="">Please select</option>${options.map((o, i) => `<option value="${i + 1}">${o}</option>`).join('')}</select></div>`;

/** The page's own script: what the classic board does with Select2 3.x and its uploader, without jQuery. */
const behaviour = () => {
  const $ = (s, r = document) => r.querySelector(s), make = (html) => Object.assign(document.createElement('template'), { innerHTML: html.trim() }).content.firstChild;
  let opened = null, n = 0;
  const kill = (e) => { e.preventDefault(); e.stopPropagation(); };
  for (const select of document.querySelectorAll('#custom_fields select, #eeoc_fields select')) {
    const own = document.querySelector(`label[for="${select.id}"]`)?.textContent ?? '', id = ++n;
    const box = make(`<div class="select2-container" id="s2id_${select.id}" style="width: 200px;"><a href="javascript:void(0)" class="select2-choice" tabindex="-1"><span class="select2-chosen" id="select2-chosen-${id}">&nbsp;</span><abbr class="select2-search-choice-close"></abbr><span class="select2-arrow" role="presentation"><b role="presentation"></b></span></a><label for="s2id_autogen${id}" class="select2-offscreen">${own}</label><input class="select2-focusser select2-offscreen" type="text" aria-haspopup="true" role="button" aria-labelledby="select2-chosen-${id}" id="s2id_autogen${id}"></div>`);
    const choice = $('.select2-choice', box), focusser = $('.select2-focusser', box), show = () => { $('.select2-chosen', box).textContent = select.options[select.selectedIndex]?.text ?? ''; };
    let drop = null, at = 0;
    const close = () => { drop?.remove(); $('#select2-drop-mask')?.remove(); drop = opened = null; focusser.disabled = false; focusser.focus(); };
    const light = (i) => { at = Math.max(0, Math.min(select.options.length - 1, i)); [...$('ul', drop).children].forEach((li, k) => li.classList.toggle('select2-highlighted', k === at)); };
    const pick = () => { select.selectedIndex = at; close(); const e = new Event('change', { bubbles: true }); e.added = { text: select.options[at].text }; select.dispatchEvent(e); };
    const open = () => {
      opened?.();
      opened = close;
      const r = box.getBoundingClientRect();
      drop = make(`<div class="select2-drop select2-display-none select2-drop-active" id="select2-drop" style="display:block; top:${r.bottom + scrollY}px; left:${r.left + scrollX}px; width:${r.width}px"><div class="select2-search select2-search-hidden select2-offscreen"><label for="s2id_autogen${id}_search" class="select2-offscreen">${own}</label><input type="text" autocomplete="off" class="select2-input" role="combobox" aria-expanded="true" aria-autocomplete="both" id="s2id_autogen${id}_search"></div>
        <ul class="select2-results" role="listbox" id="select2-results-${id}">${[...select.options].map((o) => `<li class="select2-results-dept-0 select2-result select2-result-selectable" role="option"><div class="select2-result-label" role="option"><span class="select2-match"></span>${o.text}</div></li>`).join('')}</ul></div>`);
      const mask = make('<div id="select2-drop-mask" class="select2-drop-mask"></div>');
      mask.addEventListener('mousedown', (e) => { kill(e); close(); });
      document.body.append(mask, drop);
      focusser.disabled = true;
      light(select.selectedIndex);
      const lis = [...$('ul', drop).children];
      lis.forEach((li, i) => { li.addEventListener('mousemove', () => light(i)); li.addEventListener('mouseup', (e) => { kill(e); light(i); pick(); }); });
      const search = $('.select2-input', drop);
      search.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { kill(e); light(at + (e.key === 'ArrowUp' ? -1 : 1)); } else if (e.key === 'Enter') { kill(e); pick(); } else if (e.key === 'Tab') pick(); else if (e.key === 'Escape') { kill(e); close(); } });
      search.focus();
    };
    choice.addEventListener('mousedown', (e) => { if (drop) close(); else open(); kill(e); });
    // No search box in these lists (minimumResultsForSearch: -1), so typing here does nothing.
    focusser.addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) { kill(e); open(); } });
    select.addEventListener('change', () => { show(); close(); });
    select.before(box);
    select.style.display = 'none';
    show();
  }
  $('#dev-fields').style.display = 'none';
  // Uploads: the forms arrive after the page; "Attach" clicks the file input inside them.
  fetch('/uncacheable_attributes.json').then((r) => r.json()).then(({ forms }) => {
    for (const [field, html] of Object.entries(forms)) {
      $(`[data-presigned-form="${field}"]`).innerHTML = atob(html);
      const zone = $(`.attach-or-paste[data-field="${field}"]`), file = $(`#s3_upload_for_${field} input[type="file"]`), chosen = $(`#${field}_chosen`), links = $('.link-container', zone), form = $('#application_form');
      $('[data-source="attach"]', zone).addEventListener('click', () => file.click());
      file.addEventListener('change', async () => {
        if (!file.files[0]) return;
        links.style.display = 'none';
        const name = file.files[0].name;
        await fetch('/uploads', { method: 'POST', body: new FormData(file.form) });
        for (const [k, v] of [[`${field}_url`, `https://uploads.example.com/${name}`], [`${field}_url_filename`, name]]) { $(`#${k}`)?.remove(); form.append(make(`<input type="hidden" id="${k}" name="job_application[${k}]" value="${v}">`)); }
        $(`#${field}_filename`).textContent = name;
        chosen.style.display = 'block';
      });
      $('.remove', chosen).addEventListener('click', () => { chosen.style.display = 'none'; links.style.display = 'block'; $(`#${field}_url`).remove(); $(`#${field}_url_filename`).remove(); file.value = ''; });
      $('[data-source="paste"]', zone).addEventListener('click', () => { const t = $('textarea.paste', zone); t.style.display = t.style.display === 'block' ? 'none' : 'block'; t.focus(); });
    }
  });
  window.__answers = () => Object.fromEntries([...new FormData($('#application_form'))].map(([k, v]) => {
    const el = document.getElementsByName(k)[0];
    return [k.replace(/^job_application\[(\w+)\]$/, '$1').replace(/^job_application\[answers_attributes\]\[(\d+)\].*(text_value|option_id)\]$/, 'q$1'), el.tagName === 'SELECT' ? (el.value ? el.selectedOptions[0].text : '') : v];
  }));
  $('#submit_app').addEventListener('click', () => { window.__submitted = (window.__submitted ?? 0) + 1; });
};

const SOURCES = ['Company website', 'Friend or colleague', 'Job fair', 'LinkedIn', 'Other'];
const NOT_DISABLED = "No, I don't have a disability, or a history/record of having a disability";
const uploadForm = (field) => Buffer.from(`<form id="s3_upload_for_${field}" action="https://uploads.example.com" accept-charset="UTF-8" enctype="multipart/form-data" method="post"><input type="hidden" name="key" value="stash/applications/${field}s/{unique_id}"><input type="file" name="file"></form>`).toString('base64');
const page = () => htmlPage(`<div id="wrapper"><div id="main" class="accessible"><div id="header"><h1 class="app-title">Senior Data Analyst</h1><span class="company-name"> at Acme </span><div class="location"> Austin, TX </div></div><div id="content"><p>About the role and the team.</p></div>
  <div id="application"><a name="app"></a><form id="application_form" enctype="multipart/form-data" action="https://boards.greenhouse.io/acme/jobs/4010001001" accept-charset="UTF-8" method="post"><input name="utf8" type="hidden" value="&#x2713;"><input type="hidden" name="fingerprint" id="fingerprint" value="2dd8871d4bb4">
  <div id="main_fields"><h2 class="heading">Apply for this Job</h2><div class="required-fields">${star} Required </div>
    ${own('first_name', 'First Name', 'given-name')}${own('last_name', 'Last Name', 'family-name')}${own('email', 'Email', 'email')}${own('phone', 'Phone', 'tel')}
    <div id="dev-fields" aria-hidden="true"><div class="field"><label for="dev-field-1"></label><input type="text" id="dev-field-1" name="dev_field_1" maxlength="255" autocomplete="off"></div></div>
    ${attach('resume', 'Resume/CV', true)}${attach('cover_letter', 'Cover Letter')}</div><hr>
  <div id="custom_fields">${question(0, 'Why do you want to join Acme?', 'textarea', { need: true, help: 'Please share 3-4 sentences' })}${question(1, 'LinkedIn Profile', 'text')}${question(2, 'Other Website', 'text')}${question(3, 'Are you legally authorized to work in the United States?', ['Yes', 'No'], { need: true })}${question(4, 'How did you hear about this job?', SOURCES, { need: true, help: 'Pick the one you saw first' })}${question(5, 'Preferred First Name', 'text')}</div><hr>
  <div id="eeoc_fields"><h3 id="eeoc_title">Voluntary Self-Identification</h3><p>Completion of the form is entirely voluntary.</p>${eeoc('gender', 'Gender', ['Male', 'Female', 'Decline To Self Identify'])}${eeoc('hispanic_ethnicity', 'Are you Hispanic/Latino?', ['Yes', 'No', 'Decline To Self Identify'])}
    ${eeoc('race', 'Please identify your race', ['American Indian or Alaskan Native', 'Asian', 'Black or African American', 'White', 'Two or More Races', 'Decline To Self Identify'])}${eeoc('veteran_status', 'Veteran Status', ['I am not a protected veteran', 'I identify as one or more of the classifications of a protected veteran', "I don't wish to answer"])}
    ${eeoc('disability_status', 'Disability Status', ['Yes, I have a disability, or have a history/record of having a disability', NOT_DISABLED, "I don't wish to answer"])}</div>
  <div id="submit_buttons"><input type="button" value="Submit Application" id="submit_app" class="button"></div></form></div></div></div>
  <div class="s3-upload-form" data-presigned-form="resume"></div><div class="s3-upload-form" data-presigned-form="cover_letter"></div><script>(${behaviour})();</script>`, {
  title: 'Job Application for Senior Data Analyst at Acme',
  head: `<style>.field { margin: 0 0 14px } .field > label { display: block } fieldset { border: 0; padding: 0 } .chosen, textarea.paste, .hidden, .s3-upload-form { display: none } .select2-container { position: relative; display: inline-block; height: 28px } .select2-choice { display: block; height: 26px; border: 1px solid #aaa; color: #444; text-decoration: none }
    .select2-offscreen, .select2-offscreen:focus { clip: rect(0 0 0 0) !important; width: 1px !important; height: 1px !important; border: 0 !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; position: absolute !important; outline: 0 !important; left: 0 !important; top: 0 !important }
    .select2-drop { position: absolute; z-index: 9999; background: #fff; border: 1px solid #aaa } .select2-drop-mask { position: fixed; inset: 0; z-index: 9998 } .select2-results { list-style: none; margin: 0; padding: 4px } .select2-highlighted { background: #3875d7; color: #fff }</style>`,
});

const pickFrom = async (p, id, option) => {
  await p.click(`[id="s2id_${id}"] .select2-choice`);
  const li = await p.waitForFunction((t) => [...document.querySelectorAll('#select2-drop .select2-result')].find((x) => x.textContent.trim() === t), {}, option);
  await li.asElement().click();
  await sleep(40);
};
const LINKEDIN = 'https://www.linkedin.com/in/jordan-testwell-example';
const answerId = (n) => `job_application_answers_attributes_${n}_answer_selected_options_attributes_${n}_question_option_id`;
export default {
  name: 'Greenhouse — classic board (retired in favour of the new one)', url: 'https://boards.greenhouse.io/acme/jobs/4010001001', page,
  routes: { ...uploads, '/uncacheable_attributes.json': { body: JSON.stringify({ forms: { resume: uploadForm('resume'), cover_letter: uploadForm('cover_letter') } }), type: 'application/json', delay: 300 } },
  expect: {
    first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: /512.*555.*0143/, resume_url_filename: 'Jordan_Testwell_Resume.pdf', q1: LINKEDIN, q2: maybe('https://jordan.example.com'), q3: 'Yes', q4: 'LinkedIn', q5: 'Jo',
    gender: 'Female', hispanic_ethnicity: 'No', race: 'Asian', veteran_status: 'I am not a protected veteran', disability_status: NOT_DISABLED,
  },
  blank: ['q0', 'dev_field_1', 'cover_letter_url_filename'],
  human: async (p) => {
    for (const [id, v] of [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['phone', '5125550143'], ['job_application_answers_attributes_1_text_value', LINKEDIN], ['job_application_answers_attributes_2_text_value', 'https://jordan.example.com'], ['job_application_answers_attributes_5_text_value', 'Jo']]) { await p.click(`[id="${id}"]`); await p.keyboard.type(v); }
    const file = path.join(os.tmpdir(), 'hasanify-test-files', RESUME.fileName);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    await p.waitForSelector('#s3_upload_for_resume');
    const [chooser] = await Promise.all([p.waitForFileChooser(), p.click('[data-field="resume"] [data-source="attach"]')]);
    await chooser.accept([file]);
    await p.waitForFunction(() => document.getElementById('resume_filename').textContent);
    await pickFrom(p, answerId(3), 'Yes');
    await pickFrom(p, answerId(4), 'LinkedIn');
    for (const [id, v] of [['gender', 'Female'], ['hispanic_ethnicity', 'No'], ['race', 'Asian'], ['veteran_status', 'I am not a protected veteran'], ['disability_status', NOT_DISABLED]]) await pickFrom(p, `job_application_${id}`, v);
  },
};
