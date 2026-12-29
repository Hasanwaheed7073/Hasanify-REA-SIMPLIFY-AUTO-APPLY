/**
 * eRecruiter (Austria): /Register/<job number> on the employer's own domain, as seen in December 2026 at two employers.
 * One server-rendered page (Bootstrap, jQuery validation), no steps:
 *   • on top a drop area with a file box of its own: a CV put there is read by the site and the page starts anew
 *   • the country is preset to the employer's
 *   • the telephone box swallows typed characters that are not digits or -+()/
 *   • the date of birth is a <duet-date-picker>: a text box plus a hidden field that carries the name
 *   • sending the form also opens an account: two password boxes (some employers leave them out)
 *   • questions of the employer are called Questionnaire.Items[n]
 * The title of the page is only "Registrierung"; the job stands in the heading "Bewerbung für …".
 * Answers: what the form would send, plus cvReader = a file given to the drop area.
 *   • the button that sends the application is called "Speichern" ("Save" in English)
 * Simulated: the calendar of the date box never opens, the CV reader only takes the file. From memory: the page after sending.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const JOB = 'Datenanalyst:in (m/w/d) Netzplanung', URL_FORM = 'https://jobs.nordalpin.at/Register/274476';
const COUNTRIES = [['Afghanistan', 'Afghanistan'], ['American Samoa', 'Amerikanisch Samoa'], ['Austria', 'Österreich'], ['Germany', 'Deutschland'], ['Switzerland', 'Schweiz'], ['United Arab Emirates', 'Vereinigte Arabische Emirate'], ['United Kingdom', 'Vereinigtes Königreich'], ['United States', 'Vereinigte Staaten von Amerika'], ['Uruguay', 'Uruguay']];
const options = (list, chosen = '') => `<option value="">-</option>${list.map(([v, t]) => `<option value="${v}"${v === chosen ? ' selected="selected"' : ''}>${t}</option>`).join('')}`;
const cell = (cols, id, label, inner, need) => `<div class="form-group col-md-${cols}"><label class="control-label${need ? ' required' : ''}" for="${id}">${label}</label>${inner}</div>`;
const text = (cols, id, label, auto, { need, type = 'text' } = {}) => cell(cols, id, label, `<input autocapitalize="on"${auto ? ` autocomplete="${auto}"` : ''} autocorrect="off" class="form-control" data-val="${!!need}"${need ? ` data-val-required="Bitte füllen Sie dieses Feld aus." required="required"` : ''} id="${id}" name="${id}" spellcheck="false" type="${type}" value="">`, need);
const list = (cols, id, label, items, { need, chosen } = {}) => cell(cols, id, label, `<select class="form-control" id="${id}" name="${id}">${options(items, chosen)}</select>`, need);

const behaviour = () => {
  const $ = window.jQuery, form = document.getElementById('registerForm'), reader = document.getElementById('uploadFile'), phone = document.getElementById('Phone');
  phone.addEventListener('keypress', (event) => { if (!/^[-/+()/0-9]*$/.test(String.fromCharCode(event.charCode || event.which))) event.preventDefault(); });
  document.querySelector('.browse-files').addEventListener('click', () => reader.click());
  reader.addEventListener('change', () => { window.__reader = [...reader.files].map((f) => f.name).join('|'); });
  $('#Referrer').on('change', function () { $('.referrer-additional-info').toggleClass('hidden', this.selectedOptions[0].dataset.additionalinfo !== 'true'); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    window.__submitted = (window.__submitted || 0) + 1;
    setTimeout(() => { document.querySelector('.page-register').innerHTML = '<h1 class="title">Vielen Dank für Ihre Bewerbung!</h1><p>Sie erhalten in Kürze eine Bestätigung per E-Mail.</p>'; }, 400);
  });
  window.__answers = () => {
    const out = { cvReader: window.__reader ?? '', AcceptConsentPolicy: '' };
    for (const [k, v] of new FormData(form)) if (!/^(?:__|Has|Consent|JustRegistered)/.test(k)) out[k] = k in out && out[k] ? `${out[k]}|${v.name ?? v}` : v.name ?? v;
    return out;
  };
};

const page = ({ password = true } = {}) => () => {
  const built = libPage({
    title: 'Registrierung', scripts: ['jquery/dist/jquery.js'],
    head: '<style>.row{display:flex;flex-wrap:wrap}.form-group{margin:0 12px 14px 0}.col-md-3{width:240px}.col-md-4{width:320px}.col-md-6{width:470px}.col-md-12{width:950px}.control-label{display:block}.form-control{width:100%;height:32px;box-sizing:border-box}.dropzone{border:2px dashed #999;padding:14px;text-align:center}.hidden,.fallback,.duet-date__dialog{display:none}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}</style>',
    body: `<header><nav class="navbar"><a href="https://www.nordalpin.at"><img src="data:," alt="Nordalpin Energie"></a><ul><li><a href="/Jobs">Offene Stellen</a></li><li><a href="/Login/274476" rel="nofollow">Anmelden / Registrieren</a></li></ul></nav></header>
    <main><div class="container" id="content"><div class="page-register"><h1 class="title">Bewerbung für ${JOB}</h1><p class="description">Bitte füllen Sie das folgende Formular aus. Wenn Sie bereits ein Profil besitzen, <a href="/Login/274476">melden Sie sich an</a>.</p>
    <form action="/Register/Cv?job=274476" method="POST" enctype="multipart/form-data" class="dropzone d-none d-md-block" tabindex="0"><div>Ziehen Sie Ihren Lebenslauf hierher oder <a class="browse-files" tabindex="0">laden Sie ihn hoch</a>, um ein neues Profil zu erstellen.</div><div class="fallback"><div class="form-group"><input type="file" id="uploadFile" name="file" class="form-control"></div><div><button type="submit" class="btn btn-secondary">Lebenslauf hochladen</button></div></div></form>
    <form action="/Register/274476" autocomplete="on" enctype="multipart/form-data" id="registerForm" method="post" novalidate="novalidate"><input name="__RequestVerificationToken" type="hidden" value="t0ken"><h2 class="title">Persönliche Daten</h2><fieldset class="personal-information partial"><legend class="sr-only">Persönliche Daten</legend>
      <div class="row">${list(3, 'Gender', 'Anrede', [['Male', 'Herr'], ['Female', 'Frau']])}${list(3, 'GenderIdentity', 'Geschlecht', [['Unknown', 'keine Angabe'], ['Male', 'männlich'], ['Female', 'weiblich'], ['Diverse', 'divers'], ['Inter', 'inter'], ['Open', 'offen']], { need: true })}${list(3, 'TitleBeforeName', 'Titel (vorgestellt)', [['DI', 'DI'], ['Dr.', 'Dr.'], ['Mag.', 'Mag.']])}${list(3, 'TitleAfterName', 'Titel (nachgestellt)', [['BA', 'BA'], ['BSc', 'BSc'], ['MSc', 'MSc'], ['PhD', 'PhD']])}</div>
      <div class="row">${text(6, 'FirstName', 'Vorname(n)', 'given-name', { need: true })}${text(6, 'LastName', 'Nachname(n)', 'family-name', { need: true })}</div>
      <div class="row">${text(6, 'Email', 'E-Mail-Adresse', 'email', { need: true, type: 'email' })}${text(6, 'Phone', 'Telefonnummer', 'tel', { need: true, type: 'tel' })}
        ${cell(4, 'BirthDate', 'Geburtsdatum', '<div class="input-info-group"><duet-date-picker name="BirthDate" min="1936-12-29" max="2016-12-29" required="" identifier="BirthDate" value="" class="hydrated"><div class="duet-date"><div class="duet-date__input-wrapper"><input class="duet-date__input" placeholder="dd.MM.yyyy" id="BirthDate" required="" aria-autocomplete="none" autocomplete="off"><input type="hidden" name="BirthDate" value=""><button class="duet-date__toggle" type="button"><span class="duet-date__vhidden">Datum wählen</span></button></div><div class="duet-date__dialog" role="dialog" aria-modal="true" aria-hidden="true"></div></div></duet-date-picker></div>', true)}</div>
      <div class="row">${text(6, 'Street', 'Straße, Hausnummer', 'street-address')}${text(3, 'ZipCode', 'PLZ', 'postal-code')}${text(3, 'City', 'Ort', 'address-level2')}</div><div class="row">${list(6, 'Country', 'Land', COUNTRIES, { chosen: 'Austria' })}${list(6, 'Citizenship', 'Nationalität', COUNTRIES)}</div></fieldset>
      <h2 class="title">Dokumente</h2><fieldset class="documents"><legend class="sr-only">Dokumente</legend><div class="row form-group"><div class="col-md-12"><label class="control-label required" for="Cv">Lebenslauf plus ausführliches Motivationsschreiben</label><input class="form-control" data-val="true" data-val-required="Bitte laden Sie einen Lebenslauf hoch. Erlaubt sind PDF, DOC und DOCX bis 10 MB." id="Cv" name="Cv" required="required" type="file" value=""></div></div><div id="documentsRows"></div><button type="button" id="btnAddDocument" class="btn btn-secondary"><span class="fas fa-plus" aria-hidden="true"></span> Weitere Dokumente hinzufügen</button></fieldset>
      ${password ? `<h2 class="title">Passwort</h2><p class="description">Bitte wählen Sie ein sicheres Passwort.</p><fieldset class="password"><legend class="sr-only">Passwort</legend><div class="row">${text(6, 'Password', 'Passwort', 'new-password', { need: true, type: 'password' })}${text(6, 'RepeatPassword', 'Passwort wiederholen', 'new-password', { need: true, type: 'password' })}</div></fieldset>` : ''}
      <div class="referrer row"><div class="form-group col-md-6"><label class="control-label" for="Referrer">Wie haben Sie von uns erfahren?*</label><select class="form-control" id="Referrer" name="Referrer"><option value="">Keine Angabe</option>${['Homepage', 'Jobmesse', 'karriere.at', 'LinkedIn', 'Sonstiges', 'Xing'].map((t) => `<option data-additionalinfo="${t === 'Sonstiges'}" value="${t}">${t}</option>`).join('')}</select></div><div class="form-group col-md-6 referrer-additional-info hidden"><label class="control-label" for="ReferrerAdditionalInfo">Details</label><input class="form-control" id="ReferrerAdditionalInfo" name="ReferrerAdditionalInfo" type="text" value=""></div></div>
      <div data-questionnaire-id="2"><fieldset><legend class="sr-only">Ist der Führerschein Klasse B vorhanden?</legend><div class="question question-customfield-checkbox" qid="3"><div class="form-group"><p class="title">Zusätzliche Angaben</p><label class="control-label required" for="Questionnaire_Items_0__IsSelected">Ist der Führerschein Klasse B vorhanden?</label><select class="form-control" fieldname="cfFuehrerscheinB" id="Questionnaire_Items_0__IsSelected" name="Questionnaire.Items[0].IsSelected"><option selected="selected" value="">-</option><option value="true">Ja</option><option value="false">Nein</option></select></div></div></fieldset></div>
      <div id="policies" class="policies"><div class="checkbox"><label for="AcceptInformationPolicy"><input type="checkbox" id="AcceptInformationPolicy" name="AcceptInformationPolicy" class="policy-checkbox" value="true" checked style="display: none"><strong><u>Hier</u></strong> finden Sie unsere <strong>Datenverarbeitungsinformation.</strong></label></div><div class="checkbox"><label for="AcceptConsentPolicy"><input type="hidden" id="ConsentPolicyId" name="ConsentPolicyId" value="526"><input type="checkbox" id="AcceptConsentPolicy" name="AcceptConsentPolicy" class="policy-checkbox" value="true"> So bleiben Sie in Kontakt mit uns: Ich habe die <strong>Einwilligungserklärung zur Datenspeicherung</strong> gelesen und akzeptiere diese.</label></div></div>
      <p class="description">* diese Felder sind Pflichtfelder.</p><button type="submit" class="btn btn-primary" id="save">Speichern</button></form></div></div></main>
    <footer>© 2026 Nordalpin Energie GmbH</footer><div class="alert cookie-consent">Cookies der eRecruiter-Software: <a href="https://support.erecruiter.net/portal/de/kb/articles/cookies-am-bewerberportal">hier</a> <button type="button" data-cookie="eRecruiterCookieConsent" data-consent="true">Akzeptieren</button> <button type="button" data-cookie="eRecruiterCookieConsent" data-consent="false">Ablehnen</button></div>`,
    js: `(${behaviour})()`,
  });
  const origin = 'https://jobs.nordalpin.at'; // how the system shows itself on an employer's own domain
  const own = ['/bundles/register', '/bundles/policies', '/Scripts/libs/duet/duet.js'];
  return { ...built, html: built.html.replace('<html lang="en">', '<html lang="de">').replace('</head>', `${own.map((p) => `<script src="${p}?v=1"></script>`).join('')}</head>`), routes: { ...built.routes, ...Object.fromEntries(own.map((p) => [origin + p, { body: '', type: 'text/javascript' }])) } };
};

const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
/** { id: value }: boxes by typing, native lists with the arrow keys, files through the file window. */
async function fill(tabPage, values) {
  for (const [id, value] of Object.entries(values)) {
    const el = await tabPage.$(`[id="${id}"]`), kind = await el.evaluate((e) => (e.type === 'file' ? 'file' : e.localName));
    if (kind === 'file') {
      const cv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
      fs.writeFileSync(cv, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      const [dialog] = await Promise.all([tabPage.waitForFileChooser(), el.click()]);
      await dialog.accept([cv]);
    } else if (kind === 'select') {
      const steps = await el.evaluate((e, v) => [...e.options].findIndex((o) => o.text === v) - e.selectedIndex, value);
      await el.focus();
      for (let i = 0; i < Math.abs(steps); i++) await tabPage.keyboard.press(steps > 0 ? 'ArrowDown' : 'ArrowUp');
      await tabPage.keyboard.press('Tab');
      const now = await el.evaluate((e) => e.selectedOptions[0].text);
      if (now !== value) throw new Error(`list ${id} shows ${now}, not ${value}`);
    } else { await el.click(); await tabPage.keyboard.down('Control'); await tabPage.keyboard.press('a'); await tabPage.keyboard.up('Control'); await tabPage.keyboard.press('Backspace'); if (value) await tabPage.keyboard.type(value); await tabPage.keyboard.press('Tab'); }
  }
}
const mine = { FirstName: 'Jordan', LastName: 'Testwell', Email: 'jordan.testwell@example.com', Phone: '+15125550143', Street: '1200 Barton Springs Rd, Apt 4B', ZipCode: '78704', City: 'Austin', Country: 'Vereinigte Staaten von Amerika', Citizenship: 'Vereinigte Staaten von Amerika', Cv: '', Referrer: 'LinkedIn' };

export default [{
  name: 'eRecruiter — German form on the employer\'s own domain',
  url: URL_FORM, page: page(),
  async steps(tab, { problems }) {
    const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.title !== JOB || !/^Nordalpin/.test(info.company) || !/erecruiter/i.test(info.ats)) problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
  },
  expect: { ...mine, Phone: callable, Street: /^1200 Barton Springs Rd/, Country: 'United States', Citizenship: 'United States', Cv: 'Jordan_Testwell_Resume.pdf', GenderIdentity: (v) => !v || v === 'Female' },
  blank: ['Gender', 'TitleBeforeName', 'TitleAfterName', 'BirthDate', 'Password', 'RepeatPassword', 'cvReader', 'ReferrerAdditionalInfo', 'AcceptConsentPolicy', 'Questionnaire.Items[0].IsSelected'],
  human: (p) => fill(p, mine),
}, {
  name: 'eRecruiter — what the applicant changes afterwards stays that way',
  url: URL_FORM, page: page({ password: false }),
  async steps(tab, { check }) {
    await fill(tab.page, { FirstName: 'Jo', City: '', Phone: '+436601234567', Country: 'Österreich', Referrer: 'Xing', TitleAfterName: 'MSc' });
    await tab.page.click('#AcceptConsentPolicy');
    const now = { FirstName: 'Jo', LastName: 'Testwell', City: '', Phone: '+436601234567', Country: 'Austria', Citizenship: 'United States', Referrer: 'Xing', TitleAfterName: 'MSc', AcceptConsentPolicy: 'true', cvReader: '' };
    await tab.settle({ quiet: 2500 });
    await check({ expect: now }, 'changed by the applicant');
    await tab.fill();
    await tab.settle({ quiet: 1500 });
    await check({ expect: now }, 'filled again');
  },
  human: (p) => fill(p, mine),
}, {
  name: 'eRecruiter — an application sent with "Speichern" is in the tracker',
  url: URL_FORM, page: page({ password: false }), submits: true,
  async steps(tab, { problems }) {
    await fill(tab.page, { Phone: '+15125550143', BirthDate: '01.02.1990' });
    await tab.page.click('#save');
    await tab.page.waitForFunction(() => /Vielen Dank/.test(document.querySelector('h1').textContent));
    await new Promise((r) => setTimeout(r, 3000));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].status !== 'applied') problems.push(`tracker: expected this application as applied, got ${JSON.stringify(apps.map((a) => [a.status, a.title, a.company]))}`);
  },
  expect: { FirstName: 'Jordan', Cv: 'Jordan_Testwell_Resume.pdf' },
  async human(p) { await fill(p, mine); await p.click('#save'); await p.waitForFunction(() => /Vielen Dank/.test(document.querySelector('h1').textContent)); },
}];
