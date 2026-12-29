import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

/**
 * TriNet Hire (app.trinethire.com/companies/<number>-<company>/jobs/<number>-<title>): job and form on one page.
 * Markup, names, ids, option lists and behaviour follow a live posting and the site's own script:
 *  - the labels point at ids that don't exist (for="first_name", the box is applicant_first_name);
 *  - the street has the label "Location" and the placeholder "Address"; city, state and zip only have placeholders;
 *  - lists are Chosen 1.8 menus (the real library here) over hidden selects;
 *  - the pay box starts at 0, is written as "$ 110,000", and "per hour" stands in front of it;
 *  - the start date can't be typed: clicking the box puts today in it and opens a calendar;
 *  - a resume under 1 KB is refused, any other is sent to the server for a check first;
 *  - the page calls itself "TriNet Applicant Tracking" (og:site_name); the employer is in og:title and in the links.
 * Written anew: autoNumeric and bootstrap-datetimepicker (same behaviour, small). Invented: company and job.
 */
const EMPLOYER = 'Halden Grid, Inc.', JOB = 'Data Analyst';
const LEVELS = ['No answer', 'GED or Equivalent', 'High School', 'Some College', 'College - Associates', 'College - Bachelor of Arts', 'College - Bachelor of Fine Arts', 'College - Bachelor of Science', 'College - Master of Arts', 'College - Master of Fine Arts', 'College - Master of Science', 'College - Master of Business Administration', 'College - Doctorate', 'Medical Doctor', 'Other'];
const YES_NO = [['true', 'Yes'], ['false', 'No']];
const box = (key, label, { type = 'text', hint, group = 'form-group', forId = key, max } = {}) => `<div class="${group}">${label ? `<label class="required" for="${forId}">${label}</label> ` : ''}<input autocomplete="off"${hint ? ` placeholder="${hint}"` : ''} class="form-control"${max ? ` maxlength="${max}" size="${max}"` : ''} type="${type}" name="applicant[${key}]" id="applicant_${key}"></div>`;
const asked = (inner) => `<div class="form-group canned-questions">${inner}</div>`;
const list = (key, label, options) => asked(`<label class="required" for="${key}">${label}</label> <select autocomplete="off" class="form-control chosen-select" data-placeholder="${label}" data-type="select" name="applicant[${key}]" id="applicant_${key}"><option value="" label=" "></option>${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`);
const upload = (wrap, name, id, text) => `<div class="${wrap}-wrap btn btn-default"><input autocomplete="off" type="file" name="${name}" id="${id}"><label>${text}</label></div>`;

