/**
 * Formstack (form renderer 7.58, React), two pages. Markup read on two live forms; the switch between pages, the check for
 * empty boxes and what the upload shows afterwards are from memory. A live form with a date was not found, so there is none here.
 *
 *  • The tab has no title. The form's name stands in aria-label of the main block and, if the employer wrote one, in an <h1>.
 *  • The question of a composite field is a <div>; the group around the boxes repeats it for screen readers only. The small label
 *    ("First Name") comes AFTER its box. Every box also has an attribute label="Name" that no browser knows.
 *  • The hidden name of a list of choices ends in the words "Required field".
 *  • The next page is there from the start, hidden; "Previous" is there too, hidden from screen readers.
 *  • Upload: two buttons, "Choose File" and "Remove File", beside a hidden file box whose accept list has no dots.
 *  • Referees get the same name, position and e-mail boxes as the applicant, with the same autocomplete words.
 */
import { appPage } from '../../harness/pages.mjs';
import { act } from '../taleo/_act.mjs';
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';

const N = 5120417, id = (n) => `field${n}`;
const app = `
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const N = ${N}, STATES = [['', ''], ['AL', 'Alabama'], ['AK', 'Alaska'], ['CA', 'California'], ['NY', 'New York'], ['OK', 'Oklahoma'], ['TX', 'Texas'], ['UT', 'Utah'], ['APO', 'Army Post Office (U.S. Army and U.S. Air Force)']];
const Star = () => <span className="StyledRequiredMarker-sc-d195mo-0 fsRequiredMarker">*</span>;
const Words = ({ q, req }) => <><span>{q}</span>{req && <Star />}</>;
const Note = ({ n, error }) => <div id={'inline-error-field' + n} aria-describedby={'label-field' + n} aria-live="polite" className="StyledErrorBanner-sc-lo45jw-0">{error}</div>;
const Anchor = ({ n }) => <a id={'field-anchor-' + n} tabIndex={-1} aria-hidden="true"></a>;
function App() {
  const [v, setV] = useState({}), [page, setPage] = useState(1), [errors, setErrors] = useState({}), [done, setDone] = useState(false), file = useRef(null);
  window.__answers = () => ({ ...v, page });
  const set = (k, x) => setV((old) => ({ ...old, [k]: x }));
  const box = (k, o = {}) => ({ title: '', alt: '', id: k, name: k, type: 'text', value: v[k] ?? '', onChange: (e) => set(k, e.target.value), className: 'StyledInput__BaseStyledInput-sc-1cxwxcf-0', ...o });
  const single = (n, q, { req, area, ...o } = {}) => <label className="StyledLabel-sc-vn5hkq-0 fsLabelVertical fsFieldCell" id={'label-field' + n} htmlFor={'field' + n}><Anchor n={n} /><div className={'StyledLabelText-sc-1bsmirz-0 fsLabel' + (req ? ' fsRequiredLabel' : '')}><Words q={q} req={req} /></div><Note n={n} error={errors['field' + n]} />
    <div className="StyledSubFieldGroup-sc-ik27pq-0 fsSubFieldGroup"><div className="StyledSubField-sc-1wt4t9i-0">{area ? <textarea {...box('field' + n, { cols: 50, rows: 1, label: q, required: req, 'aria-describedby': 'inline-error-field' + n })} /> : <input {...box('field' + n, { label: q, required: req, autoComplete: 'off', placeholder: '', 'aria-describedby': 'inline-error-field' + n, ...o })} />}</div></div></label>;
  const name = (n, q, prefix) => <span className="StyledLabel-sc-vn5hkq-0 fsLabelVertical fsFieldCell"><Anchor n={n} /><div id={'label-field' + n} className="StyledLabelText-sc-1bsmirz-0 fsLabel fsRequiredLabel"><Words q={q} req /></div><Note n={n} error={errors['field' + n]} />
    <fieldset className="StyledFieldset-sc-1r8yz9c-0 fsSubFieldGroup"><legend className="hygSka"><Words q={q} req /></legend><div className="NameField__NameFieldSubfieldsRow-sc-1145faf-1">
      {[...(prefix ? [['prefix', 'Prefix', 'honorific-prefix']] : []), ['first', 'First Name', 'given-name'], ['last', 'Last Name', 'family-name']].map(([k, w, auto]) => <div key={k} className={'StyledSubField-sc-1wt4t9i-0 fsSubField fsName' + k[0].toUpperCase() + k.slice(1)}><input {...box('field' + n + '-' + k, { autoComplete: auto, label: q, required: true, maxLength: 20, 'aria-describedby': 'inline-error-field' + n })} /><label htmlFor={'field' + n + '-' + k} className="StyledLabel-sc-vn5hkq-0">{w}</label></div>)}
    </div></fieldset></span>;
  const part = (n, k, w, auto, cls, control) => <div className={'StyledSubField-sc-1wt4t9i-0 fsSubField ' + cls}>{control ?? <input {...box('field' + n + '-' + k, { autoComplete: auto, label: 'Address', required: true, 'aria-required': true, 'aria-describedby': 'inline-error-field' + n })} />}<label className="StyledLabel-sc-vn5hkq-0 fsSupportingSubLabel" htmlFor={'field' + n + '-' + k}>{w}</label></div>;
  const address = (n) => <span className="StyledLabel-sc-vn5hkq-0 fsLabelVertical fsFieldCell"><Anchor n={n} /><div id={'label-field' + n} className="StyledLabelText-sc-1bsmirz-0 fsLabel fsRequiredLabel"><Words q="Address" req /></div><Note n={n} />
    <div role="group" aria-labelledby={'label-field' + n} className="StyledSubFieldGroup-sc-ik27pq-0 fsSubFieldGroup">{part(n, 'address', 'Address Line 1', 'address-line1', 'fsFieldAddress')}{part(n, 'address2', 'Address Line 2', 'address-line2', 'fsFieldAddress2')}{part(n, 'city', 'City', 'address-level2', 'fsFieldCity')}
    {part(n, 'state', 'State', '', 'fsFieldState', <select autoComplete="address-level1" id={'field' + n + '-state'} type="address" label="Address" required name={'field' + n + '-state'} value={v['field' + n + '-state'] ?? ''} onChange={(e) => set('field' + n + '-state', e.target.value)}>{STATES.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>)}{part(n, 'zip', 'ZIP Code', 'postal-code', 'fsFieldZip')}</div></span>;
  const choice = (n, q, options, { type = 'radio', req } = {}) => <span className="StyledLabel-sc-vn5hkq-0 fsLabelVertical fsFieldCell"><Anchor n={n} /><div id={'label-field' + n} className={'StyledLabelText-sc-1bsmirz-0 fsLabel' + (req ? ' fsRequiredLabel' : '')}><Words q={q} req={req} /></div><Note n={n} error={errors['field' + n]} />
    <fieldset aria-describedby={'inline-error-field' + n} className="StyledFieldset-sc-1r8yz9c-0 StyledOptionWrapper-sc-1ah0fdf-0"><legend className="hygSka">{q + (req ? ' Required field' : '')}</legend>{options.map((o, k) => <div key={o}><label htmlFor={'field' + n + '_' + (k + 1)} className="StyledOptionLabel-sc-1bymt4x-0 fsOptionLabel">
      <input label={q} required={req} id={'field' + n + '_' + (k + 1)} type={type} value={o} name={'field' + n + (type === 'radio' ? '' : '[]')} checked={type === 'radio' ? v['field' + n] === o : (v['field' + n] ?? []).includes(o)} onChange={(e) => set('field' + n, type === 'radio' ? o : e.target.checked ? [...(v['field' + n] ?? []), o] : v['field' + n].filter((x) => x !== o))} /><span>{o}</span></label></div>)}</fieldset></span>;
  const list = (n, q, options) => <label className="StyledLabel-sc-vn5hkq-0 fsLabelVertical fsFieldCell" id={'label-field' + n} htmlFor={'field' + n}><Anchor n={n} /><div className="StyledLabelText-sc-1bsmirz-0 fsLabel"><Words q={q} /></div><Note n={n} /><select id={'field' + n} name={'field' + n} label={q} className="StyledSelectInput__BaseStyledSelectInput-sc-1qjysc9-0" value={v['field' + n] ?? ''} onChange={(e) => set('field' + n, e.target.value)}><option value=""></option>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>;
  const upload = (n, q) => <div className="StyledLabel-sc-vn5hkq-0 fsLabelVertical fsFieldCell" role="group" aria-labelledby={'label-field' + n}><Anchor n={n} /><label htmlFor={'file-upload-field' + n} id={'label-field' + n} className="StyledLabelText-sc-1bsmirz-0 fsLabel fsRequiredLabel"><Words q={q} req /></label><Note n={n} error={errors['field' + n]} />
    <div className="StyledLayout-sc-1njgxc8-0"><input id={'field' + n + '-choose-file'} className="StyledInputButton-sc-1fdvaf7-0 fsFileUploadButton" aria-label={q + ' Choose File'} type="button" value="Choose File" onClick={() => file.current.click()} /><input id={'field' + n + '-remove-file'} className="fsFileUploadButton" aria-label={q + ' Remove File'} type="button" value="Remove File" onClick={() => { file.current.value = ''; set('field' + n, ''); }} /><span className="StyledFileUploadName-sc-7rq3k5-0">{v['field' + n] || 'No File Chosen'}</span></div>
    <input ref={file} className="fsFieldFile" id={'file-upload-field' + n} required accept="jpg,jpeg,gif,png,bmp,tif,psd,pdf,doc,docx,xls,xlsx,txt,zip" tabIndex={-1} type="file" name={'field' + n} style={{ display: 'none' }} onChange={(e) => set('field' + n, e.target.files[0]?.name ?? '')} /></div>;
  const section = (n, title, text, children) => <div id={'fsSection' + n} className="StyledSection-sc-1jyjf4h-0 fsSection"><div className="StyledSectionHeader-sc-14xa0k7-0 fsSectionHeader">{title && <h2 className="StyledSectionHeading-sc-hpb4sc-0 fsSectionHeading">{title}</h2>}{text && <div className="fsSectionText">{text}</div>}</div>{children}</div>;
  const check = () => { const missing = {}; document.querySelectorAll('#fsPage' + N + '-' + page + ' [required]:not([name$="address2"])').forEach((e) => { const k = e.name.replace(/\\[\\]$/, ''); if (!v[k] || !v[k].length) missing[k.replace(/-.*/, '')] = 'This field is required.'; }); setErrors(missing); return !Object.keys(missing).length; };
  if (done) return <div className="fsBody"><p>Thank you for your application.</p></div>;
  return <div id={'fsform-container-' + N} className="fsform-container"><div role="main" aria-label="Teacher Aide Application" id={'fsForm-' + N} className={'StyledFormBody-sc-i2tr89-0 fsBody fsForm-' + N}><div className="InnerFormBody-sc-o0t3bv-0"><form autoComplete="off" id={'fsForm' + N} method="post" className="StyledForm-sc-1xaj75q-0 fsForm" action="https://lakeviewschools.formstack.com/forms/index.php" noValidate encType="multipart/form-data" onSubmit={(e) => { e.preventDefault(); if (check()) setDone(true); }}>
    <input tabIndex={-1} type="hidden" value={N} name="form" /><input tabIndex={-1} type="hidden" value="" name="password" /><input tabIndex={-1} type="hidden" value="" name="incomplete_email" />
    <div id={'fsPage' + N + '-1'} className={'StyledPage-sc-15mrpfq-0 fsPage' + (page === 1 ? '' : ' fsHidden')}>
      {section(90, '', <h1>Teacher Aide Application</h1>)}
      {section(91, 'Applicant information', null, <>{name(101, 'Name')}{single(102, 'Email', { req: true, type: 'email', autoComplete: 'email', size: 50 })}{single(103, 'Phone', { req: true, type: 'tel', autoComplete: 'tel' })}{address(104)}{single(105, 'Current employer')}{single(106, 'Position')}</>)}
      {section(92, 'References', <p>Please name one person who has seen you work with children.</p>, <>{name(110, 'First Professional Reference', true)}{single(111, 'Position and department', { req: true })}{single(112, 'Email address', { req: true, type: 'email', autoComplete: 'email' })}</>)}
    </div>
    <div id={'fsPage' + N + '-2'} className={'StyledPage-sc-15mrpfq-0 fsPage' + (page === 2 ? '' : ' fsHidden')}>
      {section(93, 'Eligibility', null, <>{choice(120, 'Are you legally authorized to work in the United States?', ['Yes', 'No'], { req: true })}{choice(121, 'Will you now or in the future require sponsorship for a work visa?', ['Yes', 'No'], { req: true })}{choice(122, 'Highest level of education completed', ['High School/GED', 'Associate', 'Bachelor’s', 'Master’s', 'Doctorate', 'Other'], { req: true })}{choice(123, 'Which age groups would you like to work with? (Select all that apply)', ['Pre-K', 'K-5', '6-8'], { type: 'checkbox' })}{list(124, 'How did you hear about this position?', ['District website', 'LinkedIn', 'Job fair', 'Other'])}{single(125, 'Why do you want to work with children?', { area: true })}</>)}
      {section(94, 'Attachments', null, <>{upload(130, 'Resume')}{choice(131, 'By submitting your information, you acknowledge that you have read our privacy policy.', ['I Acknowledge'], { type: 'checkbox', req: true })}</>)}
    </div>
    <div role="region" aria-label="Form actions" id={'fsSubmit' + N} className="StyledFormFooter-sc-9cjpwp-0 fsSubmit fsPagination"><div role="navigation" aria-label="Form navigation"><button className="fsPreviousButton" type="button" aria-label="Previous" aria-hidden={page === 1} tabIndex={page === 1 ? -1 : 0} style={page === 1 ? { visibility: 'hidden' } : {}} onClick={() => setPage(1)}><span>Previous</span></button>
      {page === 1 ? <button key="n" id={'fsNextButton' + N} className="fsNextButton" type="button" aria-label="Next" onClick={() => { if (check()) setPage(2); }}><span>Next</span></button> : <button key="s" id={'fsSubmitButton' + N} className="fsSubmitButton" type="submit">Submit</button>}</div></div></form></div></div></div>;
}
createRoot(document.getElementById('root')).render(<App />);`;

