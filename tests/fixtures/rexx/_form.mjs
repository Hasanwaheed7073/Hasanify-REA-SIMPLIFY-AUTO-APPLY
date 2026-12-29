/**
 * rexx systems: the job at <company>-portal.rexx-recruitment.com/<Job-title>-de-j<nr>.html, its form at …-de-f<nr>.html
 * (or the same two addresses on the employer's own site), as seen in December 2026. One server-rendered page, jQuery:
 *   • every <select> is hidden and dressed by jQuery UI's selectmenu. The drawn box shows what was chosen THROUGH it;
 *     it does not notice when somebody else changes the <select>, and tells nobody but jQuery about a choice
 *   • dates are text boxes with jQuery UI's datepicker, German format, no button
 *   • "CV-Upload" at the top sends the CV to a reader that fills in the form; below stand the boxes for the documents
 *   • a box called "Website" outside the window is a trap for robots
 *   • "Senden" is a link that submits the form
 * Window.__answers: what the form would send, plus shown_<name> = what the applicant sees in each drawn list.
 * Simulated: the looks of an uploaded file. The CV reader only takes the file here; the real one writes its own answers into the form.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const field = (id, label, inner, { need, tip, forId = id } = {}) => `<div class="group_field${need ? ' duty' : ''}"><label for="${forId}" id="${id}_caption" class="block">
${label}
${need ? '<span class="asterisk">*</span>' : ''}${tip ? `<span class="group_field_tooltip"><img src="data:," alt="${tip}" title="${tip}" class="tooltip"></span>` : ''}
</label><div class="input_box">${inner}<input type="hidden" name="felder[${id}]" value="12"></div></div>`;
export const text = (id, label, o = {}) => field(id, label, `<input id="${id}" name="bewerbung_form[${id}]" type="text" maxlength="${o.max ?? 50}" value="" class="app_input" aria-labelledby="${id}_caption" aria-required="${!!o.need}" autocomplete="off">`, o);
export const date = (id, label, o = {}) => field(id, `${label}&nbsp;(TT.MM.JJJJ)`, `<input id="${id}" name="bewerbung_form[${id}]" type="text" maxlength="10" value="" class="input datepicker" aria-labelledby="${id}_caption" aria-required="${!!o.need}" autocomplete="off">`, o);
export const list = (id, label, options, o = {}) => field(id, label, `<select id="${id}" name="bewerbung_form[${id}]" aria-labelledby="${id}_caption" title="${label}" aria-required="${!!o.need}" autocomplete="off"><option value="" selected="selected">---</option>${options.map((t) => `<option value="${t}" title="Option ${t}">${t}</option>`).join('')}</select>`, { ...o, forId: `${id}-button` });
export const file = (id, label, o = {}) => `<div class="group_field${o.need ? ' duty' : ''}"><label for="fld_${id}" id="${id}_caption" class="block">${label}${o.need ? '<span class="asterisk">*</span>' : ''}</label><div class="input_box"><div class="upload advanced_upload" title="${label} hochladen"><div class="facade"><input type="file" size="20" aria-labelledby="${id}_caption" tabindex="0" id="fld_${id}" name="${id}" class="upload-field"><div class="upload_box"><div class="upload_icon"><i class="icon icon-attachment"></i></div><div class="upload_field"><span class="file_name">Datei hochladen</span></div></div></div></div></div></div>`;
export const group = (title, ...fields) => `<div class="group"><fieldset><legend class="group_head h3">${title}</legend><div class="group_box application_group"><div class="group_box_inner"><div class="group_line">${fields.join('')}</div></div></div></fieldset></div>`;

const behaviour = () => {
  const $ = window.jQuery, form = document.forms.bewerbung_form, sent = {};
  $.datepicker.setDefaults({ dayNamesMin: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], monthNamesShort: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], closeText: 'abschließen', prevText: 'zurück', nextText: 'vor', currentText: 'Heute', buttonText: 'Kalender', dateFormat: 'dd.mm.yy', changeMonth: true, changeYear: true, firstDay: 1, showOtherMonths: true, selectOtherMonths: true, yearRange: 'c-80:c+10' });
  $('.datepicker').datepicker();
  $('#application_form select:not([multiple])').selectmenu();
  document.addEventListener('change', (e) => {
    if (!e.target.matches('.upload-field') || !e.target.files.length) return;
    const input = e.target, f = input.files[0];
    sent[input.name] = [...(sent[input.name] ?? []), f.name];
    if (input.name === 'cv_lebenslauf') return; // goes to the reader
    setTimeout(() => { input.closest('.facade').querySelector('.file_name').textContent = f.name; }, 150);
  });
  window.__answers = () => {
    const out = { website: form.website.value, agbs_check: form.agbs_check.checked ? 'on' : '' };
    for (const el of form.elements) { const k = /^bewerbung_form\[(.+)\]$/.exec(el.name)?.[1]; if (k) out[k] = el.value; }
    for (const el of document.querySelectorAll('.upload-field')) out[el.name] = (sent[el.name] ?? []).join('|');
    for (const s of document.querySelectorAll('#application_form select')) out[`shown_${s.id}`] = document.querySelector(`#${s.id}-button .ui-selectmenu-text`).textContent.replace(/^---$/, '');
    return out;
  };
  form.submit = () => { window.__submitted = (window.__submitted || 0) + 1; };
};

export const COUNTRIES = ['Deutschland', 'Österreich', 'Schweiz', 'Amerikanische Jungferninseln', 'Amerikanisch Samoa', 'Frankreich', 'Indien', 'Vereinigte Arabische Emirate', 'Vereinigtes Königreich', 'Vereinigte Staaten von Amerika'];
export const URL_FORM = 'https://falkenberg-gruppe-portal.rexx-recruitment.com/Datenanalyst-mwd-de-f1712.html';
export function rexx({ job = 'Datenanalyst (m/w/d)', company = 'Falkenberg Gruppe', groups, reader = true }) {
  return () => {
    const page = libPage({
      title: `Stellenangebot ${job} bei ${company} Jobportal`, css: ['jquery-ui-dist/jquery-ui.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js'],
      head: `<meta name="author" content="${company} Jobportal"><meta name="copyright" content="rexx systems GmbH"><style>.group_field{display:inline-block;width:440px;vertical-align:top;margin:0 12px 14px 0}.block{display:block}.app_input,.input{width:400px;height:28px;box-sizing:border-box}.ui-selectmenu-button.ui-button{width:380px}.facade{position:relative;width:400px;height:30px;background:#eee}.upload-field{position:absolute;inset:0;width:100%;height:100%;opacity:0}#btn_cvparser{position:relative;width:320px;height:30px;background:#eee;text-align:center}.ui-selectmenu-menu .ui-menu{max-height:260px}</style>`,
      body: `<header class="header"><a href="https://www.falkenberg.example/karriere"><img alt="${company}" src="data:,"></a><ul style="display:none" class="menu menu--language"><li><a href="/de">Deutsch</a></li><li><a href="/eng">English</a></li></ul></header>
      <section class="section section--hero"><h1 class="h2 text-center">STELLENANGEBOTE DEUTSCHLAND</h1><ul class="menu menu--breadcrumb"><li><a href="/">${company}</a></li><li>&nbsp;Karriere</li></ul></section>
      <div id="main_content"><form name="bewerbung_form" action="${URL_FORM}?sid=1" method="post" class="rexxcha" data-rexxcha="true"><div id="application_box" class="inner_content"><h1 class="h3">${job}</h1>
      ${reader ? `<p id="notice_paragraph">Nach dem Upload Ihrer Bewerbungsunterlagen werden die entsprechenden Felder automatisch befüllt und Ihr Eingabeaufwand dadurch reduziert. Bitte beachten Sie, dass die mit <span class="asterisk">*</span> markierten Felder unbedingt auszufüllen sind.</p>
      <div id="cvparser_xing_linkedin"><div id="cvparser"><div class="css_button" id="btn_cvparser"><input type="file" size="20" aria-labelledby="cv_lebenslauf_caption" id="fld_cv" name="cv_lebenslauf" class="upload-field"><a href="javascript: void(0);" title="CV-Upload">CV-Upload</a></div></div></div>` : ''}
      <div id="application_form"><div id="application_elements">${groups.join('\n')}</div><div id="agree_input_box" class="group"><div id="agreement"><input type="checkbox" class="agreement_new" name="agbs_check" id="agb_checkbox"><label for="agb_checkbox" class="agreement_new"><i class="fa"></i>Ich akzeptiere die elektronische Speicherung meiner Daten gemäß der <a href="/datenschutz.html" target="_blank">Datenschutzrichtlinien</a>.</label></div></div></div>
      <div class="actions"><div class="css_button" id="btn_online_application_back"><a href="/Datenanalyst-mwd-de-j1712.html" title="Stellenangebot&nbsp;${job}">Zur Anzeige</a></div><div class="css_button" id="btn_online_application_send"><a href="#" onclick="this.closest('form').submit(); return false;" aria-label="Senden" title="Senden">Senden</a></div></div></div>
      <div tabindex="-1" autocomplete="off" aria-hidden="true" role="presentation" style="position: absolute; left: -9999px;"><label for="website">Website</label><input type="text" id="website" name="website" tabindex="-1" autocomplete="off"></div></form></div>`,
      js: `(${behaviour})()`,
    });
    return { ...page, html: page.html.replace('<html lang="en">', '<html lang="de">') };
  };
}

/** What a person does: { id: text or choice }; lists through the drawn box, files through the file window. */
export async function fill(page, values) {
  for (const [id, value] of Object.entries(values)) {
    const kind = await page.evaluate((n) => (document.getElementById(`fld_${n}`) ? 'file' : document.getElementById(n).localName), id);
    if (kind === 'file') {
      const cv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
      fs.writeFileSync(cv, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      const [dialog] = await Promise.all([page.waitForFileChooser(), page.click(`#fld_${id}`)]);
      await dialog.accept([cv]);
      await new Promise((r) => setTimeout(r, 250));
    } else if (kind === 'select') {
      await page.click(`#${id}-button`);
      await (await page.waitForSelector(`xpath///ul[@id="${id}-menu"]/li[normalize-space()="${value}"]`, { visible: true })).click();
    } else { await page.click(`#${id}`); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value); await page.keyboard.press('Tab'); }
    await new Promise((r) => setTimeout(r, 60));
  }
}
export const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
