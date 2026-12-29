/**
 * HubSpot form on its share page (share.hsforms.com/<id>). Markup read on a live job application.
 *
 *  • React keeps the answers. Every question is div.hs-form__field > label#<property>-label[for=<property>-input] + input#<property>-input[name=<property>].
 *  • <property> is the name of a field in the employer's CRM, and people reuse old ones for new questions. Seen live: "Type of misconduct"
 *    stored in "phone", "Professional body" in "state", "Membership number" in "country", "Race" in "applicant_s_signature_". What the applicant
 *    reads is the label, so the label must win over name and id.
 *  • The tab title is only "Form"; the name of the form is an <h5> at the top. Neither names a job. A date is three boxes DD / MM / YYYY.
 *  • The e-mail address is looked up with a POST when the box loses the focus; the answer changes nothing here.
 *  • From memory: the text after sending.
 */
import { appPage } from '../../harness/pages.mjs';
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';

const yesNo = ['Yes', 'No'];
const FIELDS = [
  { p: 'position_you_are_applying_for', q: 'Position you are applying for ', req: 1 }, { p: 'firstname', q: 'First name (as per identity document)', auto: 'given-name', req: 1 }, { p: 'lastname', q: 'Last name (as per identity document)', auto: 'family-name', req: 1 },
  { p: 'gende', t: 'checkbox', q: 'Gender', options: ['Male', 'Female'], req: 1 }, { p: 'applicant_s_signature_', q: 'Race', req: 1 }, { p: 'email', t: 'email', q: 'Email', auto: 'email', req: 1 }, { p: 'mobilephone', t: 'tel', q: 'Mobile phone number', auto: 'tel', req: 1 },
  { p: 'are_you_authorized_to_work_in_the_united_states_', t: 'radio', q: 'Are you authorized to work in the United States?', options: yesNo, req: 1 },
  { p: 'highest_qualifications', t: 'select', q: 'Highest Qualification', options: ['High school', 'Diploma', 'Bachelors', 'Masters', 'Doctorate'], req: 1 }, { p: 'the_date_of_birth', t: 'date', q: 'The date of birth' },
  { p: 'do_you_have_a_criminal_record_', t: 'radio', q: 'Do you have a criminal record?', options: yesNo, req: 1 }, { p: 'address', q: 'If yes, what type of criminal act' }, { p: 'phone', t: 'tel', q: 'Type of misconduct/ Transgression', auto: 'tel' }, { p: 'city', q: 'Award/Sanction', auto: 'address-level2' },
  { p: 'state', q: 'Professional body', auto: 'address-level1' }, { p: 'country', q: 'Membership number', auto: 'country-name' }, { p: 'company', q: 'Expiry date', auto: 'organization' },
  { p: 'current_employer_', q: 'Current employer' }, { p: 'jobtitle', q: 'Current job title', auto: 'organization-title' }, { p: 'attach_cv_portfolio', t: 'file', q: 'Attach CV/Portfolio', req: 1 },
  { p: 'by_ticking_this_box_you_are_hereby_declaring_that_all_the_information_is_true', t: 'consent', q: 'By ticking this box you are hereby declaring that all the information provided in this application is to the best of my knowledge true and correct.' },
];
const page = () => appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client';
const FIELDS = ${JSON.stringify(FIELDS)}, L = 'hs-form__field__label', I = 'hs-form__field__input';
const Title = ({ f, tag: T = 'label', ...rest }) => <T id={f.p + '-label'} className={L} {...rest}><span lang="en">{f.q}</span>{f.req && <span className={L + '__required'}>*</span>}</T>;
function Field({ f, v, put }) {
  const id = f.p + '-input', must = f.req ? { required: true, 'aria-required': 'true' } : {};
  if (f.t === 'select') return <><Title f={f} htmlFor={id} /><select id={id} className={I} name={f.p} {...must} aria-invalid="false" value={v ?? ''} onChange={(e) => put(e.target.value)}><option value="">Please Select</option>{f.options.map((o) => <option key={o} label={o} value={o}>{o}</option>)}</select></>;
  if (f.t === 'file') return <><Title f={f} htmlFor={id} /><input type="file" id={id} className={I} name={f.p} {...must} size="30" aria-invalid="false" onChange={(e) => put(e.target.files[0]?.name ?? '')} /></>;
  if (f.t === 'date') return <><Title f={f} tag="div" /><div role="group" aria-invalid="false" aria-labelledby={f.p + '-label'}>{[['dd', 'Day'], ['mm', 'Month'], ['yyyy', 'Year']].map(([k, t], i) => <React.Fragment key={k}>{i > 0 && <span className="hs-form__date_input__separator">/</span>}<label id={'hs-form__date_input__' + k + '-label'}><span className="hs-form__visually-hidden">{t}</span>
    <input id={f.p + '-fragment-' + i * 2 + '-input'} name={f.p + '__' + k.toUpperCase()} placeholder={k.toUpperCase()} aria-invalid="false" maxLength={k.length} className={I + ' hs-form__date_input__fragment hs-form__date_input__' + k} type="text" pattern="[0-9]*" inputMode="numeric" aria-labelledby={'hs-form__date_input__' + k + '-label'} value={v?.[k] ?? ''} onChange={(e) => put({ ...v, [k]: e.target.value })} /></label></React.Fragment>)}</div></>;
  if (f.options || f.t === 'consent') { const type = f.t === 'radio' ? 'radio' : 'checkbox';
    return <><Title f={f} tag="div" /><div><div className="hs-form__field__options__container" role={f.t === 'radio' ? 'radiogroup' : 'group'} aria-invalid="false" aria-labelledby={f.p + '-label'}>{(f.options ?? ['']).map((o, i) => <div key={i}><label id={f.p + '-label-' + (i + 1)} className={L + ' hs-form__field__' + type + '__label'}><input id={f.p + '-input-' + (i + 1)} className={I + ' hs-form__field__' + type + '__input'} type={type} name={f.p} aria-invalid="false" aria-labelledby={f.p + '-label-' + (i + 1)} value={o} checked={(v ?? []).includes(o || 'ticked')} onChange={(e) => put(type === 'radio' ? [o] : e.target.checked ? [...v ?? [], o || 'ticked'] : v.filter((x) => x !== (o || 'ticked')))} />{o && <span className={'hs-form__field__' + type + '__label-text'}>{o}</span>}</label></div>)}</div></div></>; }
  return <><Title f={f} htmlFor={id} /><input aria-invalid="false" {...must} autoComplete={f.auto} inputMode={f.t ?? 'text'} id={id} className={I} type={f.t ?? 'text'} name={f.p} value={v ?? ''} onChange={(e) => put(e.target.value)} onBlur={f.t === 'email' ? () => v && fetch('https://forms.hsforms.com/emailcheck/v1/json-ext', { method: 'POST', body: v }) : undefined} /></>;
}
function App() {
  const [v, set] = useState({});
  window.__answers = () => Object.fromEntries(FIELDS.map((f) => [f.p, Array.isArray(v[f.p]) ? v[f.p].join('|') : f.t === 'date' ? Object.values(v[f.p] ?? {}).join('') : v[f.p] ?? '']));
  const Row = ({ children }) => <div className="hs-form__row"><div className="hs-form__group">{children}</div></div>;
  return <form className="hs-form hs-form_theme-canvas hs-form_free" lang="en" onSubmit={(e) => e.preventDefault()}><div className="hs-form__pagination-content-container"><div className="hs-form__row"><div className="hs-form__group"><div><h3></h3><h5>Riverbend Utilities Application for Jobs Form</h5></div></div></div>
    {FIELDS.map((f) => <div key={f.p} className="hs-form__row"><div className="hs-form__group"><div className="hs-form__field-row"><div className="hs-form__field-row__column"><div className={'hs-form__field hs-form__field-' + f.p + ' hs-' + f.p}>{Field({ f, v: v[f.p], put: (x) => set((o) => ({ ...o, [f.p]: x })) })}</div></div></div></div></div>)}</div>
    <div className="hs-form__actions"><button type="submit" className="hs-form__actions__submit">Submit</button></div></form>;
}
createRoot(document.getElementById('form-target')).render(<App />);`, { title: 'Form', body: '<main id="main"><div class="container loaded"><div id="form-target"></div></div></main>', head: '<style>body{font:15px sans-serif;max-width:640px;margin:auto}.hs-form__row{margin:12px 0}.hs-form__field__label{display:block}.hs-form__visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(1px,1px,1px,1px)}</style>' });

const person = { firstname: 'Jordan', lastname: 'Testwell', gende: 'Female', applicant_s_signature_: 'Asian', email: 'jordan.testwell@example.com', mobilephone: /512\D*555\D*0143$/, are_you_authorized_to_work_in_the_united_states_: 'Yes', highest_qualifications: 'Masters', current_employer_: 'Northwind Analytics', attach_cv_portfolio: /Resume\.pdf$/ };
export default {
  name: 'HubSpot — share page whose property names have nothing to do with the questions',
  url: 'https://share.hsforms.com/1aBcDeFgHiJkLmNoPqRsTuVwXyZ0', page,
  routes: { 'https://forms.hsforms.com/emailcheck/v1/json-ext': { body: '{"success":true,"emailFree":true}', type: 'application/json' } },
  expect: { ...person, jobtitle: 'Data Lead' },
  blank: ['position_you_are_applying_for', 'the_date_of_birth', 'do_you_have_a_criminal_record_', 'address', 'phone', 'city', 'state', 'country', 'company', FIELDS.at(-1).p],
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: { jobtitle: 'Senior Data Analyst' } }, 'first Autofill');
    await mustKnow(tab, problems, { company: /^(Riverbend Utilities)?$/, title: '' });
    await retype(p, '#jobtitle-input', 'Data Lead');
    await tab.settle();
    await tab.fill();
  },
  human: (p) => byHand(p, { '#firstname-input': 'Jordan', '#lastname-input': 'Testwell', '#gende-input-2': true, '#applicant_s_signature_-input': 'Asian', '#email-input': person.email, '#mobilephone-input': '5125550143', '#are_you_authorized_to_work_in_the_united_states_-input-1': true, '#highest_qualifications-input': 'Masters', '#current_employer_-input': 'Northwind Analytics', '#jobtitle-input': 'Data Lead', '#attach_cv_portfolio-input': cv() }),
};
