/**
 * Taleo Business Edition — "Your Information". The awkward parts: label and box
 * share one id; the real question often stands above a one-word label
 * ("Source", "Previously Employed"); "Date Available" wants M/D/YY and opens a
 * calendar on focus; "Position Applying For" is not the applicant's job title;
 * the page itself already answers Yes to the sponsorship question.
 */
import { page, text, select, area, day, enter } from './_tbe.mjs';

const R = { required: true };
const YES_NO_OPT_OUT = (n) => [`${n}=Yes`, `${n + 1}=No`, `${n + 2}=Opt Out`];
const NAMES = { firstName: 'firstName', lastName: 'lastName', middle: 'middleInitial', suffix: 'nameSuffix', otherNames: 'CUSTOM_1145', phone: 'phone', address: 'address', city: 'city', state: 'state', zip: 'zipCode', applyingFor: 'CUSTOM_1146',
  felony: 'CUSTOM_1120', probation: 'CUSTOM_1123', criminalDetails: 'CUSTOM_1124', source: 'source', over18: 'CUSTOM_1103', otherSource: 'CUSTOM_292', previouslyEmployed: 'CUSTOM_1104', workStatus: 'legalStatus', sponsorship: 'CUSTOM_1389',
  previouslyApplied: 'CUSTOM_1119', relatives: 'CUSTOM_1105', travel: 'CUSTOM_1106', currentlyEmployed: 'CUSTOM_1126', dateAvailable: 'CUSTOM_1235', salary: 'CUSTOM_1108', software: 'CUSTOM_1127' };

