/**
 * Eploy, used by many British employers: https://<company>web.eploy.net/vacancies/vacancy-apply.aspx?vacancyid=<n>
 * sends everybody without an account to /registration.aspx on the same host (the job is not in that address any more).
 * That page is the first page of the application. Seen in December 2026 on one employer, looked at only:
 *   - ASP.NET WebForms: ONE <form id="aspnetForm"> with the job search on top, the new profile in the middle and a sign-in box beside it
 *   - the preferred first name is called "CanC_Salutation"; autocomplete says "home email", "mobile tel"
 *   - rows for follow-up questions are there from the start, hidden, and shown by ToggleDisplay()
 *   - "Upload CV" opens a window (fancybox) with /Popups/UploadFile.aspx in an iframe: a Telerik RadAsyncUpload, then "Upload File"
 *
 *   eploy({ job, employer, rightToWork, postback, extra: html })
 *
 * From the real page: markup, names, captions, choices, which rows are hidden, the upload window up to its button.
 * Simulated: `postback` (choosing the source draws the form again from the server, as an ASP.NET UpdatePanel does; seen were only the
 * UpdatePanel and the loading mark), the choices of "Which One?", what the upload window does after a file, `rightToWork` (that row was hidden).
 */
import { htmlPage } from '../../harness/pages.mjs';
import { cvFile, select, sleep, write } from '../jobylon/_tools.mjs';

const H = 'ctl00$ctl00$ctl00$ContentContainer$mainContent$RegistrationHolder$', P = `${H}ITSRegistrationControl$`, id = (n) => n.replaceAll('$', '_');
export const at = (n) => `[name="${P}${n}"]`;
export const radio = (n, i) => `#${id(P + n)}_${i}`;
const star = '<span class="requiredIndicator">*</span> ';
const row = (key, kind, label, control, { name = key, need = true, hidden = false, note = '' } = {}) => `<div id="div_${key}" class="row inputrow ${kind}"${hidden ? ' style="display:none"' : ''}><div><div class="label"><label for="${id(P + name)}" id="${id(P)}lbl_${key}">${need ? star : ''}${label}</label></div><div class="content">${control}${need ? `<div><span id="${id(P)}rqv${key}" class="error-message" role="alert" style="display:none">${label.replace(/[:?]$/, '')} is a required field</span></div>` : ''}${note}</div></div></div>`;
const box = (key, label, { auto = '', max = 50, name = key, type = 'text', ...more } = {}) => row(key, more.kind ?? 'TextFld', label, `<input name="${P}${name}" type="${type}" maxlength="${max}" id="${id(P + name)}"${auto ? ` autocomplete="${auto}"` : ''}${more.need === false ? '' : ' aria-required="true"'}>`, { name, ...more });
const area = (key, label) => row(key, 'MemoFld', label, `<textarea name="${P}${key}" rows="2" cols="20" id="${id(P + key)}"></textarea>`, { need: false, hidden: true });
const list = (key, label, options, more = {}) => row(key, 'DropDownFld', label, `<select name="${P}${key}" id="${id(P + key)}" aria-required="true"${more.change ? ` onchange="${more.change}"` : ''}>${options.map(([v, t]) => `<option${v ? '' : ' selected="selected"'} value="${v}">${t}</option>`).join('')}</select>`, more);
const yesNo = (key, legend, { need = true, hidden = false, click = '', name = key } = {}) => `<div id="div_${key}" class="row inputrow BooleanFld Radio"${hidden ? ' style="display:none"' : ''}><div><fieldset${need ? ' aria-required="true"' : ''}><legend>${need ? star : ''}${legend}</legend><div class="content"><ul id="${id(P + name)}" class="checkbox-list">${[['True', 'Yes'], ['False', 'No']].map(([v, t], i) => `<li><input id="${id(P + name)}_${i}" type="radio" name="${P}${name}" value="${v}"${click ? ` onclick="${click}"` : ''}><label for="${id(P + name)}_${i}">${t}</label></li>`).join('')}</ul></div></fieldset></div></div>`;
const tick = (key, label, name, note = '') => `<div id="div_${key}" class="row inputrow BooleanFld Checkbox"><div><div class="fullwidth"><label for="${id(P + name)}">${label}</label><span class="checkbox"><input id="${id(P + name)}" type="checkbox" name="${P}${name}" value="1"></span>${note ? `<div id="field-description--${key}" class="field-description"><span>${note}</span></div>` : ''}</div></div></div>`;
const signIn = (where, open) => `<div role="form" aria-label="Log in to your account"${open ? '' : ' style="display:none"'}><div class="its-c-login its-c-login--candidate">${open ? '<h2>Log in to your account</h2>' : '<h3 class="its-c-login__title">Log in to your account</h3>'}<div><label for="${id(where)}_txtUsername" class="its-c-login__label">Email Address:</label><input name="${where}$txtUsername" type="text" maxlength="200" id="${id(where)}_txtUsername" class="its-c-login__input" autocomplete="email"></div><div><label for="${id(where)}_txtPassword" class="its-c-login__label">Password:</label><input name="${where}$txtPassword" type="password" maxlength="200" id="${id(where)}_txtPassword" class="its-c-login__input" autocomplete="current-password"></div><div><input id="${id(where)}_chkRemember" type="checkbox" name="${where}$chkRemember"><label for="${id(where)}_chkRemember">Remember username</label></div><input type="submit" name="${where}$btnLogin" value="Login" class="button"></div></div>`;
const SIDE = 'ctl00$ctl00$ctl00$ContentContainer$sidebarContent$LoginHolder$LoginBox2$ctl01', MENU = 'ctl00$ctl00$ctl00$MyCandidateNavigation$LoginBox$ctl01';

