/**
 * Avature — a second job and a second degree. The page starts with one row of
 * each; the applicant clicks "add another", which clones a hidden sample row
 * and numbers it. The new rows must get the NEXT entry, and the rows that were
 * filled before must keep theirs.
 */
import { wizard, work, education, rowNames, enterAll, wait } from './_wizard.mjs';

const names = { ...rowNames(0), ...rowNames(1) };
const first = { job0Company: 'Northwind Analytics', job0Title: 'Senior Data Analyst', job0Start: '2021-03', job0Current: 'Yes', school0Name: 'University of Texas at Austin', school0Type: "Master's Degree", school0Start: '2016-08', school0End: '2018-05' };
const second = { job1Company: 'Contoso Retail', job1Title: 'Data Analyst', job1Start: '2018-06', job1End: '2021-02', job1Current: 'No', school1Name: 'Texas State University', school1Type: "Bachelor's Degree", school1Start: '2012-08', school1End: '2016-05' };
const addRows = async (page) => {
  await page.click('#addRowFor_224');
  await page.click('#addRowFor_226');
  await wait(100);
};

export default {
  name: 'Avature — "add another" job and degree',
  url: 'https://acmepayments.avature.net/careers/Register?jobId=15002',
  page: wizard({ sections: [work, education], names }),
  expect: { ...first, ...second },
  blank: ['job0End'],
  steps: async (tab, { check }) => {
    await check({ expect: first }, 'first rows');
    await addRows(tab.page);
    await tab.fill();
  },
  human: async (page) => { await enterAll(page, names, first); await addRows(page); await enterAll(page, names, second); },
};
