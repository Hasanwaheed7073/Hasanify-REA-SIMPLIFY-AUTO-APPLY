import { appPage } from '../../harness/pages.mjs';
import { BREEZY, STYLE, UPLOAD_ROUTE, clickLink, typeModel } from './_breezy.mjs';
import { clickText } from '../bamboohr/_person.mjs';

/**
 * Breezy splits longer applications into sections: every section is in the page
 * from the start and hidden with ng-hide; "Continue" shows the next one.
 * (The real page refuses to continue while a required answer is missing. Here it
 * always continues, so that every section can be judged on its own.)
 */
const YN = ['Yes', 'No'];
const DROPDOWNS = {
  source: { type: 'dropdown', required: true, text: 'Where did you hear about us?', options: ['Job Fair', 'Know Someone at Acme', 'Social Media', 'Job Site (Indeed, Glassdoor, LinkedIn, etc.)'] },
  trade: { type: 'dropdown', required: true, text: 'While not required, how many years of residential HVAC experience do you have?', options: ['0-1', '1-2', '2-5', '5-10', '10+'] },
  phones: { type: 'dropdown', required: true, text: 'What phone/s do you own?', options: ['iPhone', 'Android', 'Other'] },
  licence: { type: 'dropdown', required: true, text: 'Do you have a valid drivers license?', options: YN },
  authorized: { type: 'dropdown', required: true, text: 'Are you authorized to work in the following country: United States', options: YN },
  screening: { type: 'dropdown', required: true, text: 'Are you willing to comply with initial hire drug screening?', options: YN },
  english: { type: 'dropdown', required: true, text: 'Do you speak fluent English?', options: YN },
};
const CHOICES = {
  adult: { type: 'multiplechoice', required: true, text: 'Are you at least 18 years or older?', options: YN },
  heard: { type: 'multiplechoice', required: true, text: 'How did you hear about Acme?', options: ['Word of Mouth', 'LinkedIn', 'Facebook', 'Other'] },
  livesHere: { type: 'checkboxes', required: true, text: 'Do you currently live in the US?', options: YN },
  fieldYears: { type: 'checkboxes', required: true, text: 'How many years of experience do you have working in the Accounting field?', options: ['Less than 5 years', '5 - 10 years', '15+ years'] },
  clearance: { type: 'multiplechoice', required: true, text: 'This role requires an active Top Secret clearance. Do you meet this requirement?', options: YN },
  citizen: { type: 'multiplechoice', text: 'We require all personnel working in this role to have U.S. citizenship – do you meet this requirement?', options: YN },
  acknowledge: { type: 'checkboxes', required: true, text: 'By checking the box you understand that we will require pre-employment screening.', options: ['Yes, I acknowledge.'] },
};
const TEXTS = {
  interest: { type: 'paragraph', required: true, text: 'What interests you about this role?' },
  align: { type: 'paragraph', required: true, text: 'How does your experience align with this position?' },
  boss: { type: 'text', required: true, text: "Please give us the name, phone number, and email address of a boss you've had in the last 3 years." },
  payFits: { type: 'text', required: true, text: 'This role has a base salary of $150,000 - $175,000. Does that meet your compensation expectations?' },
  range: { type: 'text', required: true, text: 'What is your expected salary range?' },
  linkedin: { type: 'text', required: true, text: 'Please drop your LinkedIn URL (profile).' },
  residence: { type: 'text', required: true, text: 'Current Country of Residence' },
  nationality: { type: 'text', required: true, text: 'Nationality/Citizenship' },
};