const fields = ({ employer, rightToWork, extra }) => `
${list('CanC_InfluenceToApply', 'How did you hear about us?', [['', 'Please Select'], ['6', 'Agency'], ['1', `${employer} Website/Careers Page`], ['14', 'Internal Candidate'], ['2', 'Job Board'], ['3', 'Newspaper/Publication'], ['5', 'Other - Please Specify'], ['7', 'Recruitment Fair'], ['4', 'Referral by Friend or Family'], ['9', 'Social Media']], { change: 'sourceChosen(this)', note: '<div id="divLoadInfluence88" class="its-c-loader-cntr" style="display:none"><span class="its-c-loader"></span></div>' })}
${list('CanC_InfluenceToApplyDetail', 'Which One?', [], { hidden: true })}
${box('CanC_InfluenceToApplyDescription', 'Please specify details of source:', { need: false, hidden: true, max: 100 })}
${yesNo('CanC_IsEmployee', 'Do you currently work for us?', { name: 'ctl17$CanC_IsEmployee', click: "show('Question_1_1076', this.value === 'True'); show('CanC_IsPreviousEmployee', this.value === 'False')" })}
${box('Question_1_1076', 'What is your employee number?', { need: false, hidden: true })}${area('Question_12_1982', 'Please list the previous three job roles you’ve had:')}${area('Question_12_1983', 'Please describe your skills and abilities:')}
${yesNo('CanC_IsPreviousEmployee', `Have you previously worked for ${employer}?`, { need: false, hidden: true })}
${box('CanC_FirstName', 'Forenames:', { auto: 'given-name' })}${box('CanC_Salutation', 'Preferred First Name:', { need: false })}${box('CanC_Surname', 'Surname:', { auto: 'family-name' })}
${box('CanC_Mobile', 'Mobile Telephone No:', { auto: 'mobile tel', max: 30, name: 'CanC_Mobile$txtPhone', kind: 'TelephoneFld' })}${box('CanC_Email', 'Email Address (Username):', { auto: 'home email', max: 255, kind: 'EmailFld' })}${box('Email_Copy1', 'Confirm Email Address:', { auto: 'home email', max: 255, kind: 'EmailFld' })}
${box('CanC_Password', 'Password:', { auto: 'new-password', type: 'password', name: 'CanC_Password$txtPassword', need: false, note: '<div class="field-description"><span>Please add your password.</span></div>' })}
${yesNo('Question_3_3', `Do you currently have a family member working for ${employer}?`)}${yesNo('Question_3_1075', 'Do you have the Right To Work in the UK?', { hidden: !rightToWork })}
${list('Question_9_1061', 'Above or Below 18 Years Old:', [['', 'Please Select'], ['32', 'Above'], ['33', 'Below']])}${extra}${yesNo('CanC_OccasionalContact', 'Would you like to receive job alerts from us?')}`;
const consent = ({ employer }) => `<div class="row form--dataconsent"><div class="title title--alt"><h2>Consent To Store Data</h2></div><div class="row"><span>I hereby consent to ${employer} collecting and storing personal information about me.</span></div>${tick('ConsentOptionID', `${star}I Agree`, 'ctl111$fcConsentSettings$ConsentOptionID')}</div>
<div class="row form--preferences"><div class="title title--alt"><h2>Preferences</h2></div>${tick('Preference_1', 'Please tick here if you would like to be contacted via email.', 'ctl111$fcPreferences$Preference_1', 'We send emails regarding jobs, applications and opportunities.')}${tick('Preference_3', 'Please tick here if you would like to be contacted via SMS', 'ctl111$fcPreferences$Preference_3', 'We use SMS to confirm details such as interview times.')}</div>
${tick('CanC_Declaration', `${star}I declare that the information on this form is true and correct.`, 'CanC_Declaration')}`;

