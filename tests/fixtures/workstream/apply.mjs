/**
 * Workstream: applications as three restaurant chains ask them (seen live). Pay attention to the phone box of the "download our app"
 * card, which is nobody's question, and to the two ways of asking for the age.
 */
import { apply, at, byHand, BASIC_ANSWERS } from './_apply.mjs';
import { readAs } from '../fountain/_tools.mjs';

const YN = ['Yes', 'No'];
const crew = at('sunny-side-diner', 'barton-creek-75167', 'crew-team-member-a94a9fef'), shop = at('copper-kettle-coffee', 'riverside-33997', 'barista-8d75dd14');
export default [
  {
    name: 'Workstream — crew member', url: crew,
    page: apply({ url: crew, brand: 'Sunny Side Diner', place: 'Barton Creek - Austin', job: 'Crew Team Member', questions: [
      { key: 'full_or_part', id: '3100001', type: 'checks', text: 'Are you looking for a:', options: ['Full-time Position', 'Part-time Position'] },
      { key: 'shifts', id: '3100002', type: 'shifts', text: 'What shifts are you available to work? (click all that apply)' },
      { key: 'student', id: '3100003', type: 'radio', text: 'Are you currently a student?', options: YN },
      { key: 'quick_service', id: '3100004', type: 'radio', text: 'Have you ever worked in a Quick Service Restaurant (QSR)?', options: YN },
      { key: 'sixteen', id: '3100005', type: 'radio', text: 'Are you at least sixteen (16) years of age?', options: YN },
      { key: 'eligible', smart: '1816637', text: 'Are you legally eligible to work in the US?' },
      { key: 'convictions', id: '3100006', type: 'area', required: false, text: 'If in the past 7 years, you have been convicted of a crime other than a minor traffic violation, please state the conviction(s) and date(s).' },
    ] }),
    expect: { ...BASIC_ANSWERS, student: 'No', sixteen: 'Yes', eligible: 'yes', resume: 'Jordan_Testwell_Resume.pdf' }, blank: ['app_phone', 'full_or_part', 'shifts', 'quick_service', 'convictions'],
    human: (page, tab) => byHandWithFile(page, tab, { 3100003: 'No', 3100005: 'Yes', 1816637: 'yes' }),
  },
  {
    name: 'Workstream — barista, asked for the age in ranges', url: shop,
    page: apply({ url: shop, brand: 'Copper Kettle Coffee', place: 'Riverside - Austin', job: 'Barista', resume: 'Upload resume', questions: [
      { key: 'industry', id: '2417766', type: 'radio', text: 'Have you previously worked in the same industry?', options: YN },
      { key: 'age', id: '2417768', type: 'radio', text: 'How old are you', options: ['Under the age of 16', 'Between 16-17 years old', '18 years of age or older'] },
      { key: 'hours', id: '2417769', type: 'text', text: 'Total hours available per week' },
      { key: 'shifts', id: '2417770', type: 'shifts', text: 'Which shift(s) are you available to work? (Check all that apply)' },
      { key: 'weekends', id: '2417771', type: 'checks', text: 'Are you available to work', options: ['Weekends', 'Holidays'] },
      { key: 'eighteen', smart: '1816640', text: 'Are you at least 18?' },
    ] }),
    expect: { ...BASIC_ANSWERS, age: '18 years of age or older', eighteen: 'yes', resume: 'Jordan_Testwell_Resume.pdf' }, blank: ['app_phone', 'industry', 'hours', 'shifts', 'weekends'],
    steps: (tab, { problems }) => readAs(tab, problems, { company: 'Copper Kettle Coffee', title: 'Barista', ats: 'Workstream' }),
    human: (page, tab) => byHandWithFile(page, tab, { 2417768: '18 years of age or older', 1816640: 'yes' }),
  },
];

/** A person's file dialog, answered with the test resume. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';
import { poll } from '../fountain/_tools.mjs';
async function byHandWithFile(page, tab, choose) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-file-')), file = path.join(dir, RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  await byHand(page, choose, file);
  await poll(async () => (await tab.answers()).resume, 4000);
}
