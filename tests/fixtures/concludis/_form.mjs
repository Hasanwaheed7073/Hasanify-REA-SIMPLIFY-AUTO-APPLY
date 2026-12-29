/**
 * concludis: https://<employer>.concludis.de/candidate/formapply?prj=<job>&…&lang=de_DE|en_GB, as seen in December 2026.
 * One page with four steps ("form-section current"), jQuery and Bootstrap 3:
 *   • "Weiter" checks the boxes of its step and shows the next one; the names of the steps above are links back
 *   • all documents go through one upload area. Its file box hangs at the end of <body>, outside the form and invisible, called
 *     "file upload"; it is laid over the button when the mouse gets there. A chosen file is sent at once, then stands in a row
 *     with a list "Dokument-Typ wählen...": without "Lebenslauf" there the step can't be left. The file box is thrown away
 *     after every file and a new one takes its place
 *   • "Ich wurde auf die Stelle aufmerksam über" shows up after "Nein" to "… durch einen Mitarbeiter empfohlen";
 *     it is a bootstrap-select: a button and a menu over a <select>, the menu is empty until it is opened
 *   • "Haben Sie Deutschkenntnisse?" is a selectize box over a <select multiple> without options
 *   • as soon as there is a phone number, "Kontakt per WhatsApp" appears: a button that is a consent
 * Neither bootstrap-select nor selectize are installed here, both are modelled after their source (_bootstrap-select.mjs and
 * below); so is the checking.
 * Invented: the employer, the job, the options of the German question. Simulated: the server's answers to an upload.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';
import { bootstrapSelect, BOOTSTRAP_SELECT_CSS } from './_bootstrap-select.mjs';

export const JOB = 'Datenanalyst (m/w/d) im Gebäudemanagement', URL_FORM = 'https://kornfeld.concludis.de/candidate/formapply?prj=15206&b=0&oid=0&quelle=0&ie=1';
const TYPES = [[2, 'Foto'], [3, 'Anschreiben'], [1, 'Lebenslauf'], [4, 'Zeugnis'], [5, 'Sonstige'], [7, 'Nachweis Schwerbehinderung oder Gleichstellung'], [9, 'Zertifikat']];
const SOURCES = [[32, 'Indeed'], [18, 'Unternehmenshomepage'], [9, 'Bundesagentur für Arbeit'], [22, 'google.de'], [17, 'StepStone DE'], [15, 'LinkedIn'], [5, 'Monster.de'], [14, 'XING.de'], [11, 'Facebook'], [94, 'Aushang'], [20, 'Zeitung, Zeitschrift, Print-Anzeige'], [6401, 'Mitarbeiter werben Mitarbeiter']];
const GERMAN = ['Keine', 'Grundkenntnisse', 'Gute Kenntnisse', 'Fließend', 'Muttersprache'];
const WORDS = {
  de: { head: 'Bewerbung auf die Position:', title: `Jetzt bewerben als ${JOB}`, about: `Jetzt als ${JOB} bei Kornfeld Gebäudedienste GmbH bewerben.`, steps: ['Pers. Angaben', 'Dokumente', 'Fragen', 'Absenden'], personal: 'Persönliche Angaben', must: 'Pflichtangaben', sex: 'Anrede', sexes: ['Herr', 'Frau', 'Neutrale Anrede'], academic: 'Titel', first: 'Vorname', last: 'Nachname',
    handicap: 'Ich möchte eine Schwerbehinderung oder Gleichstellung angeben.', degree: 'Hier können Sie den Grad und evtl. die Art Ihrer Schwerbehinderung eintragen.', contact: 'Kontakt', email: 'E-Mail', tel: 'Telefon', app: 'Kontakt per WhatsApp', appText: 'Ich bin damit einverstanden, dass mich das Recruiting-Team zusätzlich per WhatsApp kontaktiert.',
    docs: 'Dokumente', docsText: 'Hier besteht die Möglichkeit, Bewerbungsunterlagen hochzuladen, z. B. Anschreiben, Lebenslauf, Zeugnisse etc.', needs: 'Folgendes Dokument ist erforderlich:', drop: 'Dateien einfach in diesen Bereich ziehen oder...', pick: 'hier auswählen, um sie hochzuladen', type: 'Dokument-Typ wählen...', questions: 'Fragen', choose: 'Bitte wählen...',
    send: 'Bewerbung absenden', referral: 'Diese Stelle wurde mir durch eine Mitarbeiterin oder einen Mitarbeiter empfohlen', who: 'Von wem genau?', whoHint: 'z.B. Name, Referenz-ID oder Firmen-E-Mail-Adresse.', yes: 'Ja', no: 'Nein', source: 'Ich wurde auf die Stelle aufmerksam über:', search: 'Suche', age: 'Hiermit bestätige ich, dass ich das 16. Lebensjahr vollendet habe.', old: 'Ja, ich bin 16 Jahre oder älter', young: 'Nein, ich bin jünger als 16 Jahre',
    plus: 'Ich bin damit einverstanden, dass auch andere zur Unternehmensgruppe gehörende Unternehmen meine Bewerbung einsehen können.', next: 'Weiter', back: 'Zurück' },
  en: { head: 'Application for the position:', title: `Apply now as ${JOB}`, about: `Apply now as ${JOB} at Kornfeld Gebäudedienste GmbH.`, steps: ['Personal data', 'Documents', 'Questions', 'Send'], personal: 'Personal data', must: 'Mandatory fields', sex: 'Salutation', sexes: ['Mr', 'Ms', 'Neutral salutation'], academic: 'Title', first: 'First name', last: 'Last name',
    handicap: 'I would like to indicate a severe disability or equal status.', degree: 'Here you can enter the degree and, if applicable, the type of your severe disability.', contact: 'Contact information', email: 'Email', tel: 'Phone', app: 'Contact via WhatsApp', appText: 'I agree that the recruiting team may also contact me via WhatsApp.',
    docs: 'Documents', docsText: 'Here you have the option of uploading application documents, e.g. cover letter, CV, certificates, etc.', needs: 'The following document is required:', drop: 'Simply drag files into this area or...', pick: 'select here to upload them', type: 'Select document type...', questions: 'Questions', choose: 'Please choose...',
    send: 'Send application', referral: 'This job was recommended to me by a co-worker', who: 'From whom exactly?', whoHint: 'e.g. name, reference ID or company email address.', yes: 'Yes', no: 'No', source: 'I became aware of the position via:', search: 'Search', age: 'I hereby confirm that I have reached the age of 16.', old: 'Yes, I am 16 years or older', young: 'No, I am under 16 years old',
    plus: 'I agree that other companies belonging to the group of companies may also view my application.', next: 'Next', back: 'Back' },
};

const line = '<div style="clear: both"></div><div class="block_divider"></div>', mark = '<i class="concludisicon"></i>';
const text = (id, label, { type = 'text', need = false, cls = '' } = {}) => `<div class="field "><label for="${id}" class="main${need ? ' field_required' : ''}">${label}</label> <input class="input_fullfield${cls}"${need ? ' required="required"' : ''} type="${type}" name="${id}" id="${id}" value=""${need ? ` data-idealforms-rules="required"` : ''}>${need ? mark : ''}</div>`;
const asks = (n, label, need) => `<div class="field full_line_label" id="line_frage_${n}"><label class="main label_headline">${label}</label>${need ? mark : ''} <input type="text" class="input_fullfield" name="antworten[${n}]" title="antworten[${n}]"${need ? ' data-parsley-required=""' : ''} value=""></div>`;
const tick = (id, label, more = '') => `<div class="field ${id}"><label for="${id}" class="main ideal-radiocheck-label"> <input type="checkbox" name="${id}" id="${id}" value="1"${more}> <span class="ideal-check"></span> ${label} </label></div>`;
const body = (w) => `<div id="main_wrapper"><div id="mobile_header_wrapper"><div class="head"><a rel="nofollow" target="_blank" href="#"><img alt="Logo Kornfeld Gebäudedienste GmbH"></a></div><div class="vacancy"><h2> Ihre Bewerbung dauert nur 2 Minuten! </h2></div></div>
<div id="content_wrapper"><div class="concludis-bootstrap" style="position:relative;"><div class="concludis-maincontent-wrapper"><h1 id="formapply-headline" class="concludis-headline"> ${w.head}<br> <span class="h1_sub">${JOB}</span></h1>
<div id="formapply-container" class="idealsteps-container tabpager"><nav class="idealsteps-nav"><ul>${w.steps.map((s, i) => `<li${i ? '' : ' class="idealsteps-step-active"'}><a href="javascript:void(0)" tabindex="-1"${i ? '' : ' class="clickable"'}>${s}</a></li>`).join(' ')}</ul></nav>
<form id="concludis_apply_form" enctype="multipart/form-data" action="/candidate/formapply?apply_id=15206_x&amp;prj=15206&amp;ie=1" method="POST" novalidate autocomplete="off" class="idealforms concludis-parsley-form"><div id="invalid" class="errormsg"></div><div class="idealsteps-wrap">
<div class="form-section current" id="section_personal"><input type="hidden" name="prj" value="15206"><h3>${w.personal} <span class="pflichtangaben"><i class="concludisicon-asterisk"></i> ${w.must} &nbsp; </span></h3>
<div class="field "><label for="sex" class="main">${w.sex}</label> <select title="${w.sex}" class="select_fullfield sex" name="sex" id="sex"><option value=""></option>${['m', 'f', 'n'].map((v, i) => `<option value="${v}">${w.sexes[i]}</option>`).join('')}</select></div>
${text('title', w.academic, { cls: ' tooltip_top title' })}${text('FirstName', w.first, { need: true })}${text('LastName', w.last, { need: true })}${line}
<div class="field"><label for="handicap_flag" id="handicap_text_label" class="main ideal-radiocheck-label"> <input type="checkbox" name="handicap_flag" id="handicap_flag" value="1"> <span class="ideal-check"></span>${w.handicap} </label> <textarea name="handicap_text" id="handicap_text" class="input_fullfield" placeholder="${w.degree}" rows="5" style="display:none"></textarea></div>${line}
<h3>${w.contact}</h3>${text('email', w.email, { type: 'email', need: true })}${text('tel', w.tel, { type: 'tel', cls: ' phone' })}
<div class="field whatsapp-consent-field" id="whatsapp-consent-field" style="display:none;"><input type="hidden" name="whatsapp_consent" id="whatsapp_consent" value="0"> <button type="button" class="js-whatsapp-consent-toggle whatsapp-consent" id="btn-whatsapp-consent" aria-pressed="false"><span class="whatsapp-consent-status" aria-hidden="true"></span> <span class="whatsapp-consent-content"><span class="whatsapp-consent-title" data-role="label">${w.app}</span> <span class="whatsapp-consent-subtitle">${w.appText}</span></span></button></div></div>
<div class="form-section" id="section_documents">${line}<h3> ${w.docs} </h3><p> ${w.docsText} </p><div id="attachments"><div class="alert alert-default"> ${w.needs} <strong>Lebenslauf</strong>.<br> PDF, DOC, DOCX, RTF, TXT, ODT, JPG, JPEG, PNG.<br> </div>
<div class="concludis-attachments-container concludis-fileupload"><div class="existing-files container-fluid" style="display: none;"></div><div class="dropzone"><div class="icon-wrapper"><span class="conicon conicon-upload"></span></div><div class="text-wrapper"><p>${w.drop}</p><button type="button" class="btn-fileupload-choose btn btn-default">${w.pick}</button></div></div><div class="added-files"></div></div></div></div>
<div class="form-section" id="section_questions"><h3>${w.questions}</h3>${asks(323, 'Wo möchten Sie arbeiten, in welcher Stadt/Region (Einsatzort)?', true)}${asks(1759, 'Wie viel möchten Sie verdienen?')}${asks(1763, 'Wann können Sie anfangen zu arbeiten?')}
<div class="field full_line_label" id="line_frage_3625"><label class="main label_headline">Haben Sie Deutschkenntnisse?</label> <select name="antworten[3625][]" id="antworten_3625" size="5" class="input-multiselect" placeholder="${w.choose}" multiple="multiple" title="antworten[3625]">${GERMAN.map((g, i) => `<option value="${900 + i}">${g}</option>`).join('')}</select></div></div>
<div class="form-section" id="section_final"><h3>${w.send}</h3><div class="field full_line_label" id="field_is_employee_referral"><label for="is_employee_referral" class="main"> ${w.referral}: </label><div class="label-on-top"><select name="is_employee_referral" id="is_employee_referral" class="form-control" title="${w.referral}" data-parsley-required=""><option value="">${w.choose}</option> <option value="1">${w.yes}</option> <option value="0">${w.no}</option></select></div>${mark}</div>
<div class="field" id="field_employee_referral" style="display: none"><label for="employee_referral" class="main"> ${w.who} </label> <input type="text" name="employee_referral" id="employee_referral" class="input_fullfield" placeholder="${w.whoHint}" value="">${mark}</div>
<div class="form-group concludis-bootstrap-select field full_line_label"><div class="field full_line_label" id="field_source" style="display: none"><label for="quelle" class="main"> ${w.source} </label><div class="label-on-top"><select name="quelle" id="quelle" class="selectpicker form-control" title="${w.choose}" data-live-search-placeholder="${w.search}" data-parsley-required="">${SOURCES.map(([v, t]) => `<option value="${v}"> ${t} </option>`).join('')}</select></div>${mark}</div></div>${line}
<div class="field datenschutzok "><label for="datenschutzok" class="ideal-radiocheck-label"> <input type="checkbox" name="datenschutzok" id="datenschutzok" required="required" value="ok"> <span class="ideal-check"></span> Ich habe die Datenschutzbestimmungen gelesen und stimme zu. </label>${mark}</div>${line}
<div class="field full_line_label "><label for="check_underage" class="main"> ${w.age} </label><div class="label-on-top"><select id="check_underage" class="form-control" name="check_underage" required="required"><option value=""> ${w.choose} </option><option value="1"> ${w.old} </option><option value="0"> ${w.young} </option></select></div>${mark}</div>${line}
<div class="application_plus">${tick('application_plus', w.plus)}</div></div>
<div class="idealsteps-nav-buttons form-navigation"><button type="submit" class="send-button pull-right" style="display: none;">${w.send} <i class="concludisicon-plane"></i></button> <button type="button" class="next pull-right">${w.next} <i class="concludisicon-right-open"></i></button> <button type="button" class="prev" style="display: none;"><i class="concludisicon-left-open"></i> ${w.back}</button></div></div></form></div></div></div></div></div>`;

const behaviour = (w, types) => {
  const $ = window.jQuery, $form = $('#concludis_apply_form'), $sections = $('.form-section'), docs = [];
  // Steps and checking (candidate.apply.js with Parsley)
  const at = () => $sections.index($sections.filter('.current'));
  const go = (i) => {
    $sections.removeClass('current').eq(i).addClass('current');
    $('.idealsteps-nav li').removeClass('idealsteps-step-active').eq(i).addClass('idealsteps-step-active').find('a').addClass('clickable').off('click').on('click', () => go(i));
    $('.prev').toggle(i > 0); $('.next').toggle(i < $sections.length - 1); $('.send-button').toggle(i === $sections.length - 1);
  };
  const complete = (i) => {
    let ok = true;
    $sections.eq(i).find('[required], [data-parsley-required]').filter(':visible, .selectpicker').each(function () {
      if (this.id === 'quelle' && !$('#field_source').is(':visible')) return;
      const empty = this.type === 'checkbox' ? !this.checked : !String($(this).val() ?? '').trim();
      $(this).closest('.field').toggleClass('invalid', empty).toggleClass('valid', !empty); if (empty) ok = false;
    });
    if (i === 1) { const kinds = $('.ipt-filetype').map((_, s) => s.value).get(), fine = kinds.includes('1') && kinds.every(Boolean); $('#attachments').toggleClass('is-invalid', !fine); ok = ok && fine; }
    return ok;
  };
  $('.next').on('click', () => { if (complete(at())) go(at() + 1); });
  $('.prev').on('click', () => go(at() - 1));
  go(0);
  $('#handicap_flag').on('change', function () { $('#handicap_text').css('display', this.checked ? 'block' : 'none'); });
  $('#is_employee_referral').on('change', function () { $('#field_employee_referral').toggle(this.value === '1'); $('#field_source').toggle(this.value === '0'); });
  $('#tel').on('input change blur', function () { const some = !!$.trim(this.value); $('#whatsapp-consent-field').toggle(some); if (!some) { $('#whatsapp_consent').val('0'); $('#btn-whatsapp-consent').attr('aria-pressed', 'false'); } });
  $('#btn-whatsapp-consent').on('click', function () { const on = $('#whatsapp_consent').val() === '1'; $('#whatsapp_consent').val(on ? '0' : '1'); $(this).attr('aria-pressed', String(!on)); });
  // The upload area (SimpleAjaxUploader): a loose file box, new after every file
  let serial = 40;
  const makeBox = () => {
    const holder = $('<div style="display: none; position: relative; visibility: hidden; overflow: hidden; margin: 0; padding: 0; opacity: 0; direction: ltr; z-index: 16777270;"><input type="file" name="uploadfile" title="file upload" multiple style="position: absolute; right: 0; margin: 0; padding: 0; font-size: 480px; cursor: pointer; height: 100%; z-index: 16777270;"></div>').appendTo('body');
    holder.find('input').on('change', function () { const files = [...this.files]; if (!files.length) return; holder.remove(); makeBox(); for (const f of files) send(f); });
    const button = $('.btn-fileupload-choose').off('.box');
    button.on('mouseover.box', function () { const r = this.getBoundingClientRect(); holder.css({ display: 'block', position: 'absolute', visibility: 'visible', left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height }); });
    button.on('click.box', () => holder.find('input')[0].click());
  };
  const send = (file) => {
    const wait = $(`<div class="row selected-file-row"><div class="pending-file clearfix"><span class="glyphicon glyphicon-file"></span> ${file.name}</div></div>`).appendTo('.added-files');
    setTimeout(() => {
      const id = ++serial, doc = { id, name: file.name, type: '' }; docs.push(doc); wait.remove();
      const row = $(`<div class="row file-row existing-file-row" data-ref="${id}"><div class="col-sm-6"><div class="form-control-static"><a href="#" target="_blank"><span class="filename" title="${file.name}">${file.name.slice(0, 25)}</span></a> <span>(34 KB)</span></div></div><div class="col-sm-4"><div class="ipt-filetype-wrapper required field"><select class="ipt-filetype form-control" id="ipt-filetype-select${id}" name="ipt-filetype-select${id}" data-parsley-required><option value="">${w.type}</option>${types.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div></div><div class="col-sm-2 text-right"><a class="btn btn-xs btn-default pull-right remove-file"><span class="glyphicon glyphicon-remove"></span></a></div></div>`).appendTo($('.existing-files').show());
      row.find('.ipt-filetype').on('change', function () { doc.type = this.selectedOptions[0].value ? this.selectedOptions[0].text : ''; });
      row.find('.remove-file').on('click', () => { docs.splice(docs.indexOf(doc), 1); row.remove(); });
    }, 350);
  };
  makeBox();
  // selectize 0.12 over a <select multiple> with room for one answer: the options leave the <select>, a choice reaches jQuery only
  $('.input-multiselect').each(function () {
    const select = this, all = [...select.options].map((o) => [o.value, o.text]); $(select).empty().addClass('selectized').attr('tabindex', -1).hide();
    const box = $(`<div class="selectize-control input-multiselect single plugin-remove_button"><div class="selectize-input items not-full has-options"><input type="text" autocomplete="off" tabindex="" placeholder="${select.getAttribute('placeholder')}" style="width: 110px;"></div><div class="selectize-dropdown single input-multiselect plugin-remove_button" style="display: none;"><div class="selectize-dropdown-content"></div></div></div>`).insertAfter(select);
    const input = box.find('input'), panel = box.find('.selectize-dropdown'), content = panel.children();
    const show = (on) => { panel.toggle(on); box.children('.selectize-input').toggleClass('dropdown-active focus input-active', on); if (on) content.html(all.filter(([, t]) => t.toLowerCase().includes(input.val().toLowerCase())).map(([v, t]) => `<div class="option" data-selectable="" data-value="${v}">${t}</div>`).join('')); };
    const choose = (v) => { box.find('.item').remove(); $(select).empty(); if (v) { $(select).append(`<option value="${v}" selected="selected"></option>`); $(`<div class="item" data-value="${v}">${all.find((a) => a[0] === v)[1]}<a href="javascript:void(0)" class="remove" tabindex="-1" title="Remove">×</a></div>`).insertBefore(input); } input.attr('placeholder', v ? '' : select.getAttribute('placeholder')).val(''); $(select).trigger('change'); };
    box.children('.selectize-input').on('mousedown', (e) => { if (e.target === input[0]) return; e.preventDefault(); setTimeout(() => input.trigger('focus')); }).on('mousedown', '.remove', (e) => { e.preventDefault(); e.stopPropagation(); choose(''); });
    input.on('focus', () => show(true)).on('input', () => show(true)).on('blur', () => setTimeout(() => show(false), 60));
    panel.on('mousedown', '[data-selectable]', function (e) { e.preventDefault(); e.stopPropagation(); choose(this.dataset.value); show(false); });
  });
  $form.on('submit', (e) => { e.preventDefault(); if (!complete(3)) return; window.__submitted = (window.__submitted || 0) + 1; document.querySelector('.concludis-maincontent-wrapper').innerHTML = '<h1>Vielen Dank für Ihre Bewerbung</h1>'; });
  window.__answers = () => {
    const out = Object.fromEntries(['sex', 'title', 'FirstName', 'LastName', 'handicap_text', 'email', 'tel', 'whatsapp_consent', 'is_employee_referral', 'employee_referral', 'quelle', 'check_underage'].map((k) => [k, document.getElementById(k)?.value ?? '']));
    for (const k of ['handicap_flag', 'datenschutzok', 'application_plus']) out[k] = document.getElementById(k)?.checked ? 'ticked' : '';
    for (const [k, n] of [['where', 323], ['salary', 1759], ['start', 1763]]) out[k] = document.querySelector(`[name="antworten[${n}]"]`)?.value ?? '';
    const g = document.querySelector('.selectize-control .item'); out.german = g ? g.firstChild.textContent : '';
    const shown = document.querySelector('.filter-option-inner-inner')?.textContent ?? ''; out.shown_quelle = shown === w.choose ? '' : shown;
    return { ...out, documents: docs.map((d) => d.name).join(', '), documentType: docs.map((d) => d.type).join(', '), step: String(at() + 1) };
  };
};

const CSS = `.form-section:not(.current) { display: none; } .field { margin: 10px 0; } .main { display: inline-block; min-width: 170px; } .full_line_label .main { display: block; } .field_required:after { content: " *"; } .selectize-control { position: relative; width: 320px; } .selectize-input { border: 1px solid #999; padding: 6px; } .selectize-dropdown { position: absolute; z-index: 5; background: #fff; border: 1px solid #999; width: 320px; } .option { padding: 4px 10px; cursor: pointer; } .dropzone { border: 1px dashed #999; padding: 20px; } .ideal-radiocheck-label input { margin-right: 6px; }`;

export const concludis = (lang = 'de') => {
  const w = WORDS[lang], page = libPage({
    title: w.title, scripts: ['jquery/dist/jquery.min.js'], head: `<meta name="description" content="${w.about}"><meta name="creator" content="concludis - Eine Marke der PERBILITY GmbH"><style>${CSS} ${BOOTSTRAP_SELECT_CSS}</style>`,
    body: body(w), js: `(${bootstrapSelect})(jQuery); (${behaviour})(${JSON.stringify({ choose: w.choose, type: w.type })}, ${JSON.stringify(TYPES)})`,
  });
  return { ...page, html: page.html.replace('<html lang="en">', `<html lang="${lang}">`) };
};

/** On to the next step; a click on the headline first closes a menu that may still be open over the button. */
export const next = async (page) => { const pause = (ms) => new Promise((r) => setTimeout(r, ms)); await page.click('.concludis-headline'); await pause(120); await page.click('.next'); await pause(250); };

