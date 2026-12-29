/**
 * WP Job Manager, the WordPress job board plug-in, on a regional job board that lists other firms' jobs. The job page (company
 * block, meta list, button, closed details), the boxes of every kind, the calendar and the data for search engines follow
 * the plug-in's own public templates and scripts (plugins.svn.wordpress.org); meta list, company, button and that data were also
 * seen on one live job page (jobs.blog, which sends its applicants elsewhere). No live form was seen. From memory: the
 * frame of the application form (paid add-on "Applications") with its names, and the line of text after sending.
 *
 *  • The form is closed until "Apply for job" is pressed.
 *  • A list of radio buttons starts on its FIRST choice, whatever that says: "Yes" is ticked before anybody answered. A list to
 *    pull down has no empty choice either. The question's label points at an id that no radio button has.
 *  • The date box belongs to jQuery UI and speaks the site's own date format ("March 15, 2027"), which nothing on the page says.
 *    It is called "…-datepicker" and not used by the server; what counts is a hidden box behind it. The calendar fills
 *    that one when a day is clicked or when a key goes up and it understood the text.
 *  • The page is the job board's, the employer stands in the company block.
 *  • Sending is a full page load; the same job page comes back, with a line of text on top and the form closed again.
 */
import { libPage, styles } from '../../harness/pages.mjs';
import { byHand, cv, mustAskAbout, mustKnow, retype, sends, wordpress } from '../wordpress/_site.mjs';

const field = (key, q, control, { req, note = '' } = {}) => `<fieldset class="fieldset-${key}"><label for="${key}">${q}${req ? '' : ' <small>(optional)</small>'}</label><div class="field ${req ? 'required-field' : ''}">${control}${note ? `<small class="description">${note}</small>` : ''}</div></fieldset>`;
const text = (key, q, o = {}) => field(key, q, `<input type="text" class="input-text" name="${key}" id="${key}" placeholder="" value="" maxlength="" ${o.req ? 'required' : ''} />`, o);
const area = (key, q, hint, o = {}) => field(key, q, `<textarea cols="20" rows="3" class="input-text" name="${key}" id="${key}" placeholder="${hint}" maxlength="" ${o.req ? 'required' : ''}></textarea>`, o);
const radio = (key, q, options, o) => field(key, q, options.map((v, k) => `<label><input type="radio" name="${key}" value="${v.toLowerCase()}"${k ? '' : ' checked="checked"'} /> ${v}</label><br/>`).join('\n'), o);
const select = (key, q, options, o = {}) => field(key, q, `<select name="${key}" id="${key}" ${o.req ? 'required' : ''} autocomplete="off">${options.map((v) => `<option value="${v.toLowerCase().replace(/ /g, '-')}">${v}</option>`).join('')}</select>`, o);
const date = (key, q, o) => field(key, q, `<input type="text" class="input-date job-manager-datepicker" name="${key}" id="${key}" placeholder="" value=""  />`, o);
const tick = (key, q, note, o) => field(key, q, `<input type="checkbox" class="input-checkbox" name="${key}" id="${key}" value="1" required /><small class="description">${note}</small>`, o);
const upload = field('application_attachment', 'Upload CV', '<div class="job-manager-uploaded-files"></div><input type="file" class="input-text" data-file_types="pdf|doc|docx" accept=".pdf,.doc,.docx" required multiple name="application_attachment[]" id="application_attachment" placeholder="" /><small class="description">Upload your CV/resume or any other relevant file. Max. file size: 64 MB.</small>', { req: true });
const YN = ['Yes', 'No'], req = { req: true };

