import { htmlPage } from '../../harness/pages.mjs';

/**
 * BirdDogHR: what follows "Submit Application". The form goes away and a block appears that was hidden in the page all the time:
 * #appComplete with "Your application for this job was submitted successfully." Its markup and words are those of a live application
 * page, read there in its hidden state (nothing was ever sent). The last step of the form is shortened to one question and the button.
 * The assistant has to understand that this is the end. Otherwise it goes on looking for the next step of an application that is over.
 */
const COMPANY = 'Halden Grid', JOB = 'Data Analyst', DONE = 'Your application for this job was submitted successfully.';
const page = htmlPage(`
<section id="pageheader"><div class="container"><div class="row">Job Application for: <h3>${COMPANY}</h3><h2>${JOB} </h2> Reno, NV&nbsp;&nbsp;&nbsp;89501<br></div></div></section>
<form id="form1" method="post" action="./4100200?appsource=HALDENBOARD"><div id="configurableApplicationDefinition"><div id="ca_tabs">
<div id="page1"><div class="displayFieldGroup"><div class="topFieldLabel">First Name<span class="requiredField"> * </span></div><input type="text" id="first" class="inputField" placeholder="First Name" autocomplete="none"></div>
<div class="displayFieldGroup"><div class="topFieldLabel">Last Name<span class="requiredField"> * </span></div><input type="text" id="last" class="inputField" placeholder="Last Name" autocomplete="none"></div></div>
<a class="button button-primary bd-submit-app" href="#">Submit Application</a></div></div></form>
<div id="appComplete" style="display: none"><div id="defaultAppCompleteContent">
        ${DONE}<br>
        <br>
    </div>
    <div id="PANContent" style="display: none"><h4>The first step in completing an application for this job has been completed.</h4><br></div>
    <div id="more-jobs"><a id="more-job-postings" href="#">To see other positions, click here</a><br><br><div id="other-jobs"></div></div></div>
<script>
  document.querySelector('.bd-submit-app').addEventListener('click', (e) => {
    e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1;
    setTimeout(() => { document.getElementById('configurableApplicationDefinition').style.display = 'none'; document.getElementById('appComplete').style.display = ''; }, 400);
  });
  window.__answers = () => ({ first: document.getElementById('first').value, last: document.getElementById('last').value });
</script>`, { title: '' });

const send = async (tabPage) => { await tabPage.click('.bd-submit-app'); await tabPage.waitForFunction(() => document.getElementById('appComplete').style.display === ''); };
export default {
  name: 'BirdDogHR — the application has arrived',
  url: 'https://jobs.ourcareerpages.com/jobapplication/4100200?appsource=HALDENBOARD', page, submits: true, // the applicant presses the button
  expect: { first: 'Jordan', last: 'Testwell' },
  async steps(tab, { problems }) {
    await send(tab.page); await tab.settle({ quiet: 1500 });
    const said = (await tab.engine(() => globalThis.HasanifyPage.thanks())).flat();
    if (!said.length) problems.push(`after sending: "${DONE}" is not taken for a confirmation`);
  },
  async human(tabPage) {
    await tabPage.type('#first', 'Jordan'); await tabPage.type('#last', 'Testwell'); await send(tabPage);
    if (!(await tabPage.evaluate(() => document.body.innerText)).includes(DONE)) throw new Error('the page does not say that the application arrived');
  },
};
