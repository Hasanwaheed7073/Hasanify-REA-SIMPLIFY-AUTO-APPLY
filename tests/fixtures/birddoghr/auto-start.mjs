import pages from './application.mjs';

/** The address jobs.ourcareerpages.com carries nothing but applications: with "fill by itself" switched on, nobody should have to press a button. The page is that of application.mjs. */
const first = [pages].flat()[0];
export default { ...first, name: 'BirdDogHR — fills by itself on the board\'s own address', auto: true, steps: undefined, blank: [], expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com' } };