const form = `<form class="job-manager-application-form job-manager-form" method="post" enctype="multipart/form-data" action="/job/maple-street-dental-duluth-4-front-desk-coordinator/">
${text('candidate_name', 'Full name', req)}${text('candidate_email', 'Email address', req)}${text('phone-number', 'Phone number', req)}
${area('application_message', 'Message', 'Your cover letter/message sent to the employer', req)}
${radio('are-you-authorized-to-work-in-the-united-states', 'Are you authorized to work in the United States?', YN, req)}
${radio('will-you-need-visa-sponsorship', 'Will you now or in the future need visa sponsorship?', YN, req)}
${radio('have-you-been-convicted-of-a-felony', 'Have you been convicted of a felony?', YN, req)}
${select('how-did-you-hear-about-this-job', 'How did you hear about this job?', ['Newspaper', 'Radio', 'LinkedIn', 'A friend'], req)}
${date('earliest-start-date', 'Earliest start date')}${text('linkedin-profile', 'LinkedIn profile')}${upload}
${tick('privacy', 'Privacy', 'I agree that Northshore Jobs passes my details on to the employer.', req)}
<p><input type="submit" class="button wp_job_manager_send_application_button" value="Send application" /><input type="hidden" name="wp_job_manager_send_application" value="1" /><input type="hidden" name="job_id" value="871" /></p></form>`;

const job = (sent) => `<div class="single_job_listing">${sent ? '<p class="job-manager-message">Your job application has been submitted successfully.</p>' : ''}
<ul class="job-listing-meta meta"><li class="job-type full-time">Full Time</li><li class="location"><a class="google_map_link" href="https://maps.google.com/maps?q=Duluth" target="_blank">Duluth, MN</a></li><li class="date-posted"><time datetime="2026-12-20">Posted 1 week ago</time></li></ul>
<div class="company"><img class="company_logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" alt="Maple Street Dental" /><div class="company_header"><p class="name"><a class="website" href="https://www.maplestreetdental.example/" rel="nofollow">Website</a><strong>Maple Street Dental</strong></p><p class="tagline">Family dentistry since 1994</p></div></div>
<div class="job_description"><p>You greet our patients and keep the calendar in order.</p></div>
<div class="job_application application"><input type="button" class="application_button button" value="Apply for job" /><div class="application_details">${form}</div></div></div>`;
const about = `<script type="application/ld+json">${JSON.stringify({ '@context': 'http://schema.org/', '@type': 'JobPosting', datePosted: '2026-12-20T09:00:00-06:00', title: 'Front Desk Coordinator', description: '<p>You greet our patients and keep the calendar in order.</p>', employmentType: ['FULL_TIME'], hiringOrganization: { '@type': 'Organization', name: 'Maple Street Dental', sameAs: 'https://www.maplestreetdental.example/' }, identifier: { '@type': 'PropertyValue', name: 'Maple Street Dental', value: 'https://www.northshorejobs.org/?post_type=job_listing&p=871' }, jobLocation: { '@type': 'Place', address: 'Duluth, MN' }, directApply: true })}</script>`;
const site = `<script>jQuery(($) => {
  $.datepicker.setDefaults({ closeText: 'Close', currentText: 'Today', nextText: 'Next', prevText: 'Previous', dateFormat: 'MM d, yy', firstDay: 1, isRTL: false });
  $('.application_details').hide();
  $('.job-manager-application-form').on('submit', function () { setTimeout(() => this.submit()); }); // the test page holds every send back once
  $(document.body).on('click', '.job_application .application_button', function () { $(this).parents('.job_application').find('.application_details').first().slideToggle(400); });
  $('input.job-manager-datepicker').each(function () { const $box = $(this), $sent = $('<input />', { type: 'hidden', name: $box.attr('name') }).insertAfter($box); $box.attr('name', $box.attr('name') + '-datepicker').on('keyup', () => { if ($box.val() === '') $sent.val(''); }).datepicker({ altFormat: 'yy-mm-dd', altField: $sent }); });
});</script>`;
const map = { name: 'candidate_name', email: 'candidate_email', phone: 'phone-number', letter: 'application_message', authorized: 'are-you-authorized-to-work-in-the-united-states', sponsorship: 'will-you-need-visa-sponsorship', felony: 'have-you-been-convicted-of-a-felony', source: 'how-did-you-hear-about-this-job', start: 'earliest-start-date', shown: 'earliest-start-date-datepicker', linkedin: 'linkedin-profile', cv: 'application_attachment[]', privacy: 'privacy' };
const SCRIPTS = ['jquery/dist/jquery.min.js', 'jquery-ui-dist/jquery-ui.min.js'];
const page = (sent) => wordpress({ site: 'Northshore Jobs', title: 'Front Desk Coordinator', body: job(sent), head: `${styles('jquery-ui-dist/jquery-ui.min.css')}<style>fieldset{border:0;padding:0;margin:0 0 12px}fieldset>label{display:block;font-weight:700}.company_logo{width:40px;height:40px}</style>`, foot: about + SCRIPTS.map((s) => `<script src="/lib/${s}"></script>`).join('') + site + sends(map, '.job-manager-application-form') });

