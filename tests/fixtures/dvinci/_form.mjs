/**
 * d.vinci: <company>.dvinci-hr.com/de/jobs/<id>/form, as seen in December 2026 at two employers (version 2026.25).
 * One server-rendered page, jQuery and Bootstrap 3:
 *   • every list is a native <select> dressed by select2; the site listens to jQuery's change event
 *   • after an "input" event on a <select> the next opening of its list is closed again once (the site's guard
 *     against the browser's own autofill)
 *   • there is one address block per country group: choosing the country shows one and disables the others. In the
 *     German block "Adresszusatz" is named address1 and "Straße" address2, in the American one it is the other way round
 *   • one upload box takes all documents. The file is sent at once, the box is emptied again and the file name
 *     appears above it
 *   • the privacy consent is a pair Ja/Nein under a long text
 * The form's own answers: what <form> would send, with the names of the uploaded files.
 * Simulated: that the upload succeeds (the site's own request is replaced by a timer).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const star = '<span class="required-mark" aria-hidden="true">*</span>';
const row = (id, label, inner, need) => `<div class="form-group"><label for="${id}" class="control-label col-md-3">${label}:${need ? star : ''}</label><div class="col-md-6">${inner}</div><div class="col-md-3" id="${id}-error"></div></div>`;
const text = (name, label, { need, id = name, auto = '', help = '' } = {}) => row(id, label, `<input type="text" class="form-control" name="${name}" id="${id}" value=""${need ? ' required="required"' : ''}${auto ? ` autocomplete="${auto}"` : ''}>${help ? `<span id="${id}-help" class="help-block">${help}</span>` : ''}`, need);
const list = (name, label, options, { need, id = name, auto = '' } = {}) => row(id, label, `<select name="${name}" id="${id}" class="many-to-many form-control"${need ? ' required="required"' : ''}${auto ? ` autocomplete="${auto}"` : ''} data-label="${label}"><option value="">Bitte wählen</option>${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`, need);
const upload = (id, prop, label, { need, many, help }) => `<div class="form-group dvinci-upload" data-property="${prop}" data-max-uploads="${many ? 20 : 1}"><label for="${id}" class="control-label col-md-3">${label}:${need ? star : ''}</label><div class="col-md-6"><ul class="list-unstyled uploaded-files" style="display:none"></ul>
  <div class="upload-input-div" style="display:flex"><input type="file" id="${id}" name="${id}" class="clickable form-control" data-action="/applicationForm/${id}"${need ? ' required=""' : ''}${many ? ' multiple=""' : ''} aria-describedby="${id}-error"><label for="${id}" class="text-muted dropzone-info"><i class="fas fa-upload" aria-hidden="true"></i>&nbsp;Klicken oder ${many ? 'Dateien' : 'Datei'} hier ablegen</label></div>
  <div class="progress-bar-div" style="display:none"><div class="progress"><div class="progress-bar"></div></div></div><div><span class="help-block">${help}</span></div></div><div class="col-md-3 error-messages" id="${id}-error"></div></div>`;
const consent = (name, label, words, sentence, need) => `<div class="form-group"><label id="${name}Label" class="control-label col-md-3">${label}:${need ? star : ''}</label><div class="col-md-6" role="radiogroup" aria-labelledby="${name}Label" aria-describedby="${name}-text ${name}-commitment" aria-required="${!!need}" aria-invalid=""><div class="help-block"><small class="well well-sm"><div id="${name}-text"><p>${words}</p></div></small></div>
  <div id="${name}-commitment"><p><strong>${sentence}</strong></p></div>${[['1', 'true', 'Ja'], ['0', 'false', 'Nein']].map(([n, v, t]) => `<label class="radio-inline control-label"><input type="radio" name="${name}" id="${name}${n}" value="${v}"> ${t} </label>`).join('')}</div><div class="col-md-3"></div></div>`;
const plain = (name, block, auto) => `<div class="form-group"><div class="col-md-6 col-md-offset-3"><input type="text" class="form-control" name="${name}" id="${block}_${name}" value="" autocomplete="${auto}"></div></div>`;
const zip = (block) => `<div class="form-group"><div><label for="${block}_zipCode" class="control-label col-md-3">PLZ:</label><div class="col-md-2"><input type="text" class="form-control" name="zipCode" autocomplete="postal-code" id="${block}_zipCode" value="" required="" maxlength="10"></div></div>`;
const city = (block, auto = 'address-level2') => `<div><label for="${block}_city" class="control-label col-md-1">Ort:</label><div class="col-md-3"><input type="text" class="form-control" name="city" autocomplete="${auto}" id="${block}_city" value="" required=""></div></div>`;
const COUNTRIES = [['AT', 'Österreich'], ['CH', 'Schweiz'], ['DE', 'Deutschland'], ['FR', 'Frankreich'], ['GB', 'Vereinigtes Königreich'], ['IN', 'Indien'], ['UM', 'Amerikanische Überseeinseln'], ['US', 'Vereinigte Staaten'], ['VI', 'Amerikanische Jungferninseln']];
const STATES = [['AL', 'Alabama'], ['AS', 'American Samoa'], ['CA', 'California'], ['FL', 'Florida'], ['NY', 'New York'], ['OK', 'Oklahoma'], ['TX', 'Texas'], ['WA', 'Washington']];

/** What the site's scripts do (window.personAddressCountry, window.attachmentUpload, the select2 set-up). */
const behaviour = () => {
  const $ = window.jQuery, map = { DE: 'ADDRESS_1', AT: 'ADDRESS_1', CH: 'ADDRESS_1', FR: 'ADDRESS_2', IN: 'ADDRESS_3', US: 'USA' };
  $('select').on('blur input', function () { $(this).on('select2:open', function () { $(this).select2('close'); $(this).off('select2:open'); }); });
  $('select.form-control').select2({ theme: 'bootstrap', language: { noResults: () => 'Keine Übereinstimmungen gefunden' } });
  const showAddress = () => {
    const iso = document.getElementById('countryIsoA2').value, format = iso ? map[iso] || 'DEFAULT' : 'NONE';
    document.getElementById('countrySelectionHint').style.display = iso ? 'none' : 'block';
    for (const div of document.querySelectorAll('div.address-format')) {
      const on = div.classList.contains(format);
      div.querySelectorAll('input, select').forEach((el) => { el.style.display = on ? 'block' : 'none'; if (on) el.removeAttribute('disabled'); else el.setAttribute('disabled', 'true'); });
      div.style.display = on ? 'block' : 'none';
    }
  };
  showAddress();
  $('#countryIsoA2').on('change', showAddress);
  for (const box of document.querySelectorAll('.dvinci-upload')) {
    const input = box.querySelector('input[type=file]'), bar = box.querySelector('.progress-bar-div'), done = box.querySelector('.uploaded-files'), area = box.querySelector('.upload-input-div');
    const fits = () => { area.style.display = done.children.length < Number(box.dataset.maxUploads) ? 'flex' : 'none'; done.style.display = done.children.length ? 'block' : 'none'; };
    input.addEventListener('change', (e) => {
      e.preventDefault();
      const files = [...input.files];
      if (!files.length) return;
      bar.style.display = 'block'; area.style.display = 'none';
      setTimeout(() => {
        for (const f of files) {
          const li = document.createElement('li'), id = 700 + document.querySelectorAll('.uploaded-files li').length;
          li.innerHTML = `<input type="hidden" name="${box.dataset.property}" value="${id}"><a href="/applicationForm/attachment/${id}" target="_blank" class="margin-right-sm"></a><small class="text-muted">(1 KB)</small><button class="btn btn-link btn-sm"><i class="fas fa-times"></i><span>Entfernen</span></button>`;
          li.querySelector('a').innerText = f.name;
          li.querySelector('button').onclick = (x) => { x.preventDefault(); li.remove(); fits(); };
          done.append(li);
        }
        bar.style.display = 'none'; fits(); input.value = '';
      }, 300);
    });
  }
  window.__answers = () => {
    const out = {};
    for (const [k, v] of new FormData(document.getElementById('application-form'))) if (typeof v === 'string' && !/Ids?$/.test(k)) out[k] = v;
    out.sourceId = document.getElementById('sourceId').value;
    for (const box of document.querySelectorAll('.dvinci-upload')) out[box.dataset.property] = [...box.querySelectorAll('.uploaded-files a')].map((a) => a.innerText).join('|');
    for (const k of ['privacyPolicyAccepted', 'extendedUseAccepted']) out[k] ??= '';
    return out;
  };
  document.getElementById('application-form').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
};

