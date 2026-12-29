/**
 * UKG Pro Recruiting, "Quick apply": the one application form of this board that needs no account.
 * Structure, ids, names, labels and order were compared with a real company's form; behaviour comes
 * from the site's own public script. The company, the screening questions and the server's answer
 * are invented. Left out: the consent card before the form, the bot check and the e-mailed code.
 * The voluntary questions and the screening questions sit in four sections that start CLOSED. Once
 * the applicant is not Hispanic, a list "Race" is added to the first section. The server reads the
 * resume and its findings replace name, e-mail and phone.
 */
import { appPage } from '../../harness/pages.mjs';
import { BOARD, HEAD, IGNITE, JOB_ID, choose, openSections, tick, type } from './_ignite.mjs';

const page = () => appPage(`${IGNITE}
const opt = (...labels) => [{ value: null, label: 'Choose...' }, ...labels.map((l) => [].concat(l)).map(([label, value = label]) => ({ label, value }))];
const GENDER = opt('Male', 'Female'), HISPANIC = opt(['Hispanic/Latino', 'Yes'], ['Not Hispanic/Latino', 'No']), YN = opt('Yes', 'No');
const RACE = opt('White', 'Black or African American', 'Native Hawaiian or Other Pacific Islander', 'Asian', 'American Indian or Alaska Native', 'Two or More Races');
const DISABILITY = [['Disabled', 'Yes, I have a disability, or have had one in the past'], ['NotDisabled', 'No, I do not have a disability and have not had one in the past'], ['Decline', 'I do not want to answer']].map(([value, label]) => ({ value, label }));
const QUESTIONS = [
  ['authorized', 'Are you legally authorized to work in the United States?', 'MultipleChoice', ['Yes', 'No']],
  ['sponsorship', 'Will you now or in the future require sponsorship for employment visa status?', 'MultipleChoice', ['Yes', 'No']],
  ['total', 'How many years of professional experience do you have?', 'MultipleChoice', ['0-2 years', '3-5 years', '6-10 years', 'More than 10 years']],
  ['salary', 'What is your desired annual salary in US dollars?', 'Numeric'],
  ['shifts', 'Are you willing to work rotating shifts?', 'MultipleChoice', ['Yes', 'No']],
  ['why', 'Tell us about a report you are proud of.', 'Text'],
];
const GUID = (i) => 'a3e3514' + i + '-b4c9-4a2a-a46c-16234995da09';
let state = { firstName: '', familyName: '', phoneNumber: '', email: '', resume: [], answers: {}, declined: [] }, redraw;
const set = (part) => { state = { ...state, ...part }; redraw?.((n) => n + 1); };
window.__answers = () => { const { resume, answers, declined, ...rest } = state; return { ...rest, ...answers, resume: resume.length, declined: declined.length }; };
const CLEAN = { firstName: (v) => v.replace(/^\\s+/, '').replace(/\\s{2,}/g, ' '), familyName: (v) => v.replace(/^\\s+/, '').replace(/\\s{2,}/g, ' '), phoneNumber: (v) => v.replace(/[^0-9()+\\-]/g, ''), email: (v) => v.replace(/\\s/g, '') };
const Contact = ({ name, label, ...p }) => <Field label={label} height="small" data-automation={'quickapply-' + name + '-field'}><Input slot="input" type="text" name={name} required data-automation={'quickapply-' + name + '-input'} value={state[name]} onChange={(e) => set({ [name]: CLEAN[name](e.target.value) })} {...p} /></Field>;
const Section = ({ id, title, children }) => <div className="accordion-wrapper"><ukg-accordion id={id}><U tag="ukg-accordion-panel" header={title}><ukg-card class="ukgCardstyle"><ukg-card-content class="ukgCardContent">{children}</ukg-card-content></ukg-card></U></ukg-accordion></div>;
const List = ({ id, k, ...p }) => <Field height="medium"><Select className="ukgSelectDropdown" slot="input" id={id} value={state[k] ?? null} onChange={(v) => set({ [k]: v, ...(k === 'isHispanic' ? { race: null } : {}) })} {...p} /></Field>;
const Decline = ({ what }) => <div className="row checkbox questionCheckbox"><U tag="ukg-checkbox" name="quickApplyCheckbox" className="left-margin" aria-label={'I decline to say ' + what} checked={state.declined.includes(what)} on={{ ukgCheckboxChanged: (e) => set({ declined: state.declined.filter((d) => d !== what).concat(e.detail.checked ? what : []) }) }} /><span className="col-md-23 questionCheckboxLabel">I decline to say</span><span className="sr-only">{what}</span></div>;
const Question = ({ q: [key, text, kind, choices], i }) => {
  const answer = (v) => set({ answers: { ...state.answers, [key]: v } });
  if (kind === 'MultipleChoice') return <div className="form-group" role="group" aria-labelledby={'MultipleChoiceQuestion' + i}><label id={'MultipleChoiceQuestion' + i} data-automation="application-question-title" className="control-label required">{text}</label><div className="radio"><Radios id={'MultipleChoiceQuestionOptions' + i} name={'MultipleChoiceQuestion' + i} options={choices.map((label, value) => ({ label, value, name: 'MultipleChoiceQuestion' + GUID(i) + value }))} value={choices.indexOf(state.answers[key])} onChange={(v) => answer(choices[v])} /></div></div>;
  if (kind === 'Text') return <div className="form-group"><label id={'TextTypeQuestion' + i} htmlFor={'TextResponse' + i} data-automation="application-question-title" className="control-label required">{text}</label><Field size="maximum" data-automation="quick-apply-text-field" note={(state.answers[key]?.length ?? 0) + '/4000'}><U tag="ukg-textarea" slot="input" aria-labelledby={'TextTypeQuestion' + i} data-automation="quick-apply-text-response" maxlength={4000} on={{ ukgChange: (e) => answer(e.detail.value) }} /></Field></div>;
  return <div className="form-group"><label id={'NumericQuestion' + i} htmlFor={'NumericResponse' + i} data-automation="application-question-title" className="control-label required">{text}</label><Field><Input slot="input" aria-labelledby={'NumericQuestion' + i} data-automation="quick-apply-numeric-response" name="quick-apply-numeric-response" maxlength="9" onKeyPress={(e) => { if (!/[-\\d]/.test(e.key) && !e.ctrlKey) e.preventDefault(); }} value={state.answers[key] ?? ''} onChange={(e) => { const n = parseInt(e.target.value, 10); answer(e.target.value === '' ? '' : isNaN(n) ? state.answers[key] ?? '' : String(n)); }} /></Field><div><U tag="ukg-assistive-message" type="info"> Please enter a whole number. </U></div></div>;
};
const VOLUNTARY = 'Answering is up to you. Your answers are stored apart from your application and have no influence on it.';
function App() {
  [, redraw] = useState(0);
  const parsed = (file, res) => { if (!res.ok) return false; set({ resume: [...state.resume, file.name] }); res.json().then(({ data: { ContactInformation: c } }) => set({ firstName: c.PersonName.FirstName || state.firstName, familyName: c.PersonName.FamilyName || state.familyName, email: c.Email || state.email, phoneNumber: c.PrimaryPhoneNumber || state.phoneNumber })); return true; };
  return <><Header /><main><h1 className="page-title">Senior Data Analyst</h1><div id="quickApplyErrors" style={{ display: 'none' }} /><div className="accordion-wrapper"><ukg-card class="quickApplyCard" data-automation="quick-apply-card-tab"><ukg-card-content class="ukgCardContent">
    <form method="POST" id="quickApplyForm" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
      <div className="resumeUpload"><div className="quickApplyForm"><span className="ukg_sys_text_data_sm_lowEmphasis_onLight" data-automation="resume-upload-tile">Upload your resume to save time. No resume at hand? Then tell us how to reach you. <sup>*</sup></span></div>
        <U tag="ukg-upload" id="quick-apply-resume-upload" url="/HOL1006HLAB/JobBoard/ParseResume" accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" max-number-of-files="1" checkResponse={parsed} /></div>
      <div style={{ marginTop: 20 }}><Contact name="firstName" label="First name" maxlength="100" /><Contact name="familyName" label="Last name" maxlength="100" /><Contact name="phoneNumber" label="Phone number" type="tel" maxlength="15" /><Contact name="email" label="Email ID" maxlength="128" required={undefined} /></div>
    </form></ukg-card-content></ukg-card></div>
    <div>
      <Section id="equalOpportunityAccordion" title="US Equal opportunity employment information"><div><h4>Voluntary Self-Identification Survey</h4><p><span>{VOLUNTARY}</span></p></div>
        <div className="form-group"><label htmlFor="Gender" id="GenderQuestion" className="control-label required">Gender</label><List id="Gender" name="Gender" aria-labelledby="GenderQuestion" k="gender" options={GENDER} /><Decline what="Gender" /></div>
        <div className="form-group"><label htmlFor="HispanicOrigin" className="control-label required" style={{ float: 'left' }}>Ethnic Origin</label><a id="EEOCModalLink" href="#" aria-label="More information on Ethnic Origin" onClick={(e) => e.preventDefault()}><i className="fa fa-question-circle fa-lg muted"> </i></a><List id="HispanicOrigin" name="isHispanic" k="isHispanic" options={HISPANIC} /><Decline what="Ethnic Origin" />
          {state.isHispanic === 'No' && <div className="form-group"><label htmlFor="EthnicOrigin" className="control-label required">Race</label><List id="EthnicOrigin" k="race" required options={RACE} /></div>}</div></Section>
      <Section id="veteranAccordion" title="Veteran status"><div><p>{VOLUNTARY}</p><div className="form-group"><label htmlFor="USFederalContractor" className="control-label required">Are you a protected veteran?</label><List id="USFederalContractor" data-automation="country-questions-us-federal-contractor" required k="veteran" options={YN} /><Decline what="Veteran status" /></div></div></Section>
      <Section id="disabilityAccordion" title="Disability status"><div><div><h4>Voluntary Self-Identification of Disability</h4><p>{VOLUNTARY}</p></div><div className="mb-3 form-group"><label id="DisabledQuestion" className="control-label required">Please choose one of the options below:</label><Radios id="DisabledQuestion" name="AreYouDisabled" required options={DISABILITY} value={state.disability} onChange={(v) => set({ disability: v })} /></div></div></Section>
      <Section id="applicationQuestionsAccordion" title="Application questions"><div id="ApplicationQuestions"><div className="form-group">{QUESTIONS.map((question, i) => <Question key={question[0]} q={question} i={i} />)}</div></div></Section>
    </div>
    <div><U tag="ukg-button" type="submit" className="submit-button" data-automation="quickapply-submit-button" form="quickApplyForm"> Submit</U></div></main></>;
}
mount(<App />);`, { title: 'Quick apply - Senior Data Analyst', head: HEAD });

