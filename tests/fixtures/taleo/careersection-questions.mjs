/**
 * Taleo Enterprise — questionnaire, diversity and signature steps. Questions
 * are the legends of field groups; the ids of the answers are generated and
 * contain words such as "entity.question.PossibleAnswer". An explanation box
 * appears once a question is answered Yes. The signature step asks for "Full
 * Name" — typing it signs the application, so that is the applicant's to do.
 */
import { page, text, area, select, choices, tick, enter, GP } from './_careersection.mjs';

const Q = `${GP}page_0-preq-j_id_id7pc10-page__1-q-j_id_id2pc11-`, qr = (n) => `${Q}${n}-qr`;
const YN = (n) => [`${41000 + 2 * n}=Yes`, `${41001 + 2 * n}=No`];
const ask = (n, legend, options = YN(n)) => choices(qr(n), legend, options, { required: true });

const questionnaire = {
  name: 'Taleo Enterprise — job specific questions',
  url: 'https://acme.taleo.net/careersection/careersection/candidateacquisition/flow.jsf?step=3',
  page: page({ step: 'Job Specific Questions', job: 'Fleet Data Analyst', body: `<span class="blockpanel questionnaire"><h2 class="subtitle">Job Specific Questions</h2>
${ask(0, 'Are you legally authorized to work in the country where this job is located?')}
${ask(1, 'Are you currently sponsored or will you in the future require sponsorship for employment visa status (e.g., H-1B, TN, F-1, OPT, or other employment-based visa status)?')}
${ask(2, 'Are you at least 18 years of age?')}
${ask(3, 'Please indicate the highest level of education you have completed.', ["41020=Associate's Degree", "41021=Bachelor's Degree", "41022=Master's Degree", '41023=None of the above'])}
${ask(4, 'Do you have relatives who work for Acme?')}<span id="why" style="display:none">${area(`${Q}4-questionExplanationText`, 'Please explain')}</span>
${ask(5, 'Are you willing to relocate for this position?')}
${ask(6, 'Do you have a minimum of 5 years of professional work experience?')}
${text(`${Q}7-qt`, 'What are your salary expectations?', { required: true })}
${select(`${Q}8-qs`, 'How many years of experience do you have with route planning software?', ['51=None', '52=1-3 years', '53=4-6 years', '54=7-10 years'], { required: true })}</span>`,
  script: `document.querySelectorAll('[name="${qr(4)}"]').forEach((r) => r.addEventListener('change', () => { document.getElementById('why').style.display = picked('${qr(4)}')[0] === 'Yes' ? '' : 'none'; }));`,
  answers: `{ authorized: picked('${qr(0)}'), sponsorship: picked('${qr(1)}'), over18: picked('${qr(2)}'), education: picked('${qr(3)}'), relatives: picked('${qr(4)}'), relocate: picked('${qr(5)}'), fiveYears: picked('${qr(6)}'), salary: val('${Q}7-qt'), routePlanning: val('${Q}8-qs') }` }),
  expect: { authorized: 'Yes', sponsorship: 'No', over18: 'Yes', education: "Master's Degree", relocate: 'No', fiveYears: 'Yes', salary: /110,?000/ },
  blank: ['relatives', 'routePlanning'],
  human: async (p) => { for (const [q, a] of [['legally authorized', 'Yes'], ['sponsorship', 'No'], ['18 years', 'Yes'], ['highest level', "Master's Degree"], ['relocate', 'No'], ['minimum of 5', 'Yes']]) await tick(p, q, a); await enter(p, { [`${Q}7-qt`]: '110000' }); },
};

const D = `${GP}page_0-diversityBlock-j_id_id11pc10-0-j_id_id14pc10-`, RULE = { cls: 'fs-508', entity: 'com.taleo.systemcomponent.question.entity.RegulationPossibleAnswer' };
const diversity = {
  name: 'Taleo Enterprise — diversity questions (first answer is always "Not Specified")',
  url: 'https://acme.taleo.net/careersection/careersection/candidateacquisition/flow.jsf?step=4',
  page: page({ step: 'Diversity - Part 1', job: 'Fleet Data Analyst', body: `<span class="blockpanel"><h2 class="subtitle">Diversity</h2><span class="text">Answering is voluntary.</span>
${choices(`${D}0-questionRadio`, 'Gender', ['71001=Not Specified', '71002=Male', '71003=Female', '71004=I do not wish to answer'], RULE)}
${choices(`${D}1-questionRadio`, 'Veterans Invitation to Self Identify', ['72001=Not Specified', '72002=I identify as one or more of the classifications of protected veteran', '72003=I am not a protected veteran', '72004=I do not wish to answer'], RULE)}
${choices(`${D}2-questionCheck`, 'Race (Please select the ethnic group(s) that apply to you)', ['73001=Hispanic or Latino', '73002=White (Not Hispanic or Latino)', '73003=Black or African American (Not Hispanic or Latino)', '73004=Asian (Not Hispanic or Latino)', '73005=Two or More Races (Not Hispanic or Latino)', '73006=I do not wish to answer'], { ...RULE, box: true })}
${select(`${D}3-questionSingleList`, 'Are you Hispanic or Latino?', ['74002=Yes', '74003=No', '74004=I do not wish to answer'], { first: '<option value="74001">Not Specified</option>' })}</span>`,
  answers: `{ gender: picked('${D}0-questionRadio'), veteran: picked('${D}1-questionRadio'), race: picked('${D}2-questionCheck'), hispanic: val('${D}3-questionSingleList') }` }),
  expect: { gender: 'Female', veteran: 'I am not a protected veteran', race: 'Asian (Not Hispanic or Latino)', hispanic: 'No' },
  human: async (p) => { await tick(p, 'Gender', 'Female'); await tick(p, 'Veterans', 'I am not a protected veteran'); await tick(p, 'Race', 'Asian (Not Hispanic or Latino)'); await enter(p, { [`${D}3-questionSingleList`]: 'No' }); },
};

const S = `${GP}page_0-eSignatureBlock-cfrmsub-frm-dv_cs_esignature_`;
const signature = {
  name: 'Taleo Enterprise — eSignature must be left to the applicant',
  url: 'https://acme.taleo.net/careersection/careersection/candidateacquisition/flow.jsf?step=5',
  page: page({ step: 'eSignature', job: 'Fleet Data Analyst', body: `<span class="blockpanel"><h2 class="subtitle">eSignature</h2><span class="text">By typing your name below you confirm that the information in this application is true and complete.</span>
${text(`${S}FullName`, 'Full Name<span class="hidden-audible">.&nbsp;Required</span>', { required: true })}</span>`, answers: `{ signature: val('${S}FullName') }` }),
  blank: ['signature'],
  human: async (p) => { await p.waitForSelector(`[id="${S}FullName"]`, { visible: true }); }, // only the applicant signs
};

export default [questionnaire, diversity, signature];
