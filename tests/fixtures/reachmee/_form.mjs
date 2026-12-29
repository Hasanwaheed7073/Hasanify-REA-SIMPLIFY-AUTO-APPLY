/**
 * ReachMee's application form (Talentech), web<nr>.reachmee.com/ext/<customer>/<site>/apply?site=…&lang=SE&validator=…&job_id=<id>,
 * as seen on four Swedish employers in December 2026. Two layouts are in use, both sent by a normal form post:
 *   layout 'classic'  <h3> captions, "Välj fil" is a <span onclick> with an <a> in it
 *   layout 'new'      Bootstrap-like form groups, "Välj fil" is a real button named by its heading
 * Both have the same two helper forms at the very end of the page, outside the application: a file is only taken through
 * "Välj fil", which first tells the helper form where to send it (ajaxForm) and then opens its file chooser. Whoever fills a
 * helper's file box directly makes the browser SEND that form the ordinary way: the page loads again, everything typed is gone.
 *
 *   reachmee({ layout, job, company, title, fields: [names from FIELDS], birth: 'year' | 'personnummer', questions: [{ key, label, options | matrix: [languages] }] })
 *
 * From the real pages: markup, names, CSS of the helper forms, upload and country-code scripts. Simulated: the server's answers.
 */
import { htmlPage } from '../../harness/pages.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { choose, inLanguage, press, select, write } from '../jobylon/_tools.mjs';

const lib = (f) => ({ body: fs.readFileSync(path.join(import.meta.dirname, '../../node_modules', f), 'utf8'), type: 'text/javascript' });
const COUNTRIES = [['107', 'Albanien'], ['109', 'Belgien'], ['112', 'Cypern'], ['115', 'Danmark'], ['118', 'Finland'], ['143', 'Sverige'], ['141', 'Storbritannien'], ['150', 'USA'], ['151', 'Österrike']];
const DIAL = [['+355', 'Albanien 🇦🇱 +355'], ['+1684', 'Amerikanska Samoa 🇦🇸 +1684'], ['+45', 'Danmark 🇩🇰 +45'], ['+1', 'Kanada 🇨🇦 +1'], ['+46', 'Sverige 🇸🇪 +46'], ['+44', 'Storbritannien 🇬🇧 +44'], ['+1', 'USA 🇺🇸 +1']];
const GENDER = [['1', 'Kvinna'], ['2', 'Man'], ['3', 'Annan könsidentitet'], ['4', 'Vill inte ange könsidentitet']];
const FIELDS = { // name of the box: [caption, autocomplete, kind]
  email: ['E-postadress', 'email'], emailrepeat: ['Bekräfta e-postadress', 'email'], firstname: ['Förnamn', 'given-name'], surname: ['Efternamn', 'family-name'], gender: ['Kön', '', 'list'],
  telephone: ['Telefon', 'tel', 'phone'], mobilephone: ['Mobil', 'tel', 'phone'], address: ['Adress', 'address-line1'], postalcode: ['Postnummer', 'postal-code'], postalcity: ['Stad', 'address-level2'], countrycode: ['Land', '', 'list'],
};
const ALL = Object.keys(FIELDS), OPTIONAL = new Set(['telephone']);
const options = (list, first = 'Välj...') => `<option value="" selected="selected">${first}</option>${list.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}`;
const listFor = (k, genders) => options(k === 'gender' ? GENDER.slice(0, genders) : COUNTRIES);

