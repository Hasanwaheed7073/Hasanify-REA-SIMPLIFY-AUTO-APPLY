/** Jotform upload box: the file goes off at once and the input is replaced by a fresh one. The resume must be sent exactly once. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { byHand, jotform, RESUME, uploadRoute } from './_form.mjs';

export default {
  name: 'Jotform — resume upload that resets its input',
  url: 'https://form.jotform.com/240000000000001',
  page: jotform({ title: 'Quill & Ember: apply', items: [
    { n: 3, t: 'name', key: ['firstName', 'lastName'], q: 'Name', req: true },
    { n: 5, t: 'email', key: 'email', q: 'E-mail', req: true },
    { n: 6, t: 'phone', key: 'phone', q: 'Phone Number', req: true },
    { n: 8, t: 'upload', key: 'resume', q: 'Resume' },
  ] }),
  routes: uploadRoute,
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: '(512) 555-0143', resume: RESUME.fileName },
  async steps(tab, { problems }) {
    const { uploads } = await tab.summary();
    if (uploads.length !== 1) problems.push(`attachments: the form has one upload question, the assistant lists ${uploads.length}`);
  },
  async human(page) {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    await byHand(page, { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: '5125550143' }, file);
    await page.waitForSelector('.qq-upload-success');
    fs.rmSync(path.dirname(file), { recursive: true, force: true });
  },
};
