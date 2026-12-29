/**
 * UKG Ready, the short application some employers switch on: one window with the contact details, the employer's own
 * fields, the resume and a picture code. Names, words, order and controls come from the site's scripts:
 *  - first_name, last_name, email, phone, then custom_field_<number> in the kinds LINK, LIST, DATE, CURRENCY, BOOLEAN;
 *    a list has an own empty row on top ("Choose" is not among the words, the row is empty);
 *  - the file box is display:none and has no label, only a button "Upload Resume" beside a heading "Resume". The file is
 *    sent at once; after that the box is gone and a line with the file's name and a bin stands there;
 *  - names lose every character that is not a letter, a digit or one of " ,.'-".
 * From memory: how the window is laid out as a whole.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';
import { app, box, type, url, wait } from './_ukg.mjs';

const SOURCE = `
const list = (...l) => l.map((label, i) => ({ value: String(i + 1), label }));
const OWN = [{ i: 1, label: 'LinkedIn profile', type: 'LINK' }, { i: 2, label: 'Are you authorized to work in the United States?', type: 'LIST', items: list('Yes', 'No'), required: 1 }, { i: 4, label: 'Available start date', type: 'DATE', required: 1 },
  { i: 5, label: 'Desired salary', type: 'CURRENCY' }, { i: 7, label: 'How did you hear about us?', type: 'LIST', items: list('Company website', 'Friend or family', 'Indeed', 'LinkedIn', 'Walk-in') }, { i: 9, label: 'I agree to receive text messages about my application', type: 'BOOLEAN' }];
function Resume() {
  const [file, setFile] = useState(null), [turn, setTurn] = useState(0), input = useRef(null);
  const send = async (e) => { const f = e.target.files[0]; setTurn(turn + 1); if (!f) return; const body = new FormData(); body.append('file', f); await fetch('/ta/rest/ui/recruitment/companies/%7C${6990417}/temp-documents', { method: 'POST', body }); setFile(f.name); say('resume', f.name); };
  return <><span className="m-fld-required c-quick-apply-popup-container__resume-header">Resume</span>{file
    ? <div className="c-document-row"><i className="icon-document" aria-hidden="true"></i><span className="c-document-row__name">{file}</span><button type="button" className="c-icon-button" aria-label="Delete" onClick={() => { setFile(null); say('resume', ''); }}><i className="icon-delete" aria-hidden="true">x</i></button></div>
    : <div className="c-quick-apply-popup-container__resume-upload-container c-flex"><div className="upload-form m-upload-icon"><div className="upload-form-input m-no-label"><div className="file-input"><button type="button" className="action-btn upload-icon" onClick={() => input.current.click()}>Upload Resume</button></div>
      <input key={turn} ref={input} id="upload_file_1" tabIndex={-1} type="file" accept=".pdf,.doc,.docx,.txt,.rtf" className="upload-file-input" name="file" onChange={send} /></div></div></div>}</>;
}
function App() {
  const [v, setV] = useState({}), set = (k) => (x) => setV((s) => ({ ...s, [k]: x })), name = (k) => (x) => set(k)(x.replace(/[^a-zA-Z0-9 ,.'-]/g, ''));
  useEffect(() => { for (const k of ['first_name', 'last_name', 'email', 'phone', 'captcha']) say(k, v[k] ?? ''); for (const f of OWN) say('custom_' + f.i, f.items ? f.items.find((o) => o.value === v['c' + f.i])?.label ?? '' : v['c' + f.i] ?? ''); });
  const field = (f) => { const p = { label: f.label, name: 'custom_field_' + f.i, required: !!f.required, value: v['c' + f.i], onChange: set('c' + f.i) };
    if (f.type === 'LIST') return <Select {...p} options={[{ value: '', label: '' }, ...f.items]} />; if (f.type === 'DATE') return <DateBox {...p} />; if (f.type === 'CURRENCY') return <NumberBox {...p} max={20} />;
    if (f.type === 'BOOLEAN') return <Tick type="checkbox" name={p.name} label={f.label} value="true" checked={!!p.value} onChange={(e) => p.onChange(e.target.checked)} />;
    return <Text {...p} type={f.type === 'LINK' ? 'url' : 'text'} max={100} />; };
  return <><Frame title="Senior Data Analyst" buttons={null} />{createPortal(<div className="view-popup popup-wrapper"><div className="c-popup m-height-max" role="dialog" tabIndex={0} aria-labelledby="dialog--title"><button type="button" className="c-popup__close" aria-label="Close">x</button><div className="c-popup__header"><h2 id="dialog--title">Job Application</h2></div>
    <div className="c-popup__body"><div className="c-quick-apply-popup-view"><div className="c-quick-apply-job-title"><div className="c-quick-apply-job-title__container"><i className="c-icon icon-career" aria-hidden="true"></i><div className="c-quick-apply-job-title__title">Senior Data Analyst</div></div><div className="c-quick-apply-job-title__contact-info">Contact Information</div>
      <div className="c-quick-apply-job-title__fields"><Text label="First Name" name="first_name" required max={40} value={v.first_name} onChange={name('first_name')} /></div><div className="c-quick-apply-job-title__fields"><Text label="Last Name" name="last_name" required max={40} value={v.last_name} onChange={name('last_name')} /></div>
      <div className="c-quick-apply-job-title__fields"><Text label="Email" name="email" type="email" required max={128} value={v.email} onChange={set('email')} /></div><div className="c-quick-apply-job-title__fields"><Text label="Phone" name="phone" type="tel" max={35} value={v.phone} onChange={set('phone')} /></div></div>
      <div className="m-normal-white-space c-quick-apply-popup-view__custom-fields">{OWN.map((f) => <div key={f.i}>{field(f)}</div>)}</div>
      <div className="c-quick-apply-popup-container__resume"><Resume /></div><div><span className="action-btn upload-icon" role="button" tabIndex={0}>Upload Other Documents</span></div>
      <div className="c-captcha"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" width="150" height="50" /><Text label="Enter Captcha" name="captcha" required max={10} value={v.captcha} onChange={set('captcha')} /></div></div></div>
    <div className="c-popup__footer"><button type="button" className="btn btn-secondary">Cancel</button><button type="button" className="btn btn-primary" onClick={() => { window.__submitted = (window.__submitted ?? 0) + 1; }}>Apply</button></div></div></div>, document.getElementById('_popup_portal'))}</>;
}
`;
const page = () => app(SOURCE);
const routes = { '/ta/rest/ui/recruitment/companies/%7C6990417/temp-documents': () => ({ type: 'application/json', delay: 250, body: '{"id":1}' }) };
const open = (page) => page.waitForSelector('input[name=captcha]');
const expect = {
  first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: (v) => v.replace(/\D/g, '').slice(-10) === '5125550143', custom_1: /linkedin\.com\/in\/jordan-testwell-example/, custom_2: 'Yes', custom_4: '03/15/2027',
  custom_5: '110000', custom_7: 'LinkedIn', resume: 'Jordan_Testwell_Resume.pdf',
};
/** A plain list, with the keyboard. */
async function list(page, label, text) { await (await box(page, label)).focus(); await page.keyboard.type(text); await page.keyboard.press('Tab'); }
async function byHand(page, a) {
  if (a.phone) await type(page, 'Phone', a.phone); if (a.link != null) await type(page, 'LinkedIn profile', a.link); if (a.source) await list(page, 'How did you hear about us?', a.source); if (a.salary) await type(page, 'Desired salary', a.salary);
}
async function whole(page) {
  await open(page); await type(page, 'First Name', 'Jordan'); await type(page, 'Last Name', 'Testwell'); await type(page, 'Email', 'jordan.testwell@example.com');
  await byHand(page, { phone: '5125550143', link: 'https://www.linkedin.com/in/jordan-testwell-example', source: 'LinkedIn', salary: '110000' });
  await list(page, 'Are you authorized to work in the United States?', 'Yes'); await type(page, 'Available start date', '03/15/2027');
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-test-')), RESUME.fileName); fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('.file-input button')]); await chooser.accept([file]); await page.waitForSelector('.c-document-row');
}
/** What the applicant does afterwards: another number, no profile address, other answers, and the resume thrown away again. */
async function change(page) { await byHand(page, { phone: '2145550188', link: '', source: 'Indeed', salary: '95000' }); await page.click('.c-document-row button'); }

export default [{
  name: 'UKG Ready — short application', url, page, routes, before: (tab) => open(tab.page), expect, blank: ['captcha', 'custom_9'], human: whole,
}, {
  name: 'UKG Ready — short application, changed by the applicant', url, page, routes, before: (tab) => open(tab.page), blank: ['captcha', 'custom_9', 'custom_1', 'resume'],
  expect: { ...expect, phone: '2145550188', custom_1: '', custom_5: '95000', custom_7: 'Indeed', resume: '' },
  async steps(tab, { check }) {
    await tab.settle({ quiet: 1500 }); await check({ expect }, 'filled');
    await change(tab.page); await wait(5000);
    await check(this, 'a moment after the change');
    await tab.fill(); await tab.settle({ quiet: 1500 });
  },
  async human(page) { await whole(page); await change(page); },
}];
