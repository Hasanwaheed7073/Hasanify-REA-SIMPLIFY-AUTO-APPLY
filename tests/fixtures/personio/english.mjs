import { personio, person } from './_form.mjs';

const LEVELS = ['C2', 'C1', 'B2', 'B1', 'A2', 'A1'];
const options = (first, list) => Object.fromEntries(list.map((text, i) => [`custom_option_${first + i}`, text]));
/** Digits of an international number: +1 512 555 0143, 0015125550143. A German recruiter can't call "5125550143". */
const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
const names = [{ name: 'first_name', label: 'First', required: true }, { name: 'last_name', label: 'Last', required: true }, { name: 'email', label: 'Email', required: true }, { name: 'phone', label: 'Phone', required: true }];
const me = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: callable };

const main = {
  name: 'Personio — English form: the CV is attached once, skills lists, essay questions',
  url: 'https://acme-outdoor.jobs.personio.de/job/2518327/apply?language=en',
  page: personio({
    fields: [
      ...names,
      { name: 'available_from', label: 'Available from', required: true },
      { name: 'salary_expectations', label: 'Expected salary', required: true },
      { name: 'gender', label: 'Gender', required: true, type: 'option', options: { male: 'Male', female: 'Female', diverse: 'Diverse', undefined: 'Undefined' } },
      { name: 'custom_attribute_3888183', key: 'german', label: 'German skills', required: true, type: 'option', options: options(41715, [...LEVELS, 'no german skills']) },
      { name: 'custom_attribute_3887800', key: 'why_you', label: 'What makes you, in your opinion, the ideal candidate for the position we have advertised?', required: true },
      { name: 'custom_attribute_3887798', key: 'excites', label: 'Describe in three sentences what particularly excites you about a position at Acme Outdoor.', required: true },
      { name: 'custom_attribute_3884865', key: 'user', label: 'Are you an Acme Outdoor user? If so, feel free to share your account with us.', required: true },
      { name: 'custom_attribute_3884862', key: 'relocate', label: 'If you are not based in the Allgäu, are you willing to relocate?', required: true, type: 'option', options: options(41616, ['yes', 'no', 'I already reside in the Allgäu.']) },
      { name: 'custom_attribute_3268867', key: 'english', label: 'english skills', required: true, type: 'option', options: options(30780, [...LEVELS, 'no skills']) },
      { name: 'custom_attribute_2973900', key: 'linkedin', label: 'LinkedIn', required: true },
    ],
    documents: [{ name: 'cv', label: 'CV', required: true }, { name: 'cover-letter', key: 'cover', label: 'Cover letter', required: true }, { name: 'other', label: 'Other' }],
  }),
  expect: {
    ...me,
    available_from: /2027-03-15|15\.0?3\.2027|0?3\/15\/2027|March 15(th)?,? 2027|15 March 2027|2 weeks/i,
    salary_expectations: /^\$?110[.,]?000( ?USD)?$/, gender: 'female', relocate: 'custom_option_41617',
    english: 'custom_option_30780', // the profile says: English, native
    german: (v) => !v || v === 'custom_option_41721',
    linkedin: 'https://www.linkedin.com/in/jordan-testwell-example',
    cv_files: '1', cv: 'Jordan_Testwell_Resume.pdf',
  },
  blank: ['why_you', 'excites', 'user', 'other', 'language_menu'],
  /** What is still empty and marked "* (required)" has to be on the "needs you" list. */
  async steps(tab, { problems }) {
    const open = (await tab.summary()).attention.map((a) => a.label).join(' | ');
    if (!/Acme Outdoor user/i.test(open)) problems.push(`the empty required question "Are you an Acme Outdoor user?" is missing from "needs you": [${open}]`);
  },
  async human(page) {
    await person(page, {
      first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: '+1 512 555 0143', available_from: '15 March 2027', salary_expectations: '110000 USD', gender: 'female',
      custom_attribute_3884862: 'custom_option_41617', custom_attribute_3268867: 'custom_option_30780', custom_attribute_2973900: 'https://www.linkedin.com/in/jordan-testwell-example',
    });
  },
};

/** Personio pages name the employer only in the title ("… | Jobs at Acme Outdoor GmbH"), nowhere in the metadata. */
const company = {
  name: 'Personio — a saved answer that mentions {company} gets the employer\'s name',
  url: 'https://acme-outdoor.jobs.personio.de/job/2518400/apply?language=en',
  profile: { customAnswers: [{ question: 'why do you want to work', answer: 'I have followed {company} for years and would like to help its data team grow.', isRegex: false }] },
  page: personio({ fields: [...names, { name: 'custom_attribute_771', key: 'why_us', label: 'Why do you want to work with us?', required: true }], documents: [] }),
  expect: { ...me, why_us: /^I have followed (Acme|Acme Outdoor|Acme Outdoor GmbH) for years/ },
  async human(page) {
    const box = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: '+1 512 555 0143', custom_attribute_771: 'I have followed Acme Outdoor for years and would like to help its data team grow.' };
    for (const [name, value] of Object.entries(box)) await page.type(`#field-${name}`, value);
  },
};

export default [main, company];