const app = `${BREEZY}
const SECTIONS = ${JSON.stringify({ 1605: DROPDOWNS, 1606: CHOICES, 1607: TEXTS })};
const STEPS = ['application', ...Object.keys(SECTIONS), 'eeoc', 'gdpr', 'submission'];
function Apply() {
  const [a, set] = useApplication();
  const [step, setStep] = useState(0);
  const now = STEPS[step];
  const nav = (show, text, onClick) => <li className={'apply-button' + (show ? '' : ' ng-hide')}><button className="button green large bzyButtonColor" type="button" onClick={onClick}><T>{text}</T></button></li>;
  return <form name="form" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
    <div data-section="application" className={now === 'application' ? '' : 'ng-hide'}>
      <div className="section"><div className="section-header"><h2 className="polygot">Personal Details</h2></div>
        <Heading text="Full Name" required /><Box model="candidate.name" name="cName" placeholder="Full Name" required value={a.name ?? ''} set={(v) => set('name', v)} /><Err>A full name is required</Err><Line />
        <Heading text="Email Address" required /><Box model="candidate.email_address" name="cEmail" type="email" placeholder="Email Address" required value={a.email ?? ''} set={(v) => set('email', v)} /><Err>An email is required</Err><Line />
      </div>
      <Trap a={a} set={set} />
    </div>
    {Object.entries(SECTIONS).map(([id, s]) => <Questions key={id} id={id} section={s} hidden={now !== id} a={a} set={set} />)}
    <Eeoc hidden={now !== 'eeoc'} a={a} set={set} />
    <Gdpr hidden={now !== 'gdpr'} a={a} set={set} />
    <div data-section="submission" className={now === 'submission' ? '' : 'ng-hide'}><h2><T>You're nearly done</T></h2></div>
    <div className="apply-container"><ul className="navigation-buttons">
      {nav(step > 0, 'Back', () => setStep(step - 1))}
      {nav(step < STEPS.length - 1, 'Continue', () => setStep(step + 1))}
      {nav(step === STEPS.length - 1, 'Submit Application', () => { window.__submitted = 1; })}
    </ul></div>
  </form>;
}
mount(Apply);
`;

const either = (rx) => (v) => !v || rx.test(v);
const DROP = { source: 'Job Site (Indeed, Glassdoor, LinkedIn, etc.)', authorized: 'Yes', english: 'Yes' };
const PICK = { adult: 'Yes', heard: 'LinkedIn', livesHere: ['Yes'], citizen: 'Yes', clearance: either(/^No$/) };
const TYPE = { range: /110,?000|110k/i, linkedin: /linkedin\.com\/in\/jordan-testwell-example/, residence: /United States|USA/, nationality: /United States|American|U\.?S/, payFits: either(/^yes/i) };

export default {
  name: 'Breezy — sectioned questionnaire, equal-opportunity block and privacy notice',
  url: 'https://acme.breezy.hr/p/957de7e5a4a4-data-analyst/apply',
  page: () => appPage(app, { title: 'Data Analyst', head: STYLE }),
  routes: UPLOAD_ROUTE,
  expect: { name: /^Jordan( Lee)? Testwell$/, email: 'jordan.testwell@example.com', ...DROP, ...PICK, ...TYPE, race_ethnicity: 'asian', gender: 'female' },
  blank: ['hp', 'trade', 'phones', 'licence', 'screening', 'fieldYears', 'acknowledge', 'interest', 'align', 'boss', 'gdpr'],
  async steps(tab) {
    // The applicant clicks Continue; the extension follows on its own.
    for (let i = 0; i < 5; i++) { await clickLink(tab.page, 'Continue'); await tab.settle({ quiet: 1600 }); }
  },
  async human(page) {
    await typeModel(page, 'candidate.name', 'Jordan Testwell');
    await typeModel(page, 'candidate.email_address', 'jordan.testwell@example.com');
    await clickLink(page, 'Continue');
    for (const [k, v] of Object.entries(DROP)) await page.select(`[name="section_1605_question_${Object.keys(DROPDOWNS).indexOf(k)}"]`, v);
    await clickLink(page, 'Continue');
    for (const [k, v] of Object.entries({ adult: 'Yes', heard: 'LinkedIn', livesHere: 'Yes', citizen: 'Yes', clearance: 'No' })) {
      const n = Object.keys(CHOICES).indexOf(k), i = CHOICES[k].options.indexOf(v);
      await (await page.$$(`[name="section_1606_question_${n}"]`))[i].click();
    }
    await clickLink(page, 'Continue');
    for (const [k, v] of Object.entries({ range: '110000', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', residence: 'United States', nationality: 'United States', payFits: 'Yes' })) {
      await page.click(`[name="section_1607_question_${Object.keys(TEXTS).indexOf(k)}"]`);
      await page.keyboard.type(v);
    }
    await clickLink(page, 'Continue');
    await clickText(page, 'label', 'Asian (not Hispanic or Latino)');
    await clickText(page, 'label', 'Female');
  },
};
