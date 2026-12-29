import pages from './application.mjs';

/** The address <company>.careerplug.com carries nothing but applications: with "fill by itself" switched on, nobody should have to press a button. The page is that of application.mjs. */
const first = [pages].flat()[0];
export default { ...first, name: 'CareerPlug — fills by itself on the board\'s own address', auto: true, steps: undefined, blank: [], expect: { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com' } };
