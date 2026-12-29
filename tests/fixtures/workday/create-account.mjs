import { htmlPage } from '../../harness/pages.mjs';
import { finalState } from './_site.mjs';

/**
 * The step before the application. Below the form stands a trap for robots: a text box "website" of one pixel, clipped away.
 * As soon as there is anything in it, "Create Account" and "Sign In" do nothing at all, without a word. Filling starts by
 * itself here, because the site is a known one. (No password is typed in this test, and the made-up site does not ask for one.)
 */
const HIDDEN = 'clip:rect(1px,1px,1px,1px);clip-path:polygon(0 0,0 0,0 0,0 0);position:absolute;overflow:hidden;white-space:nowrap;height:1px;width:1px;margin:-22px -1px -1px;padding:0;border:0;transform:scaleY(.01);display:block;z-index:-1';
const field = (name, id, label, input) => `<div data-automation-id="formField-${name}"><label for="${id}">${label}<abbr aria-hidden="true">*</abbr></label><div>${input}</div></div>`;
const password = (name, id, label) => field(name, id, label, `<input id="${id}" type="password" data-automation-id="${name}" aria-required="true">`);

const form = (button, buttonId, rest) => ({
  name: `Workday — "${button}" with a hidden trap for robots`,
  url: 'https://acme.wd5.myworkdayjobs.com/en-US/Careers/job/Austin-TX/Senior-Data-Analyst_R-1042/apply/applyManually',
  auto: !process.argv.includes('--human'),
  page: htmlPage(`
    <h2 data-automation-id="jobTitleHeading">Senior Data Analyst</h2>
    <div data-automation-id="signInContent"><h3>${button}</h3>
      <form novalidate>
        ${field('email', 'input-4', 'Email Address', '<input id="input-4" type="text" data-automation-id="email" autocomplete="email" aria-required="true">')}
        ${rest}
        <div data-automation-id="noCaptchaWrapper" style="position:relative;width:200px"><button type="submit" data-automation-id="${buttonId}" aria-hidden="true" tabindex="-2" style="width:200px;height:40px">${button}</button>
          <div role="button" tabindex="0" aria-label="${button}" data-automation-id="click_filter" style="position:absolute;inset:0"></div></div>
      </form>
      <div style="position:relative"><label for="b7c1" style="${HIDDEN}">Enter website. For robots only, leave this empty if you are human.</label>
        <input id="b7c1" data-automation-id="beecatcher" name="website" type="text" style="${HIDDEN}"></div>
    </div>
    <script>
      const $ = (id) => document.getElementById(id) ?? {}; let accepted = false;
      document.querySelector('[data-automation-id=click_filter]').onclick = () => { if (!$('b7c1').value) accepted = true; };
      window.__answers = () => ({ email: $('input-4').value, password: ($('input-5').value ?? '') + ($('input-6').value ?? ''), consent: $('input-7').checked ? 'given' : '', website: $('b7c1').value, accepted });
    </script>`),
  async human(page) {
    await page.type('#input-4', 'jordan.testwell@example.com');
    await page.click('[data-automation-id=click_filter]');
  },
  async steps(tab, api) {
    await finalState.steps(tab, api);
    await tab.page.click('[data-automation-id=click_filter]'); // the applicant presses the button
  },
  expect: { email: 'jordan.testwell@example.com', accepted: 'true' },
  blank: ['website', 'password', 'consent'],
});

export default [
  form('Create Account', 'createAccountSubmitButton', `${password('password', 'input-5', 'Password')}${password('verifyPassword', 'input-6', 'Verify New Password')}
    <div data-automation-id="formField-createAccountCheckbox"><input id="input-7" type="checkbox" data-automation-id="createAccountCheckbox"><label for="input-7">Yes, I have read and consent to the terms and conditions.</label></div>`),
  form('Sign In', 'signInSubmitButton', password('password', 'input-5', 'Password')),
];
