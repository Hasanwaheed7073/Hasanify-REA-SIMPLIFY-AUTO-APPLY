/** The ordinary application on job-boards.greenhouse.io: own fields, resume, links, a few company questions, EEO block. */
import { BASICS, basics, board, choose, maybe, services, upload, write } from './_board.mjs';

const questions = [
  { key: 'linkedin', id: 41000001, label: 'LinkedIn Profile', type: 'text' },
  { key: 'website', id: 41000002, label: 'Website', type: 'text' },
  { key: 'authorized', id: 41000003, label: 'Are you legally authorized to work in the United States?', required: true, options: ['Yes', 'No'] },
  { key: 'sponsorship', id: 41000004, label: 'Will you now or in the future require sponsorship for employment visa status (e.g. H-1B)?', required: true, options: ['Yes', 'No'] },
  { key: 'source', id: 41000005, label: 'How did you hear about this job?', required: true, options: ['Company website', 'Friend or colleague', 'Job fair', 'LinkedIn', 'Other'] },
  { key: 'worked_here', id: 41000006, label: 'Have you previously worked at Acme?', options: ['Yes', 'No'] },
  { key: 'why', id: 41000007, label: 'Why do you want to work at Acme?', type: 'textarea', required: true },
];

export default {
  name: 'Greenhouse — new job board, standard application',
  url: 'https://job-boards.greenhouse.io/acme/jobs/5550101001',
  page: board({ preferredName: true, location: 'required', coverLetter: true, questions, eeoc: true, consents: [{ id: 'gdpr_consent_given', label: 'I consent to Acme storing and processing my data for the purpose of this application.', required: true }] }),
  routes: services(),
  expect: {
    ...BASICS, preferred_name: 'Jo', location: 'Austin, Texas, United States', resume: 'Jordan_Testwell_Resume.pdf',
    linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', website: 'https://jordan.example.com',
    authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn', worked_here: maybe('No'),
    gender: 'Female', hispanic_ethnicity: 'No', race: 'Asian', veteran_status: 'I am not a protected veteran',
    disability_status: 'No, I do not have a disability and have not had one in the past',
  },
  blank: ['why', 'cover_letter', 'gdpr_consent_given'],
  human: async (page) => {
    await basics(page);
    await write(page, 'preferred_name', 'Jo');
    await choose(page, 'candidate-location', 'Austin, Texas, United States', 'Austin');
    await upload(page, 'resume');
    await write(page, '41000001', 'https://www.linkedin.com/in/jordan-testwell-example');
    await write(page, '41000002', 'https://jordan.example.com');
    await choose(page, '41000003', 'Yes');
    await choose(page, '41000004', 'No');
    await choose(page, '41000005', 'LinkedIn', 'Link');
    await choose(page, '41000006', 'No');
    await choose(page, 'gender', 'Female');
    await choose(page, 'hispanic_ethnicity', 'No');
    await choose(page, 'race', 'Asian');
    await choose(page, 'veteran_status', 'I am not a protected veteran');
    await choose(page, 'disability_status', 'No, I do not have a disability and have not had one in the past');
  },
};