const CSS = `body{font:14px Arial;margin:0}header,.quicksearch__body{display:flex;gap:12px;padding:10px 40px}.grid{display:flex;gap:16px;padding:20px 40px}.box{border:1px solid #ddd;border-radius:12px;padding:20px;width:480px}aside.box{width:240px}.inputrow{margin:12px 0}.content input[type=text],.content input[type=password]{width:380px;height:26px}select{height:28px}ul.checkbox-list{list-style:none;padding:0}fieldset{border:0;padding:0}.its-u-visually-hidden{position:absolute;left:-9999px}.fancybox-container{position:fixed;inset:0;background:#0008;z-index:99}.fancybox-container iframe{position:absolute;left:180px;top:60px;width:620px;height:420px;background:#fff;border:0}.fancybox-button--close{position:absolute;right:20px;top:10px}`;
const SCRIPT = (postback) => `
const $ = (n) => document.querySelector('[name="${P}' + n + '"]'), panel = document.querySelector('[id$="UpdatePanelApply"]'), WHICH = { 9: ['Facebook', 'Instagram', 'LinkedIn', 'TikTok'], 2: ['CV-Library', 'Indeed', 'Reed', 'Totaljobs'] };
const show = (key, on) => { document.getElementById('div_' + key).style.display = on ? '' : 'none'; };
function sourceChosen(list) {
  document.getElementById('divLoadInfluence88').style.display = 'inline-block';
  setTimeout(() => { ${postback ? 'drawAgain();' : ''} // the answer of the server
    const now = $('CanC_InfluenceToApply'), which = WHICH[now.value];
    document.getElementById('divLoadInfluence88').style.display = 'none';
    $('CanC_InfluenceToApplyDetail').innerHTML = which ? '<option value="">Please Select</option>' + which.map((t, i) => '<option value="' + (i + 40) + '">' + t + '</option>').join('') : '';
    show('CanC_InfluenceToApplyDetail', !!which); show('CanC_InfluenceToApplyDescription', now.value === '5');
  }, 700);
  ${postback ? 'sent = values();' : ''}
}
// An UpdatePanel: what was in the boxes when the request left comes back in new boxes.
let sent = {}, loads = 0;
const values = () => Object.fromEntries([...panel.querySelectorAll('input, select, textarea')].filter((e) => e.id && e.type !== 'password').map((e) => [e.id, /radio|checkbox/.test(e.type) ? e.checked : e.value]));
function drawAgain() { loads++; const rows = [...panel.querySelectorAll('[id^="div_"]')].map((r) => [r.id, r.style.display]); panel.innerHTML = window.__start; for (const [i, d] of rows) document.getElementById(i).style.display = d; for (const [i, v] of Object.entries(sent)) { const e = document.getElementById(i); if (typeof v === 'boolean') e.checked = v; else e.value = v; } }
window.__start = panel.innerHTML;
// the upload window
function openUpload() { const host = document.getElementById('fancybox-container'); host.innerHTML = '<div class="fancybox-container its-c-fancybox fancybox-is-open" role="dialog" tabindex="-1" id="fancybox-container-1" aria-label="Upload File" aria-modal="true"><button type="button" class="fancybox-button fancybox-button--close" aria-label="Close" onclick="closeBox()"></button><div class="fancybox-slide fancybox-slide--iframe"><div class="fancybox-content"><iframe class="fancybox-iframe" name="fancybox-frame" src="/Popups/UploadFile.aspx?Upload=cx&amp;Area=5g&amp;FromFancyBox=false" title="Upload File"></iframe></div></div></div>'; }
function closeBox(name) { document.getElementById('fancybox-container').innerHTML = ''; if (name) { document.querySelector('[id$="ctl01_filename"]').value = name; document.querySelector('[id$="lblUploadResults"]').textContent = name + ' uploaded'; } }
window.__answers = () => {
  const out = { search: document.querySelector('[name$="TopSearch$Keywords"]').value, place: document.querySelector('[name$="TopSearch$Postcode"]').value, signIn: document.querySelector('[name$="LoginBox2$ctl01$txtUsername"]').value, cv: document.querySelector('[id$="ctl01_filename"]').value, drawnAgain: String(loads) };
  for (const e of panel.querySelectorAll('input, select, textarea')) { const key = e.closest('[id^="div_"]').id.slice(4); if (e.type === 'radio') { out[key] ??= ''; if (e.checked) out[key] = e.labels[0].textContent; } else if (e.type === 'checkbox') out[key] = e.checked ? 'ticked' : ''; else out[key] = e.localName === 'select' ? (e.value ? e.selectedOptions[0].text : '') : e.value; }
  return out;
};`;

