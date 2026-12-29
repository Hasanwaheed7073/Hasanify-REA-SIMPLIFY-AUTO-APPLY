/**
 * Taleo Enterprise — Personal Information. "Place of residence" is three lists:
 * country, state, nearest city. The lower two are switched off and hold only
 * "Not specified" until the one above is chosen; their entries then arrive from
 * the server. Choosing a level again empties the ones below. The source of the
 * application is asked in two steps the same way (type, then name).
 */
import { page, text, select, check, enter, GP } from './_careersection.mjs';

const CPI = `${GP}page_0-cpi-cfrmsub-frm-dv_cs_candidate_personal_info_`, SRC = `${GP}page_1-sourceTrackingBlock-`, HOME = `${CPI}ResidenceLocation`;
const none = '<option value="-1000">Not specified</option>';
const PLACES = { 1004: ['2043=Alabama', '2044=Kansas', '2045=New Mexico', '2046=Texas', '2047=Virginia'], 1001: ['2101=Alberta', '2102=Ontario'], 2046: ['3101=Austin', '3102=Dallas', '3103=Houston', '3104=San Antonio'], 2044: ['3201=Kansas City', '3202=Topeka'] };
const SOURCES = { 11: ['501=Indeed', '502=LinkedIn', '503=Monster'], 12: ['511=Acme careers site'], 13: ['521=Facebook', '522=LinkedIn', '523=Twitter'], 14: ['531=Employee'] };
const ids = { firstName: `${CPI}FirstName`, lastName: `${CPI}LastName`, email: `${CPI}EmailAddress`, address: `${CPI}Address`, zip: `${CPI}ZipCode`, country: `${HOME}-0`, state: `${HOME}-1`, city: `${HOME}-2`, phone: `${CPI}MobilePhone`, preferredPhone: `${CPI}PreferredPhone`,
  textMessages: `${CPI}UDFCandidatePersonalInfo_TextMessageOptIn`, sourceType: `${SRC}recruitmentSourceType`, sourceName: 'recruitmentSourceDP', jobAlerts: `${GP}page_2-sendNewJobs-frm:dv_cs_candidate_NotifyNewJobs` };

export default {
  name: 'Taleo Enterprise — personal information with country, state and city lists',
  url: 'https://acme.taleo.net/careersection/careersection/candidateacquisition/flow.jsf',
  page: page({ step: 'Personal Information', job: 'Fleet Data Analyst', body: `<span class="blockpanel"><h2 class="subtitle">Personal Information</h2><span class="entity-mandatory-field">Mandatory fields are marked with an asterisk.</span>
${text(ids.firstName, 'First Name', { required: true })}${text(ids.lastName, 'Last Name', { required: true })}${text(ids.email, 'Email Address', { required: true, value: 'jordan.testwell@example.com' })}${text(ids.address, 'Street Address')}${text(ids.zip, 'Zip/Postal Code', { max: 20 })}
${select(ids.country, 'Country', ['1001=Canada', '1002=Mexico', '1003=United Kingdom', '1004=United States'], { required: true, first: none, extra: ` onchange="updateMenu('${HOME}', 0);"` })}
${select(ids.state, 'State/Province', [], { first: none, extra: ` disabled="disabled" onchange="updateMenu('${HOME}', 1);"` })}${select(ids.city, 'City', [], { first: none, extra: ' disabled="disabled"' })}
${text(ids.phone, 'Cellular Phone', { max: 35 })}${select(ids.preferredPhone, 'Preferred Phone', ['1=Home Phone', '2=Cellular Phone', '3=Work Phone'])}${select(ids.textMessages, 'Opt in to receive text messages from recruiters', ['1=Yes Opt In', '2=Not at this time'], { required: true, first: none })}</span>
<span class="blockpanel"><h2 class="subtitle">How did you hear about us?</h2>${select(ids.sourceType, 'Source Type', ['11=Job Board', '12=Company Website', '13=Social Network', '14=Referral'], { required: true, extra: ' onchange="updateSource(this)"' })}${select(ids.sourceName, 'Source Name', [], { required: true, extra: ' disabled="disabled"' })}</span>
<span class="blockpanel"><h2 class="subtitle">Job Posting Notification</h2>${check(ids.jobAlerts, 'Send an email notification whenever a new position matching this profile is posted.')}</span>`,
  script: `const none = ${JSON.stringify(none)};
const load = (e, first, url) => { e.innerHTML = first; e.disabled = true; return url && fetch(url).then((r) => r.json()).then((list) => { e.innerHTML = first + list.map((o) => o.split('=')).map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join(''); e.disabled = !list.length; }); };
function updateMenu(prefix, level) { // the levels below are emptied, the next one is asked from the server
  for (let i = level + 1; i < 3; i++) load(el(prefix + '-' + i), none);
  const value = el(prefix + '-' + level).value;
  if (value !== '-1000') load(el(prefix + '-' + (level + 1)), none, '/careersection/servlet/LocationSelector?level=' + (level + 1) + '&parent=' + value);
}
function updateSource(e) { load(el('recruitmentSourceDP'), '<option value=""></option>', e.value && '/careersection/servlet/SourceSelector?type=' + e.value); }`,
  answers: `Object.fromEntries(Object.entries(${JSON.stringify(ids)}).map(([k, id]) => [k, val(id)]))` }),
  routes: {
    '/careersection/servlet/LocationSelector': (req, url) => ({ body: JSON.stringify(PLACES[url.searchParams.get('parent')] ?? []), type: 'application/json', delay: 350 }),
    '/careersection/servlet/SourceSelector': (req, url) => ({ body: JSON.stringify(SOURCES[url.searchParams.get('type')] ?? []), type: 'application/json', delay: 350 }),
  },
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', address: /^1200 Barton Springs Rd/, zip: '78704', country: 'United States', state: 'Texas', city: 'Austin', phone: /512.?555.?0143/, preferredPhone: /^(Cellular Phone)?$/,
    sourceType: /^(Job Board|Social Network)?$/, sourceName: /^(LinkedIn)?$/ },
  blank: ['textMessages', 'jobAlerts'],
  human: (p) => enter(p, { [ids.firstName]: 'Jordan', [ids.lastName]: 'Testwell', [ids.address]: '1200 Barton Springs Rd, Apt 4B', [ids.zip]: '78704', [ids.country]: 'United States', [ids.state]: 'Texas', [ids.city]: 'Austin', [ids.phone]: '(512)555-0143', [ids.preferredPhone]: 'Cellular Phone',
    [ids.sourceType]: 'Social Network', [ids.sourceName]: 'LinkedIn' }),
};