// The server found the name and the e-mail in the resume, but no phone number.
const routes = { '/HOL1006HLAB/JobBoard/ParseResume': () => ({ type: 'application/json', delay: 400, body: JSON.stringify({ success: true, data: { FileId: '77', ContactInformation: { PersonName: { FirstName: 'Jordan', FamilyName: 'Testwell' }, Email: 'jordan.testwell@example.com', PrimaryPhoneNumber: '' } } }) }) };
const contact = { resume: 1, firstName: 'Jordan', familyName: 'Testwell', phoneNumber: /^(\+?1)?\(?512\)?-?555-?0143$/, email: 'jordan.testwell@example.com' };
const sections = { gender: 'Female', isHispanic: 'No', race: 'Asian', veteran: 'No', disability: 'NotDisabled', authorized: 'Yes', sponsorship: 'No', total: '6-10 years', salary: '110000' };

async function human(page) {
  await (await page.waitForSelector('ukg-upload >>> ukg-dropzone >>> input[type=file]')).uploadFile('package.json');
  await page.waitForFunction(() => window.__answers().firstName, { timeout: 5000 });
  await type(page, 'input[name=phoneNumber]', '5125550143');
  await openSections(page);
  await choose(page, '#Gender', 'Female'); await choose(page, '#HispanicOrigin', 'Not Hispanic/Latino'); await choose(page, '#EthnicOrigin', 'Asian'); await choose(page, '#USFederalContractor', 'No');
  await tick(page, 'AreYouDisabled', 'No, I do not have a disability');
  await tick(page, 'MultipleChoiceQuestion0', 'Yes'); await tick(page, 'MultipleChoiceQuestion1', 'No'); await tick(page, 'MultipleChoiceQuestion2', '6-10 years');
  await type(page, 'input[name=quick-apply-numeric-response]', '110000');
}

const common = { url: `${BOARD}/QuickApply?opportunityId=${JOB_ID}`, page, routes, expect: { ...contact, ...sections, declined: 0 }, blank: ['why', 'shifts'], human };

export default [
  // The applicant has opened every section before pressing "Autofill this page".
  { ...common, name: 'UKG — quick apply, all sections open', before: async (tab) => { await openSections(tab.page); }, steps: async (tab) => { await tab.settle({ quiet: 5500 }); } },
  // The applicant fills first and opens the sections afterwards. Opening one changes nothing around
  // its fields that a page observer can connect with them, so the extension needs a moment to look again.
  { ...common, name: 'UKG — quick apply, sections opened after the fill', steps: async (tab, { problems }) => {
    await tab.settle({ quiet: 5500 });
    const now = await tab.answers();
    for (const [k, v] of Object.entries(contact)) if (v instanceof RegExp ? !v.test(now[k]) : now[k] !== v) problems.push(`[closed] ${k}: ${now[k]}`);
    await openSections(tab.page);
    await new Promise((r) => setTimeout(r, 5000)); // settle() alone would count the quiet time from before
    await tab.settle({ quiet: 5500 });
  } },
];