/** The window behind "Upload CV": Telerik's RadAsyncUpload sends the file at once, "Upload File" hands it to the form. */
const UPLOAD = htmlPage(`<form method="post" action="/Popups/UploadFile.aspx" id="aspnetForm"><div id="contentcontainer"><div id="ctl00_FormContent_ctl00_divModal" class="form"><h1 id="ctl00_FormContent_ctl00_h1Title" class="h2">Upload File</h1><div class="its-c-fileupload__candidate-content"><p>Please select a file and then activate the Upload File button</p>
<div id="fileuploadcontainer"><div class="its-c-fileupload"><div class="its-c-fileupload__local" id="localfilediv"><h2 class="its-c-fileupload__label"><span id="localfile_upload_instruction">Upload file from my computer</span></h2><div id="ctl00_FormContent_ctl00_radUpload" class="RadAsyncUpload RadUpload RadUpload_Metro telerik-fileupload"><ul class="ruInputs" id="ctl00_FormContent_ctl00_radUploadListContainer"><li class="ruSelectWrap" id="ctl00_FormContent_ctl00_radUploadrow0"><span class="ruFileWrap ruStyled"><span tabindex="-1" class="ruButton ruBrowse">Select or drop file here</span><input type="file" tabindex="0" class="ruFileInput" aria-label="Select or drop file here" name="ctl00_FormContent_ctl00_radUploadfile0" id="ctl00_FormContent_ctl00_radUploadfile0" size="23" aria-describedby="localfile_upload_instruction file_upload_allowed_filetypes"><label for="ctl00_FormContent_ctl00_radUploadfile0" class="its-u-visually-hidden">label</label></span></li></ul></div></div></div></div>
<p id="file_upload_allowed_filetypes">Allowed file types: doc, docx, pdf, rtf</p><input type="submit" name="ctl00$FormContent$ctl00$btnUpload" value="Upload File" id="btnUpload" class="button"></div></div></div></form>
<script>let ready = ''; const file = document.querySelector('.ruFileInput'); file.addEventListener('change', () => { const n = file.files[0]?.name; if (n) setTimeout(() => { ready = n; document.querySelector('.ruFileWrap').innerHTML = '<span class="ruUploadProgress ruUploadSuccess">' + n + '</span> <a class="ruButton ruRemove" href="#">Remove</a>'; }, 400); });
document.getElementById('aspnetForm').addEventListener('submit', () => { if (ready) parent.closeBox(ready); });</script>`, { title: 'Upload File - Eploy', head: '<style>body{font:14px Arial}.ruFileWrap{position:relative;display:inline-block;overflow:hidden;width:260px;height:34px}.ruBrowse{border:1px solid #888;padding:7px;display:inline-block;width:240px}.ruFileInput{position:absolute;right:0;top:0;opacity:0;height:34px;font-size:23px;cursor:pointer}.its-u-visually-hidden{position:absolute;left:-9999px}</style>' });

