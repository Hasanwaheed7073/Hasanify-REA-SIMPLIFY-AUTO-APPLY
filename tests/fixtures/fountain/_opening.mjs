/**
 * Fountain (fountain.com, web., us-2., us-4., <company>.fountain.com): the public page of an opening, /apply/<company>/opening/<job>.
 * Rebuilt from the live DOM of five openings (Dec 2026): a React app with Material-UI 4.
 *  - No heading names the job: it stands in a <span>, in <meta name="title"> and (as a short name) in the address. The page title
 *    is "Apply to <company> (Fountain)".
 *  - Every box lies inside its <label>, together with the outline's <legend> (a zero-width space). The phone number is
 *    intl-tel-input with the whole country list inside the label; the box itself has no name, the number goes into two hidden inputs.
 *  - Questions: <label for="<id>"> above a <fieldset> whose radio group carries that id. Nothing is marked as required.
 *  - Below them agreements to texts and calls (some openings: without a name, some: required), then the bot check and "Continue".
 */
import { appPage } from '../../harness/pages.mjs';

/** fields: [{ id, label, type, name, autoComplete, pattern }], questions: [{ id, text, options, multi }], agree: [{ name, text, more, required }] */
export const opening = ({ company, job, short, fields = BASICS, questions = [], agree = MARKETING, description = '<p>You serve our guests and keep the counter tidy.</p>' }) => () => appPage(`const O = ${JSON.stringify({ company, job, fields, questions, agree, description })};\n${APP}`, {
  title: `Apply to ${company} (Fountain)`, head: `<meta name="title" content="${job}"><meta name="description" content="Now hiring"><meta property="og:type" content="website">${CSS}`,
});
export const at = (company, job, host = 'web') => `https://${host}.fountain.com/apply/${company}/opening/${job}`;

const NAME = "\\s*[\\p{L}\\-'’]+(\\s+[\\p{L}\\-'’]+)*\\s*";
export const BASICS = [
  { id: 'firstname', name: 'first_name', label: 'First Name (Legal)', autoComplete: 'given-name', pattern: NAME },
  { id: 'lastname', name: 'last_name', label: 'Last Name (Legal)', autoComplete: 'family-name', pattern: NAME },
  { id: 'email', name: 'email', label: 'Email', type: 'email', autoComplete: 'email', pattern: '^[A-Za-z0-9\\._%+\\-]+[^\\.]@[A-Za-z0-9\\.\\-]+\\.[A-Za-z]{2,}$' },
  { id: 'phone', name: 'phone_number', label: 'Phone Number', type: 'tel' },
];
export const PLACE = [{ id: 'city', name: 'city', label: 'City' }, { id: 'zipcode', name: 'zipcode', label: 'Zip Code' }];
export const MARKETING = [
  { name: '', key: 'text_me', text: 'Text me about future opportunities.', more: 'By checking the above, you consent to receiving marketing texts about future job opportunities.' },
  { name: '', key: 'call_me', text: 'Call me about future opportunities.', more: 'By checking the above, you consent to receiving marketing calls about future job opportunities.' },
];

const CSS = `<style>body{font:16px Roboto,sans-serif;margin:0}main{max-width:720px;margin:auto}label{display:block;margin:12px 0}fieldset{border:0;padding:0;margin:0}.MuiOutlinedInput-root{position:relative;display:inline-flex;width:100%}
.MuiOutlinedInput-input{font:inherit;padding:12px;width:100%;border:0;background:none}.MuiOutlinedInput-notchedOutline{position:absolute;inset:-5px 0 0;border:1px solid #bbb;pointer-events:none;padding:0 8px;margin:0}.MuiFormControlLabel-root{display:inline-flex;align-items:center;margin:4px 0}
.MuiIconButton-root{position:relative;padding:9px;display:inline-flex}.dot{width:20px;height:20px;border:2px solid #777;border-radius:50%}.box{border-radius:3px}.Mui-checked .dot{background:#3f51b5}.MuiIconButton-label input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:inherit}
.iti{position:relative;display:flex}.iti__hide{display:none!important}.iti__a11y-text{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.iti__country-selector{position:absolute;top:44px;background:#fff;border:1px solid #aaa;z-index:3}.iti__country-list{max-height:180px;overflow:auto;list-style:none;padding:0;margin:0}
.iti__tel-input{font:inherit;padding:12px;flex:1}.iti__country-container{position:static}.desc{max-height:120px;overflow:hidden}.desc.open{max-height:none}footer{color:#666}</style>`;

