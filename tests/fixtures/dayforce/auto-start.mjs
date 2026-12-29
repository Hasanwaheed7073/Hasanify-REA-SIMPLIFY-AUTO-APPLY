/**
 * Dayforce — nobody presses the button. The setting "Autofill automatically on known ATS sites" is on
 * (its default), and the address is the board's own: filling has to start by itself, as it does on
 * other boards. The form is that of candidate-info.mjs; only the plain contact boxes are compared here.
 */
import form from './candidate-info.mjs';

const first = [form].flat()[0], keys = ['email', 'firstName', 'lastName'].map((k) => `personalInfo.${k}`);
export default { ...first, name: 'Dayforce — fills by itself on the board\'s own address', auto: true, steps: undefined, blank: [], expect: Object.fromEntries(keys.map((k) => [k, first.expect[k]])) };
