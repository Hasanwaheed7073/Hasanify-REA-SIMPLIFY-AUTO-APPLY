/**
 * The uploader. While a file is sent the file input is gone; afterwards the page
 * shows the file name with a "Remove file" button, and removing it mounts a brand
 * new, empty input. A person who removes the file wants another one (or none).
 */
import path from 'node:path';
import os from 'node:os';
import { BASICS, basics, board, services, sleep, upload } from './_board.mjs';

const OWN = path.join(os.tmpdir(), 'hasanify-test-files', 'Tailored_for_Acme.pdf');
const remove = (page) => page.click('.file-upload__filename button');
const sent = (page) => page.evaluate(() => window.__uploads ?? []);
const base = { page: board({ coverLetter: true }), routes: services() };
const LETTER = /^Dear Hiring Team,[\s\S]*Jordan Testwell$/;

export default [
  {
    ...base, name: 'Greenhouse — resume is attached once, never as the cover letter', url: 'https://job-boards.greenhouse.io/acme/jobs/5550104001',
    expect: { ...BASICS, resume: 'Jordan_Testwell_Resume.pdf' }, blank: ['cover_letter', 'resume_text'],
    steps: async (tab, { problems }) => {
      await sleep(2500); // the assistant looks again a few seconds later
      await tab.settle();
      const files = await sent(tab.page);
      if (files.length !== 1) problems.push(`the site received ${files.length} uploads: ${files.join(', ')}`);
    },
    human: async (page) => { await basics(page); await upload(page, 'resume'); },
  },
  {
    ...base, name: 'Greenhouse — the applicant removes the resume: it stays removed', url: 'https://job-boards.greenhouse.io/acme/jobs/5550104002',
    expect: BASICS, blank: ['resume'],
    steps: async (tab, { check }) => {
      await check({ expect: { resume: 'Jordan_Testwell_Resume.pdf' } }, 'after filling');
      await remove(tab.page);
      await sleep(2500);
      await tab.settle();
    },
    human: async (page) => { await basics(page); await upload(page, 'resume'); await remove(page); await sleep(2500); },
  },
  {
    ...base, name: 'Greenhouse — the applicant swaps the resume for another file', url: 'https://job-boards.greenhouse.io/acme/jobs/5550104003',
    expect: { ...BASICS, resume: 'Tailored_for_Acme.pdf' },
    steps: async (tab, { problems }) => {
      await remove(tab.page);
      await sleep(3000); // the time it takes to find the other file on the computer
      if (!(await tab.page.$('[id="resume"]'))) return problems.push('after "Remove file" there was no "Attach" button left: another file had already been attached');
      await upload(tab.page, 'resume', OWN);
      await sleep(1500);
      await tab.settle();
    },
    human: async (page) => { await basics(page); await upload(page, 'resume'); await remove(page); await sleep(500); await upload(page, 'resume', OWN); },
  },
  {
    ...base, name: 'Greenhouse — "Enter manually" opens a box for the cover letter text', url: 'https://job-boards.greenhouse.io/acme/jobs/5550104004',
    expect: { ...BASICS, cover_letter_text: LETTER, resume: 'Jordan_Testwell_Resume.pdf' },
    steps: async (tab) => {
      await (await tab.page.$('.file-upload[aria-labelledby="upload-label-cover_letter"] label[for="cover_letter_text"]')).evaluateHandle((l) => l.previousElementSibling).then((b) => b.asElement().click());
      await sleep(2500);
      await tab.settle();
    },
    human: async (page) => {
      await basics(page);
      await upload(page, 'resume');
      await (await page.evaluateHandle(() => document.querySelector('label[for="cover_letter_text"]').previousElementSibling)).asElement().click();
      await page.type('[id="cover_letter_text"]', 'Dear Hiring Team,\n\nI would love to help your analytics team grow.\n\nJordan Testwell');
    },
  },
];
