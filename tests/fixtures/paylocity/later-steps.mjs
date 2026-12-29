/**
 * Paylocity, steps after the candidate information: company questions, references,
 * equal opportunity survey, and the last page with the work authorization, the
 * conviction question and the signature. One page, "Next Step" swaps the content.
 * Not reachable without sending data, so rebuilt from the site's public script: markup,
 * ids, control types and fixed labels are its own; the company's questions and the
 * survey options come from its server and are made up here.
 */
import { appPage } from '../../harness/pages.mjs';
import { PCTY, url, pick } from './_pcty.mjs';

const page = () => appPage(`${PCTY}
/** The question's words are plain text above the buttons: no fieldset, no group role, no name. */
const Frame = ({ kind, children }) => <div><div className="row editable-screener margin-right" style={{ wordBreak: 'break-word' }}><div className="col-xs-12 editable-interior"><div className="row-float-fill"><div className="col-fluid"><div className={'form-group drag-edit padding-bottom-none ' + kind}>{children}</div></div></div></div></div></div>;
function Multi({ q, title, required, options, several }) {
  const data = useStore(), id = 'multiQuestionAnswer' + q, got = data[id];
  const flip = (o, on) => set(id, on ? [...(got ?? []), o] : (got ?? []).filter((x) => x !== o));
  return <Frame kind="toggle toggle-inline multi-question"><p><span className="type-semibold">{title}</span>{required ? ' (required)' : ''}</p>{options.map((o, i) => <div className="drag-edit-radios" key={o}>
    {several ? <input checked={!!got?.includes(o)} id={id + '_' + i} name={id} onChange={(e) => flip(o, e.target.checked)} type="checkbox" /> : <input checked={got === o} id={id + '_' + i} name={id} onChange={() => set(id, o)} type="radio" />}<label className={i === options.length - 1 ? 'margin-bottom-22' : ''} htmlFor={id + '_' + i}>{o}</label></div>)}</Frame>;
}
/** The site is told 150 ms after the last key, or when the box loses the focus. */
function Open({ index, title, required, area }) {
  const id = 'screener-question-' + index + (area ? '-textarea' : '-text'), [text, setText] = useState(''), later = useRef();
  const p = { id, value: text, style: { marginBottom: 0 }, onChange: (e) => { const v = e.target.value; setText(v); clearTimeout(later.current); later.current = setTimeout(() => set(id, v), 150); }, onBlur: (e) => set(id, e.target.value) };
  return <Frame kind="text-question"><p><label>{title}</label>{required ? ' (required)' : ''}</p>{area ? <textarea rows="4" {...p} /> : <input type="text" {...p} />}</Frame>;
}
const Questions = () => <div className="col-xs-12 section-wrapper" id="pcty-wr-apply-screeners"><Heading>Additional Questions</Heading><div className="row"><div className="col-xs-12 application-screener-override no-horizontal-padding">
  <Multi q={501} title="Are you legally authorized to work in the United States?" required options={['Yes', 'No']} />
  <Multi q={502} title="Will you now or in the future require sponsorship for employment visa status?" required options={['Yes', 'No']} />
  <Multi q={503} title="Are you at least 18 years of age?" required options={['Yes', 'No']} />
  <Multi q={504} title="Which of these tools have you used? (Select all that apply)" options={['SQL', 'Python', 'SAS', 'Alteryx']} several />
  <Open index={4} title="How many years of professional experience do you have?" required />
  <Open index={5} title="What are your salary expectations?" />
  <Multi q={507} title="Have you ever worked for Acme Risk Managers or one of its affiliates?" options={['Yes', 'No']} />
  <Multi q={508} title="Do you have reliable transportation to and from work?" options={['Yes', 'No']} />
  <Open index={8} title="Why would you like to work for Acme Risk Managers?" area /></div></div></div>;
const References = () => <div className="col-xs-12 section-wrapper" id="pcty-wr-apply-references"><Heading>References</Heading>{[0, 1].map((i) => <span className="reference-group" key={i}><div className="col-xs-12 no-horizontal-padding"><Heading>Reference {i + 1}</Heading>
  <Half><Text id={'references.name.' + i} label="Name" required /></Half><Half><Text id={'references.email.' + i} label="Email Address" required /></Half><Half><Text id={'references.phone.' + i} label="Phone Number" /></Half><Half><List id={'references.referenceType.' + i} label="Personal or Work Reference?" options={['Personal', 'Work']} /></Half><Half><List id={'references.yearsKnown.' + i} label="Years Known" options={['Less than 1', '1', '2', '3', '4', '5+']} /></Half></div></span>)}</div>;
const Survey = () => <div className="col-xs-12 no-horizontal-padding" id="pcty-wr-eeopage"><h2>Equal Employment Opportunity</h2><p>It is completely optional for you to submit this information.</p>
  <div className="col-md-6 col-xs-12"><List id="acknowledgements.eeoGender" label="Gender" options={['Male', 'Female', 'Decline to answer']} /></div><div className="col-md-6 col-xs-12"><List id="acknowledgements.racialOrEthnicGroup" label="Race and/or Ethnicity" options={['Hispanic or Latino', 'White (Not Hispanic or Latino)', 'Black or African American (Not Hispanic or Latino)', 'Asian (Not Hispanic or Latino)', 'Two or More Races (Not Hispanic or Latino)', 'Decline to answer']} /></div>
  <h2>Voluntary Self-Identification of “Protected” Veteran Status</h2><h3>Why Are You Being Asked to Complete This Form?</h3><p>We ask you to tell us if you are a protected veteran.</p>
  <List id="acknowledgements.militaryService" label="Veteran Status" options={['I am a protected veteran', 'I am not a protected veteran', 'I do not wish to answer']} />
  <h2>Voluntary Self-Identification of Disability</h2><h3>How do I know if I have a disability?</h3><p>A disability is a condition that substantially limits one or more of your major life activities.</p>
  <List id="acknowledgements.disability" label="Disability Status" options={['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer']} /></div>;
function Last() {
  const data = useStore();
  return <div className="col-xs-12"><Heading>Work Authorization</Heading><Full><YesNo id="acknowledgements.authorizedToWorkInUs" label="Are you authorized to work lawfully in the United States?" required /></Full>
    <Full><YesNo id="acknowledgements.priorFelony" label="Have you ever been convicted of a felony?" /></Full>
    <Full><input type="checkbox" id="acknowledgements.acknowledgementAccepted" checked={!!data.accepted} onChange={(e) => set('accepted', e.target.checked || null)} /><label htmlFor="acknowledgements.acknowledgementAccepted">I certify that the information in this application is true and complete</label></Full>
    <div aria-labelledby="esignatureHeading" className="col-xs-12 section-top-border" data-automation-id="esignature-section" id="pcty-wr-esignature" role="group"><h2 id="esignatureHeading">E-signature</h2>
      <label><input type="checkbox" checked={!!data.consent} onChange={(e) => set('consent', e.target.checked || null)} /> I agree to sign electronically</label><input type="text" id="applicationSignature" aria-label="Type your signature" value={data.signature ?? ''} onChange={(e) => set('signature', e.target.value)} /></div></div>;
}
function App() {
  const [step, setStep] = useState(0), Step = [Questions, References, Survey, Last][step];
  return <div className="container application citrus"><div id="pcty-wr-container"><div>Step {step + 2} of 6</div><Step />{step < 3 ? <Next onClick={() => setStep(step + 1)} /> : <div className="col-xs-12"><button type="button" className="button form-button" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}>Submit Application</button></div>}</div></div>;
}
mount(<App />);`, { title: 'Acme Risk Managers - Data Analyst Application' });

