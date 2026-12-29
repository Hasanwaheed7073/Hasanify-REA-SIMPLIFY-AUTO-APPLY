/**
 * Apploi, the step where a nurse's certificate is looked up (/verification/<job>). From the site's public script, not seen live (it comes
 * after an application). Only the name is known to us: the number, the digits of the Social Security number, the year of birth and the
 * drop zone for the licence (which must not get the resume) stay with the applicant.
 */
import { appPage } from '../../harness/pages.mjs';
import { CSS, SEMANTIC, at, write } from './_form.mjs';

const YEARS = Array.from({ length: 60 }, (_, i) => String(2010 - i));
const page = (kind) => () => appPage(`${SEMANTIC}
function Drop({ file, onFile }) { const box = useRef(null);
  return <section className="LicenseDrop"><div className="dropzone" tabIndex={0} onClick={() => box.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}>
    <input ref={box} type="file" multiple={false} autoComplete="off" tabIndex={-1} style={{ display: 'none' }} accept=".pdf, .docx, .doc, .jpg, .jpeg, .png" onClick={(e) => e.stopPropagation()} onChange={(e) => onFile(e.target.files[0])} />
    <div><i aria-hidden="true" className="cloud upload icon"></i><div>Upload your license <span>(optional)</span></div><div>{file || 'Drop your file here or click to upload'}</div><div>Accepted files: "pdf,docx,doc,jpg,jpeg,png"</div><div>Max. size: 10MB</div></div></div></section>;
}
function Verify() {
  const [d, set] = useState({ first: '', last: '', number: '', ssn: '', born: '', licence: '' }), put = (k, v) => set((s) => ({ ...s, [k]: v })); window.__d = d;
  const box = (id, k, label, hint, more = {}) => <div className="InputFieldWrapper"><label htmlFor={id}>{label}</label><input id={id} type="text" placeholder={hint} maxLength="50" value={d[k]} onChange={(e) => put(k, e.target.value)} {...more} /></div>;
  return <div className="VerificationContainer"><h2>${kind === 'certificate' ? 'CNA CERTIFICATE VERIFICATION' : 'RN LICENSE VERIFICATION'}</h2><p>Enter information as appears on your TX ${kind === 'certificate' ? 'Certificate' : 'License'}.</p>
    <form className="ui form" onSubmit={(e) => e.preventDefault()}>{box('first-name', 'first', 'First Name', 'Enter First Name')}{box('last-name', 'last', 'Last Name', 'Enter Last Name')}
      ${kind === 'certificate' ? `{box('credential-number', 'number', 'Certificate Number', 'Enter Certificate Number')}{box('last-four-ssn', 'ssn', 'Last 4 Digits of SSN', '****', { type: 'password', pattern: '[0-9]{4}', title: 'Last 4 Digits of SSN' })}`
    : `{box('license-number', 'number', 'License Number', 'Enter License Number')}<div className="InputFieldWrapper"><label>What year were you born</label><List placeholder="Select Year" options={${JSON.stringify(YEARS)}} value={d.born} onChange={(v) => put('born', v)} /></div>`}
      <div className="field"><Drop file={d.licence} onFile={(f) => put('licence', f ? f.name : '')} /></div><input type="submit" value="Verify Credential" /><p>By providing these credentialing details, you are agreeing to our <a href="/terms">Terms and Conditions.</a></p></form></div>;
}
window.__answers = () => window.__d;
createRoot(document.getElementById('app')).render(<Verify />);`, { title: 'Apploi', body: '<div id="app"></div>', head: CSS });

const blank = ['number', 'ssn', 'born', 'licence'], expect = { first: 'Jordan', last: 'Testwell' };
const human = async (p) => { await write(p, '#first-name', 'Jordan'); await write(p, '#last-name', 'Testwell'); };
export default [
  { name: 'Apploi — certificate check (Social Security digits)', url: at('verification/10001748896'), page: page('certificate'), expect, blank, human },
  { name: 'Apploi — licence check (year of birth)', url: at('verification/10001748899'), page: page('license'), expect, blank, human },
];
