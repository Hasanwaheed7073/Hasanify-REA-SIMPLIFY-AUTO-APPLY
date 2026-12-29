/**
 * The school search looks for the typed text inside Greenhouse's own names
 * ("University of California - Berkeley"), so the profile's spelling often finds
 * nothing and a shorter search is needed. Each search needs an OPEN menu, and a
 * second click on the control closes it.
 */
import { BASICS, basics, board, choose, services } from './_board.mjs';

const page = board({ resume: false, education: { school: 'required' } });
const studied = (school) => ({ education: [{ school, degree: 'Bachelor of Science', fieldOfStudy: 'Mathematics', minor: '', gpa: '3.6', location: '', startDate: '2012-08', endDate: '2016-05', current: false }] });
const cases = [
  ['comma in the name', 'University of California, Berkeley', 'University of California - Berkeley', 'University of California'],
  ['"at" instead of a dash', 'University of Texas at Austin', 'University of Texas - Austin', 'University of Texas'],
  ['campus with a hyphen', 'University of Illinois Urbana-Champaign', 'University of Illinois - Urbana-Champaign', 'University of Illinois'],
  ['"The" in front', 'The University of Michigan', 'University of Michigan', 'University of Michigan'],
  ['exact name', 'Texas State University', 'Texas State University', 'Texas State'],
];

export default cases.map(([what, own, listed, search], i) => ({
  name: `Greenhouse — school search: ${what}`,
  url: `https://job-boards.greenhouse.io/acme/jobs/555010300${i}`,
  page, routes: services(), profile: studied(own),
  expect: { ...BASICS, 'school.0': listed },
  human: async (p) => { await basics(p); await choose(p, 'school--0', listed, search); },
}));
