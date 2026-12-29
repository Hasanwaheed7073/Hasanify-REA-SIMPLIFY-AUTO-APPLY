/**
 * Ways to hand in a resume. Every row is a small page, filled by the whole extension in real Chrome.
 *
 * Row: { name, html, js, state, want, upload, uploads, settings, wait }
 *   js        the page's script; `$` is querySelector, ask(ms) waits
 *   state     JavaScript expression: what the page got (`want` must equal it; default: the resume's name)
 *   upload    what the assistant says about the resume afterwards: { done, problem }
 *   uploads   how many upload places it lists; `listed` what it says about each, `todo` how many questions need the applicant
 *   wait      milliseconds to look on after the run
 */
export const RESUME = 'Jordan_Testwell_Resume.pdf';
const field = (label, input, extra = '') => `<div class="field"><label for="f">${label}</label>${input}${extra}</div>`;
const NAME = '<div class="field"><label for="n">First name</label><input id="n" name="firstName"></div>';
/** A drop area that is only a button until it is pressed. */
const zone = (label, says = 'Drop files here or click to browse') => `<div class="q"><div><span>${label} <span>*</span></span></div><div><div id="files"></div><div id="zone" tabindex="0" role="button" style="border:1px dashed;padding:12px"><span>${says}</span></div></div></div>`;
const SENT = `(window.got ?? []).join(',')`;
const show = `window.got = []; const keep = (file) => { window.got.push(file.name); const d = document.createElement('div'); d.className = 'card'; d.textContent = file.name; $('#files').append(d); };`;

/**
 * Loxo: a component that empties its box after every file and lists the names above its button. The box of the time before the component
 * is still in the page behind it: nobody sees it, but it is sent.
 */
const component = (behind) => ({
  html: `${NAME}<better-file-input>${behind}</better-file-input>`,
  js: `window.got = []; customElements.define('better-file-input', class extends HTMLElement { connectedCallback() { const root = this.attachShadow({ mode: 'open' }); root.innerHTML = '<div id="names"></div><button type="button" style="width:300px;min-height:60px">Upload Resume</button><input type="file" multiple style="display:none">';
      const [names, button, box] = root.children; button.onclick = () => box.click(); box.onchange = () => { for (const f of box.files) { got.push(f.name); names.insertAdjacentHTML('beforeend', '<div style="margin:8px">' + f.name + ' <i class="fa-remove"></i></div>'); } box.value = ''; }; } });`,
  state: `got.concat([...document.querySelectorAll('better-file-input > input')].flatMap((i) => [...i.files].map((f) => 'unseen: ' + f.name))).join(', ')`, wait: 4000, upload: { done: true },
});

