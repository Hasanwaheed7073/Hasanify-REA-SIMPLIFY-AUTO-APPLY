/**
 * Eightfold — resume upload. The label says "Upload your resume" but points to
 * an id that is not on the page; the text nearest to the file box is "Accepted
 * file format: doc, docx or pdf". A chosen file is held back by a privacy
 * question that only the applicant may accept.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';
import { form, answer, wait } from './_page.mjs';

const sections = [
  { title: 'Resume', questions: [{ key: 'resume', id: 'resume', label: 'Upload your resume', type: 'resume', required: true }] },
  { title: 'Contact Information', questions: [{ key: 'firstName', id: 'firstname', label: 'First Name', autocomplete: 'given-name', required: true }, { key: 'lastName', id: 'lastname', label: 'Last Name', autocomplete: 'family-name', required: true }] },
];

export default {
  name: 'Eightfold — resume whose label points nowhere, held back by a privacy question',
  url: 'https://acme.eightfold.ai/careers/apply?pid=170000000005&domain=acme.com',
  page: form(sections),
  expect: { resume: 'Jordan_Testwell_Resume.pdf', firstName: 'Jordan', lastName: 'Testwell' },
  steps: async (tab, { problems }) => {
    const asked = await tab.page.$('#privacy-agree');
    if ((await tab.answers()).resume) problems.push('the privacy question was accepted without the applicant');
    if (!asked) return problems.push('no file was offered to the page: the privacy question never appeared');
    await asked.click(); // the applicant agrees
    await wait(100);
  },
  human: async (page) => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-test-')), RESUME.fileName);
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('.upload-module_upload-drop-button__a-Uib')]);
    await chooser.accept([file]);
    await (await page.waitForSelector('#privacy-agree')).click();
    await answer(page, sections, { firstName: 'Jordan', lastName: 'Testwell' });
  },
};
