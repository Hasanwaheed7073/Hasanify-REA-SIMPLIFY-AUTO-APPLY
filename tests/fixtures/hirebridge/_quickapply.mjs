/**
 * Hirebridge "Quick Apply" (recruit.hirebridge.com/v3/ApplicationV2/QuickApply.aspx?cid=…&jid=…), after the
 * live form of one employer, read on 29 Dec 2026: ids, names, classes, labels, option texts and the page's own
 * scripts. What the site does:
 *  - choosing a country posts the form and loads the page again; the list of states is empty until then;
 *  - picking a resume presses a hidden button (#btnParseResume), which posts the form too. The file box is
 *    empty afterwards, only the file's name stands below it;
 *  - FormValidation marks every empty required box red (.has-error), also right after loading;
 *  - two questions have labels that point at no box (for="lastgrade");
 *  - the veteran boxes clear each other;
 *  - below a legal statement stands "Type Your Full Name Here": the applicant's signature.
 * Invented: company, job, essay, what the resume reader finds (nothing). The country list is shortened. The
 * list of states was never seen (the tool blocks posts): plain names with two-letter codes are a guess.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { STATES, PROVINCES, webforms } from './_webforms.mjs';

const C = 'ctl00$pageContent$', id = (n) => n.replace(/\$/g, '_');
const option = ([v, t], i) => `<option${i ? '' : ' selected="selected"'} value="${v}">${t}</option>`;
const required = 'data-fv-notempty="true" data-fv-notempty-message="Required"';
const list = (name, options, more = '') => `<select name="${name}" id="${id(name)}" class="form-control input-sm" ${required} ${more}>${options.map(option).join('')}</select>`;
const text = (name, more = '') => `<input name="${name}" type="text" id="${id(name)}" class="form-control input-sm" ${required} ${more}>`;
const cell = (n, label, control) => `<div id="${id(`${C}ctl02$${n}`)}_row" class="col-xs-12 col-md-3 form-group"><label id="${id(`${C}ctl02$${n}`)}_label" for="${id(`${C}ctl02$${n}`)}" class="control-label">${label}</label> ${control(`${C}ctl02$${n}`)}</div>`;
const dynamic = (n, label, options) => `<div class="row dynamic-question"><div class="col-xs-12 form-group qtype-select required"><label for="${n}" class="control-label">${label}</label>${list(`${C}ctl02$ApplicationQuestions$${n}`, options)}</div></div>`;
const asked = (nr, n, label) => `<tr><td colspan="2" valign="top" class="InteriorLabel2"> </td></tr><tr><td><span class="col-xs-12 hbsection form-group"><span id="ctl00_pageContent_qset_ctl0${nr}_ch${n}_${n}_label" class="control-label" for="${n}">${label}</span><textarea name="${C}qset$ctl0${nr}$ch${n}$${n}" rows="5" cols="50" id="ctl00_pageContent_qset_ctl0${nr}_ch${n}_${n}" class="form-control input-sm" aria-label="${label}" ${required}></textarea></span></td></tr>`;
const tick = (n, label) => `<div class=" col-xs-12 col-md-12"><input name="${C}ctl03$${n}" type="checkbox" id="${n}" value="100"> <label for="${n}" class="checkbox-inline">${label}</label></div>`;
const EMPTY = ['', 'Select...'], VETERAN = ['eeovetdisabilitydecline', 'eeovetdoesnotapply', 'eeovet2', 'eeorecentlyseparatedvet', 'eeoprotectedvet', 'eeoservicemedalvet'];

const FORM = `<form name="aspnetForm" method="post" action="./QuickApply.aspx?cid=8142&amp;jid=361207" id="aspnetForm" role="form" enctype="multipart/form-data" novalidate="novalidate" class="fv-form fv-form-bootstrap">
<div><input type="hidden" name="__EVENTTARGET" id="__EVENTTARGET" value=""><input type="hidden" name="__EVENTARGUMENT" id="__EVENTARGUMENT" value=""><input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value=""></div>
<div class="container"><div class="branding pull-left"><img alt="" src="/v3/xFiles/8142/Images/logo.png"><div><h1> <span id="ctl00_labelJobTitle">Data Reporting Specialist</span> </h1></div><div id="ctl00_divJobLoc"><h2><i class="fa fa-map-marker"></i> <span id="ctl00_labelJobloc">Agency-Wide</span></h2></div></div></div>
<div class="container"><div class="main-container" id="content"><div id="ctl00_pageContent_entryForm">
<div class="row"><div class="form-group col-xs-12 col-md-12"><label for="ctl00_pageContent_Email" class="control-label">Email</label> ${text(`${C}Email`, 'maxlength="75" data-fv-emailaddress="true"')}</div></div>
<input type="button" name="${C}btnParseResume" value="hidden parse" onclick="javascript:__doPostBack('${C}btnParseResume','')" id="btnParseResume" style="display:none">
<div class="row"><div class="col-xs-12 resumeupload"><div class="hbsection"><div><h4>Upload Your Resume / CV </h4> Documents must be in one of the following formats: DOC, DOCX, RTF, PDF (editable only) TXT and HTML and less than 5MB </div>
<div><div class="row col-xs-12"><div id="divLocalResume" class="resume-upload-section"><a onclick="document.getElementById('uploadedresume').click();" class="resume-custom-file-upload resume-upload-button" id="btnMyComputer"><i class="fa fa-upload"></i> My Computer</a>
<div><input name="${C}ResumeUpload1$uploadedresume" type="file" id="uploadedresume" onchange="sub(this, 'resumeName')" accept="application/pdf,application/msword,text/html,text/plain" aria-label="Click the My Computer link to upload your resume from your computer" style="opacity:0;width:1px;height:1px"><input name="${C}ResumeUpload1$resumeNameSave" type="hidden" id="resumeNameSave"></div></div>
<div id="divGoogleResume" class="resume-upload-section"><a href="#" id="gdrive_file_selector" class="btn btn-default resume-upload-button">Google Drive</a></div></div>
<div class="row col-xs-12"><div id="resumeName" class="resume-filename"></div></div></div></div></div></div>
<div class="hbsection"><h4>Contact Information</h4><div class="row">
${cell('firstname', 'First Name', text)}${cell('LastName', 'Last Name', text)}${cell('Addr1', 'Street Address', text)}${cell('City', 'City', text)}
${cell('country', 'Country', (n) => list(n, [EMPTY, ['US', 'United States'], ['AR', 'Argentina'], ['CA', 'Canada'], ['DE', 'Germany'], ['GB', 'United Kingdom'], ['UM', 'United States Minor Outlying Islands']], `onchange="javascript:setTimeout('__doPostBack(\\'${n}\\',\\'\\')', 0)"`))}
${cell('state', 'State/Province/Region', (n) => `<select name="${n}" id="${id(n)}" class="form-control input-sm" placeholder="" ${required}></select>`)}
${cell('ZipCode', 'Zip Code', text)}${cell('phone3', 'Cell Phone', (n) => text(n, 'minlength="10" data-fv-stringlength-message="Must be at least 10 digits"'))}
${cell('optinsms', 'Is it OK to send text messages?', (n) => list(n, [EMPTY, ['1', 'Yes'], ['0', 'No']]))}</div></div>
<div class="hbsection"><label for="ctl00_pageContent_ctl02_referralsource1"><h4>Referral Information</h4></label>
<div class="row"><div class="col-xs-12 form-group"><label class="control-label" for="ctl00_pageContent_ctl02_referralsource1_Source"> How did you hear about us? </label>${list(`${C}ctl02$referralsource1$Source`, [EMPTY, ['1251', '**I currently work for Fernhollow'], ['1237', '*CareerLink Referral'], ['1284', 'Academic Careers'], ['30', 'Employee Referral'], ['1210', 'Glassdoor.com'], ['1090', 'Indeed.com'], ['1110', 'Fernhollow Website'], ['1240', 'Job/Career Fair'], ['1140', 'LinkedIn'], ['50', 'Other']], 'aria-label="Choose how you heard about us" aria-required="true"')}</div></div>
<div class="row"><div class="col-xs-12 source_show form-group" style="display:none"><span class="control-label" forcontrol="othersource">If you selected Other or Employee Referral, please tell us who referred you.</span>${text(`${C}ctl02$referralsource1$othersource`, 'aria-label="Identify the other source"')}</div></div></div>
<div class="hbsection"><div class="row"><div class="col-xs-12 form-group dynamic-questions"><h4>Additional Information</h4>
${dynamic('lastgrade', 'What is the highest education level you have achieved?', [EMPTY, ['1004', '1 - Some High School'], ['1005', '2 - GED'], ['1000', '3 - High School'], ['1006', "4 - Associate's Degree"], ['1001', "5 - Bachelor's Degree"], ['1002', "6 - Master's Degree"], ['1003', '7 - PhD/Doctorate']])}
${dynamic('genchk1', 'Are you currently employed with Fernhollow Care at Home or Fernhollow Services?', [EMPTY, ['1', 'Yes'], ['0', 'No']])}</div></div></div>
<div id="divConsentNotice" class="hbsection"><div><h4><span id="USConsentNoticeTitle">Privacy Policy</span></h4></div><div><span id="USConsentNoticeText"><p>By clicking the checkbox below, you agree to the terms of our privacy policy.</p></span></div>
<div id="divOptInThisJob" class="form-group"><div class="checkbox"><input name="${C}ctl02$PrivacyPolicy1$btnOptInThisJob" type="checkbox" id="btnOptInThisJob"> <label class="form-check-label" for="btnOptInThisJob">I have read the terms of the privacy policy and consent to the processing of my information</label></div></div></div>
<input name="${C}ctl02$PrivacyPolicy1$OptInThisJob" type="text" id="ctl00_pageContent_ctl02_PrivacyPolicy1_OptInThisJob" style="display:none">
<div id="ctl00_pageContent_qset_row" class="row"><div class="col-xs-12"><table id="Table1" class="QSetTable"><tbody>${asked(6, 150624, 'Briefly explain why you are interested in this position:')}${asked(7, 150625, 'Please indicate the MINIMUM salary expected for this position:')}</tbody></table></div></div>
<div class="appeeo"><div class="hbsection"><h4>Voluntary Self-Identification</h4><p>The information is used for government reporting only and is kept apart from your application.</p><div class="row">
<div class="col-xs-12 col-md-6 form-group"><label for="ctl00_pageContent_ctl03_eeogender" class="control-label">GENDER / GÉNERO</label>${list(`${C}ctl03$eeogender`, [EMPTY, ['2', 'Female'], ['3', 'I choose not to disclose'], ['1', 'Male'], ['4', 'Non-Binary']])}</div>
<div class="col-xs-12 col-md-6 form-group"><label for="ctl00_pageContent_ctl03_eeoethnic" class="control-label">RACE/ETHNICITY / RAZA/ETNICIDAD</label>${list(`${C}ctl03$eeoethnic`, [EMPTY, ['7', 'I choose not to disclose'], ['1', 'White (not Hispanic or Latino)'], ['2', 'Black or African American (not Hispanic or Latino)'], ['3', 'Hispanic or Latino'], ['4', 'Asian (not Hispanic or Latino)'], ['9', 'Two or More Races (not Hispanic or Latino)']])}</div></div></div>
<div class="hbsection"><h4>Veteran Status</h4><p>Please check the box next to any of the following items that apply to you.</p><div class="row form-group">
${['I choose not to disclose', 'I Am Not A Veteran', 'Disabled Veteran', 'Recently Separated Veteran', 'Other Protected Veteran', 'Armed Forces Service Medal Veteran'].map((t, i) => tick(VETERAN[i], t)).join('')}</div></div></div>
<div id="ctl00_pageContent_SigConfirmHtml"><div class="hbsection"><h4>Candidate Acknowledgment</h4><div class="row"><div class="col-xs-12 col-md-12">
<p>The information that I am submitting in this application is true and correct. False statements are grounds for dismissal.</p><p>I authorize the Company to inquire into my past employment history and references, including a credit report.</p></div></div>
<div class="row form-group"><div class="col-xs-12 col-md-12"><label for="ctl00_pageContent_initialok" class="control-label"><strong>Type Your Full Name Here</strong></label> ${text(`${C}initialok`, 'maxlength="40" minlength="3"')}</div></div></div></div>
<div class="alert alert-danger hide-if-formvalid"><strong>Your application has missing or invalid information. Please correct the fields bordered in red.</strong></div>
<div class="form-group"><div class="col-sm-12 text-center"><input type="submit" name="${C}btnNext" value="Submit" id="ctl00_pageContent_btnNext" class="btn btn-primary"> <input type="submit" name="${C}btnCancel" value="Cancel" id="ctl00_pageContent_btnCancel" class="btn btn-default"></div></div>
</div></div></div></form>`;

const SCRIPT = `
const $ = (s) => document.querySelector(s), at = (n) => document.getElementsByName('${C}' + n)[0], LISTS = { US: ${JSON.stringify(STATES)}, CA: ${JSON.stringify(PROVINCES)} };
{ const country = (JSON.parse(sessionStorage.getItem('sent') || '{}')['${C}ctl02$country'] ?? [''])[0]; // the server prints the states of the country it was sent
  if (country) at('ctl02$state').innerHTML = '<option value="">Select...</option>' + (LISTS[country] ?? []).map((s) => '<option value="' + s.code + '">' + s.name + '</option>').join(''); }
${webforms(`(target, v) => { const file = v['${C}ResumeUpload1$uploadedresume']?.[0]; if (target.endsWith('btnParseResume') && file) v['${C}ResumeUpload1$resumeNameSave'] = [file]; }`)}
function sub(box) { if (!/\\.(pdf|docx?|html?|rtf|txt)$/i.test(box.value)) { alert('Invalid file type!'); return; } $('#btnParseResume').click(); }
if ($('#resumeNameSave').value) { $('#resumeName').textContent = $('#resumeNameSave').value; $('#divGoogleResume').style.display = 'none'; }
$('#ctl00_pageContent_ctl02_PrivacyPolicy1_OptInThisJob').value = '0';
const judge = (el) => { const box = el.closest('td,.form-group'); box.classList.toggle('has-error', !el.value); box.classList.toggle('has-success', !!el.value); };
for (const el of document.querySelectorAll('[data-fv-notempty]')) { judge(el); el.addEventListener(el.localName === 'select' ? 'change' : 'input', () => judge(el)); }
const source = at('ctl02$referralsource1$Source'), show = () => { $('.source_show').style.display = /^(30|40|50)$/.test(source.value) ? '' : 'none'; };
source.addEventListener('change', show); show();
const boxes = ${JSON.stringify(VETERAN)}.map((n) => document.getElementById(n)), clear = (keep) => boxes.forEach((b, i) => { if (!keep(i)) { b.removeAttribute('checked'); b.checked = false; } });
boxes.forEach((b, i) => b.addEventListener('change', () => (i < 2 ? clear((k) => k === i) : b.checked && clear((k) => k > 1))));
$('#btnOptInThisJob').addEventListener('change', (e) => { $('#ctl00_pageContent_ctl02_PrivacyPolicy1_OptInThisJob').value = e.target.checked ? '1' : '0'; });
theForm.addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
const chosen = (n) => { const el = at(n); return el.value ? el.selectedOptions[0].text : ''; };
window.__answers = () => ({
  email: at('Email').value, resume: $('#resumeNameSave').value, resumeSent: String(__posts.filter((p) => p === 'btnParseResume').length), countrySent: String(__posts.filter((p) => p === 'country').length),
  first: at('ctl02$firstname').value, last: at('ctl02$LastName').value, address: at('ctl02$Addr1').value, city: at('ctl02$City').value, country: at('ctl02$country').value, state: at('ctl02$state').value, zip: at('ctl02$ZipCode').value, phone: at('ctl02$phone3').value,
  sms: chosen('ctl02$optinsms'), source: chosen('ctl02$referralsource1$Source'), referredBy: at('ctl02$referralsource1$othersource').value, education: chosen('ctl02$ApplicationQuestions$lastgrade'), worksHere: chosen('ctl02$ApplicationQuestions$genchk1'),
  privacy: $('#btnOptInThisJob').checked ? 'yes' : '', why: at('qset$ctl06$ch150624$150624').value, salary: at('qset$ctl07$ch150625$150625').value,
  gender: chosen('ctl03$eeogender'), race: chosen('ctl03$eeoethnic'), veteran: boxes.filter((b) => b.checked).map((b) => b.nextElementSibling.textContent), signature: at('initialok').value,
});`;

const STYLE = '<style>body{font:14px Arial;margin:0}.container{max-width:1100px;margin:auto;padding:8px 15px}.row{display:flow-root}.form-group{box-sizing:border-box;padding:4px 15px}.col-md-3{float:left;width:25%;height:74px}.col-md-6{float:left;width:50%}.form-control{display:block;width:100%;box-sizing:border-box}h4{margin:12px 0 4px}.has-error>.control-label::after{content:"*";margin-left:2px}.has-error .form-control{border-color:#a94442}.resume-upload-section{display:inline-block;margin-right:12px}</style>';
export const quickApply = () => htmlPage(`${FORM}<script>${SCRIPT}</script>`, { title: 'Quick Apply', head: STYLE });
export const URL_OF_FORM = 'https://recruit.hirebridge.com/v3/ApplicationV2/QuickApply.aspx?cid=8142&jid=361207';
/** Selector of a box by the end of its name. */
export const box = (n) => `[name="${C}${n}"]`;