/** TinyMCE for whoever writes the CV instead: hidden until that is chosen, but with real buttons in the upload block. */
const editor = (name) => `<textarea id="prof_${name}" name="prof_${name}" class="editwithtinymce" aria-hidden="true" style="display:none"></textarea><div role="application" class="tox tox-tinymce"><div class="tox-editor-header"><div role="toolbar" tabindex="-1" class="tox-toolbar__group">${['Fetstil', 'Kursiv stil', 'Vänsterställ', 'Centrera', 'Punktlista'].map((b) => `<button aria-label="${b}" title="${b}" type="button" tabindex="-1" class="tox-tbtn" aria-disabled="false" aria-pressed="false"><span class="tox-icon tox-tbtn__icon-wrap"></span></button>`).join('')}</div></div><div class="tox-statusbar"><div aria-level="1" role="button" tabindex="-1" class="tox-statusbar__path-item">p</div></div></div>`;
const TEXT_BOX = { cv: 'cvtext', pl: 'personalmotivation' };
const classic = {
  field(k, n, genders) {
    const [caption, auto, kind] = FIELDS[k], need = OPTIONAL.has(k) ? '' : ' required="required"', cls = `appinput${need ? ' required' : ''}`, id = { email: 'email', emailrepeat: 'prof_emailrepeat_field', firstname: 'firstname', surname: 'surname', gender: 'gender', telephone: 'telephone', mobilephone: 'mobilephone', address: 'prof_address', postalcode: 'postalcode', postalcity: 'postalcity', countrycode: 'countrycode' }[k];
    const label = `<label${kind === 'phone' ? ` id="prof_${k}-label"` : ''} for="${id}"><span class="app-label">${caption}${need ? '<span class="requiredField">*</span>' : ''}</span></label>`;
    if (kind === 'list') return `${label}<select id="${id}" name="prof_${k}" class="${cls}" tabindex="${n}"${need}>${listFor(k, genders)}</select>`;
    const input = `<input id="${id}" name="prof_${k}" class="${cls}" tabindex="${n}" value="" type="text"${need}${/name/.test(auto) ? ` autocomplete="${auto}"` : ''}${k === 'email' ? ' oninput="emailStartT(this)"' : ''}>`;
    return kind === 'phone' ? `${label}<div style="display: flex;width: 77%"><select class="appinput dial" style="width: 30%;margin-right: 10px;" id="prof_${k}-country-code-select" name="prof_${k}-country-code" aria-labelledby="prof_${k}-label"><option value="">Välj...</option></select>${input}</div>` : label + input;
  },
  upload: (id, title, cb, need) => `<div id="${id}-add"><div><h3>${title}&nbsp;<span id="${id}uploadWithInput">${need ? `<span class="requiredField">*</span><input type="text" class="hiddenInput required" id="name-${id}upload" name="prof_${id}documentname" value="">` : ''}</span></h3></div>${TEXT_BOX[id] ? `<div id="edit-${id}" class="hidden"><br>Om du inte vill skriva direkt i formuläret kan du istället bifoga en fil.&nbsp;<a class="a-open-block" tabindex="0">Klicka här &gt;&gt;</a><br>${editor(TEXT_BOX[id])}</div>` : ''}<div><br>Om du inte vill ladda upp ett dokument kan du istället skriva direkt i formuläret.&nbsp;<a class="a-open-block" tabindex="0">Klicka här &gt;&gt;</a><br><br>
    <span class="addbutton ie8-button-relative" onclick="ultimateFileUpload(${cb});"><label for="ie8_upload" class="ie8-label-input">&nbsp;&nbsp;&nbsp;&nbsp;</label><a tabindex="0"><span>Välj fil</span></a></span><span class="underbutton"> rtf, gif, xls, xlsx, pdf, doc, docx, jpg, jpeg, png, odt </span><div id="${id}upload" class="filebox"></div></div></div>`,
  wrap: (fields, uploads, questions) => `<div class="appbox1"><h3>Personuppgifter</h3>${fields}</div><div class="clear"></div><div class="appbox3">${uploads}</div>${questions}<div class="conditionsBox"><p>Härmed godkänner jag att mina personuppgifter registreras och behandlas för rekrytering.</p><div class="conditionsAccept"><p>Jag accepterar angivna villkor<span class="requiredField">*</span> <input class="required conditions" type="checkbox" name="condition"></p></div></div><div class="clear"></div><div id="messageBox1" style="display:none">Din ansökan är inte fullständig.</div><input id="applApply" type="submit" class="button-big" value="Registrera">`,
};
const modern = {
  field(k, n, genders) {
    const [caption, auto, kind] = FIELDS[k], need = OPTIONAL.has(k) ? '' : ' required="required"', id = k === 'gender' ? 'gender' : `prof_${k}`;
    const label = `<label class="control-label input-label${need ? ' is-required' : ''}" id="prof_${k}-label" for="${id}">${caption}${need ? '<span>*</span>' : ''}</label>`;
    const body = kind === 'list' ? `<select name="prof_${k}" id="${id}" class="select-field form-control autosaveable" title="${caption}"${need}>${listFor(k, genders)}</select>`
      : `<input type="text" name="prof_${k}" value="" id="${id}" class="form-control input-field" placeholder="" autocomplete="${auto}"${need}>`;
    return `<div class="form-group">${label}${kind === 'phone' ? `<div class="form-group-stack"><select class="select-field dial" id="prof_${k}-country-code-select" name="prof_${k}-country-code" aria-labelledby="prof_${k}-label"><option value="">Välj...</option></select>${body}</div>` : body}</div>`;
  },
  upload: (id, title, cb, need) => `<div class="file-upload notice"><h3 id="heading-prof_${id}document" class="control-label input-label h3${need ? ' is-required' : ''}">${title}${need ? '<span>*</span>' : ''}</h3><div class="tab-content"><div class="upload tab-pane active"><div class="file-form-group"><div class="upload"><ol id="${id}upload" class="info-fileupload upload__files"></ol></div><p id="acceptable-${id}" class="upload__acceptable-filetypes">Du kan bifoga filer i följande format: .doc .docx .rtf .pdf .jpg .gif</p><div class="control-stack"><button id="button-prof_${id}document" type="button" onclick="ultimateFileUpload(${cb});" class="button" aria-labelledby="heading-prof_${id}document button-prof_${id}document" aria-describedby="acceptable-${id}">Välj fil</button><a class="nav-link" href="javascript:void(0)">Skriv i formulär istället</a></div></div></div>${TEXT_BOX[id] ? `<div class="tab-pane hidden" id="edit-prof_${id}document">${editor(TEXT_BOX[id])}</div>` : ''}</div></div>`,
  wrap: (fields, uploads, questions) => `<div class="form-section"><h2 class="sub-heading h2">Personuppgifter</h2>${fields}<br>${uploads}${questions}<hr><div id="policyinputs" class="form-group"><div class="control-stack"><label id="labelterms" class="chackbox is-required"><input aria-labelledby="labelterms" type="checkbox" required="required" name="condition" id="acceptterms"> Jag samtycker till att min information hanteras i enlighet med policyn. <a id="policy_link" href="javascript:void 0">Läs vår policy</a></label></div></div><div class="form-group"><button id="registerBtn" type="submit" class="button">Registrera</button></div></div>`,
};
const BIRTH = {
  year: `<div class="form-group"><label class="input-label birthday-label is-required">Födelseår<span>*</span></label><select name="prof_birthyear" class="select-field" id="prof_birthyear" aria-label="Födelseår" required="required">${options(Array.from({ length: 80 }, (_, i) => [2026 - i, 2026 - i]), 'Födelseår')}</select></div>`,
  personnummer: '<div class="form-group"><label class="input-label birthday-label">Personnummer (ÅÅÅÅMMDD-XXXX)</label><input type="text" name="prof_personalnumber" value="" id="prof_personalnumber" title="Födelsedatum" class="form-control input-field" aria-label="Födelsedatum"><p id="personal-number-dash"> - </p><input type="text" name="prof_birthlastfour" value="" id="prof_birthlastfour" title="Personnumrets sista fyra siffror" class="form-control input-field" aria-label="Personnumrets sista fyra siffror"></div>',
};
const question = ({ key, label, options: opts, matrix }, i) => (matrix
  ? `<div class="form-group"><h2 class="input-label is-required">${label}<span>*</span></h2><div class="matrix"><div class="matrix-header"><span>1 (Inte alls)</span><span>2</span><span>3</span><span>4</span><span>5 (Flytande)</span></div>${matrix.map((m, r) => `<div class="matrix-question"><fieldset class="scaled-fieldset"><legend class="scaled-legend" id="lab_${i}_${r}">${m}</legend><ol aria-labelledby="lab_${i}_${r}">${[1, 2, 3, 4, 5].map((v) => `<li><input type="radio" name="${key}_${m}" value="${v}" aria-label="${{ 1: '1 (Inte alls)', 5: '5 (Flytande)' }[v] ?? v}" required="required" id="grad_${i}_${r}_${v}"></li>`).join('')}</ol></fieldset></div>`).join('')}</div></div>`
  : `<fieldset class="form-group"><legend class="input-label is-required">${label}<span>*</span></legend>${opts.map((o, n) => `<div class="radio"><label class="radio-label"><input type="radio" name="${key}" value="${o}" class="radio-input" required="required" id="radio_${i}_${n}"> ${o}</label></div>`).join('')}</fieldset>`);

