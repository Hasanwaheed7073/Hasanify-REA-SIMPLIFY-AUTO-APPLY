/**
 * Forms with a file upload send the visitor to Google's sign-in page first. Here the applicant filled another form before, in
 * the same tab, so the extension is still switched on for "google.com". A sign-in box is not a question: nothing may be typed.
 * The sign-in page is rebuilt from the live page two public forms led to (there, too, the address was typed into it).
 */
import { htmlPage } from '../../harness/pages.mjs';
import { sleep } from '../../harness/browser.mjs';
import { byHand, gform } from './_form.mjs';

const items = [{ key: 'name', t: 'text', q: 'Name', req: true }, { key: 'email', t: 'email', q: 'Email', req: true }];
const SIGN_IN = 'https://accounts.google.com/v3/signin/identifier';
const signIn = htmlPage(`<div><div><h1>Sign in</h1><p>with your Google Account to continue to Google Forms.</p></div><form action="/v3/signin/identifier" method="POST" novalidate><div><section><div>
<label><input type="text" name="identifier" id="identifierId" autofocus autocapitalize="none" autocomplete="username"><div><div></div><div>Email or phone</div><div></div></div></label></div>
<p><a href="#">Forgot email?</a></p><p aria-live="assertive"></p><input type="password" name="hiddenPassword" tabindex="-1" aria-hidden="true" spellcheck="false" style="position:absolute;opacity:0;width:0;height:0;border:0"></section></div>
<div><button name="action" value="1" id="identifierNext">Next</button><a href="#">Create account</a></div></form></div>
<footer><form autocomplete="off"><select name="hl"><option value="de">Deutsch</option><option value="en-US" selected>English (United States)</option></select></form></footer>
<script>window.__answers = () => ({ signIn: document.querySelector('#identifierId').value, password: document.querySelector('[name=hiddenPassword]').value, language: document.querySelector('[name=hl]').value });</script>`, { title: 'Google Forms' });

export default {
  name: 'Google Forms — the next form asks to sign in',
  url: 'https://docs.google.com/forms/d/e/1FAIpQLSdFernhillStudioExampleForm00000000000000000000000/viewform',
  page: gform({ title: 'Fernhill Studio: application', items, receipt: false }),
  routes: { [SIGN_IN]: signIn },
  expect: { language: 'en-US' },
  blank: ['signIn', 'password'],
  async steps(tab, { check }) {
    await check({ expect: { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com' } }, 'the first form');
    await tab.page.goto(`${SIGN_IN}?continue=https://docs.google.com/forms/d/e/1FAIpQLSdExample/viewform`, { waitUntil: 'load' });
    await tab.waitForEngine();
    await sleep(6000);
    await tab.settle();
  },
  async human(page) {
    await byHand(page, items, { name: 'Jordan Testwell', email: 'jordan.testwell@example.com' });
    await page.goto(SIGN_IN, { waitUntil: 'load' });
    await sleep(500);
  },
};
