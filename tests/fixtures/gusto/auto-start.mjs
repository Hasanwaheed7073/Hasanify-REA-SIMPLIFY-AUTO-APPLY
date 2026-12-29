import pages from './apply.mjs';

/** The address jobs.gusto.com carries nothing but applications: with "fill by itself" switched on, nobody should have to press a button. The page is that of apply.mjs. */
const first = [pages].flat()[0];
export default { ...first, name: 'Gusto — fills by itself on the board\'s own address', auto: true, steps: undefined, blank: [], expect: { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com' } };
