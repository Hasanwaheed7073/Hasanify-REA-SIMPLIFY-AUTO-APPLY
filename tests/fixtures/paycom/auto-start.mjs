/**
 * Paycom — nobody presses the button. The setting "Autofill automatically on known ATS sites" is on
 * (its default), and the address is the board's own: filling has to start by itself, as it does on
 * other boards. The form is that of getting-started.mjs; only the plain contact boxes are compared here.
 * As long as getting-started.mjs fails (nothing is filled there at all), this page fails with it.
 */
import form from './getting-started.mjs';

const first = [form].flat()[0], keys = ['firstName', 'lastName', 'email'];
export default { ...first, name: 'Paycom — fills by itself on the board\'s own address', auto: true, steps: undefined, blank: [], expect: Object.fromEntries(keys.map((k) => [k, first.expect[k]])) };
