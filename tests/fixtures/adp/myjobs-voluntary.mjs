/**
 * ADP MyJobs: "How did you hear about us" and the voluntary questions of an application.
 * The steps can't be opened without an account. From the site's public scripts: rows and controls, that
 * the voluntary questions are round buttons whose options come as data, the ids eeoRace (the yes/no
 * question about Hispanic or Latino) and eeoEthnicity (the list of races), and their codes. Assumed: the
 * wording, the other ids, and that both parts stand on one page.
 */
import { appPage } from '../../harness/pages.mjs';
import { FORM_URL, HEAD, SDF, codeLists, pick, tick } from './_sdf.mjs';

const SOURCES = ['Career fair', 'Company website', 'Current employee', 'Glassdoor', 'Google', 'Indeed', 'LinkedIn', 'Newspaper', 'Staffing agency', 'ZipRecruiter'].map((name, i) => [`S${i + 1}`, name]);
const FIELDS = [
  { id: 'source', label: 'How did you hear about us?', type: 'sdf-single-select', list: 'source', required: true },
  { id: 'eeoGender', label: 'Gender', type: 'radio-group', options: [['M', 'Male'], ['F', 'Female'], ['X', 'I do not wish to answer']] },
  { id: 'eeoRace', label: 'Are you Hispanic or Latino?', type: 'radio-group', direction: 'row', options: [['00001000', 'Yes'], ['00002000', 'No'], ['00000000', 'Decline to identify']] },
  { id: 'eeoEthnicity', label: 'Race', type: 'radio-group', options: [['00001000', 'White'], ['00002000', 'Black or African American'], ['00003000', 'Asian'], ['00004000', 'American Indian or Alaska Native'], ['00006000', 'Native Hawaiian or Other Pacific Islander'], ['00007000', 'Two or more races'], ['00000000', 'Decline to identify']] },
  { id: 'veteran', label: 'Veteran status', type: 'radio-group', options: [['Y', 'I identify as one or more of the classifications of protected veteran'], ['N', 'I am not a protected veteran'], ['X', "I don't wish to answer"]] },
];

export default {
  name: 'ADP MyJobs — source and voluntary questions',
  url: FORM_URL,
  page: () => appPage(`${SDF}\nwizard('Voluntary information', dynamicForm(${JSON.stringify(FIELDS)}));`, { title: 'Holloway Labs Careers', head: HEAD, body: '' }),
  routes: codeLists({ source: SOURCES }),
  expect: { source: 'S7', eeoGender: 'F', eeoRace: '00002000', eeoEthnicity: '00003000', veteran: 'N' },
  async steps(tab) { await tab.settle({ quiet: 5500 }); },
  async human(page) {
    const option = (id, n) => `van-metadata-input[aria-labelledby="${id}-error"] sdf-radio-group > div:nth-child(${n}) sdf-radio-button`;
    await pick(page, '#field_source', 'LinkedIn');
    await tick(page, option('eeoGender', 2)); await tick(page, option('eeoRace', 2)); await tick(page, option('eeoEthnicity', 3)); await tick(page, option('veteran', 2));
  },
};
