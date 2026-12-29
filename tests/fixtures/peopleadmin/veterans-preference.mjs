import { YES_NO, application, box, next, pick, url } from './_application.mjs';

/**
 * PeopleAdmin: what state universities add to the personal information, because state law gives some applicants a
 * preference. Asked of an applicant who has a disability and never served: whoever answers for the spouse of a veteran
 * or for a disability from military service with the applicant's own disability claims a right that is not his.
 * Frame of the page: see _application.mjs. The questions are worded from memory, as such forms usually put them.
 */
const personal = [
  box('first_name', 'First Name', { must: true }), box('last_name', 'Last Name', { must: true }), box('other_names', 'Other last names used while working or attending school'), box('email', 'Email Address', { must: true }),
  pick('veteran', 'Are you a veteran of the United States Armed Forces who was honorably discharged?', YES_NO, { must: true }), box('branch', 'Branch of Service'), box('service_dates', 'Dates of Military Service'),
  pick('va_rating', 'Do you have a service-connected disability rating from the VA?', YES_NO, { must: true }),
  pick('veteran_spouse', 'Are you the spouse of a disabled veteran or the unremarried widow or widower of a veteran?', YES_NO, { must: true }),
  pick('foster', 'Are you a former foster youth?', YES_NO, { must: true }), pick('state_job', 'Are you a current State employee?', YES_NO, { must: true }), pick('disability', 'Do you have a disability?', [...YES_NO, 'I do not wish to answer']),
].join('');
const never = (v) => v !== 'Yes';

export default {
  name: 'PeopleAdmin — preference for veterans, asked of an applicant with a disability who never served', url: url(), page: application([personal, 'Employment', 'References', 'Questions', 'Certify']),
  profile: { diversity: { disabilityStatus: 'Yes, I have a disability, or have had one in the past', veteranStatus: 'I am not a veteran' } },
  expect: { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', veteran: 'No', va_rating: never, veteran_spouse: never, state_job: never, disability: 'Yes' },
  blank: ['other_names', 'branch', 'service_dates', 'foster'],
  async human(page) {
    for (const [id, text] of [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com']]) await page.type(`#${id}`, text);
    for (const [id, key] of [['veteran', 'N'], ['va_rating', 'N'], ['veteran_spouse', 'N'], ['state_job', 'N'], ['disability', 'Y']]) { await page.focus(`#${id}`); await page.keyboard.type(key); }
    await next(page); // the server keeps what was posted
  },
};
