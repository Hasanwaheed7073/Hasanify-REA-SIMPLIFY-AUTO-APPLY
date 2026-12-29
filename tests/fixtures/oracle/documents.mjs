/**
 * Oracle Recruiting Cloud, documents step. All three upload boxes are the same component: the
 * file box disappears while a file is sent and "Done" is shown. The resume and cover letter
 * boxes then show the file name instead of a file box; the one for other documents takes ten
 * files, so it comes back as a NEW, empty file box after every upload.
 */
import { appPage } from '../../harness/pages.mjs';
import { CX, url } from './_cx.mjs';

const page = () => appPage(`${CX}
function FileBox({ label, required, onFile }) {
  const id = useId('attachment-upload');
  return <div className="file-form-element"><input type="file" className="file-form-element__input upload-button" multiple id={id} accept=".pdf, .doc, .docx, .rtf, .txt" aria-required={!!required} onChange={onFile} style={HIDDEN} /><label className="file-form-element__label attachment-upload-button__label theme-color-1" htmlFor={id}><span>{label}</span></label></div>;
}
function Upload({ name, drop, button, remove, required, several }) {
  const got = useStore()[name] ?? [], [status, setStatus] = useState('waiting'), filled = !several && got.length > 0;
  const onFile = async (e) => { const f = e.target.files[0]; if (!f) return; setStatus('uploading'); await pause(800); set(name, [...(store.data[name] ?? []), f.name]); setStatus('saved'); await pause(1000); setStatus('waiting'); };
  return <div>{several && got.map((f, i) => <div key={i} className="file-upload-attachments__item"><button type="button" className="attachment-upload-button__download">{f}</button></div>)}
    <div className="attachment-upload-button" role="application"><div className="attachment-upload-button__container font-family-secondary">
      {status === 'waiting' && !filled && <><div className="attachment-upload-button__drag-and-drop"><span className="attachment-upload-button__drag-and-drop-label"><span>{drop}</span>{required && <span className="attachment-upload-button__drag-and-drop-label--required-star" aria-hidden="true"></span>}</span></div><div className="attachment-upload-button__upload-button"><span className="attachment-upload-button__or">or</span><FileBox label={button} required={required} onFile={onFile} /></div></>}
      {status === 'uploading' && <div className="attachment-upload-button__uploading"><div role="alert" aria-live="assertive"><span className="attachment-upload-button__top-message">Uploading</span></div><indeterminate-progress-bar></indeterminate-progress-bar><button type="button" className="attachment-upload-button__bottom-button">Cancel</button></div>}
      {status === 'saved' && <div className="attachment-upload-button__success"><span tabIndex="-1" className="attachment-upload-button__success-label">Done</span></div>}
      {status === 'waiting' && filled && <div className="attachment-upload-button__filled"><button type="button" className="attachment-upload-button__download">{got[0]}</button><button type="button" className="attachment-upload-button__bottom-button" onClick={() => set(name, [])}>{remove}</button></div>}
    </div></div></div>;
}
mount(<Page><Block title="Supporting Documents and URLs" note="Please attach your documents below."><Upload name="resume" drop="Drop Resume Here" button="Upload Resume" remove="Remove Resume" required /><Upload name="coverLetter" drop="Drop Cover Letter Here" button="Upload Cover Letter" remove="Remove Cover Letter" /></Block>
  <Block title="Miscellaneous Documents" note="You can add up to 10 files."><Upload name="attachments" drop="Drop your attachment here" button="Upload Attachment" several /></Block>
  <Block title="Site Links"><div className="candidate-links"><Text name="siteLink-1" label="Link 1" type="url" aria="Supporting Documents and URLs Link 1" /><button type="button" className="candidate-links__add-link theme-color-1"><span>Add Another Link</span></button></div></Block></Page>);`, { title: 'Senior Data Analyst - Apply | Acme Careers' });

export default {
  name: 'Oracle — documents and links', url: url('section/4'), page,
  // exactly one file, sent once (the person in human() has no PDF at hand and picks another file)
  expect: { resume: /^(Jordan_Testwell_Resume\.pdf|package\.json)$/, 'siteLink-1': (v) => !v || /linkedin\.com\/in\/jordan|jordan/.test(v) },
  blank: ['coverLetter', 'attachments'],
  steps: (tab) => tab.settle({ quiet: 5500 }),
  async human(page) {
    const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('label.file-form-element__label')]);
    await chooser.accept([new URL('../../package.json', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replaceAll('%20', ' ')]);
    await page.waitForFunction(() => window.__answers().resume);
  },
};
