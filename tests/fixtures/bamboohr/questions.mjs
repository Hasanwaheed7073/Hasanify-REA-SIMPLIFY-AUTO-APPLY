import { appPage } from '../../harness/pages.mjs';
import { FABRIC, chooseRadio, typeInto } from './_fabric.mjs';

/**
 * BambooHR employers add their own questions as short text, long text, yes/no,
 * multiple choice or a checkbox. Even yes/no questions are often plain text
 * boxes. The wording below follows the question types found on public postings.
 */
const Q = {
  source: ['short', 'How did you hear about this position?'],
  referrer: ['short', 'Who referred you to this position?'],
  preferredName: ['short', 'What is your preferred name'],
  eligible: ['short', 'Are you currently eligible to work in the United States of America?'],
  visa: ['short', 'Do you now or in the future require visa sponsorship to continue working in the United States?'],
  located: ['short', 'Where are you currently located?'],
  salary: ['short', 'What is your desired annual salary? (please provide a range)'],
  major: ['short', 'What is your major?'],
  yearsField: ['short', 'How many years of restaurant experience do you have?'],
  yearsArea: ['short', 'How many years of experience do you have in Behavioral Health or Addiction Medicine?'],
  dlNumber: ['short', 'Drivers license number and state:'],
  licence: ['short', 'If yes, please provide your license number and expiration date.'],
  cpr: ['short', 'Do you have an active CPR and First Aid certification?'],
  citizen: ['short', 'You must be a US Citizen for this position, please confirm.'],
  clearance: ['short', 'Do you have a Secret Security Clearance?'],
  fit: ['long', 'Please describe why you are a good fit for this position?'],
  relatives: ['long', 'Are you related to or do you know anyone employed at this facility? If so, list name and relationship.'],
  references: ['long', 'Please list three references, two professional and one personal.'],
  adult: ['yes_no', 'Are you at least 18 years of age?'],
  diploma: ['yes_no', 'Do you have a High School Diploma / G.E.D?'],
  texts: ['yes_no', 'Do you give the company permission to text you during the interview process?'],
  background: ['yes_no', 'Are you willing to undergo a background check?'],
  travel: ['multi', 'How often are you able and willing to travel?', ['Up to 100%', 'Up to 50%', 'Up to 25%', 'None']],
  certify: ['checkbox', 'I hereby certify that the facts contained in this application and my attached resume are true and complete.'],
};

const app = (questions) => `${FABRIC}
const Q = ${JSON.stringify(questions)};
function Form() {
  const [f, set] = useForm(Object.fromEntries(['firstName', 'lastName', 'email', 'phone', ...Object.keys(Q)].map((k) => [k, ''])));
  const t = (k) => ({ value: f[k], set, k });
  return <>
    <Grid>
      <Field label="First Name" name="firstName" id="firstName" required {...t('firstName')} />
      <Field label="Last Name" name="lastName" id="lastName" required {...t('lastName')} />
      <Field label="Email" name="email" id="email" required {...t('email')} />
      <Field label="Phone" name="phone" id="phone" required {...t('phone')} />
    </Grid>
    <Grid>
      {Object.entries(Q).map(([k, [type, text, options]], i) => {
        const name = 'customQuestionAnswers.' + type + '_' + (380 + i);
        if (type === 'yes_no' || type === 'multi') return <Radios key={k} q={text} name={name} options={options} required {...t(k)} />;
        if (type === 'checkbox') return <Check key={k} name={name} text={text} required value={f[k]} set={(n, v) => set(k, v)} />;
        return <Field key={k} label={text} name={name} id={name} long={type === 'long'} required {...t(k)} />;
      })}
    </Grid>
  </>;
}
mount(Form, 'Data Analyst');
`;

const every = {
  name: "BambooHR — the employer's own questions",
  url: 'https://acme.bamboohr.com/careers/21',
  page: () => appPage(app(Q), { title: 'BambooHR' }),
  expect: {
    firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: /512.?555.?0143/,
    source: /linked ?in/i, preferredName: /^Jo(rdan)?\b/, eligible: /^yes/i, visa: /^no\b/i, located: /Austin/,
    salary: /110,?000|110k/i, major: /Statistics/, clearance: /^(no|none)\b/i, adult: 'Yes', diploma: 'Yes',
    // "Yes" is right for a U.S. citizen, blank is fine, anything else is not an answer.
    citizen: (v) => !v || /^(yes|i confirm|confirmed)/i.test(v),
  },
  blank: ['referrer', 'yearsField', 'yearsArea', 'dlNumber', 'licence', 'cpr', 'fit', 'relatives', 'references', 'texts', 'background', 'travel', 'certify'],
  async human(page) {
    for (const [label, text] of [['First Name', 'Jordan'], ['Last Name', 'Testwell'], ['Email', 'jordan.testwell@example.com'], ['Phone', '512-555-0143']]) await typeInto(page, label, text);
    for (const [k, text] of Object.entries({ source: 'LinkedIn', preferredName: 'Jo', eligible: 'Yes', visa: 'No', located: 'Austin, Texas', salary: '110000', major: 'Statistics', clearance: 'No', citizen: 'Yes' })) await typeInto(page, Q[k][1], text);
    await chooseRadio(page, Q.adult[1], 'Yes');
    await chooseRadio(page, Q.diploma[1], 'Yes');
  },
};

/** The same questions on a short form: here nothing before them mentions the "position". */
const SHORT = { fit: Q.fit, citizen: Q.citizen };
const essayFirst = {
  name: 'BambooHR — an essay that mentions the position',
  url: 'https://acme.bamboohr.com/careers/22',
  page: () => appPage(app(SHORT), { title: 'BambooHR' }),
  expect: { firstName: 'Jordan', email: 'jordan.testwell@example.com', citizen: every.expect.citizen },
  blank: ['fit'],
  async human(page) {
    for (const [label, text] of [['First Name', 'Jordan'], ['Email', 'jordan.testwell@example.com'], [Q.citizen[1], 'Yes']]) await typeInto(page, label, text);
  },
};

export default [every, essayFirst];
