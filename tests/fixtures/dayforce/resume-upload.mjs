/**
 * Dayforce, resume upload. The page has two upload buttons for the same answer
 * ("Import Resume" at the top, "Resume Upload" further down, both with the id
 * jobPostingApplication_files_resume). Each file is sent to the server at once, and
 * Ant Design swaps in a new, empty <input type=file> after every change, so an empty
 * file box does NOT mean that no file was sent. The first page answers like a healthy
 * server, the second like one that refuses the file (seen live: over 200 uploads).
 */
import { appPage } from '../../harness/pages.mjs';
import { ANT, url } from './_ant.mjs';

const page = () => appPage(`${ANT}
let uid = 0, sent = 0;
async function send(kind, file) {
  const me = { uid: ++uid, name: file.name, status: 'uploading' }, key = 'files.' + kind;
  form.shown = { ...form.shown, [kind]: [me] };
  setField('uploads.' + kind, String(++sent));
  const body = new FormData(); body.append('fileToUpload', file);
  let res = null;
  try { const r = await fetch('/api/geo/acmelogistics/FileService/uploadresume/acmelogistics', { method: 'POST', body }); if (r.ok) res = await r.json(); } catch {}
  form.shown = { ...form.shown, [kind]: [{ ...me, status: res ? 'done' : 'error' }] };
  setField(key, res ? file.name : undefined);
  // A resume the server could read also fills the name and address boxes that are still empty.
  if (res?.parseSucceeded) for (const [k, v] of Object.entries(res.resumeParsingResult)) if (!form.data['personalInfo.' + k]) setField('personalInfo.' + k, v);
}
const Files = ({ kind, ...p }) => { useForm(); const files = form.shown?.[kind] ?? []; return <Upload {...p} id={PRE + 'files_' + kind} files={files} disabled={files.some((f) => f.status === 'uploading')} onFile={(f) => send(kind, f)} onRemove={() => { form.shown = { ...form.shown, [kind]: [] }; setField('files.' + kind, undefined); }} />; };
const F = (p) => <Text {...p} name={'personalInfo.' + p.name} testId={'personal-info-' + p.name.toLowerCase()} />;
mount(<Page step="Candidate Info">
  <section test-id="import-resume-section"><Row><span className="ant-typography css-8opsn3" test-id="import-resume-section-instruction">Import your resume to add its details to the form, or type them below.</span></Row>
    <Item testId="import-resume"><Files kind="resume" button="Import Resume" testId="import-resume-section-button" accept="doc,docx,pdf,rtf" /></Item></section>
  <form id="personalInfo" onSubmit={(e) => e.preventDefault()}><h2 className="ant-typography css-8opsn3">Personal Information</h2>
    <Row><F name="email" label="Email Address" required /><F name="firstName" label="First Name" required /><F name="lastName" label="Last Name" required /></Row></form>
  <section test-id="resume-upload-section"><h2 className="ant-typography css-8opsn3" test-id="resume-upload-title">Resume Upload</h2>
    <Item id={PRE + 'files_resume'} label="Attachment:" required testId="resume-upload"><Files kind="resume" required button="Import Resume" testId="resume-upload-button" accept="doc,docx,pdf,rtf" /></Item></section>
  <section test-id="cover-letter-upload-section"><h2 className="ant-typography css-8opsn3" test-id="cover-letter-upload-title">Cover Letter</h2>
    <Item testId="cover-letter-upload"><Files kind="coverLetter" button="Add Cover Letter" testId="cover-letter-upload-button" accept="doc,docx,pdf,rtf" /></Item></section>
  <section test-id="additional-documents-upload-section"><h2 className="ant-typography css-8opsn3" test-id="additional-documents-upload-title">Additional Documents</h2>
    <Item testId="additional-documents-upload"><Files kind="additionalDocument" button="Add Additional Documents" testId="additional-documents-upload-button" accept="doc,docx,jpg,pdf,png,rtf" /></Item></section>
</Page>);`, { title: 'Senior Data Analyst | Dayforce Jobs' });

const API = '/api/geo/acmelogistics/FileService/uploadresume/acmelogistics';
const fields = { 'personalInfo.email': 'jordan.testwell@example.com', 'personalInfo.firstName': 'Jordan', 'personalInfo.lastName': 'Testwell' };
const base = {
  url, page, blank: ['uploads.coverLetter', 'uploads.additionalDocument'],
  // An endless loop would make every check time out: stop watching after 12 seconds and count the uploads instead.
  before(tab) { const settle = tab.settle; tab.settle = (o) => settle.call(tab, { ...o, timeout: 12000 }).catch(() => {}); },
  async human(page) {
    const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('[test-id="resume-upload-button"]')]);
    await chooser.accept([new URL('../../package.json', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replaceAll('%20', ' ')]);
    await page.waitForSelector('.ant-upload-list-item-done, .ant-upload-list-item-error');
    for (const [k, v] of Object.entries(fields)) { const id = `#jobPostingApplication_${k.replace('.', '_')}`; if (!await page.$eval(id, (e) => e.value)) { await page.click(id); await page.keyboard.type(v); } }
  },
};
const once = (n) => +n >= 1 && +n <= 2; // one per upload button at most
export default [
  { ...base, name: 'Dayforce — resume upload, accepted by the server',
    routes: { [API]: { delay: 400, type: 'application/json', body: JSON.stringify({ fileId: 1, parseSucceeded: true, resumeParsingResult: { firstName: 'Jordan', lastName: 'Testwell' } }) } },
    expect: { ...fields, 'files.resume': /^(Jordan_Testwell_Resume\.pdf|package\.json)$/, 'uploads.resume': once } },
  { ...base, name: 'Dayforce — resume upload, refused by the server',
    routes: { [API]: { status: 500, delay: 200, type: 'application/json', body: '{}' } },
    expect: { ...fields, 'uploads.resume': once } },
];
