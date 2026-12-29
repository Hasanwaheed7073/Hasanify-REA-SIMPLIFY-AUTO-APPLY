/**
 * HR4YOU: the first step after "Jetzt bewerben", https://<company>.hr4you.org/application/applicantRegisterCvAnalyzerGenerator/
 * upload/<job>?page_lang=de, as seen in December 2026 on the vendor's own career site (the only employer that could be visited).
 *   • nothing but one box for the CV; the file box itself is invisible, a click on the drop area opens the file window
 *   • the page announces that the CV is read by software and that the answers can be checked on the next page
 *   • "Absenden" sends the file on, "Überspringen" goes on without one. Both lead to the form itself, which could not be looked at
 *   • the title of the page is the name of the company in single quotes (seen once: the vendor's own name)
 * window.__answers: the file that lies in the list, and how often a file was sent to the server.
 * Simulated: the server's answer to the upload, the entry in the list with its delete button, when "Absenden" appears.
 * From memory: the page after it (FORM). It only stands for "now the questions follow".
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const JOB = 'Datenanalyst (m/w/d) Disposition', COMPANY = 'Nordhafen Logistik';
const URL_STEP = 'https://nordhafen.hr4you.org/application/applicantRegisterCvAnalyzerGenerator/upload/796?page_lang=de';
const ID = '2uzjUFrJkRQsvgy7a1HPDnfnlr1rMBEZ';

const behaviour = () => {
  const $ = window.jQuery, box = document.querySelector('.uploadButton'), list = $('.fileUploader .list-group');
  let sent = 0;
  $('.dropZone').on('click', () => box.click());
  box.addEventListener('change', async () => {
    const file = box.files[0];
    if (!file) return;
    sent++;
    const body = new FormData();
    body.append('uploads[]', file, file.name);
    await fetch('/upload/curriculumVitae', { method: 'POST', body });
    box.value = '';
    list.html('<li class="list-group-item"><span class="name"></span> <a href="#" class="delete" role="button" aria-label="Datei löschen">Löschen</a></li>').find('.name').text(file.name);
    $('#submit-button').show().prop('disabled', false);
  });
  list.on('click', '.delete', (e) => { e.preventDefault(); list.empty(); $('#submit-button').hide(); });
  document.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (e.submitter?.name === 'submit') location.href = '/application/applicantRegister/796?page_lang=de'; });
  window.__answers = () => ({ cv: list.find('.name').text(), sent: String(sent) });
};

const page = () => {
  const built = libPage({
    title: `'${COMPANY}'`, scripts: ['jquery/dist/jquery.js'],
    head: '<style>.container{width:1100px;margin:0 auto}.dropZone{border:3px dashed #ddd;padding:50px;text-align:center;cursor:pointer}.btn-inputfile,.style-hide-input-send{display:none}.btn{display:inline-block;padding:6px 10px;background:#c00;color:#fff}</style>',
    body: `<nav class="navbar navbar-expand-lg navbar-light bg-white"><div class="navbar-nav ms-auto"> <a class="nav-link" href="/legal-notice" target="_blank">Impressum</a> <a class="nav-link" href="/data-protection" target="_blank">Datenschutz</a> </div></nav>
    <form action="/application/applicantRegisterCvAnalyzerGenerator/upload/796?page_lang=de" method="post"><div id="applicationFormContainer" class="container" data-application-form-set="1"> <div> <h4 class="jobTitle">${JOB}</h4> <h5 class="instruction"> Bitte laden Sie Ihren Lebenslauf hoch. </h5> <p class="instructionParagraph"> Laden Sie hier Ihren Lebenslauf hoch, der anschließend von unserer Software eingelesen und verarbeitet wird. Die erkannten Informationen werden in das Bewerbungsformular eingetragen. </p> </div>
    <div id="applicationForm"> <div class="panel-application-form"> <div class="applicationFormRows"> <div class="fileUploader fileUploaderDefaultType" data-uri="/application/applicantRegisterCvAnalyzerGenerator/upload/796?page_lang=de" data-title-field="" data-drop-zone-id="${ID}"> <input class="fileuploaderId" name="fileuploaderId[curriculumVitae]" type="hidden" value="${ID}" aria-label="Lebenslauf"> <div class="drag-drop-area-container"> <div class="dropZone" id="${ID}"> <div class="file-uploader-text-container"> <i class="eii--fa6-solid--file-arrow-up eii--3x"></i> <p> <strong>Hier klicken</strong> oder die Datei <br>per Drag-and-Drop hinzufügen</p> <small> (max. Größe der Datei: 5 MB, erlaubte Dateitypen: <span class="allowedFileTypes">pdf, doc, docx</span>) </small> <div class="btn btn-primary btn-upload" aria-label="Lebenslauf hier hochladen" alt="Lebenslauf hier hochladen"> Durchsuchen ... </div> </div> </div> </div>
      <input id="drag-drop-area-${ID}" class="btn-inputfile uploadButton" name="uploads[]" type="file" aria-label="Lebenslauf hier hochladen"> <div id="progress-${ID}"> <div class="bar"></div> </div> <ul class="list-group"> </ul> </div>
      <div class="applicationFormField mt-2"> <div id="applicationFormFooter"> <input class="btn btn-primary style-hide-input-send" id="submit-button" type="submit" name="submit" value="Absenden" disabled=""> <input type="submit" name="skip" class="btn btn-outline-default btn-upload" value="Überspringen" id="ApplicationFormSubmit"> </div> </div> </div> </div> </div> </div></form>`,
    js: `(${behaviour})()`,
  });
  const FORM = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>'${COMPANY}'</title></head><body><h4 class="jobTitle">${JOB}</h4><form id="register">${[['vorname', 'Vorname *', 'text'], ['nachname', 'Nachname *', 'text'], ['email', 'E-Mail *', 'email']].map(([n, l, t]) => `<p><label for="${n}">${l}</label> <input id="${n}" name="${n}" type="${t}" required></p>`).join('')}<input type="submit" value="Absenden"></form>
    <script>document.getElementById('register').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });</script></body></html>`;
  return { ...built, html: built.html.replace('<html lang="en">', '<html lang="de">'), routes: { ...built.routes, '/upload/curriculumVitae': { body: '{"files":[{"error":0}]}', type: 'application/json', delay: 200 }, '/application/applicantRegister/796': FORM } };
};

/** A person clicks into the drop area and picks the file. */
async function attach(p) {
  const cv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
  fs.writeFileSync(cv, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  const [dialog] = await Promise.all([p.waitForFileChooser(), p.click('.dropZone')]);
  await dialog.accept([cv]);
  await p.waitForSelector('.list-group .name');
}
const goOn = (p) => Promise.all([p.waitForNavigation(), p.click('#submit-button')]);

export default [{
  name: 'HR4YOU — the CV goes into the only box of the page, once, and stays away when the applicant removes it',
  url: URL_STEP, page,
  async steps(tab, { check, problems }) {
    const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.title !== JOB || info.company !== COMPANY || !/hr4you/i.test(info.ats)) problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
    await tab.settle({ quiet: 1500 });
    await check({ expect: { cv: RESUME.fileName, sent: '1' } }, 'filled');
    if (await tab.page.$('.list-group .delete')) await tab.page.click('.list-group .delete');
    await tab.settle({ quiet: 2500 });
    await check({ expect: { sent: '1' }, blank: ['cv'] }, 'removed by the applicant');
  },
  async human(p) {
    await attach(p);
    const now = await p.evaluate(() => window.__answers());
    if (now.cv !== RESUME.fileName || now.sent !== '1') throw new Error(`the page took ${JSON.stringify(now)}`);
    await p.click('.list-group .delete');
  },
  blank: ['cv'], expect: { sent: '1' },
}, {
  name: 'HR4YOU — "Absenden" on the CV step is not the application: nothing in the tracker yet, the form is filled',
  url: URL_STEP, page,
  async steps(tab, { problems }) {
    if (!(await tab.page.$('.list-group .name'))) await attach(tab.page);
    await tab.settle();
    await goOn(tab.page);
    await tab.waitForEngine();
    await new Promise((r) => setTimeout(r, 7000));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.some((a) => a.status === 'applied')) problems.push(`tracker: nothing was sent yet, but it says ${JSON.stringify(apps.map((a) => [a.status, a.title, a.company]))}`);
  },
  expect: { vorname: 'Jordan', nachname: 'Testwell', email: 'jordan.testwell@example.com' },
  async human(p) {
    await attach(p);
    await goOn(p);
    for (const [n, v] of [['vorname', 'Jordan'], ['nachname', 'Testwell'], ['email', 'jordan.testwell@example.com']]) { await p.click(`#${n}`); await p.keyboard.type(v); }
  },
}];
