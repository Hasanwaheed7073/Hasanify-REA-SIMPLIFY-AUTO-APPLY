/**
 * Paycom applicant portal, first step in a dialog over the job (www.paycomonline.net).
 * Markup from a live page. The text-message question is a consent and stays untouched.
 */
import { appPage } from '../../harness/pages.mjs';
import { UILIB, url, type } from './_uilib.mjs';

const page = () => appPage(`${UILIB}
function App() {
  return <><div><h1 className="uiLibTypography">Senior Data Analyst</h1><button type="button" data-testid="apply-now">Apply</button></div>
    <div data-focus-guard="true" tabIndex="0" aria-hidden="true" style={{ width: 1, height: 0, position: 'fixed' }}></div>
    <div data-focus-lock-disabled="false"><div className="uiLibModal ui-modal-open" style={{ zIndex: 1300 }}><div tabIndex="-1" role="dialog" aria-modal="true" className="uiLibModalBody css-52wkf1">
      <div className="uiLibHeaderBase"><h2 data-testid="typography" className="uiLibTypography"><span data-testid="typography">Getting You Started</span></h2></div>
      <Form><Text id="firstName" label="Legal First Name" required /><Text id="lastName" label="Legal Last Name" required />
        <Text id="email" label="Email Address" required autoComplete="new-password" max={60} /><Text id="confirmEmail" label="Confirm Email" required noPaste autoComplete="new-password" max={60} />
        <Phone id="candidate-primary-phone-field" label="Primary Phone Number" required />
        <YesNo id="candidate-primary-phone-message-opt-in-field" values={['Y', 'N']} aria="Opt in for texts to this number" question="Do you consent to receiving text messages about your application at the mobile number provided?" /></Form>
      <div className="h-captcha"><textarea id="h-captcha-response-0abc" name="h-captcha-response" style={{ display: 'none' }} readOnly></textarea></div>
      <button type="button" data-testid="createAccountNextButton-loadingbutton" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}><span>Continue To Application</span></button>
    </div></div></div></>;
}
mount(<App />);`, { title: 'Senior Data Analyst | Acme Risk Managers' });

export default {
  name: 'Paycom — first step (name, e-mail, phone)', url, page,
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', confirmEmail: 'jordan.testwell@example.com', 'candidate-primary-phone-field': '5125550143' },
  blank: ['candidate-primary-phone-message-opt-in-field'],
  async human(page) {
    await type(page, 'firstName', 'Jordan'); await type(page, 'lastName', 'Testwell');
    await type(page, 'email', 'jordan.testwell@example.com'); await type(page, 'confirmEmail', 'jordan.testwell@example.com');
    await type(page, 'candidate-primary-phone-field', '5125550143');
  },
};
