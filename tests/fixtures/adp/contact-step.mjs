/**
 * ADP Workforce Now career center: the first step after "Apply" ("Tell us about yourself").
 * Markup copied from a live career center; how the phone box behaves is taken from the
 * component in ADP's public script (react-phone-number-input, international, calling code not
 * editable): the box is never empty, it starts as "+1", digits typed without a "+" are put
 * behind the calling code, and the site takes the number over when the box loses the focus.
 * The buttons below the form start a one-time code or a social sign-in: nobody presses them.
 */
import { appPage } from '../../harness/pages.mjs';

const COUNTRIES = [['AF', 'Afghanistan', '93'], ['AS', 'American Samoa', '1'], ['AG', 'Antigua and Barbuda', '1'], ['AU', 'Australia', '61'], ['BS', 'Bahamas', '1'], ['CA', 'Canada', '1'], ['DE', 'Germany', '49'], ['IN', 'India', '91'], ['MX', 'Mexico', '52'], ['PE', 'Peru', '51'], ['PR', 'Puerto Rico', '1'], ['GB', 'United Kingdom', '44'], ['US', 'United States', '1']];
const page = () => appPage(`
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
const COUNTRIES = ${JSON.stringify(COUNTRIES)};
const answers = { phoneCountry: 'US' };
window.__answers = () => ({ ...answers });
const Label = ({ id, children }) => <div className="mdf-label mb-2 flex items-center"><label className="personal-step-phoneHeader required-indicator" id={id} aria-live="polite">{children}</label></div>;
function Box({ id, err, label, name, max }) {
  const [v, setV] = useState('');
  return <><Label>{label}</Label><input id={id} aria-describedby={err} aria-label={label} aria-required="true" className="vdl-textbox" maxLength={max} name={name} type="text" value={v} onChange={(e) => { setV(e.target.value); answers[id] = e.target.value; }} /><wfn-text id={err} role="alert" class="experience-vdl-error-label hydrated"></wfn-text></>;
}
/** "+1" stays in front whatever is typed; shown as "+1 512 555 0143". */
const show = (digits, code) => '+' + [code, ...(code === '1' ? [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)] : [digits])].filter(Boolean).join(' ');
function Phone() {
  const [country, setCountry] = useState('US'), [national, setNational] = useState(''), code = COUNTRIES.find((c) => c[0] === country)[2];
  const change = (e) => { const t = e.target.value.replace(/[^\\d+]/g, ''); setNational(t.startsWith('+' + code) ? t.slice(1 + code.length).replace(/\\D/g, '') : t.startsWith('+') ? '' : t); };
  const commit = (e) => { if (e.target.tagName === 'INPUT') { answers.phone = national ? '+' + code + national : ''; } };
  return <div role="group" className="" tabIndex="-1" onBlur={commit}><div data-testid="phone-dial" className="mdf-Phone dial"><div className="PhoneInput"><div className="rrui__select rrui__select--compact" style={{ position: 'relative', display: 'inline-block' }}><div className="rrui__input">
    <select name="phoneCountry" className="rrui__outline rrui__select__native rrui__select__native--overlay" style={{ position: 'absolute', inset: 0, opacity: 0 }} value={country} onChange={(e) => { setCountry(e.target.value); answers.phoneCountry = e.target.value; }}>{COUNTRIES.map((c) => <option key={c[0]} value={c[0]} className="rrui__select__native-option">{c[1]}</option>)}</select>
    <button type="button" tabIndex="-1" aria-hidden="true" aria-label={COUNTRIES.find((c) => c[0] === country)[1]} aria-expanded="false" className="rrui__button-reset rrui__outline rrui__select__button rrui__input-element"><span className="rrui__select__selected-content"><span className="rrui__select__selected-label rrui__text-line"><span className="PhoneInputCountryIcon PhoneInputCountryIcon--border">&nbsp;&nbsp;</span></span><span className="rrui__select__arrow"></span></span></button></div></div>
    <input type="tel" autoComplete="tel" id="login_view_phone" aria-label="Mobile Number" aria-describedby="mobileNumberInstruction mobileNumberError" data-testid="phone-input" placeholder="Phone Number" name="phone" className="PhoneInputInput" value={show(national, code)} onChange={change} /></div></div></div>;
}
const Col = ({ children }) => <div className="personal-info vdl-col-xs">{children}</div>;
createRoot(document.getElementById('root')).render(<div className="recruitment-style-container"><div className="recruitment-container vdl-container bg-white pt-4 recruitment-shell-content-container"><div id="recruitment_content" tabIndex="-1" data-view-name="jobApplicationFlowView"><div name="loginView" tabIndex="-1" data-view-name="loginView"><div className="guest-login-container"><div className="banner">Tell us about yourself.</div>
  <div className="login-form-container" data-isguestapply="true" data-renderemail="true"><div className="vdl-row"><Col><Box id="guestFirstName" err="firstNameErrLbl" label="First Name" max={50} /></Col><Col><Box id="guestLastName" err="lastNameErrLbl" label="Last Name" max={50} /></Col></div><div className="personal-info"><Box id="guestEmail" err="loginIdErrLbl" label="Email" name="Email" /></div>
    <div><Label id="mobileNumberLbl">Mobile Number</Label><Phone /><wfn-text id="mobileNumberInstruction" class="sr-only hydrated">Country code was added to the field.</wfn-text></div></div>
  <div className="proceedButtonContainer"><sdf-button emphasis="primary" id="recruitment_login_recaptcha" class="g-recaptcha hydrated" tabindex="0" aria-label="Continue" role="button">Continue</sdf-button></div><div className="alternateText">You can also sign in with a social media account.</div>
  <sdf-button id="recruitment_login_signInWithLinkedIn" class="button-container linkedin-container hydrated" tabindex="0" aria-label="Sign in with LinkedIn" role="button"></sdf-button></div></div></div></div></div>);`, { title: 'Career Center | Recruitment', head: '<style>wfn-text, sdf-button { display: inline-block } .sr-only { position: absolute; left: -9999px }</style>' });

export default {
  name: 'ADP Workforce Now — first step, phone box that starts as "+1"',
  url: 'https://workforcenow.adp.com/mascsr/default/mdf/recruitment/recruitment.html?cid=11111111-2222-3333-4444-555555555555&ccId=19000101_000001&lang=en_US&jobId=1000001', page,
  expect: { guestFirstName: 'Jordan', guestLastName: 'Testwell', guestEmail: 'jordan.testwell@example.com', phone: '+15125550143', phoneCountry: 'US' },
  async human(page) {
    for (const [id, text] of [['guestFirstName', 'Jordan'], ['guestLastName', 'Testwell'], ['guestEmail', 'jordan.testwell@example.com'], ['login_view_phone', '5125550143']]) { await page.click(`#${id}`); await page.keyboard.type(text); await page.keyboard.press('Tab'); }
  },
};