export default {
  name: 'Taleo Business Edition — Your Information',
  url: 'https://phf.tbe.taleo.net/phf02/ats/careers/v2/applyRequisition?org=ACMEMED&cws=39&rid=1234',
  page: page({ job: 'Reporting Manager', title: 'Your Information', body: `<h2 aria-level="2" role="heading" tabindex="0"> Contact Information </h2><p tabindex="0"> </p><div class="row">
${text('firstName', 'First name', { ...R, max: 30 })}${text('lastName', 'Last name', { ...R, max: 30 })}${text('middleInitial', 'Middle', { max: 30 })}${text('nameSuffix', 'Suffix', { max: 30, below: '(MD, DO, PhD, etc)' })}${text('CUSTOM_1145', 'Other Names Used')}
${text('phone', 'Phone #', { ...R, max: 30 })}${text('address', 'Street address', R)}${text('city', 'City', { ...R, max: 30 })}${select('state', 'State/Territory', ['Alabama', 'Alaska', 'Arkansas', 'Kansas', 'New Mexico', 'Tennessee', 'Texas', 'Utah', 'Virginia', 'West Virginia', 'Alberta', 'Ontario'].map((s) => `${s}=${s}`), { ...R, none: '' })}
${text('zipCode', 'ZIP/Postal code', { ...R, max: 10 })}${text('CUSTOM_1146', 'Position Applying For')}</div>
<h2 aria-level="2" role="heading" tabindex="0"> Criminal History Details </h2><p tabindex="0">Convictions that were sealed or expunged need not be listed. <strong>Have you ever been convicted of a felony?</strong></p><div class="row">
${select('CUSTOM_1120', 'Felony', YES_NO_OPT_OUT(909), R)}${select('CUSTOM_1123', 'Currently on Probation', YES_NO_OPT_OUT(918), R)}${area('CUSTOM_1124', 'Criminal History Details', { above: 'If you answered YES to any of the questions above, please explain. List dates, location (city, state &amp; country), violation(s) and outcome.' })}</div>
<h2 aria-level="2" role="heading" tabindex="0"> Additional Information </h2><p tabindex="0"> </p><div class="row">
${select('source', 'Source', ['59=Professional Association', '2=Careers Website', '12=Indeed', '3=LinkedIn', '20=Newspaper', '7=Other', '57=Twitter'], { ...R, above: 'How did you hear about this opportunity?' })}
${select('CUSTOM_1103', 'Over 18', ['829=Yes, I am over 18 years of age', '830=No, I am not over 18 years of age'], R)}${text('CUSTOM_292', 'Other (Specify Source)')}
${select('CUSTOM_1104', 'Previously Employed', ['831=Yes, I have previously been employed by Acme', '832=No, I have not previously been employed by Acme'], { ...R, above: 'Have you previously been employed with Acme Medical Group <span><span>or a related company</span></span>?' })}
${select('legalStatus', 'Are you currently eligible or authorized to work in the United States of America without restriction', ['441=I am authorized to work in this country for any employer', '442=I am authorized to work in this country for my present employer only', '443=I require sponsorship to work in this country', '444=My status to work in this country is unknown'], R)}
${select('CUSTOM_1389', 'Do you now, or will you in the future require sponsorship for employment authorization in the U.S.?', ['*1454=Yes', '1455=No'], R)}
${select('CUSTOM_1119', 'Previously Applied', ['907=Yes', '908=No'], { ...R, above: 'Have you previously completed an application with Acme Medical Group?' })}
${area('CUSTOM_1105', 'Current Relatives', { above: 'Above, please identify only the name and job title of any relatives currently employed with Acme Medical Group.' })}
${select('CUSTOM_1106', 'Willing to Travel', ['833=Yes, I am willing to travel if required', '834=No I am not willing to travel if required'], R)}
${select('CUSTOM_1126', 'Currently Employed', ['924=Yes, I am currently employed', '925=No, I am not currently employed'], { ...R, below: '<span>Are you currently employed?</span>' })}
${day('CUSTOM_1235', 'Date Available')}
${text('CUSTOM_1108', 'Desired Salary')}${area('CUSTOM_1127', 'Software Skills', { above: 'List the methods, techniques, equipment and computer software you are proficient with and which are relevant to the job.' })}</div>`,
  script: `const NAMES = ${JSON.stringify(NAMES)}, form = document.forms.TBE_theForm;
window.__answers = () => Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [k, textOf(form.elements[n].length && !form.elements[n].tagName ? [...form.elements[n]].find((x) => x.name === n) : form.elements[n])]));` }),
  expect: { firstName: 'Jordan', lastName: 'Testwell', middle: /^L(ee)?$/, phone: /512.?555.?0143/, address: /^1200 Barton Springs Rd(,? Apt 4B)?$/, city: 'Austin', state: 'Texas', zip: '78704', applyingFor: /^(Reporting Manager)?$/,
    source: 'LinkedIn', over18: 'Yes, I am over 18 years of age', previouslyEmployed: /^(No, .*)?$/, workStatus: 'I am authorized to work in this country for any employer', currentlyEmployed: 'Yes, I am currently employed', dateAvailable: /^0?3\/15\/(20)?27$/,
    salary: /^\$?110,?000/, software: /SQL.*Python.*Tableau/ },
  blank: ['suffix', 'otherNames', 'felony', 'probation', 'criminalDetails', 'otherSource', 'previouslyApplied', 'relatives', 'travel'],
  steps: async (tab, { problems }) => {
    // The site preselected "Yes": either the answer was put right or the person is told about it.
    const told = (await tab.summary()).mismatches.some((m) => /sponsorship/i.test(m.label));
    if ((await tab.answers()).sponsorship !== 'No' && !told) problems.push('sponsorship: the "Yes" chosen by the site stays and the person is not told');
  },
  human: async (p) => { await enter(p, { firstName: 'Jordan', lastName: 'Testwell', middleInitial: 'Lee', phone: '512-555-0143', address: '1200 Barton Springs Rd, Apt 4B', city: 'Austin', state: 'Texas', zipCode: '78704', source: 'LinkedIn', CUSTOM_1103: 'Yes, I am over 18 years of age', CUSTOM_1104: 'No, I have not previously been employed by Acme',
    legalStatus: 'I am authorized to work in this country for any employer', CUSTOM_1389: 'No', CUSTOM_1126: 'Yes, I am currently employed', CUSTOM_1235: '3/15/27', CUSTOM_1108: '110000', CUSTOM_1127: 'SQL, Python, Tableau, dbt' }); },
};
