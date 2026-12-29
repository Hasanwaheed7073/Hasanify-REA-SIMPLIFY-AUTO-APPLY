import { chooseResume, coverLetter, personal, teamtailor, upload, uploads } from './_parts.mjs';

/**
 * "Upload CV" on Teamtailor is a Dropzone: after every chosen file the page
 * throws its hidden <input type=file> away and puts a new, empty one in its
 * place, and the file goes to cloud storage at once. The new input is labelled
 * "Upload CV" again even though the CV is already there. A second file is
 * refused with a red message.
 */
const rest = personal() + upload('Upload CV', 'resume_remote_url', { required: true, accept: '.doc,.docx,.pptx,.pdf,.pages,.txt,.rtf' })
  + upload('Additional files', 'file_remote_url', { max: 3 }) + coverLetter;

const typed = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: /^\+1 ?512.?555.?0143$/, cover_letter: /^Dear Hiring Team/ };

async function human(page) {
  await page.type('#candidate_first_name', 'Jordan');
  await page.type('#candidate_last_name', 'Testwell');
  await page.type('#candidate_email', 'jordan.testwell@example.com');
  await page.type('#candidate_phone', '+15125550143');
  await chooseResume(page, '#candidate_resume_remote_url');
  await page.type('#candidate_job_applications_attributes_0_cover_letter', 'Dear Hiring Team,\n\nI would love to help.');
  await new Promise((r) => setTimeout(r, 900));
}

export default [
  {
    name: 'Teamtailor — CV uploaded once',
    url: 'https://acme.teamtailor.com/jobs/8619108-senior-data-analyst/applications/new',
    page: teamtailor({ rest }),
    routes: uploads,
    expect: { ...typed, resume_remote_url: /jordan_testwell_resume\.pdf/i, resume_remote_url_attempts: 1 },
    blank: ['resume_remote_url_error', 'file_remote_url', 'consent_given', 'consent_given_future_jobs'],
    human,
  },
  {
    // The storage service refuses the upload: try, tell the user, stop. (Each attempt shows as a new upload on the page.)
    name: 'Teamtailor — CV upload refused by the site',
    url: 'https://acme.teamtailor.com/jobs/8619109-data-analyst/applications/new',
    page: teamtailor({ rest }),
    routes: { ...uploads, '/uploads/presigned_data': () => ({ status: 503, type: 'application/json', delay: 120, body: '{}' }) },
    expect: { ...typed, resume_remote_url_attempts: (n) => n >= 1 && n <= 3 },
    blank: ['resume_remote_url', 'file_remote_url', 'consent_given', 'consent_given_future_jobs'],
    human,
  },
];
