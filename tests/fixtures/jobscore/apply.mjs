import { htmlPage } from '../../harness/pages.mjs';
import { clickText } from '../bamboohr/_person.mjs';

/**
 * JobScore application form (careers.jobscore.com/apply_flow/standard_applications/apply).
 * Markup, names, option lists and behaviour from a live form and its public scripts:
 *  - the site's own autocomplete hints are wrong: "Phone" says "email", "Street
 *    Address 2" says "street-address" like the first line, "City" "address-level2s".
 *    A person goes by the visible labels;
 *  - the server preselects the country it thinks the visitor is in. For "US" there is
 *    a list of states, for every other country a text box; both write into the hidden
 *    candidate_card[home_state];
 *  - "How did you first hear about us?" opens a second menu ("Which Social Network?");
 *    only the visible menus of that box are sent;
 *  - employment and education are closed until "Type in your … history" is pressed;
 *    the rows then come from the server and have no labels, only placeholders;
 *  - the answers are collected by script from those boxes, not posted by the browser.
 * jQuery and the Froala editor are replaced by plain JavaScript; countries, states and
 * job boards are shortened. The resume lives on a page of its own (see resume.mjs).
 * The site ends with a registration: nobody but the applicant may choose a password.
 */
const opts = (list, chosen) => list.map(([v, t]) => `<option value="${v}"${v === chosen ? ' selected="selected"' : ''}>${t}</option>`).join('');
const STATES = [['', '- select -'], ['AK', 'Alaska'], ['AL', 'Alabama'], ['AR', 'Arkansas'], ['CA', 'California'], ['CO', 'Colorado'], ['FL', 'Florida'], ['GA', 'Georgia'], ['NY', 'New York'], ['OK', 'Oklahoma'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['WA', 'Washington']];
const COUNTRIES = [['AF', 'Afghanistan (افغانستان)'], ['AR', 'Argentina'], ['CA', 'Canada'], ['DE', 'Germany (Deutschland)'], ['IN', 'India (भारत)'], ['IE', 'Ireland'], ['MX', 'Mexico (México)'], ['GB', 'United Kingdom'], ['ZW', 'Zimbabwe']];
const box = (label, name, hint, required, cls = '') => `<div class="js-col-md-6"><div class="js-form-group"><label class="js-control-label${required ? ' js-required' : ''}" for="candidate_card_${name}">${label}:</label><input autocomplete="${hint}" class="${cls}js-form-field" type="text" name="candidate_card[${name}]" id="candidate_card_${name}"></div></div>`;
const menu = (label, name, list, required, wrap = 'class="js-col-md-6"', chosen) => `<div ${wrap}><div class="js-form-group"><label for="candidate_card_${name}" class="js-control-label${required ? ' js-required' : ''}"> ${label} </label><select id="candidate_card_${name}" name="candidate_card[${name}]" class="js-form-field">${opts(list, chosen)}</select></div></div>`;
const history = (kind, title) => `<div class="js-section js-section-${kind}" data-form="${kind}"><div class="js-area-container ${kind} in-place-edit" data-display="preview"><div class="js-row"><div class="js-col-xs-6 js-area-heading">${title}</div><div class="js-col-xs-6 js-no-header-label-container"><label class="js-required">${title}:</label></div><div class="js-col-xs-6"><div class="js-edit"><a href="#" class="js-link-edit-area-toggler" data-context="edit-area-data">edit</a></div></div></div>
<div class="js-row" data-context="area-content"><div class="js-alert js-alert-warning"><div class="js-alert-message">Your ${title.toLowerCase()} history will be reviewed before your resume. <a href="#" data-context="edit-area-data">Type in your ${title.toLowerCase()} history ››</a></div></div></div></div></div>`;

const SOURCES = [['', '- select -'], ['68', 'Company Website'], ['69', 'Job Board'], ['278', 'Referral'], ['312', 'Social Network'], ['67', 'Email'], ['161', 'Other']];
const NETWORKS = ['Facebook', 'Instagram', 'LinkedIn', 'Reddit', 'TikTok', 'X', 'YouTube'], BOARDS = ['Adzuna', 'Glassdoor', 'Indeed', 'Jooble', 'Monster', 'ZipRecruiter'];
const named = (list) => [['', '- select -'], ...list.map((x) => [x, x])];
const QUESTIONS = `<div class="js-section-questions"><div class="js-area-container source"><div class="js-area-heading">Questions</div><div class="js-custom-questions-area"><div class="js-row js-custom-question-row">
<div class="js-col-md-6"><div class="js-form-group"><span id="source"><label for="candidate_card_source_id" class="js-control-label js-required"> How did you first hear about us? </label><div class="control"><select id="candidate_card_source_id" name="candidate_card[source_id]" class="js-form-field">${opts(SOURCES)}</select></div></span></div></div>
${menu('Which Social Network?', 'source_social_network_name', named(NETWORKS), 1, 'class="js-col-md-6 js-hide referral-source" id="source_social_network"')}
${menu('Which Job Board?', 'source_board_name', named(BOARDS), 1, 'class="js-col-md-6 js-hide referral-source" id="source_board"')}
<div class="js-col-md-6 js-hide referral-source" id="source_other"><div class="js-form-group"><label class="js-control-label js-required" for="candidate_card_source_other">Details:</label><input size="25" maxlength="40" class="js-form-field" type="text" name="candidate_card[source_other]" id="candidate_card_source_other"></div></div>
<div class="js-hide referral-source" id="source_referral"><div class="js-col-md-6"><div class="js-form-group"><label for="candidate_card_source_referral_email" class="js-control-label js-required"> Email: </label><input class="js-form-field" autocomplete="off" type="email" name="candidate_card[source_referral_email]" id="candidate_card_source_referral_email"></div></div></div>
${menu('Work Authorization:', 'work_authorization2016_id', [['', '- select -'], ['380', 'United States Citizen or Permanent Resident'], ['381', 'US Work Visa Holder'], ['382', 'No Visa: Seeking Work Authorization']])}
${menu('Visa Type:', 'work_authorization_visa_type_id', [['', '- select -'], ['1', 'H-1B'], ['5', 'L-1'], ['9', 'TN'], ['19', 'Other']], 0, 'class="js-col-md-6 hide" data-context="visa_type_container"')}
${menu('Security Clearance:', 'security_clearance_id', [['40', 'None Specified'], ['41', 'No Clearance'], ['42', 'Active Confidential'], ['43', 'Active Secret'], ['44', 'Active Top Secret'], ['123', 'Active Top Secret SCI'], ['45', 'Inactive Confidential'], ['46', 'Inactive Secret'], ['47', 'Inactive Top Secret']])}
<hr class="js-horizontal-divider"><div class="js-col-md-12"><div class="js-form-group">Applicants are requested (but not required) to complete this personal data for government reporting.</div></div>
${menu('Gender:', 'gender_id', [['125', "I don't wish to answer"], ['126', 'Female'], ['127', 'Male']])}
${menu('Race:', 'race_id', [['131', "I don't wish to answer"], ['132', 'White (Not of Hispanic Origin)'], ['133', 'Black or African American (Not of Hispanic Origin)'], ['134', 'Hispanic or Latino'], ['135', 'Asian (Not of Hispanic Origin)'], ['136', 'Pacific Islander (Not of Hispanic Origin)'], ['137', 'American Indian (Not of Hispanic Origin)'], ['297', 'Two or more races (Not of Hispanic Origin)']])}
${menu('Veteran status:', 'veteran2014_id', [['1', 'Decline to Identify'], ['2', 'Disabled Veteran'], ['3', 'Recently separated Veteran'], ['4', 'Active duty, wartime, or campaign badge Veteran'], ['6', 'One or more classifications of protected Veterans listed above'], ['7', 'Other protected Veteran'], ['8', 'I am not a Protected Veteran']])}
${menu('Disability status:', 'disability2014_id', [['1', 'I do not want to answer'], ['2', 'Yes, I have a disability, or have had one in the past'], ['3', 'No, I do not have a disability and have not had one in the past']])}
</div></div></div></div>`;

const SCRIPT = `
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], shown = (el) => el.getClientRects().length > 0;
const setState = () => { $('#candidate_card_home_state').value = $$('.home-state-fieldset-container :is(input, select)').find(shown)?.value ?? ''; };
function countryChanged() { const us = $('#candidate_card_home_country').value === 'US'; $('#state_us').style.display = us ? '' : 'none'; $('#region_international').style.display = us ? 'none' : ''; setState(); }
$('#candidate_card_home_country').addEventListener('change', countryChanged); for (const id of ['state_us', 'region_international']) $('#candidate_card_home_' + id).addEventListener('change', setState); countryChanged();
const sourceChanged = () => { for (const el of $$('.referral-source')) el.style.display = 'none'; const show = { 67: 'source_referral', 278: 'source_referral', 69: 'source_board', 312: 'source_social_network', 161: 'source_other' }[$('#candidate_card_source_id').value]; if (show) $('#' + show).style.display = 'block'; };
$('#candidate_card_source_id').addEventListener('change', sourceChanged); sourceChanged();
$('#candidate_card_work_authorization2016_id').addEventListener('change', (e) => $('[data-context=visa_type_container]').classList.toggle('hide', e.target.value !== '381'));
const years = (first, extra, from) => '<option value="">' + first + '</option>' + extra + Array.from({ length: from - 1969 }, (_, i) => '<option value="' + (from - i) + '">' + (from - i) + '</option>').join('');
const group = (html, cls = '') => '<div class="js-form-group ' + cls + '">' + html + '</div>';
const rows = {
  experience: () => { const w = document.createElement('div'); w.className = 'employer_wrapper'; w.innerHTML = '<div class="js-row js-experience-row" data-context="experience-row"><div class="js-employer-title-container" data-context="employer-title-container"><div class="js-col-xs-12" data-context="employer-title-field">' + group('<input tabindex="0" class="js-form-field" name="employer" size="30" value="" placeholder="Employer" type="text">') + '</div></div><div class="js-col-xs-12"><div class="js-row js-period-selector-container"><div class="js-col-xs-6">' + group('<select tabindex="0" class="js-form-field" name="position_start_date" data-selected="">' + years('Start', '', 2026) + '</select>') + '</div><div class="js-col-xs-6 js-end-date">' + group('<select tabindex="0" class="js-form-field" name="position_end_date" data-selected="">' + years('End', '<option value="to_present">pres</option>', 2026) + '</select>') + '</div></div></div><div class="js-col-xs-12">' + group('<input tabindex="0" class="js-form-field" name="title" size="30" value="" type="text" placeholder="Title">', 'js-job-title-input-container') + '</div></div>'; $('#work-experience').append(w); },
  education: () => { const w = document.createElement('div'); w.className = 'js-row js-education-row'; w.innerHTML = '<div class="js-col-xs-12">' + group('<input id="education_school_name" name="school_name" class="js-form-field" type="text" value="" placeholder="School">') + '</div><div class="js-col-xs-12"><div class="js-row js-period-selector-container"><div class="col-xs-5">' + group('<select class="js-form-field" id="education_graduation_date_1i" name="graduation_date(1i)">' + years('Year', '', 2030) + '</select><input id="education_graduation_date_3i" name="graduation_date(3i)" value="1" type="hidden"><input id="education_graduation_date_2i" name="graduation_date(2i)" value="5" type="hidden">') + '</div><div class="col-xs-7">' + group('<select id="education_degree_id" class="js-form-field" name="degree_id"><option value="">no degree</option>' + [[197, 'Certification'], [129, 'Some High School'], [62, 'High School'], [198, 'Vocational'], [63, 'Associates'], [130, 'Some College'], [64, 'Bachelors'], [199, 'Some Post Graduate'], [65, 'Masters'], [67, 'Professional (MD, JD, etc.)'], [66, 'PhD'], [200, 'Postdoctorate']].map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('') + '</select>') + '</div></div></div><div class="js-col-xs-12">' + group('<input id="education_degree_major" class="js-form-field" type="text" value="" size="30" name="degree_major" placeholder="Major">', 'js-major-input-container') + '</div>'; $('#education-list').append(w); },
};
document.addEventListener('click', async (e) => {
  const open = e.target.closest('[data-context=edit-area-data]'), add = e.target.closest('#add_employer, #add_edu_button'); if (!open && !add) return; e.preventDefault();
  if (add) return rows[add.id === 'add_employer' ? 'experience' : 'education']();
  const section = open.closest('[data-form]'), kind = section.dataset.form; section.innerHTML = await (await fetch('/apply_flow/forms/' + kind)).text(); rows[kind]();
});
window.__answers = () => {
  const out = { cover_letter: $('.fr-element').innerText.trim(), password: $('#password').value, network_opt_in: $('#candidate_network_opt_in').checked }, key = (el) => /candidate_card\\[(\\w+)\\]/.exec(el.name)?.[1];
  for (const el of $$('.contact.js-area-container :is(input, select)')) if (key(el)) out[key(el)] = el.value;
  for (const el of $$('.js-area-container.source :is(input, select)').filter(shown)) if (key(el)) out[key(el)] = el.value;
  $$('.employer_wrapper').forEach((w, i) => { for (const el of $$(':is(input, select)', w)) out['job' + (i + 1) + '.' + el.name] = el.value; });
  $$('.js-education-row').forEach((w, i) => { for (const el of $$(':is(input, select):not([type=hidden])', w)) out['school' + (i + 1) + '.' + el.name] = el.value; });
  return out;
};`;

const page = (country) => htmlPage(`<div id="js-jobseeker" class="js js-jobseeker js-job-app-v2 js-apply-flow"><div class="js-wrapper"><h2 class="js-breadcrumb">Data Analyst &gt; Halden Grid &gt; Remote</h2>
<form id="newApplication" autocomplete="off" action="/apply_flow/applications" accept-charset="UTF-8" method="post"><input type="hidden" name="job_id" id="job_id" value="k3wQ">
<div class="js-section-resume"><div class="js-area-container"><div class="js-area-heading"><span>Resume</span></div><div class="js-row js-fieldset-add-resume" data-context="add-resume"><a class="js-btn js-btn-iconed js-icon-attachment" id="resume" data-context="save-data" href="/apply_flow/resume_import/new?from=unregistered_apply&amp;job_id=k3wQ">Add Resume</a></div></div></div>
<div class="js-section-cover-letter"><div class="js-area-container cover-letter"><div class="js-area-heading"><span>Cover Letter</span></div><div class="js-indented-group"><div class="fr-box fr-basic fr-top" role="application"><div class="fr-toolbar fr-desktop fr-top"><button id="bold-1" type="button" tabindex="-1" title="Bold (Ctrl+B)" class="fr-command fr-btn"><span class="fr-sr-only">Bold</span></button><button id="italic-1" type="button" tabindex="-1" title="Italic (Ctrl+I)" class="fr-command fr-btn"><span class="fr-sr-only">Italic</span></button></div><div class="fr-wrapper show-placeholder"><div class="fr-element fr-view" contenteditable="true" aria-disabled="false" spellcheck="true"><br></div><span class="fr-placeholder"></span></div></div><textarea name="cover_letter" id="cover_letter" style="display:none"></textarea></div></div></div>
<div class="js-section-contact"><div class="js-area-container contact"><div class="js-area-heading js-legend-contact"> Contact </div><div class="left-label-sm"><div class="js-row js-my-links-row">
${box('First Name', 'first_name', 'given-name', 1)}${box('Last Name', 'last_name', 'family-name', 1)}${box('Email', 'home_email', 'email', 1)}${box('Phone', 'home_phone', 'email', 1)}${box('Street Address', 'home_street1', 'street-address', 0, 'address_input ')}${box('Street Address 2', 'home_street2', 'street-address', 0, 'address_input ')}${box('City', 'home_city', 'address-level2s')}
<div class="js-col-md-6 home-state-fieldset-container"><div class="js-form-group"><label id="label-region" class="js-control-label " for="candidate_card_home_state_us"> State or Province: </label><input autocomplete="off" type="hidden" name="candidate_card[home_state]" id="candidate_card_home_state"><div id="state_us"><select id="candidate_card_home_state_us" class="js-form-field" autocomplete="address-level1">${opts(STATES)}</select></div><div id="region_international" style="display:none;"><input class="js-form-field" name="" autocomplete="address-level1" type="text" id="candidate_card_home_region_international"></div></div></div>
<div class="js-col-md-6"><div class="js-form-group"><label for="candidate_card_home_postal_code" class="js-control-label js-required"><div id="label-zip" class="js-required" data-context="label-zip">Zip:</div><span id="label-postal-code" style="display:none;">Zip or Postal Code:</span></label><input class="js-form-field" autocomplete="postal-code" type="text" name="candidate_card[home_postal_code]" id="candidate_card_home_postal_code"></div></div>
<div class="js-col-md-6" data-context="home-country-select-container"><div class="js-form-group"><label class="js-control-label js-required" for="candidate_card_home_country">Country:</label><select autocomplete="country-name" class="js-form-field" name="candidate_card[home_country]" id="candidate_card_home_country"><option value="US">United States</option><option disabled="disabled" value="">────────────────────────</option>${opts(COUNTRIES, country)}</select></div></div>
</div><div class="js-row js-fieldset-add-my-links"><a id="add-link-select" class="js-btn js-btn-iconed js-icon-link">Add online profile link</a></div></div></div></div>
${history('experience', 'Employment')}${history('education', 'Education')}${QUESTIONS}</form>
<div class="js-section-create-password"><div class="js-area-container"><div class="js-area-heading">JobScore Registration</div><div class="js-row"><label class="js-control-label js-required" for="password">Password:</label><input type="password" name="password" id="password" class="password js-form-field" autocomplete="new-password"></div><label for="candidate_network_opt_in"><input type="checkbox" name="candidate[network_opt_in]" id="candidate_network_opt_in" value="1" checked="checked"> Recommend me for jobs at other employers.</label></div></div>
<div id="navButtons"><button type="submit" class="js-btn js-btn-large" form="newApplication">Submit</button></div></div></div><script>${SCRIPT}</script>`,
{ title: 'Application to Data Analyst job at Halden Grid', head: '<style>body{font:14px Arial;background:#f1f1f1}.js-wrapper{width:940px;margin:20px auto}.js-area-container{background:#fff;padding:20px;margin:16px 0}.js-row{display:flow-root}.js-col-md-6{float:left;width:48%;padding:6px 1%}.js-form-field{width:100%;height:32px;box-sizing:border-box}.js-required::after{content:" *"}.hide,.js-no-header-label-container{display:none}.js-control-label{display:block}#label-zip{display:inline}.fr-element{min-height:80px;border:1px solid #ccc}</style>' });

const CONTACT = [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['home_email', 'jordan.testwell@example.com'], ['home_phone', '5125550143'], ['home_street1', '1200 Barton Springs Rd'], ['home_street2', 'Apt 4B'], ['home_city', 'Austin'], ['home_postal_code', '78704']];
const JOBS = [['Northwind Analytics', '2021', 'to_present', 'Senior Data Analyst'], ['Contoso Retail', '2018', '2021', 'Data Analyst']].map((v) => ['employer', 'position_start_date', 'position_end_date', 'title'].map((k, i) => [k, v[i]]));
const SCHOOLS = [['University of Texas at Austin', '2018', '65', 'Statistics'], ['Texas State University', '2016', '64', 'Mathematics']].map((v) => ['school_name', 'graduation_date(1i)', 'degree_id', 'degree_major'].map((k, i) => [k, v[i]]));
const openHistory = async (page) => {
  for (const [kind, add] of [['employment', '#add_employer'], ['education', '#add_edu_button']]) { await clickText(page, 'a', `Type in your ${kind} history ››`); await page.waitForSelector(add); await page.click(add); }
};
const variant = (name, country, extra) => ({
  name, url: 'https://careers.jobscore.com/apply_flow/standard_applications/apply?job_id=k3wQ', page: () => page(country),
  routes: {
    '/apply_flow/forms/experience': { body: '<div class="js-area-container experience" data-display="form"><div class="js-area-heading"> Employment </div><div data-context="area-content"><div id="work-experience"></div><a id="add_employer" class="js-btn js-btn-iconed js-icon-office" type="button" href="#">Add Employer</a></div></div>', type: 'text/html', delay: 250 },
    '/apply_flow/forms/education': { body: '<div class="js-area-container education" data-display="form"><div class="js-area-heading"> Education </div><div data-context="area-content"><div id="education-list"></div><a id="add_edu_button" class="js-btn js-btn-iconed js-icon-graduation" type="button" href="#">Add Degree</a></div></div>', type: 'text/html', delay: 250 },
  },
  expect: {
    ...Object.fromEntries(CONTACT), home_country: 'US', home_state: 'TX',
    source_id: (v) => ['', '312', '69'].includes(v), source_social_network_name: (v) => !v || v === 'LinkedIn', // no LinkedIn in the first menu
    work_authorization2016_id: '380', security_clearance_id: '41', gender_id: '126', race_id: '135', veteran2014_id: '8', disability2014_id: '3',
    cover_letter: (v) => v === '' || /help your analytics team grow/.test(v), network_opt_in: true, // ticked by the site: the applicant's business
    ...(extra ? Object.fromEntries([...JOBS.map((r, i) => r.map(([k, v]) => [`job${i + 1}.${k}`, v])), ...SCHOOLS.map((r, i) => r.map(([k, v]) => [`school${i + 1}.${k}`, v]))].flat()) : {}),
  },
  blank: ['password'],
  async human(p) {
    if (extra) await openHistory(p);
    for (const [k, v] of CONTACT) { await p.click(`#candidate_card_${k}`); await p.type(`#candidate_card_${k}`, v); }
    for (const [k, v] of [['home_country', 'US'], ['home_state_us', 'TX'], ['source_id', '312'], ['source_social_network_name', 'LinkedIn'], ['work_authorization2016_id', '380'], ['security_clearance_id', '41'], ['gender_id', '126'], ['race_id', '135'], ['veteran2014_id', '8'], ['disability2014_id', '3']]) await p.select(`#candidate_card_${k}`, v);
    if (extra) for (const [sel, list] of [['.employer_wrapper', JOBS], ['.js-education-row', SCHOOLS]]) for (const [i, r] of list.entries()) for (const [k, v] of r) { const el = await (await p.$$(sel))[i].$(`[name="${k}"]`); if (await el.evaluate((x) => x.tagName === 'SELECT')) await el.select(v); else { await el.click(); await el.type(v); } }
  },
  ...extra,
});

export default [
  variant('JobScore — visitor in the US', 'US'),
  variant('JobScore — visitor who seems to be in another country', 'CA'),
  variant('JobScore — two rows of employment and education opened', 'US', { before: (tab) => openHistory(tab.page) }),
];