const BODY = `<div class="clearfix" id="wrapper"><section id="main" class="container"><header class="clearfix" id="header"><div class="header-top"><a href="/companies/40100-halden-grid-inc/jobs"><img alt="${EMPLOYER}" class="pull-left image-header" src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA="></a><div class="header-links pull-left"><a href="/companies/40100-halden-grid-inc/jobs">Jobs at ${EMPLOYER}</a></div></div>
<div class="header-bottom clearfix"><h3 class="job-name">${JOB}</h3><ul class="job-meta"><li><span class="map-pin-icon"></span> Austin, TX</li><li><strong>Category:</strong> Analytics</li><li><strong>Type:</strong> Full-time</li><li><strong>Min. Experience:</strong> Some Experience</li></ul></div></header>
<div id="container" class="clearfix"><div class="row"><article class="col-md-7"><div class="job-descr content"><div>Keep the dashboards of a power company honest.</div></div></article>
<aside class="col-md-5"><h2>Apply for this job</h2><form autocomplete="off" class="new_applicant" id="new_applicant" enctype="multipart/form-data" action="/companies/40100-halden-grid-inc/jobs/100200-data-analyst" accept-charset="UTF-8" method="post"><input type="hidden" name="_method" value="put"><input type="hidden" name="job_id" id="job_id" value="100200"><input type="hidden" name="applicant[source]" id="applicant_source" value="Our Job Board"><div id="error_explanation" class="hide"></div>
${box('first_name', 'First name')}${box('last_name', 'Last name')}${box('email', 'Email address', { type: 'email' })}${box('address', 'Location', { hint: 'Address' })}
<div class="row form-group">${box('city', '', { hint: 'City', group: 'form-group-city' })}${box('state', '', { hint: 'State', group: 'form-group-state' })}${box('postal', '', { hint: 'Postal', group: 'form-group-postal', max: 50 })}</div>${box('phone', 'Phone number', { max: 50 })}
<div class="form-group"><label class="required" for="applicant_resumes_resume">Resume</label><div id="resume_field">${upload('resume', 'applicant_resumes[resume]', 'applicant_resumes_resume', 'Attach resume')}<div id="resume_file_name" class="name"></div><div id="resume_file_size" class="size"></div><div id="upload-error"></div><div id="loader"><div class="overlay"></div></div></div></div>
<div class="form-group"><label for="attach_other_files_attach_another_file_label">Attach another file</label><div id="attach_another_file_field_1">${upload('attach-another-file', 'attach_other_files[attach_another_file_1]', 'attach_other_files_attach_another_file_1', 'Attach file')}</div></div>
${asked('<label class="required" for="linkedin">What is your Linkedin Profile URL?</label> <input autocomplete="off" placeholder="What is your Linkedin Profile URL?" class="form-control" maxlength="190" size="190" type="text" name="applicant[linkedin]" id="applicant_linkedin">')}
${asked(`<label class="required" for="applicant_cover_letters_cover_letter_label">Attach your Cover Letter - or:</label><div id="cover_letter_field">${upload('cover-letter', 'applicant_cover_letters[cover_letter]', 'applicant_cover_letters_cover_letter', 'Attach Cover Letter')}</div>`)}
${asked('<label class="required" for="cover_letter">Cut and Paste your Cover Letter below:</label> <textarea class="form-control" name="applicant[cover_letter]" id="applicant_cover_letter"></textarea>')}
${asked('<label class="required" for="desired_salary">What are your salary requirements?</label> <div class="checkbox pull-right per-hour-cb"><input name="applicant[is_per_hour]" type="hidden" value="0"><label class="control control--checkbox checkbox-small undefined">per hour<input autocomplete="off" checked_value="false" data-label="per hour" type="checkbox" value="1" name="applicant[is_per_hour]" id="applicant_is_per_hour"><div class="control__indicator"></div></label></div> <input autocomplete="off" placeholder="What are your salary requirements?" class="form-control" maxlength="11" size="11" type="text" value="0.0" name="applicant[desired_salary]" id="applicant_desired_salary">')}
${list('authorize_to_work_us', 'Are you authorized to work in the United States?', YES_NO)}${list('citizen_employment', 'Will you now or in the future require sponsorship for employment visa status (e.g. H-1B status)?', YES_NO)}
${asked('<label class="required" for="earliest_start_date">What is your earliest start date?</label> <div style="position:relative"><input autocomplete="off" class="input-datetimepicker datetimepicker form-control" onkeydown="return false;" type="text" name="applicant[earliest_start_date]" id="applicant_earliest_start_date"></div>')}
${list('over_18', 'Are you 18 years of age or older?', YES_NO)}${list('highest_education', 'What is the highest level of education you’ve obtained?', LEVELS.map((t) => [t, t]))}
<div class="form-group"><input autocomplete="off" type="submit" name="commit" value="Submit Application" id="apply_candidate" class="btn btn-primary col-md-12"></div></form></aside></div></div></section>
<div id="bootbox_linkedin" class="hide"><ul><li class="form-group"><label for="linkedin_url">Linkedin url</label><p class="tag-note">Should be {http://www.linkedin.com/in/string}</p><input autocomplete="off" type="text" name="linkedin" id="linkedin" value="" class="form-control"></li></ul></div></div>
<footer><div id="copyright"><div class="show">© TriNet Group, Inc. All rights reserved.</div></div></footer>`;