const Q = (n) => `multiQuestionAnswer${n}`, ack = (k) => `acknowledgements.${k}`;
const next = (page) => page.click('#btnNext');
export default {
  name: 'Paylocity — questions, references, survey and signature', url, page,
  expect: {
    [Q(501)]: 'Yes', [Q(502)]: 'No', [Q(503)]: 'Yes', [Q(504)]: (v) => !v?.length || v.every((x) => ['SQL', 'Python'].includes(x)), 'screener-question-4-text': /^\D*8/, 'screener-question-5-text': /110,?000/, [Q(507)]: (v) => !v || v === 'No',
    [ack('eeoGender')]: 'Female', [ack('racialOrEthnicGroup')]: 'Asian (Not Hispanic or Latino)', [ack('militaryService')]: 'I am not a protected veteran', [ack('disability')]: /^No, I do not have/, [ack('authorizedToWorkInUs')]: 'Yes',
  },
  blank: [Q(508), 'screener-question-8-textarea', ...[0, 1].flatMap((i) => ['name', 'email', 'phone', 'referenceType', 'yearsKnown'].map((k) => `references.${k}.${i}`)), ack('priorFelony'), 'accepted', 'consent', 'signature'],
  async steps(tab) {
    for (let i = 0; i < 3; i++) { await tab.settle({ quiet: 2500 }); await next(tab.page); await tab.waitForRun(); }
    await tab.settle({ quiet: 2500 });
  },
  async human(page) {
    const tick = (id) => page.click(`label[for="${id}"]`), write = async (id, text) => { await page.click(`#${id}`); await page.keyboard.type(text); };
    await tick(`${Q(501)}_0`); await tick(`${Q(502)}_1`); await tick(`${Q(503)}_0`); await tick(`${Q(504)}_0`); await tick(`${Q(504)}_1`); await write('screener-question-4-text', '8'); await write('screener-question-5-text', '110000'); await tick(`${Q(507)}_1`);
    await next(page); await page.waitForSelector('[id="references.name.0"]'); await next(page); await page.waitForSelector('#pcty-wr-eeopage');
    await pick(page, ack('eeoGender'), 'Female'); await pick(page, ack('racialOrEthnicGroup'), 'Asian (Not Hispanic or Latino)'); await pick(page, ack('militaryService'), 'I am not a protected veteran'); await pick(page, ack('disability'), 'No, I do not have a disability and have not had one in the past');
    await next(page); await page.waitForSelector('#applicationSignature'); await pick(page, ack('authorizedToWorkInUs'), 'Yes');
  },
};