const SCRIPT = String.raw`
function emailStartT(me) { $('input#user-login').val($(me).val()); }
// the jQuery form plugin, as far as the page uses it
$.fn.ajaxForm = function (o) { return this.off('submit.form-plugin').on('submit.form-plugin', function (e) { e.preventDefault(); const form = this; fetch(o.url, { method: 'POST', body: new FormData(form), headers: { 'x-name': form.elements.afile.files[0].name } }).then((r) => r.json()).then((j) => { o.success(j); form.reset(); }); }); };
function ultimateFileUpload(cb) { $('#fileform_ulitmate').ajaxForm({ url: UPLOAD, success: cb }); $('#fileform_ulitmateuploadfield').click(); }
$(function () { $('#fileform_ulitmateuploadfield').change(function () { $('#fileform_ulitmate').submit(); }); });
$(function () { $('.ie8-label-input').remove(); $('#ie8_upload').change(function () { $('#ie8form_upload').submit(); }); });
const drawn = (id, doc) => (r) => { const f = r.payload; $('#' + id + 'uploadWithInput input').remove(); $('#' + id + 'upload').html('<input type="hidden" name="prof_' + doc + '" value="' + f.afile_temp_name + '"><input class="hiddenInput" type="hidden" name="prof_' + doc + 'name" value="' + f.afile_name + '"><span class="underbutton"><span>' + f.afile_name + ' (' + (f.afile_size / 1048576).toFixed(2) + ' Mb)</span> <a class="filedel" tabindex="0"> Ta bort</a></span>'); };
const cvupdate = drawn('cv', 'cvdocument'), plupdate = drawn('pl', 'pldocument'), ofupdate = drawn('of', 'othdocument');
setTimeout(() => { for (const s of document.querySelectorAll('select.dial')) { for (const [code, text] of DIAL) s.add(new Option(text, code)); s.value = HOME; } }, 150); // from /js/countries/se.json, set to the visitor's country
window.__answers = () => {
  const out = {};
  for (const [k, v] of new FormData(document.getElementById('applform'))) out[k.replace(/^prof_/, '').replace(/documentname$/, '')] = v;
  // what the page does when the form is sent: the chosen code goes in front of a number without "+"
  for (const k of ['telephone', 'mobilephone']) if (out[k] && !out[k].startsWith('+')) out[k] = (out[k + '-country-code'] || '') + out[k];
  return out;
};`;
const CSS = `.hidden{display:none}.appbox1 input.appinput{width:75%;height:30px}.appbox1 label{display:block}select.appinput{height:30px}.hiddenInput{height:1px;width:1px;border:0;padding:0;opacity:0}.addbutton,.button{display:inline-block;padding:10px 18px;background:#e66;color:#fff;border:0}.clear{clear:both}.showbox{display:none;position:absolute;inset:0;z-index:999}
  .ie8form_upload{height:1px;width:1px;overflow:hidden}.ie8form_upload input{opacity:.5}.fileform_ulitmate{visibility:hidden;display:none}.fileform_ulitmate input{visibility:hidden;height:1px}
  .form-group{margin:8px 0;border:0;padding:0}.input-label{display:block}.input-field{width:340px;height:30px}.form-group-stack{display:flex;gap:10px}.matrix-header{display:flex;gap:24px;margin-left:120px}.scaled-fieldset{display:flex;border:0}.scaled-legend{float:left;width:110px}.scaled-fieldset ol{display:flex;list-style:none;gap:36px}`;

