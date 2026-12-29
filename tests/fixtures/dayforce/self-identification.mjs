/**
 * Dayforce, voluntary questionnaires: equal opportunity, veteran and disability forms.
 * Built from the components in the site's own public script. The disability form has no
 * label at all, only the wording above it, and shows name and date in disabled boxes.
 */
import { appPage } from '../../harness/pages.mjs';
import { ANT, url, choose, tick } from './_ant.mjs';

const page = () => appPage(`${ANT}
const opts = (list, from) => list.map((label, i) => ({ value: String(from + i), label }));
const GENDER = opts(['Female', 'Male', 'I do not wish to disclose'], 10);
const RACE = opts(['American Indian or Alaska Native', 'Asian', 'Black or African American', 'Hispanic or Latino', 'Native Hawaiian or Other Pacific Islander', 'White', 'Two or More Races', 'I do not wish to disclose'], 20);
const VETERAN = opts(['I identify as one or more of the classifications of protected veteran', 'I am not a protected veteran', 'I do not wish to answer'], 40);
const DISABILITY = opts(['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer'], 50);
const n = (s, i, f) => 'sections.' + s + '.questionnaire.questions.' + i + '.' + f;
const raw = window.__answers;
window.__answers = () => { const a = raw(), t = (o, v) => [].concat(v ?? []).map((x) => o.find((y) => y.value === x).label).join(' | '); return { gender: t(GENDER, a[n(1, 0, 'selectedOption')]), race: t(RACE, a[n(1, 1, 'selectedOption')]), veteran: t(VETERAN, a[n(2, 0, 'selectedOption')]), disability: t(DISABILITY, a[n(3, 3, 'selectedOptionIds')]) }; };
const dis = n(3, 3, 'selectedOptionIds');
function Disability() {
  const data = useForm(), one = data[dis]?.[0];
  return <div test-id="disability-questionnaire-form" className="disability-questionnaire-form py-6 px-8 border border-black">
    <div id="disability-form-1"><h3>Voluntary Self-Identification of Disability</h3><p>Form CC-305 · Page 1 of 1</p></div>
    <Row><Col><Item id={PRE + 'n'} testId="disability-questionnaire-form-candidate-name" label="Name"><input disabled className="ant-input ant-input-disabled" type="text" id={PRE + 'n'} value="Jordan Lee Testwell" readOnly /></Item></Col>
      <Col><Item id={PRE + 'd'} testId="disability-questionnaire-form-answered-date" label="Date"><input disabled className="ant-input ant-input-disabled" type="text" id={PRE + 'd'} value="12/29/2026" readOnly /></Item></Col></Row>
    <div id="disability-form-2"><p><strong>Why are you being asked to complete this form?</strong></p><p>We are a federal contractor or subcontractor. The law requires us to provide equal employment opportunity to qualified people with disabilities.</p><p><strong>Please check one of the boxes below:</strong></p></div>
    <Item testId="disability-questionnaire-form-options"><div className="ant-checkbox-group flex flex-col css-8opsn3" id={PRE + dis.replaceAll('.', '_')} test-id="disability-questionnaire-form-options-multiCheckbox">{DISABILITY.map((o) => <label key={o.value} className="ant-checkbox-wrapper ant-checkbox-group-item css-8opsn3"><span className="ant-checkbox css-8opsn3"><input className="ant-checkbox-input" type="checkbox" value={o.value} disabled={!!one && one !== o.value} checked={one === o.value} onChange={(e) => setField(dis, e.target.checked ? [o.value] : [])} /><span className="ant-checkbox-inner"></span></span><span className="ant-checkbox-label">{o.label}</span></label>)}</div></Item>
  </div>;
}
mount(<Page step="Questionnaire"><form onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
  <h2 className="ant-typography css-8opsn3">Equal Employment Opportunity</h2>
  <ol type="1" className="list-decimal ml-5"><li><Dropdown wide name={n(1, 0, 'selectedOption')} testId="personal-info-gender" label="Gender" options={GENDER} /></li><li><Dropdown wide name={n(1, 1, 'selectedOption')} testId="personal-info-ethnicity" label="Race/Ethnicity" options={RACE} /></li></ol>
  <h2 className="ant-typography css-8opsn3">Veteran Status</h2><div><p>This employer is a government contractor subject to the Vietnam Era Veterans' Readjustment Assistance Act.</p></div>
  <Choice name={n(2, 0, 'selectedOption')} testId="veterans-questionnaire" label="Please select one of the options below" options={VETERAN} />
  <h2 className="ant-typography css-8opsn3">Disability</h2><Disability />
</form></Page>);`, { title: 'Senior Data Analyst | Dayforce Jobs' });

export default {
  name: 'Dayforce — voluntary self-identification', url, page,
  expect: { gender: 'Female', race: 'Asian', veteran: 'I am not a protected veteran', disability: /^No, I do not have a disability/ },
  async human(page) {
    await choose(page, 'sections.1.questionnaire.questions.0.selectedOption', 'Female');
    await choose(page, 'sections.1.questionnaire.questions.1.selectedOption', 'Asian');
    await tick(page, 'sections.2.questionnaire.questions.0.selectedOption', 'I am not a protected veteran');
    await tick(page, 'sections.3.questionnaire.questions.3.selectedOptionIds', 'No, I do not have a disability and have not had one in the past');
  },
};
