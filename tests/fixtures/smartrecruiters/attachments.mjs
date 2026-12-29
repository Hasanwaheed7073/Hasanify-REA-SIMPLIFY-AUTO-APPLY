import { applyUrl, oneclick, resume } from './_oneclick.mjs';

/**
 * The resume box takes chosen and dropped files, lists what it took and empties
 * its input. The applicant presses "saved resume" beside that box in the
 * assistant's attachments: the site has to receive the file, and only once.
 */
export default {
  name: 'SmartRecruiters — "use my saved resume" on the resume box: the site gets the file once',
  url: applyUrl(),
  page: oneclick(),
  expect: { resume: 'Jordan_Testwell_Resume.pdf', easy_apply: (n) => !n || n === 1 },
  async steps(tab, { problems }) {
    if ((await tab.answers()).resume.length) return; // already attached by the filling itself
    const pressed = await tab.engine((engine) => { // the call behind the button; the resume box is the last one on the page
      const box = engine.getSummary().uploads.at(-1);
      return !!box && engine.attachToUpload(box.id, 'saved');
    });
    if (!pressed.includes(true)) problems.push('the assistant offers no attachment for the resume box');
    await tab.settle();
  },
  human: resume,
};
