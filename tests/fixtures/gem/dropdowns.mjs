/**
 * Gem's dropdowns, for the employer's questions and for the government survey. The control is an ordinary
 * <button> showing "Select an option" / "Please select" with no aria-haspopup, and the menu opens at the
 * end of <body> as <menu><li role="menuitem"> (survey) or <li role="option"> (questions).
 */
import { mustList, withoutExtension } from '../ashby/_form.mjs';
import { EEOC, gem, STANDARD } from './_form.mjs';

const YES_NO = ['Yes', 'No'];
const questions = [
  ...STANDARD,
  { key: 'authorized', type: 'dropdown', title: 'Are you authorized to work in the United States?', description: 'Acme cannot consider applicants without work authorization.', options: YES_NO, want: 'Yes' },
  { key: 'sponsorship', type: 'dropdown', title: 'Will you require sponsorship now or in the future?', options: YES_NO, want: 'No' },
  { key: 'usPerson', type: 'dropdown', title: 'Are you a U.S. citizen or lawful permanent resident?', description: 'Export rules limit who may work on this program.', options: YES_NO, want: 'Yes' },
  { key: 'clearance', type: 'dropdown', title: 'What is your current security clearance?', options: ['None', 'Confidential', 'Secret', 'Top Secret', 'TS/SCI'], want: 'None' },
  { key: 'onsite', type: 'dropdown', title: 'Are you willing to work on site five days a week?', options: YES_NO },
];

// Nobody presses the button here: on Ashby, Lever and the like the extension starts by itself.
const automatic = gem({ name: 'Gem — filled automatically', questions: STANDARD, extra: { auto: true } });

export default [
  gem({ name: 'Gem — dropdown questions and survey', questions, survey: EEOC, extra: { steps: mustList(/on site five days/) } }),
  { ...automatic, human: async (page, tab) => { await withoutExtension(page, tab); await automatic.human(page); } },
];
