import { htmlPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * JobScore, "Add Resume" page (careers.jobscore.com/apply_flow/resume_import/new).
 * Markup and behaviour from the live page and its public scripts:
 *  - the file box is hidden behind "Select File from Desktop";
 *  - the upload is done by jQuery File Upload (blueimp), a very common library.
 *    When a file is chosen it puts a fresh, empty COPY of the file box in place of
 *    the old one, so that the same file can be chosen again, and starts sending;
 *  - only one file is kept: every new upload throws the previous one away, and
 *    "Continue" is off while a file is on its way;
 *  - if the upload fails, the button comes back together with an error.
 * jQuery is replaced by plain JavaScript. The one invented thing: after SIX uploads
 * the box is taken away so that a test can end. The real page has no limit.
 */
const SCRIPT = `
const $ = (s) => document.querySelector(s), LIMIT = 6;
let uploads = 0;
const buttons = (on) => { $('[data-context=upload-file-buttons]').style.display = on ? '' : 'none'; };
function onChange(e) {
  const box = e.currentTarget, file = box.files[0];
  const copy = box.cloneNode(true), form = document.createElement('form'); form.append(copy); form.reset(); // _replaceFileInput
  copy.addEventListener('change', onChange); box.after(copy); box.remove();
  if (file) add(file);
}
function add(file) {
  uploads++;
  const list = $('.files-list'); list.innerHTML = '<div class="js-text-center"><div class="throbber-loader throbber-medium">Loading...</div><p class="js-loader-caption">If you see this for more than 30 seconds, please disable your ad blocker and reload the page</p></div>';
  const row = list.firstChild; $('.js-dropzone-error').classList.add('hidden'); $('.js-dropzone-error ul').innerHTML = ''; buttons(false); $('#next').disabled = true;
  if (uploads >= LIMIT) $('#resume_document').remove();
  const body = new FormData(); body.append('file', file);
  fetch('/apply_flow/media?file_type=resume&job_id=k3wQ', { method: 'POST', body }).then((r) => r.json()).then(({ files: [f] }) => {
    if (!row.isConnected) return;
    $('#next').disabled = false;
    if (f.error) { row.remove(); buttons(true); $('.js-dropzone-error').classList.remove('hidden'); $('.js-dropzone-error ul').innerHTML = '<li>' + f.error + '</li>'; return; }
    row.outerHTML = '<span class="file preview">' + file.name + ' <span class="destroy"><a href="/apply_flow/media/' + f.id + '" class="delete button-icon"><i class="js-icon-close"></i></a></span><input type="hidden" name="document" value="' + f.id + '"></span>';
  });
}
$('#resume_document').addEventListener('change', onChange);
$('.dropzone-input-button a').addEventListener('click', (e) => { e.preventDefault(); $('#resume_document').click(); });
for (const r of document.querySelectorAll('.resume_radio_button')) r.addEventListener('click', () => {
  const typed = $('#text_radio_button').checked; $('[data-context=upload-resume-area]').style.display = typed ? 'none' : ''; $('[data-context=type-resume-area]').style.display = typed ? '' : 'none'; $('#resume_document').disabled = typed;
});
window.__answers = () => ({ uploads, upload_type: $('.resume_radio_button:checked').value, document: $('[name=document]')?.value ?? '', file: $('.file.preview')?.firstChild.textContent.trim() ?? '', typed: $('#file_content').value });`;

const PAGE = htmlPage(`<div id="js-jobseeker" class="js js-jobseeker js-job-app-v2 js-apply-flow"><div class="js-wrapper js-page-content"><h2 class="js-breadcrumb">Data Analyst &gt; Halden Grid &gt; Remote</h2>
<div class="js-alert-model-errors js-dropzone-error hidden"><div class="js-form-errors"><h5>Please fix the problems below</h5><ul></ul></div></div>
<form class="form" id="loadResume" autocomplete="off" enctype="multipart/form-data" action="/apply_flow/resume_import" accept-charset="UTF-8" method="post"><input type="hidden" name="job_id" id="job_id" value="k3wQ"><input type="hidden" name="from" id="from" value="unregistered_apply">
<div class="js-section-resume-import"><div class="js-area-container"><div class="js-area-heading">Resume</div><div class="js-area-content" data-context="resume-import-area-content">
<section class="dropzone-resume dropzone fade well"><div class="js-indented-group"><div class="js-radio"><label for="doc_radio_button" data-context="upload-resume-label"><input type="radio" name="upload_type" id="doc_radio_button" value="document" class="resume_radio_button" checked="checked"> Attach Resume <span class="js-help-text">(.doc, .docx, .odt, .rtf, .pdf, .txt, .html files only)</span></label>
<div class="js-indented-group-content"><div data-context="upload-resume-area"><div class="select-resume-area"><div class="resume_data" id="resume_doc"><div class="js-row"><div class="js-col-xs-12"><div class="files-list"></div></div></div>
<div class="js-row" data-context="upload-file-buttons"><div class="js-col-xs-12 js-dropzone-btn-container"><div class="dropzone-input-button"><a href="#" class="js-btn js-btn-block js-btn-iconed js-icon-attachment" title="Add File">Select File from Desktop</a></div>
<input id="resume_document" class="fileupload ui-form-field js-dropzone-hidden-file-input" type="file" name="file" aria-label="Resume document input" data-context="resume-document-input"></div></div></div></div></div></div></div></div></section>
<div class="js-indented-group"><div class="js-radio"><label for="text_radio_button" data-context="type-resume-label"><input type="radio" name="upload_type" id="text_radio_button" value="wysiwyg" class="resume_radio_button"> Type or Paste Resume</label>
<div class="js-indented-group-content"><div class="resume_data" id="resume_text" data-context="type-resume-area" style="display:none"><textarea name="file_content" id="file_content" style="width:100%"></textarea></div></div></div></div></div></div></div>
<div class="js-section-footer"><a name="previous" class="js-btn js-btn-large" href="/apply_flow/standard_applications/apply?job_id=k3wQ">Back</a> <button type="submit" id="next" class="js-btn js-btn-large">Continue</button></div></form></div></div><script>${SCRIPT}</script>`,
{ title: 'Application to Data Analyst job at Halden Grid', head: '<style>body{font:14px Arial;background:#f1f1f1}.js-wrapper{width:900px;margin:20px auto}.js-area-container{background:#fff;padding:20px}.hidden{display:none}.js-dropzone-hidden-file-input{position:absolute;opacity:0;width:1px;height:1px}.js-btn{display:inline-block;padding:10px 16px;background:#ddd}.js-radio{margin:12px 0}</style>' });

/** What the server says about each upload. */
const answer = (file) => (() => { let n = 0; return { '/apply_flow/media': () => ({ body: JSON.stringify({ files: [{ id: `r${++n}`, name: 'Jordan_Testwell_Resume.pdf', ...file }] }), type: 'application/json', delay: 700 }) }; })();
const human = async (page) => { await pickResume(page, '#resume_document'); await page.waitForFunction(() => !document.querySelector('#next').disabled); };

export default [
  { name: 'JobScore — resume page, the upload works: the file must be sent once', url: 'https://careers.jobscore.com/apply_flow/resume_import/new?from=unregistered_apply&job_id=k3wQ', page: () => PAGE, routes: answer({}), human,
    expect: { uploads: 1, upload_type: 'document', document: /^r\d+$/, file: 'Jordan_Testwell_Resume.pdf' }, blank: ['typed'] },
  { name: 'JobScore — resume page, the site refuses the file: do not send it again and again', url: 'https://careers.jobscore.com/apply_flow/resume_import/new?from=unregistered_apply&job_id=k3wQ', page: () => PAGE, routes: answer({ error: 'We could not read this file.' }), human,
    expect: { uploads: 1, upload_type: 'document' }, blank: ['typed', 'document'] },
];
