import { htmlPage } from '../../harness/pages.mjs';
import { savedForLater } from '../paychex/_saved.mjs';

/**
 * TriNet Hire: a job with the same title at two employers, both saved for later. The page calls itself "TriNet Applicant Tracking" (og:site_name); the
 * employer only stands in og:title, in the address and behind the logo, as on the live pages (see application.mjs). The form is shortened to three boxes.
 */
const TITLE = 'Data Analyst';
const box = (key, label) => `<div class="form-group"><label class="required" for="${key}">${label}</label> <input autocomplete="off" class="form-control" type="text" name="applicant[${key}]" id="applicant_${key}"></div>`;
const page = (company, path) => htmlPage(`<section id="main" class="container"><header class="clearfix" id="header"><div class="header-top"><a href="/companies/${path}/jobs">${company}</a><div class="header-text">${company}</div></div>
<div class="header-bottom clearfix"><h3 class="job-name">${TITLE}</h3><ul class="job-meta"><li>Austin, TX</li><li><strong>Type:</strong> Full-time</li></ul></div></header>
<aside class="col-md-5"><h2>Apply for this job</h2><form class="new_applicant" id="new_applicant">${box('first_name', 'First name')}${box('last_name', 'Last name')}${box('email', 'Email address')}<input type="submit" name="commit" value="Submit Application" id="apply_candidate"></form></aside></section>
<footer>© TriNet Group, Inc. All rights reserved.</footer>`, { title: TITLE, head: `<meta property="og:site_name" content="TriNet Applicant Tracking"><meta property="og:title" content="${company} | ${TITLE}">` });
const job = (company, path, id) => ({ url: `https://app.trinethire.com/companies/${path}/jobs/${id}-data-analyst`, company, title: TITLE, html: page(company, path) });

export default savedForLater('TriNet Hire — the same job title at two employers, both saved for later', [job('Halden Grid, Inc.', '40100-halden-grid-inc', 100200), job('Bright Harbor', '40200-bright-harbor', 100311)]);