export const UPLOADS = [
  { name: 'a component that empties its box and lists the names above it: one copy', ...component('') },
  { name: 'a component with an old file box behind it that nobody sees', ...component('<input type="file" name="resume[]" multiple>'), uploads: 1 },
  {
    name: 'the site has this very resume already, and says so inside a component: it is not sent again',
    html: `${NAME}<saved-files></saved-files>${field('Upload another resume', '<input id="f" type="file">')}`,
    js: `customElements.define('saved-files', class extends HTMLElement { connectedCallback() { this.attachShadow({ mode: 'open' }).innerHTML = '<h3>Your resumes</h3><label><input type="radio" name="r" checked> ${RESUME}</label><p>Uploaded on December 2</p>'; } });`,
    state: `$('#f').files.length`, want: 0, upload: { done: true },
  },
  { name: 'a plain file box', html: NAME + field('Resume', '<input id="f" type="file" name="resume">'), state: `$('#f').files[0]?.name`, upload: { done: true } },
  { name: 'Dayforce: accept="doc,docx,pdf,rtf" without dots takes a PDF', html: NAME + field('Resume', '<input id="f" type="file" accept="doc,docx,pdf,rtf">'), state: `$('#f').files[0]?.name`, upload: { done: true } },
  { name: 'a page that takes only pictures gets no resume', html: NAME + field('Resume', '<input id="f" type="file" accept="image/png, .JPG">'), state: `$('#f').files.length`, want: 0, upload: { done: false } },
  {
    name: 'CATS: a file the site refuses is not called attached, and not sent again',
    html: NAME + field('Upload Resume *', '<input id="f" type="file" required>', '<div id="say"></div>'),
    js: `window.tries = 0; $('#f').onchange = async (e) => { window.tries++; e.target.value = ''; await ask(400); $('#say').innerHTML = '<div class="upload-error">Failed to upload file. Please try again.</div>'; };`,
    state: 'window.tries', want: 1, wait: 5000, upload: { done: false, problem: 'Failed to upload file. Please try again.' },
  },
  {
    name: 'Ant Design: a refused file stays in the list, in red; the box is a new one each time',
    html: `${NAME}<div class="field"><label>Resume</label><span id="up"></span><div id="list"></div></div>`,
    js: `window.tries = 0; const make = () => { $('#up').innerHTML = '<input id="f" type="file" style="display:none"><button type="button">Select file</button>'; $('#f').onchange = async (e) => { window.tries++; const n = e.target.files[0].name; make(); await ask(300); $('#list').innerHTML = '<div class="ant-upload-list-item ant-upload-list-item-error"><span>' + n + '</span></div>'; }; }; make();`,
    state: 'window.tries', want: 1, wait: 5000, upload: { done: false, problem: 'The site marks this file as not accepted' },
  },
  {
    name: 'an old "Resume is required" that stays after a good upload is no refusal',
    html: NAME + field('Resume', '<input id="f" type="file">', '<div class="error">Resume is required</div>'), state: `$('#f').files[0]?.name`, wait: 5000, upload: { done: true },
  },
  {
    name: 'Airtable: the file box comes with a window, which wants a confirmation',
    html: NAME + zone('Resume / CV'),
    js: `${show} $('#zone').onclick = () => { const w = document.createElement('div'); w.setAttribute('role', 'dialog'); w.style.cssText = 'position:fixed;inset:80px;background:#fff;z-index:9'; document.body.append(w); let file = null;
      w.innerHTML = '<button type="button" aria-label="Close Modal">x</button><input type="file" hidden name="files[]" multiple><input type="file" hidden webkitdirectory><p>Drop files here, paste, <button type="button">browse files</button></p>'; w.firstChild.onclick = () => w.remove();
      w.querySelector('input').onchange = async (e) => { file = e.target.files[0]; await ask(150); w.innerHTML = '<p>' + file.name + '</p><button type="button">Upload 1 file</button>'; w.querySelector('button').onclick = async () => { w.innerHTML = 'Uploading'; await ask(500); keep(file); w.remove(); }; }; };`,
    state: `${SENT} + ' ' + document.querySelectorAll('[role=dialog]').length`, want: `${RESUME} 0`, upload: { done: true },
  },
  {
    name: 'a file box the page makes when the button is pressed',
    html: NAME + zone('Resume', 'Upload file'),
    js: `${show} $('#zone').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.style.display = 'none'; i.onchange = () => { keep(i.files[0]); i.remove(); }; document.body.append(i); i.click(); };`,
    state: SENT, upload: { done: true },
  },
  {
    name: 'the other questions do not wait for such a button',
    html: zone('Resume', 'Upload file') + NAME,
    js: `${show} $('#zone').onclick = () => { window.nameThen ??= $('#n').value; const i = document.createElement('input'); i.type = 'file'; i.style.display = 'none'; i.onchange = () => { keep(i.files[0]); i.remove(); }; document.body.append(i); i.click(); };`,
    state: 'window.nameThen', want: 'Jordan', upload: { done: true },
  },
  {
    name: 'a menu with ways to upload stands between the button and the file box',
    html: NAME + zone('Resume', 'Attach file'),
    js: `${show} $('#zone').onclick = () => { const m = document.createElement('ul'); m.setAttribute('role', 'menu'); m.style.cssText = 'position:absolute;background:#fff'; m.innerHTML = '<li role="menuitem">Google Drive</li><li role="menuitem">Dropbox</li><li role="menuitem">From your device</li>'; document.body.append(m);
      m.children[0].onclick = m.children[1].onclick = () => { window.got.push('WRONG'); m.remove(); }; m.children[2].onclick = () => { m.remove(); const i = document.createElement('input'); i.type = 'file'; i.style.display = 'none'; i.onchange = () => { keep(i.files[0]); i.remove(); }; document.body.append(i); i.click(); }; };`,
    state: SENT, upload: { done: true },
  },
  {
    name: 'a drop area without any file box',
    html: NAME + zone('Resume', 'Drag and drop your resume here'),
    js: `${show} const z = $('#zone'); z.addEventListener('dragover', (e) => e.preventDefault()); z.addEventListener('drop', (e) => { e.preventDefault(); keep(e.dataTransfer.files[0]); });`,
    state: SENT, upload: { done: true },
  },
  {
    name: 'a window that opens and has nothing to offer is closed again',
    html: NAME + zone('Resume'),
    js: `$('#zone').onclick = () => { const w = document.createElement('div'); w.setAttribute('role', 'dialog'); w.id = 'w'; w.style.cssText = 'position:fixed;inset:80px;background:#fff;z-index:9'; w.innerHTML = '<button type="button" aria-label="Close">x</button><p>Sign in to upload</p>'; w.firstChild.onclick = () => w.remove(); document.body.append(w); };`,
    state: `document.querySelectorAll('#w').length`, want: 0, upload: { done: false },
  },
  {
    name: 'a window without a button to close it: the form in the window below stays open',
    html: `<div role="dialog" id="form" style="position:fixed;inset:20px;background:#fff">${NAME}${zone('Resume')}<button type="button">Continue</button></div>`,
    js: `$('#zone').onclick = () => { const w = document.createElement('div'); w.setAttribute('role', 'dialog'); w.id = 'w'; w.style.cssText = 'position:fixed;inset:80px;background:#fff;z-index:9'; w.innerHTML = '<p>Sign in to upload</p>'; document.body.append(w); }; document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#form')?.remove(); });`,
    state: `document.querySelectorAll('#form').length`, want: 1, upload: { done: false },
  },
  {
    name: 'a button "Upload photo" is left alone',
    html: NAME + zone('Portrait photo', 'Upload photo'), js: `window.presses = 0; $('#zone').onclick = () => { window.presses++; };`, state: 'window.presses', want: 0, uploads: 0,
  },
  {
    name: 'the applicant attached a resume through the window: nothing to do',
    html: NAME + zone('Resume').replace('<div id="files"></div>', '<div id="files"><div class="card">My_own_cv.docx</div></div>'), js: `window.presses = 0; $('#zone').onclick = () => { window.presses++; };`, state: 'window.presses', want: 0, upload: { done: true },
  },
  ...[['Ashby', '<h2>Autofill from resume</h2><p>Upload your resume here to autofill key application fields.</p>'], ['Dover', '<p>Apply for this job</p><p>Save time by importing your resume</p>'], ['Teamtailor', '<h3>Fill in your application with your CV</h3>']].map(([site, words]) => ({
    name: `${site}: the box that only reads a resume to fill the form is no attachment`,
    html: `<section class="auto">${words}<input id="auto" type="file" hidden><button type="button">Upload file</button></section>${NAME}${field('Resume', '<input id="f" type="file" name="resume">')}`,
    state: `[$('#auto').files.length, $('#f').files[0]?.name].join()`, want: `0,${RESUME}`, uploads: 1, upload: { done: true },
  })),
  {
    name: 'Ashby without a resume question: the box that writes over the form gets the resume once, before anything is filled',
    html: `<section><h3>Autofill from resume</h3><p>Upload your resume here to autofill key application fields.</p><input id="auto" type="file" hidden><button type="button">Upload file</button></section>${NAME}`,
    js: `window.got = []; $('#auto').onchange = async (e) => { window.got.push(e.target.files[0].name, $('#n').value); await ask(400); $('#n').value = 'JORDAN L'; $('#n').dispatchEvent(new Event('input', { bubbles: true })); };`,
    state: SENT, want: `${RESUME},`, uploads: 1, upload: { done: true }, todo: 0,
  },
  {
    name: 'Ashby, and the applicant has begun already: the box that writes over the form is left to them, and named',
    html: `<section><h3>Autofill from resume</h3><p>Upload your resume here to autofill key application fields.</p><input id="auto" type="file" hidden><button type="button">Upload file</button></section>${NAME.replace('name="firstName"', 'name="firstName" value="Jordy"')}`,
    state: `[$('#auto').files.length, $('#n').value].join()`, want: '0,Jordy', uploads: 1, listed: [{ kind: 'other', label: 'Autofill from resume', done: false }], todo: 0, alone: true,
  },
  {
    name: 'rexx: "Die Felder werden automatisch befüllt" is a reader too, beside a box for the resume itself',
    html: `<p>Nach dem Upload Ihrer Bewerbungsunterlagen werden die entsprechenden Felder automatisch befüllt.</p><div><input id="auto" type="file" name="cv_lebenslauf"><a href="javascript:void(0)">CV-Upload</a></div>${NAME}${field('Lebenslauf', '<input id="f" type="file" name="lebenslauf">')}`,
    state: `[$('#auto').files.length, $('#f').files[0]?.name].join()`, want: `0,${RESUME}`, uploads: 1, upload: { done: true },
  },
  {
    name: 'd.vinci: the only place, for all documents, takes the resume',
    html: `${NAME}<div><label for="f">Vollständige Bewerbungsunterlagen:*</label><div><input type="file" id="f" required multiple><label for="f">Klicken oder Dateien hier ablegen</label></div></div>`,
    state: `$('#f').files[0]?.name`, uploads: 1, upload: { done: true, required: true }, todo: 0,
  },
  {
    name: 'a place for all documents stays empty beside a place for the resume',
    html: `${NAME}<div><label for="all">Application documents</label><input type="file" id="all" multiple></div>${field('Resume', '<input id="f" type="file">')}`,
    state: `[$('#all').files.length, $('#f').files[0]?.name].join()`, want: `0,${RESUME}`, uploads: 2, listed: [{ kind: 'other', label: 'Application documents', done: false, pending: false }, { kind: 'resume', done: true }],
  },
  {
    name: 'ClearCompany: the file box in the closed menu of the button "Upload"',
    html: `${NAME}<div class="field"><div>Resume *</div><div><table><thead><tr><th>File Name</th><th>Date Submitted</th></tr></thead><tbody id="files"></tbody></table><div><button type="button" aria-haspopup="true" aria-expanded="false">Upload <span class="caret"></span></button><ul style="display:none"><li><a href="#"><span>Upload File</span><input type="file" id="f"></a></li><li><a href="#">Dropbox</a></li></ul></div></div></div>`,
    js: `window.got = []; $('#f').onchange = (e) => { const n = e.target.files[0].name; window.got.push(n); e.target.value = ''; $('#files').innerHTML = '<tr><td>' + n + '</td><td>Today</td></tr>'; };`,
    state: SENT, uploads: 1, upload: { done: true, required: true }, todo: 0,
  },
  {
    name: 'concludis: a loose file box, one drop area, and a list for the kind of the document afterwards',
    html: `${NAME}<div id="docs"><h3>Dokumente</h3><div class="alert">Folgendes Dokument ist erforderlich: <strong>Lebenslauf</strong>.<br> PDF, DOC, DOCX, RTF, TXT, ODT, JPG, JPEG, PNG.<br></div><div><div id="have"></div><div class="dropzone"><p>Dateien einfach in diesen Bereich ziehen oder...</p><button type="button">hier auswählen, um sie hochzuladen</button></div></div></div>`,
    js: `window.got = []; const make = () => { const d = document.createElement('div'); d.style.cssText = 'display:none;position:relative;visibility:hidden'; d.innerHTML = '<input type="file" name="uploadfile" title="file upload" multiple>'; document.body.append(d);
      d.firstChild.onchange = async (e) => { const n = e.target.files[0].name; window.got.push(n); d.remove(); make(); await ask(350); const r = document.createElement('div'); r.innerHTML = '<div><a href="#"><span title="' + n + '">' + n.slice(0, 25) + '</span></a> <span>(34 KB)</span></div><div><select required><option value="">Dokument-Typ wählen...</option><option>Foto</option><option>Anschreiben</option><option>Lebenslauf</option><option>Zeugnis</option></select></div>'; $('#have').append(r); }; }; make();`,
    state: `${SENT} + ' ' + $('select')?.selectedOptions[0].text`, want: `${RESUME} Lebenslauf`, wait: 1500, uploads: 1, upload: { done: true }, todo: 0,
  },
  {
    name: 'Workday "Autofill with Resume": the only question of the page gets the resume',
    html: `<h1>Data Analyst</h1><div data-automation-id="applyFlowPage"><h2>Autofill with Resume</h2><div data-automation-id="attachments-FileUpload"><div><div data-automation-id="file-upload-drop-zone"><div>Drop file here</div><div>or</div><button type="button" data-automation-id="select-files">Select file</button></div>
      <input id="auto" type="file" data-automation-id="file-upload-input-ref" style="display:none"></div><div>Upload either DOC, DOCX, PDF or TXT file types (5MB max)</div></div></div>`,
    state: `$('#auto').files[0]?.name`, uploads: 1, upload: { done: true }, alone: true,
  },
  {
    name: 'a step that asks for nothing but a file under "Upload your resume"',
    html: `<h1>Data Analyst</h1><section><h2>Upload your resume</h2><p>We will use it to fill in the next steps for you.</p><div><div>Drop file here or browse</div><input id="auto" type="file" accept=".pdf,.docx" style="display:none"></div><p>PDF or DOCX, 5 MB</p></section>`,
    state: `$('#auto').files[0]?.name`, uploads: 1, upload: { done: true }, alone: true,
  },
  ...[['optional', {}, '', 0], ['required', {}, 'required', 1], ['optional, but the applicant writes every letter', { coverLetterMode: 'manual' }, '', 1]].map(([how, settings, must, todo]) => ({
    name: `a file box for a cover letter, ${how}: ${todo ? 'waits for the applicant' : 'nothing is missing'}`,
    settings, html: NAME + field('Cover letter', `<input id="f" type="file" ${must}>`), state: `$('#f').files.length`, want: 0, uploads: 1, listed: [{ kind: 'coverLetter', done: false, pending: todo > 0 }], todo,
  })),
  { name: 'attached by hand is the setting: nothing is sent', settings: { resumeMode: 'manual' }, html: NAME + field('Resume', '<input id="f" type="file">'), state: `$('#f').files.length`, want: 0, upload: { done: false } },
];
