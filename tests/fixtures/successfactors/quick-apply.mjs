/**
 * SuccessFactors Quick Apply: one table with the account and the application
 * together (structure, ids and field order of a public page). Labels sit in the
 * cell to the left; the label of a picklist points at a hidden input, and the
 * visible box only has the question as its aria-label. Employer questions ask
 * about relatives and auditors in words that also describe the applicant
 * ("location", "job title"), and must be left alone.
 */
import { htmlPage, server, JUIC, CSS, CODES, YES_NO, pick, type } from './_sf.mjs';

const star = '<span class="required">*</span>';
const row = (id, label, control, required) => `<tr class="${required ? '' : 'nonRequired'}"> <th class="formFieldLabel col-sm-4"> <label id="label_${id}" for="${id}"${required ? ' title="Required"' : ''}> ${label}${required ? star : ''} </label> </th> <td> ${control} </td> </tr>`;
const error = (id) => `<div aria-live="assertive" role="alert" class="rcmValidationMsgArea hide" id="${id}_error"></div>`;
const input = (id, label, required) => row(id, label, `<input type="text" autocomplete="off" size="25" name="${id}" maxlength="100" aria-label="${label}" id="${id}" value="" onchange="triggerBusinessRules(this);" title="${label}"${required ? ' aria-required="true"' : ''} class=" ${required ? 'appFieldRequired' : ''}">${required ? error(id) : ''}`, required);
const picklist = (name, label, required) => row(`tor__f${name}`, label, `<div class="displayInlineBlock" id="picklist_${name}"></div><input id="tor__f${name}" name="tor__f${name}" value="" type="hidden" aria-hidden="true" class=" ${required ? 'appFieldRequired' : ''}" title="${label} is required ">${error(`tor__f${name}`)}`, required);
const account = (id, label, control) => `<tr> <td class="col-sm-4"> <label for="${id}"><span title="Required"> ${label}:<span class="required requiredAccessible">*</span></span></label> </td> <td> <div class="form-group">${control}<div id="${id}_error" class="rcmValidationMsgArea hide"></div></div> </td> </tr>`;
const box = (id, label, kind = 'text') => account(id, label, `<input type="${kind}" aria-required="true" autocomplete="off" id="${id}" name="${id}" size="25" maxlength="100" value="">`);

const RELATIVE = 'If you have any relative working at Acme, please provide name &amp; additional information such as location, job title, department etc.';
const QUESTIONS = { // field: [label, server list]
  cust_phoneCountryCode: ['International Calling code', 'codes'], custERC: ['Do you have any relatives working at Acme?', 'yesNo'],
  cust_FormerEE: ['Have you ever been employed by any Acme group entity?', 'yesNo'], cust_Consent: ['Diversity and Inclusion Consent', 'consent'],
  cust_Gender: ['Gender (As shown on your national ID)', 'gender'], cust_Disability1: ['Do you have a disability (including physical or sensory)?', 'disability'],
  instrEligWork: ['Are you eligible to work in the country / territory where this role is based?', 'yesNo'], cust_auditor: ["Have you been employed by Acme's external auditors?", 'yesNo'],
};
const q = (name) => picklist(name, QUESTIONS[name][0], true);