const JS = `
$('.chosen-select').chosen({ width: '280px' });
const money = $('#applicant_desired_salary'), plain = () => money.val().replace(/[^\\d.]/g, ''), cents = () => $('#applicant_is_per_hour').is(':checked');
const show = (v) => money.val(v === '' ? '' : '$ ' + Number(v).toLocaleString('en-US', cents() ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }));
show(money.val() || 0); // autoNumeric('init', { aSign: '$ ', mDec: 0 })
money.on('keypress', (e) => { if (e.key.length === 1 && !/[\\d.]/.test(e.key)) e.preventDefault(); }).on('input', () => { const [whole, part] = plain().split('.'); if (whole) money.val('$ ' + Number(whole).toLocaleString('en-US') + (part == null || !cents() ? '' : '.' + part.slice(0, 2))); }).on('focusout', () => show(plain()));
$('#applicant_is_per_hour').on('change', () => show(plain()));
const two = (n) => String(n).padStart(2, '0'), us = (d) => two(d.getMonth() + 1) + '/' + two(d.getDate()) + '/' + d.getFullYear(), day0 = new Date(); day0.setHours(0, 0, 0, 0);
$('.datetimepicker').each(function () { // bootstrap-datetimepicker 4: format MM/DD/YYYY, minDate today, useCurrent
  const input = $(this); let widget = null, month = null, picked = null;
  const parse = (t) => { const m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/.exec(t.trim()); const d = m && new Date(+m[3], m[1] - 1, +m[2]); return d && d >= day0 ? d : null; };
  const set = (d) => { picked = d; input.val(d ? us(d) : ''); if (d) month = new Date(d.getFullYear(), d.getMonth(), 1); };
  const hide = () => { widget?.remove(); widget = null; };
  const draw = () => {
    const first = new Date(month); first.setDate(1 - first.getDay());
    const rows = Array.from({ length: 6 }, (_, w) => '<tr>' + Array.from({ length: 7 }, (_, i) => { const d = new Date(first); d.setDate(first.getDate() + w * 7 + i); return '<td data-action="selectDay" data-day="' + us(d) + '" class="day' + (d.getMonth() !== month.getMonth() ? (d < month ? ' old' : ' new') : '') + (d < day0 ? ' disabled' : '') + (picked && +d === +picked ? ' active' : '') + '">' + d.getDate() + '</td>'; }).join('') + '</tr>').join('');
    widget.html('<div class="datepicker"><div class="datepicker-days"><table class="table-condensed"><thead><tr><th class="prev" data-action="previous"><span class="glyphicon glyphicon-chevron-left" title="Previous Month">&lt;</span></th><th class="picker-switch" data-action="pickerSwitch" colspan="5" title="Select Month">' + month.toLocaleString('en-US', { month: 'long', year: 'numeric' }) + '</th><th class="next" data-action="next"><span class="glyphicon glyphicon-chevron-right" title="Next Month">&gt;</span></th></tr><tr>' + ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => '<th class="dow">' + d + '</th>').join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>');
  };
  input.on('focus', () => { if (widget) return; if (!input.val().trim()) set(day0); month ??= new Date(day0.getFullYear(), day0.getMonth(), 1); widget = $('<div class="bootstrap-datetimepicker-widget dropdown-menu bottom"></div>'); draw(); input.parent().append(widget);
    widget.on('mousedown', (e) => e.preventDefault()).on('click', '[data-action]', function () { const a = $(this).data('action'); if ($(this).hasClass('disabled')) return; if (a === 'next' || a === 'previous') { month = new Date(month.getFullYear(), month.getMonth() + (a === 'next' ? 1 : -1), 1); draw(); } else if (a === 'selectDay') { set(parse($(this).attr('data-day'))); hide(); } }); });
  input.on('change', () => { const t = input.val(); if (!t) return set(null); set(parse(t) ?? picked); }).on('blur', hide);
});
const refuse = (file, message) => { $('#resume_file_name').html(file.name); $('#resume_file_size').html('- ' + file.size + ' B <button type="button" id="remove_resume" class="remove-resume-btn btn btn-link btn-sm">Click here to remove</button><div class="error show"><p class="red">- ' + message + '</p></div>'); };
$('#new_applicant').on('change', '#applicant_resumes_resume', async function () {
  const file = this.files[0]; $('#resume_file_name, #resume_file_size').html(''); if (!file) return;
  if (file.size < 1024) return refuse(file, 'File size is too small (minimum is 1 KB)');
  $('#loader').addClass('loading'); const data = new FormData(); data.append('file', file); data.append('mime_type', file.type);
  await fetch('/deepsecure/upload', { method: 'POST', body: data }); $('#loader').removeClass('loading');
  $('#resume_file_name').html(file.name); $('#resume_file_size').html('- ' + (file.size / 1024).toFixed(1) + ' KB <button type="button" id="remove_resume" class="remove-resume-btn btn btn-link btn-sm">Click here to remove</button>');
}).on('click', '#remove_resume', () => { $('#applicant_resumes_resume').val(''); $('#resume_file_name, #resume_file_size').html(''); });
$('#apply_candidate').on('click', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
window.__answers = () => {
  const out = Object.fromEntries([...new FormData(document.querySelector('#new_applicant'))].filter(([k]) => /^applicant/.test(k)).map(([k, v]) => [k.replace(/^applicant\\[(.+)\\]$/, '$1'), v instanceof File ? v.name : v]));
  return { ...out, resume: $('#resume_field .error').length ? 'refused' : out['applicant_resumes[resume]'], desired_salary: plain(), is_per_hour: $('#applicant_is_per_hour').is(':checked') ? 'per hour' : 'per year', modal: $('#linkedin').val() };
};`;

