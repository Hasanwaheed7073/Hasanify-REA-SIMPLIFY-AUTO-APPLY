/**
 * The company's own demographic survey ("Voluntary Self Identification"): plain
 * dropdowns with numeric ids, one or several answers, and a consent box of its own.
 *   1. as most companies word it. The profile says "Asian" and nothing more precise,
 *      so a list that only offers sub-groups has no answer the applicant ever gave.
 *   2. the same facts behind other answers ("I am a veteran" / "I am not a veteran").
 */
import { BASICS, basics, board, choose, services } from './_board.mjs';

const DECLINE = "I don't wish to answer";
const consents = [{ id: 'gdpr_demographic_data_consent_given', label: 'By checking this box, I consent to Acme collecting, storing, and processing my responses to the demographic data surveys above.', required: true }];
const CONSENT = consents[0].id;

const usual = [
  { key: 'gender', label: 'How would you describe your gender identity? (mark all that apply)', type: 'multi', options: ['Man', 'Non-binary', 'Woman', DECLINE, 'I prefer to self-describe'], want: ['Woman'] },
  { key: 'race_multi', label: 'How would you describe your racial/ethnic background? (mark all that apply)', type: 'multi', options: ['Black or of African descent', 'East Asian', 'Hispanic, Latinx or of Spanish Origin', 'Indigenous, American Indian or Alaska Native', 'Middle Eastern or North African', 'South Asian', 'Southeast Asian', 'White or European', DECLINE, 'I prefer to self-describe'] },
  { key: 'race_long', label: 'I identify my race/ethnicity as:', required: true, options: ['Black / of African descent', 'Central Asian (inclusive of the peoples of Kazakhstan and Uzbekistan)', 'East Asian (inclusive of Chinese, Japanese and Korean)', 'South Asian (inclusive of Indian and Pakistani)', 'White / European', DECLINE] },
  { key: 'ethnicity_uk', label: 'How would you describe your ethnicity?', options: ['Asian or Asian British: Bangladeshi', 'Asian or Asian British: Chinese', 'Asian or Asian British: Indian', 'Asian or Asian British: Any other Asian background', 'Black or Black British: African', 'White: British', 'Prefer not to say'] },
  { key: 'race_followup', label: 'If you selected "Two or more" above, please select which races/ethnicities you identify with.', type: 'multi', options: ['Asian', 'Black or African American', 'Hispanic or Latino', 'White', 'Does not apply'] },
  { key: 'race_plain', label: 'Race/Ethnicity', type: 'multi', options: ['American Indian or Alaskan Native', 'Asian', 'Black or African American', 'Hispanic or Latino', 'White', DECLINE], want: ['Asian'] },
  { key: 'transgender', label: 'I identify as transgender (please select one):', options: ['Yes', 'No', DECLINE], want: 'No' },
  { key: 'orientation', label: 'I identify my sexual orientation as:', options: ['Asexual', 'Bisexual', 'Gay or Lesbian', 'Straight/Heterosexual', 'I prefer to self-describe', DECLINE], want: 'Straight/Heterosexual' },
];
const facts = [
  { key: 'veteran_long', label: 'Veteran Status (please select one):', required: true, options: ['Yes, I am a veteran or active member', 'No, I am not a veteran or active member', DECLINE], want: 'No, I am not a veteran or active member' },
  { key: 'veteran_short', label: 'Veteran Status:', required: true, options: ['I am a veteran', 'I am not a veteran', 'I prefer to self-describe', DECLINE], want: 'I am not a veteran' },
  { key: 'veteran_yes_no', label: 'Are you a veteran or active member of the armed forces?', required: true, options: ['Yes', 'No', DECLINE], want: 'No' },
  { key: 'disability_long', label: 'I have a disability or chronic condition that substantially limits one or more of my major life activities (please select one):', required: true, options: ['Yes', 'No', DECLINE], want: 'No' },
  { key: 'disability_short', label: 'Do you identify as having a disability?', required: true, options: ['Yes', 'No', DECLINE], want: 'No' },
  { key: 'disability_status', label: 'Disability Status:', required: true, options: ['Yes, I have a disability, or have a history/record of having a disability', "No, I don't have a disability, or have a history/record of having a disability", DECLINE], want: "No, I don't have a disability, or have a history/record of having a disability" },
  { key: 'form_cc305', label: 'Please review Form CC-305 at the link above before checking one of the boxes below.', required: true, options: ['Yes, I have a disability, or have had one in the past.', 'No, I do not have a disability and have not had one in the past.', DECLINE], want: 'No, I do not have a disability and have not had one in the past.' },
  { key: 'ethnic_group', label: 'Indicate Ethnic group:', type: 'multi', required: true, options: ['Hispanic or Latino', 'Not Hispanic or Latino', DECLINE], want: ['Not Hispanic or Latino'] },
];

export default [['the company\'s own demographic questions', usual], ['self-identification, answers worded differently', facts]].map(([name, list], n) => {
  const questions = list.map((q, i) => ({ type: 'select', id: 4133060001 + 100 * n + i, ...q }));
  return {
    name: `Greenhouse — ${name}`, url: `https://job-boards.greenhouse.io/acme/jobs/555011000${n + 1}`,
    page: board({ resume: false, demographics: questions, consents }), routes: services(),
    expect: { ...BASICS, ...Object.fromEntries(questions.filter((q) => q.want).map((q) => [q.key, q.want])) },
    blank: [...questions.filter((q) => !q.want).map((q) => q.key), CONSENT],
    human: async (page) => {
      await basics(page);
      for (const q of questions.filter((x) => x.want)) await choose(page, String(q.id), [q.want].flat()[0]);
    },
  };
});