export const SOURCES = [['18', 'Ebay Kleinanzeigen Jobs'], ['5', 'Event / Messe'], ['4', 'Familie / Freunde / Bekannte'], ['1', 'Homepage'], ['8', 'Indeed'], ['14', 'LinkedIn'], ['11', 'Sonstige Jobbörsen'], ['15', 'StepStone'], ['12', 'Xing']];
/** dvinci({ job, company }) → fixture page. `extra` = more rows after the start date. */
export function dvinci({ job = 'Datenanalyst (m/w/d) im Controlling', company = 'Nordwerk Maschinenbau AG', extra = '' } = {}) {
  return () => {
    const page = libPage({
      title: `Bewerbungsformular für ${job}`, css: ['select2/dist/css/select2.css'], scripts: ['jquery/dist/jquery.js', 'select2/dist/js/select2.js'],
      head: `<meta name="tenantId" content="nordwerk"><meta name="dvinciVersion" content="v2026.25.1"><meta name="baseUrl" content="https://nordwerk-karriere.dvinci-hr.com"><style>.form-group{overflow:hidden;margin:0 0 14px}.col-md-3{float:left;width:220px;min-height:1px}.col-md-1{float:left;width:60px}.col-md-2{float:left;width:110px}.col-md-6{float:left;width:460px}.col-md-offset-3{margin-left:220px}input.form-control,select.form-control{width:100%;height:32px;box-sizing:border-box}.select2-container{min-width:180px}.select2-container--bootstrap .select2-selection{display:block;border:1px solid #555;height:32px;line-height:32px;padding:0 10px}.well{display:block;max-height:90px;overflow:auto;background:#eee}.dropzone-info{padding:8px}</style>`,
      body: `<div class="navbar navbar-default navbar-fixed-top"><div class="container"><a href="https://www.nordwerk.example/karriere" class="navbar-brand" target="_blank"><img alt="Logo" id="portalLogo" src="data:,"></a><div id="portalName" class="navbar-text"><h4>Karriereportal</h4></div></div></div>
      <main class="container application-form" id="main" role="main"><div id="form-content"><div id="pageTitle" class="page-header"><h1>${job}</h1></div><div id="introApplicationForm"><p>Bitte beachten Sie, dass die mit * markierten Felder Pflichtfelder sind.</p></div>
      <form action="/de/applicationForm/save" method="post" id="application-form" novalidate="novalidate" class="form-horizontal" enctype="multipart/form-data"><input type="hidden" name="jobPublicationId" value="20417">
      ${list('salutation', 'Anrede', [['MALE', 'Herr'], ['FEMALE', 'Frau'], ['DIVERSE', 'Divers']], { need: true, auto: 'honorific-prefix' })}${text('title', 'Titel', { auto: 'honorific-prefix' })}${text('firstName', 'Vorname', { need: true, auto: 'given-name' })}${text('lastName', 'Nachname', { need: true, auto: 'family-name' })}
      ${list('countryIsoA2', 'Land', COUNTRIES, { auto: 'country-name' })}<div id="countrySelectionHint"><span class="help-block">Zur Angabe einer Adresse bitte vorher ein Land auswählen.</span></div>
      <div class="address-format ADDRESS_1"><fieldset>${text('address1', 'Adresszusatz', { id: 'ADDRESS_1_address1', auto: 'address-line2' })}${text('address2', 'Straße', { id: 'ADDRESS_1_address2', auto: 'address-line1' })}${zip('ADDRESS_1')}${city('ADDRESS_1')}</div></fieldset></div>
      <div class="address-format ADDRESS_2"><fieldset>${text('address1', 'Adresse', { id: 'ADDRESS_2_address1', auto: 'address-line1' })}${plain('address2', 'ADDRESS_2', 'address-line2')}${zip('ADDRESS_2')}${city('ADDRESS_2')}</div></fieldset></div>
      <div class="address-format USA"><fieldset>${text('address1', 'Adresse', { id: 'USA_address1', auto: 'address-line1' })}${plain('address2', 'USA', 'address-line2')}${text('city', 'Ort', { id: 'USA_city', auto: 'address-level2' })}${list('usState', 'Bundesstaat', STATES, { id: 'USA_usState', auto: 'administrative-area' })}${zip('USA')}</div></fieldset></div>
      <div class="address-format DEFAULT"><fieldset>${text('address1', 'Adresse', { id: 'DEFAULT_address1', auto: 'address-line1' })}${plain('address2', 'DEFAULT', 'address-line2')}${plain('address3', 'DEFAULT', 'address-line3')}${plain('address4', 'DEFAULT', 'address-level2')}${plain('address5', 'DEFAULT', 'administrative-area')}</fieldset></div>
      ${text('email', 'E-Mail-Adresse', { need: true, auto: 'email' })}${text('telephone', 'Telefon', { need: true, auto: 'tel' })}${text('profileLink', 'Profil-Link', { help: 'Weitere Informationen über mich, z. B. bei XING oder LinkedIn.' })}${text('earliestStartingDate', 'Frühestmöglicher Beginn', { need: true })}${extra}
      <div class="form-group"><label for="comment" class="control-label col-md-3">Kommentar:</label><div class="col-md-6"><textarea class="form-control" name="comment" id="comment"></textarea></div></div>
      ${upload('attachmentFile', 'attachmentIds', 'Vollständige Bewerbungsunterlagen', { need: true, many: true, help: 'Dokumente zur Bewerbung hinzufügen. <br>Unterstützte Formate: Word, PDF, PPT, jpg, gif, png.' })}${upload('photoFile', 'photoId', 'Bewerbungsfoto', { help: 'Es sind folgende Formate möglich: png, gif, jpeg, tiff, bmp.' })}
      ${list('sourceId', 'Ich habe von dem Unternehmen durch den folgenden Kanal erfahren', SOURCES, { need: true })}
      ${consent('privacyPolicyAccepted', 'Datenschutzerklärung', 'Wir nehmen den Schutz Ihrer personenbezogenen Daten ernst.', 'Ich habe die Datenschutzerklärung gelesen und stimme ihr zu.', true)}${consent('extendedUseAccepted', 'Einwilligungserklärung erweiterte Verwendung', 'Sind Sie damit einverstanden, dass wir Ihre Bewerbung auch für andere Stellen berücksichtigen?', '', false)}
      <hr><div class="form-group"><div class="col-md-offset-3 col-md-6 buttons"><a href="/de/jobs/20417/intro" class="btn btn-default">Zurück</a> <button type="submit" class="btn btn-primary">Absenden</button></div></div></form></div></main>
      <footer id="footer"><p id="portalPoweredBy" class="pull-right small text-muted">powered by <a href="https://www.dvinci.de" target="_blank">d.vinci</a></p></footer>`.replace(/>:</g, '><'),
      js: `(${behaviour})()`,
    });
    return { ...page, html: page.html.replace('<html lang="en">', '<html lang="de" id="ng-app">') };
  };
}