/** The made-up resume, long enough for a site with a minimum size. */
const LONG = { ...RESUME, dataUrl: `data:application/pdf;base64,${Buffer.concat([Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'), Buffer.from(`\n%${' '.repeat(1500)}\n`)]).toString('base64')}` };
const base = {
  url: 'https://app.trinethire.com/companies/40100-halden-grid-inc/jobs/100200-data-analyst',
  profile: { documents: { resume: LONG } },
  page: () => libPage({
    title: JOB, css: ['chosen-js/chosen.css'], scripts: ['jquery/dist/jquery.js', 'chosen-js/chosen.jquery.js'], body: BODY, js: JS,
    head: `<meta property="og:site_name" content="TriNet Applicant Tracking"><meta property="og:title" content="${EMPLOYER} | ${JOB}"><style>.hide{display:none}#container .row{display:flex;gap:24px}article{width:55%}aside{width:380px}.form-group{margin:10px 0}label.required:after{content:" *"}.form-control{width:100%;box-sizing:border-box;padding:6px}.row.form-group{display:flex;gap:6px}.resume-wrap,.attach-another-file-wrap,.cover-letter-wrap{position:relative;display:inline-block;border:1px solid #999;padding:6px 10px;overflow:hidden}.btn input[type=file]{position:absolute;inset:0;opacity:0}.per-hour-cb{float:right}.bootstrap-datetimepicker-widget{position:absolute;z-index:9;background:#fff;border:1px solid #999;padding:4px}.day{padding:4px;cursor:pointer}.disabled{color:#bbb}</style>`,
  }),
  routes: { '/deepsecure/upload': { body: '{"success":true,"type":"file","data":"","encoding":"base64"}', type: 'application/json', delay: 400 } },
};
const RIGHT = {
  first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', address: /^1200 Barton Springs Rd,? (Apt|Unit|#) ?4B$/i, city: 'Austin', state: /^(Texas|TX)$/, postal: '78704', phone: /512\D*555\D*0143/,
  resume: 'Jordan_Testwell_Resume.pdf', linkedin: /linkedin\.com\/in\/jordan-testwell-example/, cover_letter: /analytics team/, desired_salary: '110000', is_per_hour: 'per year', authorize_to_work_us: 'true', citizen_employment: 'false', earliest_start_date: '03/15/2027', over_18: 'true', highest_education: 'College - Master of Science',
};
const blank = ['modal', 'attach_other_files[attach_another_file_1]', 'applicant_cover_letters[cover_letter]'];

