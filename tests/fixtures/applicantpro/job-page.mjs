import { htmlPage } from '../../harness/pages.mjs';

/**
 * ApplicantPro and isolved Hire (the same software): the public page of a job. Copied from live pages of both.
 *  • Applying starts with a one-time code ("How would you like to verify your identity?"): there is no question to answer yet.
 *  • Beside it stands the widget of another service, "Sign Up For Job Alerts!": name, e-mail address, a place the site has already
 *    filled in from the visitor's connection, and panes that are not shown yet, one of them with a box for a resume.
 *    Nobody asked to subscribe, so nothing of it may be filled, and no resume may lie in a pane nobody can see.
 */
const pane = (name, inner) => `<div class="refer-pane" data-pane-name="${name}">${inner}</div>`;
const box = (id, label, name, extra = '') => `<div class="refer-input-container form-group"><label for="${id}" class="refer-hide">${label}</label>
  <input type="text" id="${id}" placeholder="${label.split(' (')[0]}" class="refer-input form-control" name="${name}" ${extra}><div class="refer-error-bubble">You must fill this in.</div></div>`;
const button = (text, cls) => `<button type="button" class="refer-input refer-button ${cls} form-control btn btn-lg btn-block accent">${text}</button>`;
const list = (id, name, first, options) => `<div class="refer-input-container form-group"><label for="${id}" class="refer-hide">${first}</label>
  <select name="${name}" class="refer-input refer-select form-control" id="${id}"><option value="-1" disabled selected>${first}</option>${options.map((o, i) => `<option value="${i}">${o}</option>`).join('')}</select></div>`;
const way = (icon, title, note) => `<button class="w-button secondary w-button--outline size--md identity-choice__option" type="button" aria-label="Continue with ${icon}"><div class="w-flex identity-choice__option-content">
  <span class="identity-choice__option-title">${title}</span><span class="identity-choice__option-subtitle">${note}</span></div></button>`;