/** By hand: { FirstName, tel, is_employee_referral: 'Nein', quelle: 'LinkedIn', german: 'Keine', document: 'Lebenslauf', … }; '' clears a box. */
export async function fill(page, answers) {
  const boxes = { where: '[name="antworten[323]"]', salary: '[name="antworten[1759]"]', start: '[name="antworten[1763]"]' }, pause = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const [key, value] of Object.entries(answers)) {
    if (key === 'quelle') {
      await page.click('button[data-id="quelle"]'); await page.keyboard.type(value.slice(0, 4)); await pause(80);
      await (await page.waitForSelector(`xpath///ul[contains(@class,"inner")]//a[normalize-space()="${value}"]`, { visible: true })).click();
    } else if (key === 'german') {
      await page.click('.selectize-input'); await pause(120); await (await page.waitForSelector(`xpath///div[contains(@class,"option")][normalize-space()="${value}"]`, { visible: true })).click();
    } else if (key === 'document') {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), file = path.join(dir, RESUME.fileName);
      fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      await page.hover('.btn-fileupload-choose'); await pause(80); // now the invisible file box lies over the button and would take the click
      const box = (await page.evaluateHandle(() => { const r = document.querySelector('.btn-fileupload-choose').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); })).asElement();
      if (await box.evaluate((e) => e.type) !== 'file') throw new Error('the upload button is not covered by its file box');
      await box.uploadFile(file);
      const list = await page.waitForSelector('.ipt-filetype', { visible: true }); fs.rmSync(dir, { recursive: true, force: true }); await list.focus(); await page.keyboard.type(value.slice(0, 4)); await pause(60); await page.keyboard.press('Tab');
    } else if (await page.$eval(boxes[key] ?? `#${key}`, (e) => e.localName === 'select')) {
      await page.focus(`#${key}`); await page.keyboard.type(value.slice(0, 5)); await page.keyboard.press('Tab');
    } else {
      await page.click(boxes[key] ?? `#${key}`); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
      if (value) await page.keyboard.type(value); await page.keyboard.press('Tab');
    }
    await pause(60);
  }
}