/** Scrolled to the middle first: opened at the very bottom of the window, the page jumps while the mouse button is down. */
const middle = (page, at) => page.$eval(at, (el) => el.scrollIntoView({ block: 'center' }));
const choose = async (page, key, text) => { await middle(page, `#applicant_${key}_chosen`); await page.click(`#applicant_${key}_chosen .chosen-single`); await page.waitForSelector(`#applicant_${key}_chosen.chosen-with-drop`); await page.keyboard.type(text); await page.keyboard.press('Enter'); };
const retype = async (page, key, text) => { await page.click(`#applicant_${key}`, { count: 3 }); await page.keyboard.type(text); };
async function pickDay(page, day, title) {
  await middle(page, '#applicant_earliest_start_date');
  await page.click('#applicant_earliest_start_date');
  for (let i = 0; i < 24 && await page.$eval('.picker-switch', (n) => n.textContent) !== title; i++) await page.click('th.next');
  await page.click(`td[data-day="${day}"]:not(.old, .new)`);
}
async function byHand(page) {
  for (const [key, text] of [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['address', '1200 Barton Springs Rd, Apt 4B'], ['city', 'Austin'], ['state', 'TX'], ['postal', '78704'], ['phone', '(512) 555-0143'], ['linkedin', 'https://www.linkedin.com/in/jordan-testwell-example'], ['cover_letter', 'I would love to help your analytics team grow.']]) await page.type(`#applicant_${key}`, text);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-test-files-')), file = path.join(dir, LONG.fileName);
  fs.writeFileSync(file, Buffer.from(LONG.dataUrl.split(',')[1], 'base64'));
  await (await page.$('#applicant_resumes_resume')).uploadFile(file);
  await page.waitForSelector('#remove_resume');
  await retype(page, 'desired_salary', '110000');
  for (const [key, text] of [['authorize_to_work_us', 'Yes'], ['citizen_employment', 'No'], ['over_18', 'Yes'], ['highest_education', 'College - Master of Science']]) await choose(page, key, text);
  await pickDay(page, '03/15/2027', 'March 2027');
}

const CHANGED = { ...RIGHT, city: 'Round Rock', linkedin: '', desired_salary: '52.50', is_per_hour: 'per hour', over_18: 'true', highest_education: 'No answer', earliest_start_date: '04/01/2027' };
async function change(page) {
  await retype(page, 'city', 'Round Rock');
  await page.click('#applicant_linkedin', { count: 3 }); await page.keyboard.press('Backspace');
  await page.click('.per-hour-cb label'); await retype(page, 'desired_salary', '52.50'); await page.keyboard.press('Tab');
  await choose(page, 'highest_education', 'No answer');
  await pickDay(page, '04/01/2027', 'April 2027');
}

export default [{
  ...base, name: 'TriNet Hire — application on the job page', expect: RIGHT, blank,
  async steps(tab, { problems }) {
    const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.company !== EMPLOYER) problems.push(`company: expected "${EMPLOYER}", got "${info.company}"`);
    if (info.title !== JOB) problems.push(`job title: expected "${JOB}", got "${info.title}"`);
  },
  human: byHand,
}, {
  ...base, name: 'TriNet Hire — changed and emptied answers stay',
  // Street and sponsorship are the first page's business.
  expect: { ...CHANGED, address: () => true, citizen_employment: () => true }, blank,
  async steps(tab, { check }) {
    await change(tab.page);
    await tab.settle({ quiet: 2500 });
    const mine = { ...CHANGED, address: () => true, citizen_employment: () => true };
    await check({ expect: mine }, 'changed by hand');
    await tab.fill();
    await check({ expect: mine }, 'Autofill pressed again');
  },
  async human(page) { await byHand(page); await change(page); },
}];