const APP = `
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import intlTelInput from 'intl-tel-input/intlTelInputWithUtils';

const sent = {}; window.__answers = () => ({ ...sent });
const T = ({ children, v = 'colorInherit' }) => <span className={'MuiTypography-root MuiTypography-' + v}>{children}</span>;

function Text({ f }) {
  const [value, set] = useState('');
  sent[f.name] = value;
  return <label htmlFor={f.id}><div><span>{f.label}</span></div><div className="MuiFormControl-root MuiTextField-root MuiFormControl-fullWidth"><div className="MuiInputBase-root MuiOutlinedInput-root MuiInputBase-fullWidth MuiInputBase-formControl">
    <input aria-invalid="false" autoComplete={f.autoComplete} id={f.id} name={'application_form[' + f.name + ']'} required type={f.type ?? 'text'} pattern={f.pattern} className="MuiInputBase-input MuiOutlinedInput-input" value={value} onChange={(e) => set(e.target.value)} />
    <fieldset aria-hidden="true" className="MuiOutlinedInput-notchedOutline"><legend><span>&#8203;</span></legend></fieldset></div></div></label>;
}

function Phone({ f }) {
  const box = useRef(null), [number, set] = useState({ e164: '', country: 'US' });
  useEffect(() => {
    const iti = intlTelInput(box.current, { initialCountry: f.country ?? 'us', separateDialCode: true, countryOrder: ['us', 'ca'] });
    const read = () => set({ e164: iti.getNumber() ?? '', country: (iti.getSelectedCountry?.() ?? iti.getSelectedCountryData?.())?.iso2?.toUpperCase() ?? '' });
    box.current.addEventListener('input', read); box.current.addEventListener('countrychange', read);
    return () => iti.destroy();
  }, []);
  sent[f.name] = number.e164; sent.country_code = number.country;
  return <label htmlFor={f.id}><div><span>{f.label}</span></div><div><div><input ref={box} type="tel" id={f.id} autoComplete="tel" required defaultValue="" /></div>
    <input type="hidden" name="application_form[phone_number]" value={number.e164} readOnly /><input type="hidden" name="application_form[country_code]" readOnly value={number.country} /><p className="MuiFormHelperText-root"></p></div></label>;
}

function Question({ q }) {
  const [picked, set] = useState(q.multi ? [] : '');
  sent[q.id] = picked;
  const has = (o) => (q.multi ? picked.includes(o) : picked === o);
  return <div className="MuiBox-root"><div className="MuiBox-root"><label className="MuiFormLabel-root MuiInputLabel-root MuiInputLabel-animated" htmlFor={q.id}><T>{q.text}</T></label></div>
    <fieldset className="MuiFormControl-root MuiFormControl-fullWidth"><div className="MuiFormGroup-root" role={q.multi ? undefined : 'radiogroup'} id={q.id}>{q.options.map((o) => <label className="MuiFormControlLabel-root" color="default" key={o}>
      <span className={'MuiButtonBase-root MuiIconButton-root ' + (q.multi ? 'MuiCheckbox-root' : 'MuiRadio-root') + (has(o) ? ' Mui-checked' : '')} aria-disabled="false"><span className="MuiIconButton-label"><input name={'application_form[' + q.id + ']'} required={!q.multi} type={q.multi ? 'checkbox' : 'radio'} value={o} checked={has(o)} onChange={() => set(!q.multi ? o : has(o) ? picked.filter((x) => x !== o) : [...picked, o])} /><div className={q.multi ? 'dot box' : 'dot'}></div></span></span>
      <span className="MuiTypography-root MuiFormControlLabel-label MuiTypography-body1">{o}</span></label>)}</div><span className="MuiTypography-root MuiFormHelperText-root MuiTypography-colorInherit"></span></fieldset></div>;
}

function Agree({ a }) {
  const [on, set] = useState(false);
  sent[a.key ?? a.name] = on ? 'on' : '';
  return <div className="MuiFormControl-root"><label className="MuiFormControlLabel-root"><span className={'MuiButtonBase-root MuiIconButton-root MuiCheckbox-root' + (on ? ' Mui-checked' : '')} aria-disabled="false"><span className="MuiIconButton-label"><input name={a.name ? 'application_form[' + a.name + ']' : undefined} required={!!a.required} type="checkbox" value="" checked={on} onChange={(e) => set(e.target.checked)} /><div className="dot box"></div></span></span>
    <span className="MuiTypography-root MuiFormControlLabel-label MuiTypography-body1">{a.text}<span className="MuiTypography-root MuiFormHelperText-root MuiTypography-displayBlock">{a.more}</span></span></label></div>;
}

function Page() {
  const [open, setOpen] = useState(false);
  return <main><div aria-live="polite" aria-busy="false">
    <div><T>{O.job}</T> <T>{O.company}</T></div><div><span>Address</span> <T>500 Congress Ave, Austin, TX, 78701, US</T></div><div><span>Compensation</span> <T>$17.50/hour</T> <span>Schedule</span> <T>Part time</T></div>
    <div className="hasToggle"><div><T>Description</T></div><div id=":r0:" className={'desc' + (open ? ' open' : '')} dangerouslySetInnerHTML={{ __html: O.description }} /><button className="MuiButtonBase-root MuiButton-root MuiButton-outlined" type="button" aria-expanded={open} aria-controls=":r0:" onClick={() => setOpen(!open)}><span className="MuiButton-label">{open ? 'Read less' : 'Read more'}</span></button></div>
    <div><div><T>Start Your Application</T></div><form noValidate autoComplete="on" onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}>
      <div>{O.fields.map((f) => (f.type === 'tel' ? <Phone f={f} key={f.id} /> : <Text f={f} key={f.id} />))}<input type="hidden" id="check_if_applicant_is_duplicate" name="application_form[check_if_applicant_is_duplicate]" value="true" /><input type="hidden" id="referral_Id" name="application_form[referral_id]" value="" /></div>
      {O.questions.map((q) => <Question q={q} key={q.id} />)}
      <div>{O.agree.map((a) => <Agree a={a} key={a.key ?? a.name} />)}<div id="cf-turnstile"><div><div></div><input type="hidden" name="cf_turnstile_response" id="cf-chl-widget-1_response" /></div></div><T>This page is protected by Cloudflare Turnstile.</T>
        <button className="MuiButtonBase-root MuiButton-root MuiButton-contained MuiButton-containedPrimary" tabIndex={0} type="submit"><span className="MuiButton-label">Continue</span></button></div>
    </form></div>
    <a className="MuiButtonBase-root MuiButton-root MuiButton-outlined" href="/c/all"><span className="MuiButton-label">View all</span></a></div>
    <footer><div className="MuiBox-root"><span className="MuiTypography-root MuiTypography-caption">Powered By</span> Fountain</div></footer></main>;
}
createRoot(document.getElementById('root')).render(<Page />);
`;

/** By hand. */
import { press } from './_tools.mjs';
export async function byHand(page, text = {}, choices = {}) {
  for (const [id, v] of Object.entries({ firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: '5125550143', ...text })) { await page.click(`[id="${id}"]`); await page.keyboard.type(v); }
  for (const [id, v] of Object.entries(choices)) await press(page, `[id="${id}"] label`, v);
}
export const BASIC_ANSWERS = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone_number: '+15125550143', country_code: 'US' };
