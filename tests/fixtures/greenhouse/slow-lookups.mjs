/**
 * City and school are looked up on a server. On a slow connection the answer takes
 * more than two seconds: a person simply waits for the list to appear.
 */
import { BASICS, basics, board, choose, services } from './_board.mjs';

export default {
  name: 'Greenhouse — city and school search answer after 2.5 seconds',
  url: 'https://job-boards.greenhouse.io/acme/jobs/5550112001',
  page: board({ resume: false, location: 'required', education: { school: 'required' } }), routes: services({ delay: 2500 }),
  // Listed under exactly this name, so waiting is all it takes.
  profile: { education: [{ school: 'Texas State University', degree: 'Bachelor of Science', fieldOfStudy: 'Mathematics', minor: '', gpa: '', location: '', startDate: '2012-08', endDate: '2016-05', current: false }] },
  expect: { ...BASICS, location: 'Austin, Texas, United States', 'school.0': 'Texas State University' },
  human: async (page) => {
    await basics(page);
    await choose(page, 'candidate-location', 'Austin, Texas, United States', 'Austin');
    await choose(page, 'school--0', 'Texas State University', 'Texas State');
  },
};
