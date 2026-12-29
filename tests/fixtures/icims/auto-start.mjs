/**
 * iCIMS — nobody presses the button. The setting "Autofill automatically on known ATS sites" is on
 * (its default), and the address is the board's own: filling has to start by itself. iCIMS is on the
 * extension's list of known boards, so this page shows how it should be. The form is that of email-step.mjs.
 */
import form from './email-step.mjs';

export default { ...form, name: 'iCIMS — fills by itself on the board\'s own address', auto: true };