const one = { [`${id(101)}-first`]: 'Jordan', [`${id(101)}-last`]: 'Testwell', [id(102)]: 'jordan.testwell@example.com', [id(103)]: /512\D*555\D*0143/, [`${id(104)}-address`]: '1200 Barton Springs Rd', [`${id(104)}-address2`]: 'Apt 4B', [`${id(104)}-city`]: 'Austin', [`${id(104)}-state`]: 'TX', [`${id(104)}-zip`]: '78704', [id(105)]: 'Northwind Analytics', [id(106)]: 'Senior Data Analyst' };
const two = { [id(120)]: 'Yes', [id(121)]: 'No', [id(122)]: 'Master’s', [id(124)]: 'LinkedIn', [id(130)]: 'Jordan_Testwell_Resume.pdf' };
const referee = { [`#${id(110)}-prefix`]: 'Ms.', [`#${id(110)}-first`]: 'Riley', [`#${id(110)}-last`]: 'Sample', [`#${id(111)}`]: 'Principal', [`#${id(112)}`]: 'riley.sample@example.org' };
const onward = async (p) => { await p.click('.fsNextButton'); await p.waitForSelector(`#fsPage${N}-2:not(.fsHidden)`, { timeout: 5000 }); };

export default {
  name: 'Formstack — two pages; referees, a hidden second page, choices named "… Required field"',
  url: 'https://lakeviewschools.formstack.com/forms/teacher_aide_application',
  page: () => appPage(app, { title: '', head: '<style>.fsHidden{display:none}.hygSka{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}fieldset{border:0;padding:0;margin:0}.fsFieldCell{display:block;margin:0 0 14px}</style>', body: '<header role="banner"> </header><div id="root"></div>' }),
  expect: { ...one, [id(102)]: 'jordan.testwell@example.com', [id(103)]: '5125550188', [`${id(104)}-address2`]: '', ...two },
  blank: [id(123), id(125), id(131)],
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: one, blank: [`${id(110)}-prefix`, `${id(110)}-first`, `${id(110)}-last`, id(111), id(112)] }, 'page 1');
    await mustKnow(tab, problems, { company: /^lakeview ?schools$/i, title: 'Teacher Aide' });
    await byHand(p, referee);
    await retype(p, `#${id(103)}`, '5125550188');
    await retype(p, `#${id(104)}-address2`, '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { [id(103)]: '5125550188', [`${id(104)}-address2`]: '', [`${id(110)}-first`]: 'Riley' } }, 'corrected and emptied answers, Autofill pressed again');
    await act(tab, () => onward(p)); // page 2 is filled without pressing the button again
  },
  async human(p) {
    await byHand(p, { [`#${id(101)}-first`]: 'Jordan', [`#${id(101)}-last`]: 'Testwell', [`#${id(102)}`]: 'jordan.testwell@example.com', [`#${id(103)}`]: '5125550188', [`#${id(104)}-address`]: '1200 Barton Springs Rd', [`#${id(104)}-city`]: 'Austin', [`#${id(104)}-state`]: 'Texas', [`#${id(104)}-zip`]: '78704', [`#${id(105)}`]: 'Northwind Analytics', [`#${id(106)}`]: 'Senior Data Analyst', ...referee });
    await onward(p);
    await byHand(p, { [`#${id(120)}_1`]: true, [`#${id(121)}_2`]: true, [`#${id(122)}_4`]: true, [`#${id(124)}`]: 'LinkedIn' });
    const [chooser] = await Promise.all([p.waitForFileChooser({ timeout: 5000 }), p.click(`#${id(130)}-choose-file`)]);
    await chooser.accept([cv()]);
    await p.waitForFunction(() => /\.pdf/.test(document.querySelector('.StyledFileUploadName-sc-7rq3k5-0').textContent), { timeout: 5000 });
  },
};