const path = '/job/maple-street-dental-duluth-4-front-desk-coordinator/';
const mine = { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, letter: /analytics team grow/, authorized: 'yes', sponsorship: 'no', source: 'linkedin', start: '2027-03-15', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', cv: 'Jordan_Testwell_Resume.pdf' };
const open = async (p) => { await p.click('.application_button'); await p.waitForFunction(() => document.querySelector('.application_details').getBoundingClientRect().height > 300 && !document.querySelector('.application_details').style.overflow, { timeout: 5000 }); };

export default {
  name: 'WP Job Manager — a job of another firm on a regional job board, form behind a button',
  url: `https://www.northshorejobs.org${path}`,
  page: () => ({ routes: { ...libPage({ scripts: SCRIPTS, body: '' }).routes, [path]: (req) => ({ body: page(req.method() === 'POST'), type: 'text/html; charset=utf-8' }) } }),
  submits: true,
  before: (tab) => open(tab.page),
  expect: Object.fromEntries(['name', 'email', 'phone', 'letter', 'start', 'linkedin', 'cv', 'privacy'].map((k) => [k, ''])),
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: mine, blank: ['privacy'] }, 'first Autofill');
    await mustKnow(tab, problems, { company: 'Maple Street Dental', title: 'Front Desk Coordinator' });
    await mustAskAbout(tab, problems, /felony/i, 'the site ticked "Yes, convicted of a felony" by itself');
    await retype(p, '#phone-number', '5125550188');
    await retype(p, '#linkedin-profile', '');
    await p.click('[name="will-you-need-visa-sponsorship"][value="yes"]');
    await p.click('[name="have-you-been-convicted-of-a-felony"][value="no"]'); // the list named it; sending is held while nobody looked at it
    await tab.settle();
    await tab.fill();
    await check({ expect: { phone: '5125550188', linkedin: '', sponsorship: 'yes' } }, 'corrected and emptied answers, Autofill pressed again');
    await p.click('#privacy');
    await Promise.all([p.waitForNavigation(), p.click('.wp_job_manager_send_application_button')]);
    await new Promise((r) => setTimeout(r, 2500));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].company !== 'Maple Street Dental' || apps[0].title !== 'Front Desk Coordinator') problems.push(`tracker: expected one application for Maple Street Dental, got ${JSON.stringify(apps.map((a) => [a.company, a.title, a.status]))}`);
  },
  async human(p) {
    await open(p);
    await byHand(p, { '#candidate_name': 'Jordan Testwell', '#candidate_email': mine.email, '#phone-number': '5125550143', '#application_message': 'I would love to help your analytics team grow.', '[name="will-you-need-visa-sponsorship"][value="no"]': true, '[name="have-you-been-convicted-of-a-felony"][value="no"]': true, '#how-did-you-hear-about-this-job': 'LinkedIn', '#linkedin-profile': mine.linkedin, '#application_attachment': cv() });
    await p.click('#earliest-start-date');
    await p.keyboard.type('March 15, 2027');
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => !document.querySelector('#ui-datepicker-div')?.offsetHeight, { timeout: 3000 });
    const got = await p.evaluate(() => window.__answers());
    if (got.start !== '2027-03-15' || got.shown !== 'March 15, 2027') throw new Error(`the date did not arrive: ${JSON.stringify(got)}`);
    await p.click('#privacy');
    await Promise.all([p.waitForNavigation(), p.click('.wp_job_manager_send_application_button')]);
  },
};
