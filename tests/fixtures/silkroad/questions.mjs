/**
 * SilkRoad, the last three steps: the employer's own questions, equal employment opportunity, voluntary
 * self-identification. Their peculiarities are the real portal's: list values like "Yes,10,0,10" whose text ends in a
 * blank ("Yes "), "YES"/"NO" in capitals next to "Yes"/"No", a race question whose first choice is followed by the
 * words "If not then, I am:", long descriptions inside the choices, and form CC-305 with name, date and employee ID.
 */
import { act } from '../taleo/_act.mjs';
import { area, date, next, portal, put, radios, select, text, url, COMPANY } from './_silkroad.mjs';

const ask = (id, label, options, required = 1) => select(`cqe_${id}`, label, options.map((o, i) => [`${o},${i ? 0 : 10},${i},10`, `${o} `]), { required, first: 'Select Answer' });
const HISPANIC = 'Hispanic or Latino', NOT = '(Not Hispanic or Latino)';
const steps = [
  { title: 'Profile Attachments', body: text('unused', 'Unused') },
  { title: 'Candidate Qualifying Questions', body: [
    ask(679, "Do you currently hold a valid driver's license?", ['Yes', 'No']),
    ask(684, 'Do you have experience working with Durable Medical Equipment (DME)?', ['Yes', 'No']),
    ask(709, `Have you ever been an employee of ${COMPANY}?`, ['YES', 'NO']),
    ask(710, 'Are there any legal restrictions on your activities, such as restrictions imposed by a current or former employer in relation to confidentiality, non-competition or non-solicitation, which would impact your ability to (i) accept this position or (ii) carry out its duties?', ['Yes', 'No']),
    ask(711, 'Are you eligible to work legally in the United States?', ['Yes', 'No']),
    ask(712, 'Will you at any time require any form of work authorization, visa, or other immigration sponsorship?', ['Yes', 'No']),
    ask(719, 'Do you live within a commutable distance from this location?', ['YES', 'NO']),
    area('cqe_720', 'What are your salary expectations for this role?'),
    ask(724, 'What is the hourly range you are seeking?', ['Less than $14/hr', '$15 - $18/hr', '$19 - $22/hr', '$23 - $26/hr', 'over $27/hr']),
    ask(765, 'Are you willing and able to drive a company vehicle on a daily basis?', ['Yes', 'No']),
    ask(766, 'What is your highest level of education?', ['High school diploma or GED', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'High level degree', 'none of the above'])].join('') },
  { title: 'Equal Employment Opportunity', body: [
    radios('Gender', 'What is your gender?', [['M', 'Male'], ['F', 'Female'], ['U', 'I choose not to self identify']], { required: 1 }),
    radios('Race', 'What is your race/ethnicity?', [
      ['6', `${HISPANIC}<br>A person of Mexican, Puerto Rican, Cuban, Central or South American, or other Spanish culture or origin, regardless of race.`, '<br>If not then, I am:<br>'],
      ['1', `White ${NOT}<br>A person having origins in any of the original peoples of Europe, North Africa or the Middle East.`], ['2', `Black or African American ${NOT}<br>A person having origins in any of the Black racial groups of Africa.`],
      ['3', `Asian ${NOT}<br>A person having origins in any of the original peoples of the Far East, Southeast Asia, or the Indian subcontinent including, for example, Cambodia, China, India, Japan, Korea, Malaysia, Pakistan, the Philippine Islands, Thailand and Vietnam.`],
      ['4', `Native Hawaiian or Other Pacific Islander ${NOT}<br>A person having origins in any of the original peoples of Hawaii, Guam, Samoa, or other Pacific Islands.`],
      ['5', `American Indian or Alaskan Native ${NOT}<br>A person having origins in any of the original peoples of North America and South America, and who maintains tribal affiliation or community attachment.`],
      ['7', `Two or More Races ${NOT}<br>A person who identifies with more than one of the above races.`], ['8', 'I choose not to self identify']], { required: 1 })].join('') },
  { title: 'Voluntary Self-Identification', body: [
    radios('VeteranStatus', 'Pre-Offer Invitation to Self-Identify as a Protected Veteran', [['1', 'I Identify As One Or More Of The Classifications Of Protected Veteran Listed Above'], ['2', 'I Am Not a Protected Veteran'], ['3', 'I choose not to self identify']], { before: '<div class="sr-instruction-text"><div class="oh-pre-veteran-text"><p id="text_vetstatus_intro1">This employer is a Government contractor and takes affirmative action to employ "protected veterans": disabled veterans, recently separated veterans, active duty wartime or campaign badge veterans.</p></div></div>' }),
    `<div class="sr-before-text"><div class="ofccp-disability-2020"><h2 tabindex="0">Voluntary Self-Identification of Disability</h2><div><small>Form CC-305<br/>OMB Control Number 1250-0005<br/>Expires 07/31/2029</small></div></div></div>`,
    text('OfccpDisabilityForm_Name', 'Name', { max: 255 }), date('OfccpDisabilityForm_Date', 'Date', { ph: 'm/d/yy' }), text('OfccpDisabilityForm_EmployeeId', 'Employee ID', { max: 255, ph: 'Employee ID (if applicable)' }),
    radios('OfccpDisabilityForm_Status', 'Please check one of the boxes below:', [['1', 'Yes, I have a disability, or have had one in the past'], ['2', 'No, I do not have a disability and have not had one in the past'], ['3', 'I do not want to answer']], { before: '<div class="sr-before-text"><div class="ofccp-disability-2020"><h3 tabindex="0">Why are you being asked to complete this form?</h3><p>We are a federal contractor or subcontractor. The law requires us to provide equal employment opportunity to qualified people with disabilities.</p></div></div>' })].join('') },
];
const today = () => { const d = new Date(), y = d.getFullYear(), two = (n) => `0?${n}`; return new RegExp(`^(${two(d.getMonth() + 1)}/${two(d.getDate())}/(${y}|${y % 100}))?$`); };
const own = { cqe_711: 'Yes', cqe_712: 'No', cqe_766: "Master's Degree", cqe_720: /^\$?110,?000/, cqe_709: /^(NO)?$/, cqe_719: /^(NO)?$/, cqe_724: /^(over \$27\/hr)?$/ };
const ownBlank = ['cqe_679', 'cqe_684', 'cqe_710', 'cqe_765'];
const eeo = { Gender: 'Female', Race: /^Asian \(Not/ };
const last = { VeteranStatus: 'I Am Not a Protected Veteran', OfccpDisabilityForm_Status: 'No, I do not have a disability and have not had one in the past', OfccpDisabilityForm_Name: /^(Jordan (Lee )?Testwell)?$/, OfccpDisabilityForm_Date: today() };
/** The person answers what only they can know, so that Next lets them pass. */
const finish = async (page) => { for (const [k, v] of [['cqe_679', 'Yes'], ['cqe_684', 'No'], ['cqe_709', 'NO'], ['cqe_710', 'No'], ['cqe_719', 'NO'], ['cqe_724', 'over $27/hr'], ['cqe_765', 'Yes']]) await put(page, k, v); };

export default {
  name: "SilkRoad — the employer's questions, EEO and self-identification, a new page each", url, page: () => portal(steps, { first: 1 }),
  settings: { preSubmitCheck: false },
  expect: { ...eeo, ...last }, blank: ['OfccpDisabilityForm_EmployeeId'],
  async steps(tab, { check }) {
    await check({ expect: own, blank: ownBlank }, 'questions');
    await finish(tab.page);
    await act(tab, () => next(tab.page, 3));
    await check({ expect: eeo }, 'EEO');
    await act(tab, () => next(tab.page, 4));
  },
  async human(page) {
    await put(page, 'cqe_711', 'Yes'); await put(page, 'cqe_712', 'No'); await put(page, 'cqe_766', "Master's Degree"); await put(page, 'cqe_720', '110000');
    await finish(page); await next(page, 3);
    await put(page, 'Gender', 'Female'); await put(page, 'Race', 'Asian (Not'); await next(page, 4);
    await put(page, 'VeteranStatus', 'I Am Not a Protected Veteran'); await put(page, 'OfccpDisabilityForm_Status', 'No, I do not have a disability');
  },
};
