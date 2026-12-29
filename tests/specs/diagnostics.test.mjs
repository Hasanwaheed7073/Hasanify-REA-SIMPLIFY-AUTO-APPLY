/**
 * "Copy diagnostics" is meant to be sent to somebody: it holds how the form is built, and nothing about the applicant.
 *
 *   node --test specs/diagnostics.test.mjs
 */
import assert from 'node:assert/strict';
import { lanes } from '../harness/lanes.mjs';
import { htmlPage } from '../harness/pages.mjs';

// A list as Workday, Ashby and many React forms draw it: a button that shows what was chosen.
const list = (id, label, choices) => `<div class="q"><label id="l-${id}" for="${id}">${label}</label>
  <button type="button" id="${id}" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="l-${id} ${id}" data-automation-id="${id}">Select One</button>
  <ul role="listbox" id="${id}-list" hidden>${choices.map((c) => `<li role="option">${c}</li>`).join('')}</ul></div>`;
const LISTS = `<script>
  for (const b of document.querySelectorAll('[aria-haspopup]')) {
    const list = document.getElementById(b.id + '-list'), show = (open) => { list.hidden = !open; b.setAttribute('aria-expanded', String(open)); };
    b.onclick = () => show(list.hidden);
    for (const o of list.children) o.onclick = () => { b.textContent = o.textContent; show(false); };
  }
</script>`;
const FORM = `<button type="button">jordan.testwell@example.com</button><button type="button">j.other@mail.example</button><button type="button">Hello, Jordan</button><h2>Welcome back, Jordan Lee Testwell</h2>
  <form><p><label>First name <input name="first"></label></p><p><label>Email <input name="email"></label></p><p><label>Is (512) 555-0143 still your number, Jordan? <input name="still"></label></p>
  ${list('gender', 'Gender', ['Male', 'Female', 'Not declared'])}
  ${list('ethnicity', 'Ethnicity', ['Asian (United States of America)', 'White (United States of America)', 'I do not wish to answer'])}
  ${list('disability', 'Please check one of the boxes below: disability status', ['Yes, I have a disability', 'No, I do not have a disability', 'I do not want to answer'])}
  <button type="button" data-automation-id="bottom-navigation-next-button">Save and Continue</button></form>${LISTS}`;

const TESTS = [{
  name: 'the form is described, the applicant isn’t: not in buttons, headings, questions or the address of the page',
  async run(chrome) {
    const url = 'https://acme.careers-portal.example/en-US/careers/jordan.testwell@example.com/session/9f8e7d6c5b4a39281706f5e4d3c2b1a0/job/Senior-Data-Analyst_R-12345/apply/useMyLastApplication';
    const tab = await chrome.open({ url, html: htmlPage(FORM, { title: 'Apply' }) });
    await tab.fill();
    const shown = await tab.page.$$eval('[aria-haspopup]', (all) => all.map((b) => b.textContent));
    assert.deepEqual(shown, ['Female', 'Asian (United States of America)', 'No, I do not have a disability'], 'the page shows the answers');
    const text = await tab.diagnostics();
    for (const secret of ['Jordan', 'Testwell', 'example.com', 'j.other', '555-0143', 'Female', 'Asian', 'No, I do not', '9f8e7d6c']) assert.ok(!text.includes(secret), `"${secret}" is in it:\n${text}`);
    for (const words of [/^page: acme\.careers-portal\.example\/en-US\/careers\/…\/session\/…\/job\/Senior-Data-Analyst_R-12345\/apply\/useMyLastApplication /m, /^step: Welcome back, …/m, /button.*aid=gender.*label="Gender".*diversity\.gender.*status=filled.*has-value=true/, /name=first.*label="First name".*personal\.firstName/, /buttons: .*Save and Continue \[bottom-navigation-next-button\]/]) assert.match(text, words);
    await tab.close();
  },
}];

lanes('copy diagnostics', TESTS);
