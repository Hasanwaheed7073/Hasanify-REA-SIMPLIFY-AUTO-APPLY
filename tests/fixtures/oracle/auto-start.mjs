/**
 * Oracle — nobody presses the button. The setting "Autofill automatically on known ATS sites" is on
 * (its default), and the address is the board's own: filling has to start by itself, as it does on
 * other boards. The form is that of email-gate.mjs; only the plain contact boxes are compared here.
 */
import form from './email-gate.mjs';

const first = [form].flat()[0], keys = ['primary-email'];
export default { ...first, name: 'Oracle — fills by itself on the board\'s own address', auto: true, steps: undefined, expect: Object.fromEntries(keys.map((k) => [k, first.expect[k]])) };
