/**
 * Taleo Business Edition — "Other History" and "Additional Details".
 * References ask for ANOTHER person's name, title, e-mail and phone under plain
 * labels ("Email", "Phone"). The resume step holds three file boxes: a hidden
 * template that is copied when "Add Resume" is pressed, an unused one inside
 * the panel, and one for other attachments. What counts is the box named
 * "resume" next to the panel; the panel then shows the file's name.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';
import { page, text, entries, enter } from './_tbe.mjs';
import { act } from './_act.mjs';

const R = { required: true };
const certificates = entries('certificate', 'CERTIFICATES_LICENCES', { heading: 'Certificates and Licenses', intro: 'Provide details of any professional certifications or licenses.', group: 'Certificates and Licenses', add: 'Add Certificate And License',
  fields: [text('CERTIFICATES_LICENCES_certificateName', 'Certificate Name'), text('CERTIFICATES_LICENCES_issuingBody', 'Issuing Body'), text('CERTIFICATES_LICENCES_year', 'Year', { max: 4 })] });
const references = entries('reference', 'REFERENCES', { heading: 'References', intro: 'List people who can tell us about your work. They are contacted after an interview.', group: 'References', add: 'Add Reference',
  fields: [text('REFERENCES_referneceName', 'Reference Name', R), text('REFERENCES_CUSTOM_1140', 'Reference Title', R), text('REFERENCES_CUSTOM_1139', 'Relationship to Reference', R), text('REFERENCES_email', 'Email', R), text('REFERENCES_phone', 'Phone', R), text('REFERENCES_yearsKnown', 'Years Known', { ...R, max: 2 })] });
const NAMES = { certificate: 'CERTIFICATES_LICENCES_certificateName', issuer: 'CERTIFICATES_LICENCES_issuingBody', certificateYear: 'CERTIFICATES_LICENCES_year' };
const REFS = { refName: 'REFERENCES_referneceName', refTitle: 'REFERENCES_CUSTOM_1140', refRelation: 'REFERENCES_CUSTOM_1139', refEmail: 'REFERENCES_email', refPhone: 'REFERENCES_phone', refYears: 'REFERENCES_yearsKnown' };
const click = (p, css) => p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), css).then(() => p.click(css));

const history = {
  name: 'Taleo Business Edition — references are other people',
  url: 'https://phf.tbe.taleo.net/phf02/ats/careers/v2/applyRequisition?org=ACMEMED&cws=39&rid=1236',
  page: page({ job: 'Reporting Manager', title: 'Other History', body: certificates + references, script: `const read = (type, names) => Object.fromEntries(Object.entries(names).map(([k, n]) => [k, entry(type)[n] ?? '']));
window.__answers = () => ({ ...read('certificate', ${JSON.stringify(NAMES)}), ...read('reference', ${JSON.stringify(REFS)}) });` }),
  steps: async (tab, { check }) => {
    await act(tab, () => click(tab.page, '.oracletaleocwsv2-add-certificate-trigger'));
    await check({ expect: { certificate: /AWS Certified Data Analytics/, issuer: /^(AWS|Amazon.*)?$/ }, blank: ['certificateYear'] }, 'certificate');
    await click(tab.page, '.oracletaleocwsv2-certificate-template .oracletaleocwsv2-close-edit-trigger');
    await act(tab, () => click(tab.page, '.oracletaleocwsv2-add-reference-trigger'));
    await check({ blank: Object.keys(REFS) }, 'reference');
  },
  human: async (p) => {
    await click(p, '.oracletaleocwsv2-add-certificate-trigger');
    await enter(p, { CERTIFICATES_LICENCES_certificateName: 'AWS Certified Data Analytics' }, '.oracletaleocwsv2-certificate-template');
    if ((await p.evaluate(() => window.__answers())).certificate !== 'AWS Certified Data Analytics') throw new Error('the certificate did not arrive');
    await click(p, '.oracletaleocwsv2-certificate-template .oracletaleocwsv2-close-edit-trigger');
    await click(p, '.oracletaleocwsv2-add-reference-trigger');
    await p.waitForSelector('[name="REFERENCES_email"]', { visible: true });
  },
};

const buttons = '<div class="oracletaleocwsv2-btn-grouped oracletaleocwsv2-units-2"> <div class="oracletaleocwsv2-btn-grouped-unit"> <a aria-label="Save" disabled="disabled" class="btn btn-primary oracletaleocwsv2-save-edit-trigger" href="#">Save</a> </div> <div class="oracletaleocwsv2-btn-grouped-unit"> <a aria-label="Cancel" class="btn btn-default oracletaleocwsv2-close-edit-trigger" href="#">Cancel</a> </div> </div>';
const files = (type, title, label, accept, extra) => `<h2 aria-level="2" role="heading" tabindex="0"> ${title} </h2><div class="oracletaleocwsv2-dynamic-content oracletaleocwsv2-dynamic-content-${type}"> <div class="oracletaleocwsv2-hiddenfile"> <input type="file" accept="${accept}" name="${type}_template" aria-label="${type}_template"> </div>
<div class="oracletaleocwsv2-${type}-panel" data-type="${type}"> <div class="well oracletaleocwsv2-snapshot-display-none"> <div class="row"> <div class="form-group oracletaleocwsv2-form-group-full oracletaleocwsv2-custom-input file-uploader"> <label class="form-label" for="uploaded_${type}">${label}</label>
<div class="input-group"> <input type="text" readonly="" id="${type === 'resume' ? 'uploaded_resume' : 'attachment'}" name="uploaded_${type}" aria-label="${type === 'resume' ? 'uploaded_resume' : 'attachment'}" placeholder="No File Chosen..." class="form-control oracletaleocwsv2-file-input"> <span class="input-group-btn"> <button class="oracletaleocwsv2-file-trigger btn btn-default btn-lg" type="button" aria-label="Browse">Browse</button> </span>${extra} </div> </div> </div> ${buttons} </div> </div>
<a aria-label="Add ${title}" class="btn btn-default btn-lg oracletaleocwsv2-add-${type}-trigger" href="">${type === 'resume' ? 'Add Resume' : 'Add Attachment'}</a> </div>`;

const resume = {
  name: 'Taleo Business Edition — resume panel with a template box and an attachment box',
  url: 'https://phf.tbe.taleo.net/phf02/ats/careers/v2/applyRequisition?org=ACMEMED&cws=39&rid=1237',
  page: page({ job: 'Reporting Manager', title: 'Additional Details', body: `<style>.oracletaleocwsv2-hiddenfile { position: absolute; width: 0; height: 0; overflow: hidden }</style>
${files('resume', 'Upload Your CV/Resume', 'Attach Resume', '.doc,.docx,.rtf,.pdf,.txt,', '<div class="oracletaleocwsv2-hiddenfile"> <input type="file" id="resumeLocalFile" name="resume" accept=".doc,.docx,.rtf,.pdf,.txt," aria-label="resume"> </div>')}
${files('attachment', 'Additional Attachments', 'Attachment', '.gif,.rtf,.doc,.pdf,.docx,.txt,.xlsx,', '')}`, script: `
for (const type of ['resume', 'attachment']) { // the page's own handlers, main.js
  const area = document.querySelector('.oracletaleocwsv2-dynamic-content-' + type), store = area.querySelector(':scope > .oracletaleocwsv2-hiddenfile'), well = area.querySelector('.well'), shown = area.querySelector('.oracletaleocwsv2-file-input');
  const onFile = (e) => { if (e.target.files.length) { shown.value = e.target.files[0].name; well.querySelector('.oracletaleocwsv2-save-edit-trigger').removeAttribute('disabled'); } };
  store.querySelector('input').addEventListener('change', onFile);
  area.querySelector('.oracletaleocwsv2-add-' + type + '-trigger').addEventListener('click', (e) => { e.preventDefault(); const name = type === 'resume' ? 'resume' : 'attachment0';
    if (!store.querySelector('[name="' + name + '"]')) { const box = store.querySelector('[name="' + type + '_template"]').cloneNode(true); box.name = box.id = name; box.addEventListener('change', onFile); store.append(box); }
    well.style.display = 'block'; });
  area.querySelector('.oracletaleocwsv2-file-trigger').addEventListener('click', () => store.querySelector('[name="' + (type === 'resume' ? 'resume' : 'attachment0') + '"]').click());
}
const sent = (css) => document.querySelector(css)?.files[0]?.name ?? '';
window.__answers = () => ({ resume: sent('.oracletaleocwsv2-dynamic-content-resume > .oracletaleocwsv2-hiddenfile > [name="resume"]'), shown: document.getElementById('uploaded_resume').value, attachment: sent('.oracletaleocwsv2-dynamic-content-attachment [name^="attachment"]'), attachmentShown: document.getElementById('attachment').value });` }),
  expect: { resume: RESUME.fileName, shown: RESUME.fileName },
  blank: ['attachment', 'attachmentShown'],
  steps: (tab) => act(tab, () => click(tab.page, '.oracletaleocwsv2-add-resume-trigger')),
  human: async (p) => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-test-')), RESUME.fileName);
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    await click(p, '.oracletaleocwsv2-add-resume-trigger');
    const [chooser] = await Promise.all([p.waitForFileChooser(), click(p, '.oracletaleocwsv2-dynamic-content-resume .oracletaleocwsv2-file-trigger')]);
    await chooser.accept([file]);
    await p.waitForFunction(() => document.getElementById('uploaded_resume').value);
  },
};

export default [history, resume];
