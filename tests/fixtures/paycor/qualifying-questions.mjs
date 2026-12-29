import { htmlPage } from '../../harness/pages.mjs';
import { clickText } from '../bamboohr/_person.mjs';

/**
 * Paycor: the "qualifying questions" that come before the form at some employers (16 of 40 jobs according to the open-source project "atsfill").
 * Not met on my own visits: the markup is that of its public notes and test page (github.com/shbernal/atsfill, docs/adapters/paycor.md and
 * tests/pages/paycor/questions.html, read 2026-12-29). Yes and No are plain <div>s with a click handler, without a role and without a place
 * in the tab order; the answer goes into a hidden field, and "Continue" is a <div> too. How a chosen answer is marked is made up.
 */
const QUESTIONS = [
  ['adult', 'Are you 18 years of age or older?'], ['authorized', 'Are you legally authorized to work in the United States?'],
  ['sponsorship', 'Will you now or in the future require sponsorship for employment visa status?'], ['licence', "Do you have a valid driver's license?"], ['overnight', 'Are you willing to work overnight shifts?'],
];
const id = (i) => `8a7885a89${4100 + i}`;
const page = htmlPage(`<div id="gnewtonCareerBody"><div id="gnewtonJobTitle">Data Analyst</div>
<form name="gnewtonForm" method="POST" action="SubmitQuestionnaire.action?clientId=8a78839e4100200&id=8a7885a84100300">
  ${QUESTIONS.map(([, text], i) => `<div class="gnewtonQuestionWrapper"><div class="gnewtonQuestion">${text}</div>
    <div class="gnewtonQuestionYes"><div id="y_${id(i)}" class="gnewtonYes" onclick="choose(this)">Yes</div></div><div class="gnewtonQuestionNo"><div id="n_${id(i)}" class="gnewtonNo" onclick="choose(this)">No</div></div></div>`).join('')}
  <div id="saveBtn" class="gnewtonContinueBtn disabled" onclick="save()">Continue</div>
  ${QUESTIONS.map((q, i) => `<input type="hidden" id="${id(i)}" name="${id(i)}">`).join('')}
</form></div>
<script>
  const ids = ${JSON.stringify(QUESTIONS.map(([key], i) => [key, id(i)]))};
  function choose(button) {
    const q = button.id.slice(2); document.getElementById(q).value = button.id.startsWith('y_') ? 'true' : 'false';
    for (const b of [document.getElementById('y_' + q), document.getElementById('n_' + q)]) b.classList.toggle('gnewtonChosen', b === button);
    document.getElementById('saveBtn').classList.toggle('disabled', !ids.every(([, x]) => document.getElementById(x).value));
  }
  function save() { if (ids.every(([, x]) => document.getElementById(x).value)) window.__wentOn = (window.__wentOn || 0) + 1; }
  window.__answers = () => ({ ...Object.fromEntries(ids.map(([key, x]) => [key, document.getElementById(x).value])), wentOn: window.__wentOn ? 'yes' : '' });
</script>`, { title: 'Halden Grid', head: '<style>.gnewtonQuestionWrapper { margin: 12px 0 } .gnewtonYes, .gnewtonNo { display: inline-block; border: 1px solid #888; padding: 4px 18px; cursor: pointer } .gnewtonQuestionYes, .gnewtonQuestionNo { display: inline-block } .gnewtonChosen { background: #006fbf; color: #fff } .gnewtonContinueBtn { display: inline-block; border: 1px solid; padding: 6px }</style>' });

const url = 'https://recruitingbypaycor.com/career/SubmitResume.action?clientId=8a78839e4100200&id=8a7885a84100300&lang=en';
const press = (page, key, yes) => page.click(`#${yes ? 'y' : 'n'}_${id(QUESTIONS.findIndex(([k]) => k === key))}`);
const answered = { adult: 'true', authorized: 'true', sponsorship: 'false' };

export default [
  {
    name: 'Paycor — qualifying questions before the form', url, page,
    expect: answered, blank: ['licence', 'overnight', 'wentOn'],
    async human(page) { await press(page, 'adult', true); await press(page, 'authorized', true); await press(page, 'sponsorship', false); },
  },
  {
    name: 'Paycor — qualifying questions: an answer the applicant changes stays changed', url, page,
    steps: async (tab) => { await press(tab.page, 'authorized', false); await press(tab.page, 'licence', true); await tab.settle({ quiet: 4000 }); await tab.fill(); await tab.settle({ quiet: 3000 }); },
    expect: { authorized: 'false', licence: 'true' }, blank: ['overnight', 'wentOn'],
    async human(page) { await press(page, 'authorized', true); await press(page, 'authorized', false); await clickText(page, '.gnewtonYes', 'Yes'); await press(page, 'licence', true); },
  },
];
