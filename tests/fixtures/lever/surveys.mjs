import { EEO_CONTRACTOR, SHORT, card, leverPage, person, url } from './_lever.mjs';

const me = { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com' };
const start = async (page) => { const p = person(page); await p.type('name', 'Jordan Testwell'); await p.type('email', 'jordan.testwell@example.com'); return p; };

export default [
  {
    // The signed form: name and date slide into view and become required once a disability answer is chosen.
    name: 'Lever — U.S. survey for federal contractors, with the signed disability form',
    url, page: leverPage(SHORT, EEO_CONTRACTOR),
    expect: { ...me, 'eeo[gender]': 'Female', 'eeo[race]': 'Asian (Not Hispanic or Latino)', 'eeo[veteran]': 'I am not a protected veteran', 'eeo[disability]': 'No, I do not have a disability and have not had one in the past' },
    blank: ['eeo[disabilitySignature]', 'eeo[disabilitySignatureDate]'], // a signature and its date are the applicant's to give
    human: async (page) => {
      const p = await start(page);
      await p.choose('eeo[gender]', 'Female'); await p.choose('eeo[race]', 'Asian (Not Hispanic or Latino)'); await p.choose('eeo[veteran]', 'I am not a protected veteran');
      await p.choose('eeo[disability]', 'No, I do not have a disability and have not had one in the past');
      await page.waitForSelector('[name="eeo[disabilitySignature]"]', { visible: true });
    },
  },
  {
    // The company's own survey card, below the form. The profile only says "Asian": which of the three it is, nobody but the applicant knows.
    name: 'Lever — company survey that splits the Asian group',
    url,
    page: leverPage(SHORT, card('Voluntary survey', '3a', [
      ['ethnicity', 'multiple-select', 'I identify my ethnicity as', ['African American/Black', 'East Asian (Chinese, Japanese, Korean, Mongolian, Tibetan, Taiwanese)', 'Hispanic, Latinx, or Spanish origin', 'Middle Eastern or North African', 'Pacific Islander or Native Hawaiian', 'South Asian (Bangladeshi, Bhutanese, Indian, Nepali, Pakistani, Sri Lankan)', 'Southeast Asian (Burmese, Cambodian, Filipino, Indonesian, Thai, Vietnamese)', 'White/Caucasian', 'I prefer not to disclose'], { required: false }],
      ['gender', 'multiple-choice', 'What gender do you most closely identify as?', ['Female', 'Male', 'Non-binary', 'I prefer not to disclose'], { required: false }],
      ['veteran', 'multiple-choice', 'Are you a veteran?', ['I identify as a U.S. veteran', 'I am not a U.S. veteran', 'Prefer not to answer'], { required: false }],
      ['disability', 'multiple-choice', 'Do you have a disability?', ['Yes, I have a disability, or have a record of having one', 'No, I do not have a disability, or have a record of having one', 'Prefer not to answer'], { required: false }],
    ], { survey: true, intro: 'Your answers are not shared with the hiring team.' })),
    expect: { ...me, gender: 'Female', veteran: 'I am not a U.S. veteran', disability: /^No, / },
    blank: ['ethnicity'],
    human: async (page) => { const p = await start(page); await p.tick('gender', 'Female'); await p.tick('veteran', 'I am not a U.S. veteran'); await p.tick('disability', 'No, I do not have a disability, or have a record of having one'); },
  },
];