export default {
  name: 'SuccessFactors Quick Apply — account and application in one table',
  url: 'https://career2.successfactors.eu/careers?company=acmegroup&career_ns=job_application&career_job_req_id=54021&lang=en_GB',
  routes: server({ codes: CODES, yesNo: YES_NO, consent: ['I agree', 'I do not agree'], gender: ['Female', 'Male', 'Non-binary', 'Prefer not to say'], disability: ['No', 'Prefer not to say', 'Yes'] }),
  page: htmlPage(`<div id="innershell" class="innershell"><div id="rmkContent" tabindex="-1" class="content" role="main"><form id="careerform" name="careerform" action="/career" method="POST" autocomplete="off">
<input type="hidden" id="career_company" name="career_company" value="acmegroup"><h1>Career Opportunities: Data Analyst (54021)</h1><h2>Application</h2>
<table class="axial noborder table" role="presentation">${box('fbclc_userName', 'Email Address')}${box('fbclc_emailConf', 'Retype Email Address')}${box('fbclc_pwd', 'Choose Password', 'password')}${box('fbclc_pwdConf', 'Retype Password', 'password')}${box('fbclc_fName', 'Legal First Name')}${box('fbclc_lName', 'Legal Last Name')}</table>
<table id="fieldsContainer" class="axial noborder bottomspace table table-condensed" role="presentation">
${input('tor__fcust_PrefFName', 'Preferred First Name')}${q('cust_phoneCountryCode')}${input('tor__fcellPhone', 'Preferred Contact Number', true)}${q('custERC')}
${row('tor__fcustERCdetails', RELATIVE, `<textarea title="${RELATIVE}" autocomplete="off" name="tor__fcustERCdetails" id="tor__fcustERCdetails" rows="5" cols="80" onchange="triggerBusinessRules(this);" aria-label="${RELATIVE}" class=" "></textarea>`)}
${q('cust_FormerEE')}${input('tor__fcust_FormerEEID', 'If yes, please provide your Employee ID:')}${q('cust_Consent')}${q('cust_Gender')}${q('cust_Disability1')}${q('instrEligWork')}${q('cust_auditor')}${input('tor__fcust_externalauditortitle', 'External Auditor Job Title')}
${account('fbclc_country', 'Country/Territory', `<select aria-required="true" aria-label="Country/Territory" autocomplete="off" id="fbclc_country" name="fbclc_country"><option value="">- Select -</option>${['CA=Canada', 'IN=India', 'MX=Mexico', 'GB=United Kingdom', 'US=United States'].map((c) => `<option value="${c.slice(0, 2)}">${c.slice(3)}</option>`).join('')}</select>`)}
<tr> <td> <label id="makeProfileVisibleLabel"> Make My Profile Visible to:<span class="required requiredAccessible">*</span></label> </td> <td> <div class="form-group" aria-required="true" role="radiogroup" aria-labelledby="makeProfileVisibleLabel">${['1=Any Acme recruiter worldwide', '0=Any Acme recruiter in my country / territory of residence', '2=Only recruiters managing jobs I apply for'].map((o) => `<div class="displayCenter"> <span class="visibility_option_error"><input role="radio" class="radioSize" type="radio" autocomplete="off" aria-label="${o.slice(2)}" name="fbclc_searPref" value="${o[0]}"></span> <label>${o.slice(2)}</label> </div>`).join('')}</div> </td> </tr>
<tr> <td> <label for="fbclc_emailEnabled">Notification:</label> </td> <td> <input type="checkbox" id="fbclc_emailEnabled" name="fbclc_emailEnabled"><label for="fbclc_emailEnabled">Receive new job posting notifications</label> </td> </tr></table>
<button type="button" id="fbqa_apply">Apply</button></form></div></div>${CSS}<script>${JUIC}
function triggerBusinessRules() {}
for (const [name, [label, list]] of Object.entries(${JSON.stringify(QUESTIONS)})) new Picklist($('picklist_' + name), { field: name, list, label, required: true, hidden: 'tor__f' + name, disabled: name === 'cust_Disability1' });
window.__answers = () => ({ email: val('fbclc_userName'), email2: val('fbclc_emailConf'), password: val('fbclc_pwd') + val('fbclc_pwdConf'), first: val('fbclc_fName'), last: val('fbclc_lName'), preferred: val('tor__fcust_PrefFName'), callingCode: picked('cust_phoneCountryCode'), phone: val('tor__fcellPhone'),
  relatives: picked('custERC'), relativeDetails: val('tor__fcustERCdetails'), workedHere: picked('cust_FormerEE'), employeeId: val('tor__fcust_FormerEEID'), diversityConsent: picked('cust_Consent'), gender: picked('cust_Gender'), disability: picked('cust_Disability1'), eligible: picked('instrEligWork'), auditors: picked('cust_auditor'), auditorTitle: val('tor__fcust_externalauditortitle'),
  country: val('fbclc_country'), visibleTo: document.querySelector('[name=fbclc_searPref]:checked')?.value || '', jobAlerts: val('fbclc_emailEnabled') });
</script>`, { title: 'Career Opportunities: Data Analyst (54021)' }),
  expect: { email: 'jordan.testwell@example.com', email2: 'jordan.testwell@example.com', first: 'Jordan', last: 'Testwell', preferred: 'Jo', callingCode: 'United States (+1)', phone: /512\D*555\D*0143/, workedHere: /^(No)?$/, gender: 'Female', eligible: 'Yes', country: 'United States' },
  blank: ['password', 'relatives', 'relativeDetails', 'employeeId', 'diversityConsent', 'disability', 'auditors', 'auditorTitle', 'visibleTo', 'jobAlerts'],
  human: async (p) => {
    await type(p, { fbclc_userName: 'jordan.testwell@example.com', fbclc_emailConf: 'jordan.testwell@example.com', fbclc_fName: 'Jordan', fbclc_lName: 'Testwell', tor__fcust_PrefFName: 'Jo' });
    await pick(p, 'cust_phoneCountryCode', 'United States (+1)');
    await type(p, { tor__fcellPhone: '5125550143' });
    await pick(p, 'cust_Gender', 'Female'); await pick(p, 'instrEligWork', 'Yes');
    await type(p, { fbclc_country: 'United States' });
  },
};
