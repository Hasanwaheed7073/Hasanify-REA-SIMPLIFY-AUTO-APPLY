/**
 * Refline (Switzerland): the form at https://apply.refline.ch/<customer>/<job>/<session>/apply, as seen in December 2026.
 * One server-rendered page (z3c.form, Bootstrap 3, jQuery), no steps:
 *   • "Land" and "Nationalitäten" are select2 3.x on a hidden <select>; both start with "Schweiz". The drawn box opens on
 *     mousedown, moves its panel to <body> and chooses on mouseup. A choice made there reaches only jQuery's listeners:
 *     jQuery.trigger('change') and then a scripted click on the <select>, no change event of the browser
 *   • every document has its own Fine Uploader button: the file is sent the moment it is chosen, the file box is thrown away
 *     and a new empty one takes its place; the file then stands on the right under "docs"
 *   • lists that are not required start with "(Kein Wert)", value --NOVALUE--
 *   • "Abschicken" is a button without a type of submit; it sends the form through a script
 * Neither select2 3.x nor Fine Uploader are installed here, both are modelled below after their source.
 * window.__answers: what the form would send, the files sent for each document, and shown_<name> = what the lists show.
 * Invented: the job, the source list. Simulated: the server's answer to an upload and the looks of the uploaded file.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const COUNTRIES = [['AFG', 'Afghanistan'], ['ASM', 'Amerikanisch-Samoa'], ['VIR', 'Amerikanische Jungferninseln'], ['DEU', 'Deutschland'], ['FRA', 'Frankreich'], ['ITA', 'Italien'], ['LIE', 'Liechtenstein'], ['AUT', 'Österreich'], ['CHE', 'Schweiz'], ['UMI', 'United States Minor Outlying Islands'], ['ARE', 'Vereinigte Arabische Emirate'], ['USA', 'Vereinigte Staaten'], ['GBR', 'Vereinigtes Königreich']];
const SOURCES = [['academiceurope', 'Academic Europe'], ['jobsch', 'Jobs.ch'], ['linkedin', 'LinkedIn'], ['personal-contact', 'Persönlicher Kontakt'], ['other', 'Andere (bitte angeben)']];
const DOCS = { IApplicationLetter: 'Bewerbungsschreiben *', IResume: 'Lebenslauf *', ICertificate: 'Zeugnis *', IDiploma: 'Diplom *', ISupportDocument: 'Weitere Dokumente' };

const star = '<span class="control-required">*</span>';
const row = (kind, id, label, inner, need) => `<div class="form-group"><div id="form-widgets-${id}-widget" class="${need ? `${kind}-required ` : ''}${kind}-widget form-group"> <label class="control-label" for="form-widgets-${id}"> ${label} ${need ? star : ''} </label> ${inner} </div></div>`;
const text = (id, label, need) => row('text', id, label, `<input id="form-widgets-${id}" name="form.widgets.${id}" class="text form-control${need ? ' required' : ''}" value="" type="text"${need ? ' required="required"' : ''}>`, need);
const options = (id, list, chosen) => list.map(([v, t], i) => `<option id="form-widgets-${id}-${i}" value="${v}"${v === chosen ? ' selected="selected"' : ''}>${t}</option>`).join(' ');
const drawn = (id, label, multiple) => row('select2', id, label, `<select id="form-widgets-${id}" name="form.widgets.${id}:list" class="select2-control required"${multiple ? ' multiple="multiple"' : ''} size="1" title=" ${label} * "> ${options(id, COUNTRIES, 'CHE')} </select> <input name="form.widgets.${id}-empty-marker" type="hidden" value="1">`, true);
const uploader = (kind, label) => `<div id="fine-document-${kind}-uploader"><div class="qq-uploader-selector qq-uploader"><div class="qq-upload-drop-area-selector qq-upload-drop-area" qq-hide-dropzone="" style="display: none;"><span>Dateien hier hinein ziehen, um diese hochzuladen</span></div><div class="qq-upload-button-selector btn btn-uploader" style="position: relative; overflow: hidden; direction: ltr;"> <div>${label}</div> </div><div id="wrapper_${kind}" class="cloudUploadBoxWrapper"><div class="cloudUploadBoxSwitch">für Cloud Upload hier klicken</div></div><ul class="qq-upload-list-selector qq-upload-list"></ul></div></div>`;
const box = (name, title, left, right = '') => `<div class="box ${name}"><div class="title">${title}</div><div class="content"><div class="row"><div class="col-md-6">${left}</div><div class="col-md-6">${right}</div></div></div></div>`;

const behaviour = () => {
  const $ = window.jQuery, form = document.getElementById('form'), sent = {};
  let serial = 0;
  function select2(select) {
    const multi = select.multiple, id = select.id, n = ++serial, label = $(`label[for="${id}"]`).text().trim(), search = `<input type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" class="select2-input"`;
    const holder = $(multi
      ? `<div class="select2-container select2-container-multi required" id="s2id_${id}"><ul class="select2-choices"><li class="select2-search-field"> <label for="s2id_autogen${n}" class="select2-offscreen">${label}</label> ${search} id="s2id_autogen${n}" placeholder=""> </li></ul><div class="select2-drop select2-drop-multi select2-display-none"> <ul class="select2-results"></ul></div></div>`
      : `<div class="select2-container required" id="s2id_${id}"><a href="javascript:void(0)" class="select2-choice" tabindex="-1"> <span class="select2-chosen" id="select2-chosen-${n}">&nbsp;</span><abbr class="select2-search-choice-close"></abbr> <span class="select2-arrow" role="presentation"><b role="presentation"></b></span></a><label for="s2id_autogen${n}" class="select2-offscreen">${label}</label><input class="select2-focusser select2-offscreen" type="text" aria-haspopup="true" role="button" aria-labelledby="select2-chosen-${n}" id="s2id_autogen${n}"><div class="select2-drop select2-display-none select2-with-searchbox"> <div class="select2-search"> <label for="s2id_autogen${n}_search" class="select2-offscreen">${label}</label> ${search} role="combobox" aria-expanded="true" aria-autocomplete="list" aria-owns="select2-results-${n}" id="s2id_autogen${n}_search" placeholder=""> </div> <ul class="select2-results" role="listbox" id="select2-results-${n}"></ul></div></div>`);
    const drop = holder.find('.select2-drop'), results = drop.find('.select2-results'), input = multi ? holder.find('.select2-input') : drop.find('.select2-input');
    $(select).before(holder).attr('tabindex', -1).hide();
    const draw = () => { // initSelection / updateSelection
      if (!multi) return holder.find('.select2-chosen').text(select.selectedOptions[0]?.text ?? '');
      holder.find('.select2-search-choice').remove();
      for (const o of select.selectedOptions) $('<li class="select2-search-choice"> <div></div> <a href="#" class="select2-search-choice-close" tabindex="-1"></a></li>').data('value', o.value).insertBefore(holder.find('.select2-search-field')).find('div').text(o.text);
    };
    let own = false;
    const announce = () => { own = true; $(select).trigger('change'); own = false; $(select).trigger('click'); };
    const show = () => {
      const typed = input.val().toUpperCase(), hits = [...select.options].filter((o) => o.text.toUpperCase().includes(typed) && !(multi && o.selected));
      results.html(hits.length ? '' : '<li class="select2-no-results">Keine Treffer gefunden</li>');
      for (const o of hits) $('<li class="select2-results-dept-0 select2-result select2-result-selectable" role="presentation"><div class="select2-result-label" role="option"></div></li>').data('value', o.value).appendTo(results).find('div').text(o.text);
      results.children('.select2-result').first().addClass('select2-highlighted');
    };
    const opened = () => holder.hasClass('select2-dropdown-open');
    const close = () => { if (opened()) { holder.removeClass('select2-dropdown-open'); drop.removeAttr('id').addClass('select2-display-none'); $('#select2-drop-mask').hide(); results.empty(); input.val(''); } };
    const open = () => {
      if (opened()) return;
      if (!$('#select2-drop-mask').length) $('<div id="select2-drop-mask" class="select2-drop-mask"></div>').appendTo('body');
      $('#select2-drop-mask').off().on('mousedown touchstart', (e) => { close(); e.preventDefault(); e.stopPropagation(); }).show();
      holder.addClass('select2-dropdown-open select2-container-active');
      const at = holder[0].getBoundingClientRect();
      drop.appendTo('body').attr('id', 'select2-drop').removeClass('select2-display-none').css({ position: 'absolute', left: at.left + scrollX, top: at.bottom + scrollY, width: at.width });
      show(); input.trigger('focus');
    };
    const choose = (li) => {
      const value = li?.data('value');
      if (value === undefined) return;
      const changed = multi || select.value !== value;
      if (multi) [...select.options].find((o) => o.value === value).selected = true; else select.value = value;
      draw(); close(); (multi ? input : holder.find('.select2-focusser')).trigger('focus');
      if (changed) announce();
    };
    holder.on('mousedown', (e) => { if ($(e.target).closest('.select2-search-choice').length) return; if (opened() && !multi) close(); else open(); if (!$(e.target).is('input')) { e.preventDefault(); e.stopPropagation(); } });
    holder.on('click', '.select2-search-choice-close', (e) => { e.preventDefault(); const value = $(e.target).closest('li').data('value'); if (value === undefined) return; [...select.options].find((o) => o.value === value).selected = false; draw(); announce(); });
    results.on('mousemove', '.select2-result', (e) => { results.children().removeClass('select2-highlighted'); $(e.currentTarget).addClass('select2-highlighted'); });
    results.on('mouseup', '.select2-result-selectable', (e) => choose($(e.currentTarget)));
    input.on('input', () => (opened() ? show() : open())).on('keydown', (e) => { if (e.key === 'Enter') { choose(results.children('.select2-highlighted')); e.preventDefault(); } if (e.key === 'Escape' || e.key === 'Tab') close(); });
    holder.find('.select2-focusser').on('keydown', (e) => { if (['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) { open(); e.preventDefault(); } });
    $(select).on('change', () => { if (!own) draw(); });
    draw();
  }
  $('.select2-control').each(function () { select2(this); });
  function fineUploader(kind) {
    const root = document.getElementById(`fine-document-${kind}-uploader`), files = root.querySelector('.qq-upload-list');
    const send = async (file) => {
      (sent[kind] ??= []).push(file.name);
      const li = document.createElement('li'); li.textContent = `${file.name} wird hochgeladen …`; files.append(li);
      const body = new FormData(); body.append('qqfile', file, file.name);
      await fetch(`${location.pathname.replace(/apply$/, '')}upload/${kind}`, { method: 'POST', body });
      li.remove();
      document.querySelector('#fine-document-preview .docs').insertAdjacentHTML('beforeend', `<div class="doc"><a href="#" class="removable" data-key="${kind}">×</a> <a href="#">${file.name}</a></div>`);
    };
    const button = () => {
      const input = Object.assign(document.createElement('input'), { title: 'file input', type: 'file', name: 'qqfile' });
      input.setAttribute('qq-button-id', crypto.randomUUID());
      input.style.cssText = 'position: absolute; right: 0px; top: 0px; font-family: Arial; font-size: 118px; margin: 0px; padding: 0px; cursor: pointer; opacity: 0; height: 100%;';
      input.addEventListener('change', () => { const chosen = [...input.files]; input.remove(); button(); chosen.forEach(send); });
      root.querySelector('.qq-upload-button-selector').append(input);
    };
    button();
  }
  for (const kind of window.__documents) fineUploader(kind);
  $('#form').on('click', '#form-buttons-doSubmit, #form-buttons-doApplyContinueLater', () => { window.__submitted = (window.__submitted || 0) + 1; return false; });
  form.addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
  window.__answers = () => {
    const out = { salutation: '', acceptedDataSecurity: '', optin: '', nationalities: '' };
    for (const [k, v] of new FormData(form)) { const name = /^form\.widgets\.(\w+)(?::list)?$/.exec(k)?.[1]; if (name) out[name] = out[name] ? `${out[name]}|${v}` : v; }
    for (const kind of window.__documents) out[kind] = (sent[kind] ?? []).join('|');
    out.shown_country = $('#s2id_form-widgets-country .select2-chosen').text();
    out.shown_nationalities = $('#s2id_form-widgets-nationalities .select2-search-choice div').map((_, d) => d.textContent).get().join('|');
    return out;
  };
};

export const URL_FORM = 'https://apply.refline.ch/684410/0217/yp.Qm4tZr8LxWcV2b/apply';
export const JOB = 'Datenanalyst*in (m/w/d) 100%';
export function refline() {
  const page = libPage({
    title: JOB, scripts: ['jquery/dist/jquery.js'],
    head: '<style>.row{display:flex;gap:30px}.col-md-6{width:430px}.box{border:1px solid #ccc;margin:12px 0;padding:12px}.form-group .form-group{margin-bottom:12px}.control-label{display:block}.form-control,.select2-container{width:400px;box-sizing:border-box;display:block}.radio-inline{margin-right:14px}.select2-choice{display:block;height:30px;border:1px solid #aaa;padding:4px 8px;color:#333;text-decoration:none}.select2-choices{list-style:none;margin:0;padding:3px;min-height:30px;border:1px solid #aaa;display:flex;gap:6px}.select2-search-choice{border:1px solid #aaa;background:#eee;padding:2px 6px}.select2-search-choice-close:not(abbr){display:inline-block;width:12px;height:12px;background:#999}.select2-search-field input{border:0;width:60px}.select2-offscreen{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);border:0}.select2-display-none{display:none}.select2-drop{background:#fff;border:1px solid #5897fb;z-index:9999}.select2-results{max-height:200px;overflow:auto;margin:0;padding:4px;list-style:none}.select2-result{padding:3px 7px;cursor:pointer}.select2-highlighted{background:#3875d7;color:#fff}.select2-drop-mask{position:fixed;inset:0;z-index:9998}.btn-uploader{width:300px;padding:8px;margin:8px 0;background:#ddd;text-align:center}.qq-upload-list{margin:0}</style>',
    body: `<a name="toplink"></a><div class="container-fluid"><div class="header"><div class="logo">&nbsp;</div></div><div id="content"><form action="${URL_FORM}" method="post" enctype="multipart/form-data" class="form" id="form" name="form"><div id="app"><div class="box boxPositionTitle"><div class="content"><div class="position-title">${JOB}</div></div></div>
    ${box('boxPersonal', 'Persönliche Angaben', `${row('radio', 'salutation', 'Anrede', `<div class="radio">${[['mrs', 'Frau'], ['mr', 'Herr'], ['ot', 'Neutrale Anrede']].map(([v, t], i) => ` <label class="radio-inline" for="form-widgets-salutation-${i}"> <input id="form-widgets-salutation-${i}" name="form.widgets.salutation" class="radio-control required" value="${v}" type="radio"> <span class="radio-label">${t}</span> </label>`).join('')}</div> <input name="form.widgets.salutation-empty-marker" type="hidden" value="1">`, true)}${text('title', 'Titel')}${text('firstName', 'Vorname', true)}${text('lastName', 'Nachname', true)}${row('bootstrap-datepicker', 'birthDate', 'Geburtsdatum (MM.TT.JJJJ)', '<input type="text" id="form-widgets-birthDate" name="form.widgets.birthDate" class="datepicker-control form-control required" value="">', true)}${drawn('nationalities', 'Nationalitäten', true)}`, `${text('co', 'c/o')}${text('street', 'Strasse, Nr', true)}${text('zip', 'PLZ', true)}${text('city', 'Ort', true)}${drawn('country', 'Land')}`)}
    ${box('boxContact', 'Kontakt', `${text('email', 'E-Mail', true)}${text('email2', 'E-Mail bestätigen', true)}`, `${text('homePhone', 'Telefon 1', true)}${text('workPhone', 'Telefon 2')}`)}
    ${box('boxDocument', 'Dokumente', Object.entries(DOCS).map((d) => uploader(...d)).join(''), '<div id="fine-document-preview"><div class="docs"></div></div><div id="text-doc-upload">Die Dokumente können ausschliesslich in den folgenden Formaten hochgeladen werden: doc, docx, jpeg, jpg, gif, png, pdf. Es stehen insgesamt 12 MB zur Verfügung.</div>')}
    ${box('boxComments', 'Kommentare', row('select', 'contactType', 'So bin ich auf die Stelle aufmerksam geworden:', `<select id="form-widgets-contactType" name="form.widgets.contactType:list" class="select-control form-control" size="1"> ${options('contactType', [['--NOVALUE--', '(Kein Wert)'], ...SOURCES])} </select> <input name="form.widgets.contactType-empty-marker" type="hidden" value="1">`), row('textarea', 'contactComment', 'Kommentar', '<textarea id="form-widgets-contactComment" name="form.widgets.contactComment" class="textarea form-control"></textarea>'))}
    ${box('boxComplete', 'Fertigstellen', `<div id="text-required-note" class="text-required">Alle mit einem Stern (*) gekennzeichneten Felder sind Pflichtfelder.</div><div id="form-widgets-acceptedDataSecurity-row" class="acceptedDataSecurity-required acceptedDataSecurity"> <div class="widget"> <span class="option"> <input id="form-widgets-acceptedDataSecurity-0" name="form.widgets.acceptedDataSecurity:list" class="single-checkbox-control required" value="selected" type="checkbox"> </span> <input name="form.widgets.acceptedDataSecurity-empty-marker" type="hidden" value="1"> </div> <label for="form-widgets-acceptedDataSecurity"><span><a href="https://apply.refline.ch/684410/privacy.html" target="_blank">Ich akzeptiere die Datenschutzerklärung und bestätige, diese gelesen zu haben.</a></span><span class="required">&nbsp;*</span></label> </div><div id="form-widgets-optin-row" class="single-checkbox"> <div class="widget"> <input id="form-widgets-optin-0" name="form.widgets.optin:list" class="single-checkbox-control" value="selected" type="checkbox"> <input name="form.widgets.optin-empty-marker" type="hidden" value="1"> </div> <label for="form-widgets-optin">Ich bin damit einverstanden, dass die Bewerbung für andere Vakanzen in Betracht gezogen werden darf.</label> </div><div class="btns"><input type="button" id="form-buttons-doSubmit" name="form.buttons.doSubmit" class="btn btn-primary" value="Abschicken"> <input type="button" id="form-buttons-doApplyContinueLater" name="form.buttons.doApplyContinueLater" class="btn btn-primary" value="Später bewerben"></div>`)}
    </div></form></div><div class="footer"> powered by <a href="http://www.refline.ch/" target="_blank">Refline</a> </div></div>`,
    js: `window.__documents = ${JSON.stringify(Object.keys(DOCS))}; (${behaviour})()`,
  });
  const upload = { body: '{"success":true}', type: 'application/json', delay: 300 };
  return { ...page, html: page.html.replace('<html lang="en">', '<html lang="de">'), routes: { ...page.routes, ...Object.fromEntries(Object.keys(DOCS).map((d) => [`${new URL(URL_FORM).pathname.replace(/apply$/, '')}upload/${d}`, upload])) } };
}

/** What a person does: { name: text or choice (a list of choices for the nationalities) }; drawn lists with the mouse, files through the file window. */
export async function fill(page, values) {
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const pick = async (choice) => (await page.waitForSelector(`xpath///div[@id="select2-drop"]//li[contains(@class,"select2-result")][normalize-space()="${choice}"]`, { visible: true })).click();
  for (const [name, value] of Object.entries(values)) {
    const at = `#form-widgets-${name}`, drawnBox = `#s2id_form-widgets-${name}`;
    if (name.startsWith('I')) {
      const cv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
      fs.writeFileSync(cv, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      const [dialog] = await Promise.all([page.waitForFileChooser(), page.click(`#fine-document-${name}-uploader .qq-upload-button-selector`)]);
      await dialog.accept([cv]);
      await page.waitForSelector(`#fine-document-preview [data-key="${name}"]`);
    } else if (Array.isArray(value)) {
      for (let close; (close = await page.$(`${drawnBox} .select2-search-choice-close`));) await close.click();
      for (const choice of value) { await page.click(`${drawnBox} .select2-search-field input`); await page.keyboard.type(choice.slice(0, 12)); await pick(choice); }
    } else if (await page.$(drawnBox)) { await page.click(`${drawnBox} .select2-choice`); await pick(value); }
    else if (await page.$eval(at, (e) => e.localName === 'select')) {
      const steps = await page.$eval(at, (e, v) => [...e.options].findIndex((o) => o.text === v) - e.selectedIndex, value);
      await page.focus(at);
      for (let i = 0; i < Math.abs(steps); i++) await page.keyboard.press(steps > 0 ? 'ArrowDown' : 'ArrowUp');
    } else { await page.click(at); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value); await page.keyboard.press('Tab'); }
    await pause(60);
  }
}