export const pathOf = (job) => `/ext/I043/${job}/apply`;
export function reachmee({ layout = 'classic', job = 'Intresseanmälan', company = 'Lindberga Kommun', id = 1204, fields = ALL, genders = layout === 'classic' ? 2 : 4, birth, letter = false, questions = [], home = '+1' } = {}) {
  const L = layout === 'classic' ? classic : modern, at = pathOf(id);
  const inner = L.wrap(fields.map((k, i) => L.field(k, i + 1, genders)).join('\n') + (birth ? BIRTH[birth] : ''), L.upload('cv', 'CV-dokument', 'cvupdate', true) + L.upload('pl', 'Personligt brev', 'plupdate', letter) + L.upload('of', 'Övriga dokument', 'ofupdate'), questions.map(question).join(''));
  const html = inLanguage(htmlPage(`<div id="r_main" class="ApplyMain"><div class="container jobApplyContainer"><div class="welcome"><div role="banner"><h1>${job}</h1><div class="AGintro"><p>Här kan du lägga in din ansökan. Dina uppgifter är konfidentiella.</p></div></div><div role="main"><form action="https://web106.reachmee.com/ext/I043/${id}/jobapply?site=2" id="applform" name="applform" method="post" accept-charset="utf-8"${layout === 'classic' ? '' : ' novalidate="novalidate"'}>${inner}</form></div></div>
<div id="loginbox" class="showbox"><div class="control"><form action="https://web106.reachmee.com/ext/I043/${id}/sclogin" id="loginform" method="post"><p>E-postadress</p><input id="user-login" name="login" class="required" type="text"><p>Lösenord</p><input id="user-password" name="password" class="required" type="password"><input id="login-btn" class="button-med" type="submit" value="Logga in"></form></div></div>
<div class="ie8form_upload"><form id="ie8form_upload" method="post" enctype="multipart/form-data"><input name="afile" id="ie8_upload" type="file"></form></div><div class="fileform_ulitmate"><form id="fileform_ulitmate" method="post" enctype="multipart/form-data"><input name="afile" id="fileform_ulitmateuploadfield" type="file"></form></div></div></div>
<script>window.__loads = Number(sessionStorage.loads = Number(sessionStorage.loads || 0) + 1);</script>`, {
    title: `${company} | ${job}`, head: `<style>${CSS}</style><script src="/js/jquery-1.7.2.min.js"></script><script>const DIAL = ${JSON.stringify(DIAL)}, HOME = '${home}', UPLOAD = '/ext/I043/${id}/scupload';${SCRIPT}</script>`,
  }), 'sv').replace('<script>addEventListener(\'submit\', (e) => { e.preventDefault();', '<script>addEventListener(\'submit\', (e) => { if (e.target.id !== \'applform\') return; e.preventDefault();');
  return () => ({
    html,
    routes: {
      '/js/jquery-1.7.2.min.js': lib('jquery/dist/jquery.js'),
      [at]: html, // sent directly, a helper form only brings the empty page back
      [`/ext/I043/${id}/scupload`]: (req) => ({ delay: 250, type: 'application/json', body: JSON.stringify({ payload: { afile_name: req.headers()['x-name'] /* the harness can't read the body of a file upload */, afile_size: 24000, afile_temp_name: 'tmp_7781.pdf' } }) }),
    },
  });
}

