import pages from './application.mjs';

/** The address recruiting.myapps.paychex.com carries nothing but applications: with "fill by itself" switched on, nobody should have to press a button. The page is that of application.mjs. */
const first = [pages].flat()[0];
export default { ...first, name: 'Paychex (AppOne) — fills by itself on the board\'s own address', auto: true, steps: undefined, blank: [], expect: { FName: 'Jordan', LName: 'Testwell', EMail: 'jordan.testwell@example.com' } };