export const URL_FORM = 'https://nordwerk-karriere.dvinci-hr.com/de/jobs/20417/form';
/** What a person does: { id: text } typed, lists by mouse, `file` through the file window. */
export async function fill(page, values) {
  for (const [id, value] of Object.entries(values)) {
    const kind = await page.$eval(`[id="${id}"]`, (el) => (el.type === 'file' ? 'file' : el.localName));
    if (kind === 'file') {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
      fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      const [dialog] = await Promise.all([page.waitForFileChooser(), page.click(`label.dropzone-info[for="${id}"]`)]);
      await dialog.accept([file]);
      await page.waitForFunction((n) => [...document.querySelectorAll('.uploaded-files a')].some((a) => a.innerText === n), {}, RESUME.fileName);
    } else if (kind === 'select') {
      const box = `select[id="${id}"] + .select2-container .select2-selection`, opened = '.select2-container--open .select2-results__option';
      await page.click(box);
      if (!(await page.waitForSelector(opened, { timeout: 500 }).catch(() => null))) { await page.click(box); await page.waitForSelector(opened); } // the site closes it once after the browser's own autofill
      await (await page.waitForSelector(`xpath///li[contains(@class,"select2-results__option")][normalize-space()="${value}"]`)).click();
    } else { await page.click(`[id="${id}"]`); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value); await page.keyboard.press('Tab'); }
  }
}
export const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