export function eploy({ job = 'Data Analyst', employer = 'Harrowgate Bakeries', rightToWork = false, postback = false, extra = '' } = {}) {
  const o = { employer, rightToWork, extra };
  return () => ({ routes: { '/Popups/UploadFile.aspx': UPLOAD }, html: htmlPage(`<div id="fancybox-container"></div><form method="post" action="/registration.aspx" id="aspnetForm" class="moveFormDown"><input type="hidden" name="__EVENTTARGET" value=""><input type="hidden" name="__VIEWSTATE" value="oe">
<header><a href="/" class="logo" title="${employer}"></a><button type="button" class="button js-popover-trigger" aria-expanded="false" aria-label="Log in">Log in</button><div id="loginMenu" class="its-c-popover">${signIn(MENU, false)}</div><a href="/registration.aspx" class="button">Register</a></header>
<div class="quicksearch quicksearch--vsr"><div class="quicksearch__body" role="search"><div><label for="ctl00_ctl00_ctl00_TopSearch_Keywords">Keywords</label><input name="ctl00$ctl00$ctl00$TopSearch$Keywords" type="text" id="ctl00_ctl00_ctl00_TopSearch_Keywords" placeholder="Enter Keywords"></div><div><label for="ctl00_ctl00_ctl00_TopSearch_Postcode">Location</label><input name="ctl00$ctl00$ctl00$TopSearch$Postcode" type="text" id="ctl00_ctl00_ctl00_TopSearch_Postcode" class="js-geolocation-input" placeholder="Enter Town/City or Postcode"></div><a id="ctl00_ctl00_ctl00_TopSearch_btnSearch" class="button button--main" href="#">Search Jobs</a></div></div><div role="main" id="main">
<div class="page-title"><p>Register or login to start your application for</p><h1>${job}</h1></div><div class="grid"><div class="box"><h2 class="text--center">Register with your social profile</h2><h2 class="text--center">Create a new profile</h2><div id="${id(H)}ValidationSummary1" class="errorsummary" role="alert" style="display:none"></div>
<div id="${id(H)}UpdatePanelApply"><div id="${id(P)}ITSFields" class="form">${fields(o)}${consent(o)}</div></div><div id="uploadsection" class="uploadsection"><div class="row inputrow"><div class="label"><label><span>Upload your CV:</span></label></div><div class="content"><input type="hidden" name="${H}ctl01$filename" id="${id(H)}ctl01_filename" value=""><button id="${id(H)}ctl01_btnUpload" type="button" class="button btn-inline" onclick="openUpload()">Upload CV</button></div></div><span id="${id(H)}lblUploadResults"></span></div>
<div class="form-button-container clearfix"><input type="submit" name="${H}btnSubmit" value="Register" id="${id(H)}btnSubmit" class="button continue"></div></div><aside class="box">${signIn(SIDE, true)}</aside></div></div></form><script>${SCRIPT(postback)}</script>`, { title: `Register or login to start your application ${job} - ${employer}`, head: `<meta property="og:site_name" content="${employer}"><style>${CSS}</style>` }) });
}

export const ME = { CanC_FirstName: /^Jordan(?: Lee)?$/, CanC_Salutation: 'Jo', CanC_Surname: 'Testwell', CanC_Mobile: /512.?555.?0143$/, CanC_Email: 'jordan.testwell@example.com', Email_Copy1: 'jordan.testwell@example.com', CanC_IsEmployee: 'No' };
/** "Above or Below 18 Years Old:" [Above] [Below] and the sign-in box beside the form have a page of their own. */
export const ADULT = { Question_9_1061: 'Above' };
export const LEFT = ['search', 'place', 'CanC_Password', 'Question_3_3', 'CanC_OccasionalContact', 'ConsentOptionID', 'Preference_1', 'Preference_3', 'CanC_Declaration'];
export async function person(page) {
  for (const [k, v] of [['CanC_FirstName', 'Jordan'], ['CanC_Salutation', 'Jo'], ['CanC_Surname', 'Testwell'], ['CanC_Mobile$txtPhone', '+1 512 555 0143'], ['CanC_Email', ME.CanC_Email], ['Email_Copy1', ME.CanC_Email]]) await write(page, at(k), v);
  await page.click(radio('ctl17$CanC_IsEmployee', 1));
  await select(page, at('Question_9_1061'), 'Above');
}
/** The applicant opens the upload window; → its frame. */
export async function uploadWindow(page) { await page.click('[id$="ctl01_btnUpload"]'); return (await page.waitForSelector('iframe.fancybox-iframe')).contentFrame(); }
export async function cv(page) { const f = await uploadWindow(page); await (await f.waitForSelector('.ruFileInput')).uploadFile(cvFile()); await f.waitForSelector('.ruUploadSuccess'); await f.click('#btnUpload'); await sleep(200); }