export const ME = {
  email: 'jordan.testwell@example.com', emailrepeat: 'jordan.testwell@example.com', firstname: 'Jordan', surname: 'Testwell', gender: '1', telephone: '+15125550143', mobilephone: '+15125550143',
  address: /1200 Barton Springs Rd/, postalcode: '78704', postalcity: 'Austin', countrycode: '150',
};
export const only = (...keys) => Object.fromEntries(keys.map((k) => [k, ME[k]]));
/** By hand: everything in FIELDS, then the CV through "Välj fil". */
export async function person(page, { fields = ALL, cv = true } = {}) {
  await page.waitForFunction(() => document.querySelector('select.dial')?.options.length !== 1);
  const plain = { email: ME.email, emailrepeat: ME.email, firstname: 'Jordan', surname: 'Testwell', telephone: '5125550143', mobilephone: '5125550143', address: '1200 Barton Springs Rd', postalcode: '78704', postalcity: 'Austin' };
  for (const k of fields) {
    if (plain[k]) await write(page, `[name="prof_${k}"]`, plain[k]); else await select(page, `[name="prof_${k}"]`, k === 'gender' ? 'Kvinna' : 'USA');
  }
  if (cv) { await choose(page, () => press(page, '.addbutton a, button.button', 'Välj fil')); await page.waitForFunction(() => /CV|Resume/i.test(document.querySelector('#cvupload')?.textContent ?? ''), { timeout: 5000 }); }
}