const page = ({ company, job, place }) => htmlPage(`
<div id="toaster"></div><div class="container-fixed"><div class="container" id="content_area">
<div class="header header-image" id="headerbar"><img alt="${company}" src="data:,"></div>
<div id="mainArea" class="panel panel-default"><div class="panel-body">
<ul id="menuLinks" class="nav navbar-nav navbar-right"><li><a href="/jobs/">Jobs</a></li><li><a href="/account/login.php?listing_id=4100200&i=0" title="Login to Your Account">Login</a></li></ul>
<div class="row text-left"><div class="col-md-8"><div id="job_detail" class="bootstrap-area"><a href="/jobs/" class="pointer">Back to all jobs</a><h1 class="text-bold">${job}</h1>
  <ul class="job-items"><li class="add-bar"><i>${place}</i></li><li class="add-bar"><i>Full Time</i></li></ul><p>You will turn data into reports the branches can use.</p></div></div>
<div class="col-md-4">
  <div id="inline_auth" class="bootstrap-area"><div id="apply_now" class="inline-auth-apply-anchor" tabindex="-1"><div class="w-flex column inline-auth-card">
    <div class="inline-auth-card__progress" role="progressbar" aria-valuenow="8" aria-valuemin="0" aria-valuemax="100" aria-label="Application progress"></div>
    <h2 class="identity-choice__heading">Apply now</h2><p class="identity-choice__subheading">How would you like to verify your identity?</p>
    ${way('phone number', 'Continue with phone', 'Verify with a one-time text code')}${way('email', 'Continue with email', 'Verify with a one-time code')}
    <p class="inline-auth-card__footer">Powered by isolved Talent Acquisition</p></div></div></div>
  <ul class="list-group" id="job_piper_alerts_widget"><li class="list-group-item text-center"><h3>Sign Up For Job Alerts!</h3></li><li class="list-group-item background-theme">
    <div id="refer-widget"><div class="refer-widget refer-sidebar"><form accept-charset="UTF-8" id="refer-widget-form" method="post" enctype="multipart/form-data">
      <div class="refer-pane refer-active refer-general-pane" data-pane-name="general"><div class="refer-table"><div class="refer-table-row">
        <div class="refer-table-cell">${box('refer-name', 'Name', 'name')}</div><div class="refer-table-cell">${box('refer-email', 'Email', 'email')}</div>
        <div class="refer-table-cell">${box('refer-location', 'Location (city, state or zip code)', 'location')}</div>
        <div class="refer-table-cell"><div class="refer-input-container refer-tos-accept-container form-group"><label for="refer-tos-accept" class="refer-hide">Accept Terms of Service</label>
          <input type="checkbox" id="refer-tos-accept" name="tos-accept"><span>I agree to the <a href="#">terms of service</a> and <a href="#">privacy policy.</a></span></div></div></div></div>
        ${button('Send Me Jobs', 'refer-first-pane-btn')}</div>
      ${pane('optin', `<p>Would you like similar jobs from other employers?</p>${button('Yes, daily!', 'refer-opt-btn')}${button('No, thanks.', 'refer-opt-btn')}<input type="hidden" value="no" id="refer-opt-in" name="opt_in">`)}
      ${pane('title', `<p>Please type the job title you are interested in:</p>${box('refer-title', 'Job title', 'title-input')}${button('Next', 'refer-second-pane-btn')}`)}
      ${pane('resume', `<div class="refer-input-container form-group"><label for="refer-resume-file" class="refer-hide">Resume Input</label><input class="refer-file-label" placeholder="No file has been chosen" disabled id="refer-resume-file">
        <div class="refer-file-input"><span>Select file</span><label for="refer-resume-input" class="refer-hide">Resume File</label><input type="file" class="refer-upload" id="refer-resume-input" name="resume"></div></div>${button('Upload Resume', 'refer-submit-btn')}`)}
      ${pane('phone', `<label for="refer-phone" class="refer-hide">Phone number</label><input type="tel" name="phone" class="refer-input form-control" placeholder="Phone number" id="refer-phone">${button('Yes, why not?', 'refer-phone-btn')}`)}
      ${pane('questionnaire', `${list('refer-education', 'user_attribs[education]', 'Education status', ['In School', 'Graduated', 'Never Attended'])}${list('refer-work', 'user_attribs[current_work]', 'Work status', ['Currently employed', 'Out of work'])}`)}
    </form></div></div></li></ul>
</div></div></div></div></div></div>
<div id="faq_bar"><form id="faq_bar_form" action="javascript:void(0);"><input type="text" name="searchCriteria" id="faq_bar_searchCriteria" placeholder="Search the FAQ here"><button type="button">Go</button></form></div>
<script>
  // The other service fills in the visitor's place a moment later and shows one pane at a time.
  setTimeout(() => { document.getElementById('refer-location').value = 'Reno, NV US'; }, 300);
  document.getElementById('refer-resume-input').addEventListener('change', (e) => { document.getElementById('refer-resume-file').value = e.target.value; });
  window.__answers = () => {
    const q = (id) => document.getElementById(id);
    return { alertName: q('refer-name').value, alertEmail: q('refer-email').value, alertPlace: q('refer-location').value, alertTerms: q('refer-tos-accept').checked ? 'on' : '',
      alertTitle: q('refer-title').value, alertPhone: q('refer-phone').value, alertResume: q('refer-resume-input').files[0]?.name ?? '', faq: q('faq_bar_searchCriteria').value };
  };
</script>`, {
  title: `${job} - ${place.replace(', USA', '')} - ${company} Jobs`,
  head: `<style>.refer-pane { display: none } .refer-pane.refer-active { display: block } .refer-hide { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0) } .refer-error-bubble { display: none } .refer-upload { opacity: 0 }</style>`,
});

const want = { expect: { alertPlace: 'Reno, NV US' }, blank: ['alertName', 'alertEmail', 'alertTerms', 'alertTitle', 'alertPhone', 'alertResume', 'faq'] };
/** The applicant only reads the page. */
const human = async () => { await new Promise((done) => { setTimeout(done, 600); }); };
/** What the assistant says about the page. */
const named = (company, title) => async (tab, { problems }) => {
  const [info] = await tab.engine(() => { globalThis.HasanifyPage.forget(); return globalThis.HasanifyPage.info(); });
  if (info.company !== company) problems.push(`company: expected "${company}", got "${info.company}"`);
  if (info.title !== title) problems.push(`job title: expected "${title}", got "${info.title}"`);
};

export default [
  {
    name: 'ApplicantPro — page of a job with a job-alert widget',
    url: 'https://haldencu.applicantpro.com/jobs/4100200',
    page: page({ company: 'Halden Credit Union', job: 'Reporting Analyst', place: 'Reno, NV, USA' }),
    ...want, human, steps: named('Halden Credit Union', 'Reporting Analyst'),
  },
  {
    name: 'isolved Hire — the same page, filling by itself switched on',
    url: 'https://haldengrid.isolvedhire.com/jobs/4100200',
    page: page({ company: 'Halden Grid', job: 'Reporting Analyst', place: 'Reno, NV, USA' }),
    settings: { autoFillOnKnownATS: true },
    /** Nothing here is an application, so the assistant waits. (It is never asked to fill this page: the check happens before the button is pressed.) */
    before: async (tab) => { await new Promise((done) => { setTimeout(done, 5000); }); tab.byItself = await tab.answers(); },
    steps: async (tab, { problems }) => { for (const [k, v] of Object.entries(tab.byItself)) if (v !== (want.expect[k] ?? '')) problems.push(`${k}: filled without being asked, got "${v}"`); },
    human,
  },
];
