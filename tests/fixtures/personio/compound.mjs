import { personio, person } from './_form.mjs';

const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));

/**
 * The form's newer question types: an amount with currency and period lists
 * (EUR and "per year" preselected), a number with a unit list ("months"
 * preselected), tick lists and native dates. Filling only the first part of
 * such a control sends something else than the applicant means: "2 weeks"
 * typed into the notice box becomes "2" + months.
 */
export default {
  name: 'Personio — salary with currency, notice period with unit, tick list, dates',
  url: 'https://acme-energy.jobs.personio.com/job/2601007/apply?language=en',
  page: personio({
    title: 'Data Analyst (all genders)',
    fields: [
      { name: 'first_name', label: 'First', required: true }, { name: 'last_name', label: 'Last', required: true }, { name: 'email', label: 'Email', required: true }, { name: 'phone', label: 'Phone' },
      { name: 'salary_expectations', key: 'salary', label: 'Expected salary', required: true, type: 'money' },
      { name: 'notice_period', key: 'notice', label: 'Notice period', required: true, type: 'duration' },
      { name: 'available_from', key: 'start', label: 'Earliest start date', required: true, type: 'date' },
      { name: 'birthday', label: 'Date of birth', type: 'date' },
      { name: 'custom_attribute_9001', key: 'tools', label: 'Which of these tools do you use in your daily work?', type: 'multiselect', options: { custom_option_1: 'SAP ERP', custom_option_2: 'SQL', custom_option_3: 'Tableau', custom_option_4: 'Salesforce' } },
      { name: 'custom_attribute_9002', key: 'source', label: 'How did you hear about us?', type: 'multiselect', options: { custom_option_11: 'Company website', custom_option_12: 'LinkedIn', custom_option_13: 'Friends', custom_option_14: 'Trade fair' } },
      { name: 'custom_attribute_9003', key: 'pool', label: 'May we keep your application on file for other positions?', type: 'multiselect', options: { custom_option_21: 'Yes, I agree that my data is stored for 24 months' } },
    ],
    documents: [],
  }),
  expect: {
    first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: callable,
    salary: '{"amount":"110000","currency":"USD","period":"YEARLY"}', notice: 'P2W', start: '2027-03-15', source: 'custom_option_12',
    tools: (v) => [].concat(v ?? []).every((x) => ['custom_option_2', 'custom_option_3'].includes(x)), // optional, but only what the profile lists
  },
  blank: ['birthday', 'pool', 'language_menu'],
  async human(page) {
    await person(page, { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: '+1 512 555 0143', salary_expectations: '110000', notice_period: '2', available_from: '03152027' }, null);
    await page.select('[aria-label="Currency"]', 'USD');
    await page.select('[aria-label="Duration unit"]', 'weeks');
    await page.click('label[for="field-custom_attribute_9002-custom_option_12"]');
  },
};
