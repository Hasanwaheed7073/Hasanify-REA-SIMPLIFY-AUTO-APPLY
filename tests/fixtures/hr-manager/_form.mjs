/**
 * The one-page application form of HR-Manager / Talent Recruiter (Talentech), much used in Norway and Denmark:
 * https://candidate.hr-manager.net/ApplicationForm/SinglePageApplicationForm.aspx?cid=<customer>&departmentId=<n>&ProjectId=<job>&MediaId=<source>
 * ASP.NET WebForms, as seen on two employers in December 2026:
 *   - everything, also the sign-in box in the header, is ONE <form id="aspnetForm">; the application starts below it
 *   - the first row of every list is "Velg" / "Vælg" with the value -1 (9999 for the kind of document)
 *   - the code of the phone number is a hidden <select> behind the "dselect" list, showing the country of the visitor
 *   - a document needs its kind first ("Velg dokument kategori"); then the file box is sent at once with the whole form:
 *     the page loads again, everything typed comes back from the server (ViewState), the file stands in a table
 *   - Cookiebot's window stays in the page after it was closed: 64 headings before the one with the job's name
 *
 *   hrManager({ lang: 'no' | 'da', job, employer, short, rows: [names from ROWS], home: 'US' | 'NO' | …, questions: [{ key, label, type: 'radio' | 'check', options }], source })
 *
 * From the real pages: markup, names, ids, autocomplete, captions, choices, the dselect script (shortened), upload functions.
 * Simulated: the server (what a page load brings back, a file without a kind being refused), Danish captions of education and work are left out.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { choose, inLanguage, select, write } from '../jobylon/_tools.mjs';

const P = 'ctl00$ctl00$ContentPlaceHolder_MainContent$ContentPlaceHolder_PageContent$SinglePageApplicationForm1$', LOGIN = 'ctl00$ctl00$ContentPlaceHolder_MainContent$LoginBox$LoginForm$';
const id = (n, p = P) => (p + n).replaceAll('$', '_');
/** Name of a control on the page, for selectors: at('TextBox_Email'). */
export const at = (n, p = P) => `[name="${p}${n}"]`;
export const username = at('TextBox_Username', LOGIN);

const MONTHS = ['Januar', 'Februar', 'Mars', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Desember'];
const LANGS = {
  no: {
    choose: 'Velg', paper: 'Søknadsskjema', applying: 'Du fyller nå ut søknad på stillingen', me: 'Personalia', search: 'Logg inn her hvis du tidligere har søkt en stilling hos oss: Brukernavn', user: 'E-post', pass: 'Passord', login: 'Logg inn', forgot: 'Glemt passord?',
    Email: 'E-postadresse', EmailRepeat: 'Bekreft e-postadresse', Firstname: 'Fornavn', Lastname: 'Etternavn', Address: 'Adresse', Postinfo: ['Postnr./sted', 'Postnr', 'By'], Country: 'Land', Gender: ['Kjønn', [['M', 'Mann'], ['F', 'Kvinne']]],
    BirthDate: ['Fødselsdato', 'Dag', 'Måned', 'År'], Phone: ['Mobil (inkl. landskode)', 'Mobil'], countries: [['NO', 'Norge', '47'], ['SE', 'Sverige', '46'], ['GB', 'Storbritannia', '44'], ['DE', 'Tyskland', '49'], ['US', 'USA', '1'], ['AF', 'Afghanistan', '93'], ['AL', 'Albania', '355'], ['CA', 'Canada', '1'], ['DK', 'Danmark', '45'], ['PL', 'Polen', '48']],
    terms: 'Jeg har lest vilkårene, og godtar dem.', save: 'Lagre', send: 'Send søknad', docs: 'CV/vedlegg', kinds: [['1', 'CV'], ['2', 'Øvrige dokumenter'], ['4', 'Søknadstekst'], ['6', 'Fagbrev']], pickFile: 'Velg & last opp', noKind: 'Vennligst velg dokument kategori', none: 'Ingen dokumenter er lastet opp', cols: ['Dokumentnavn', 'Kategori', 'Handling'], cookies: ['Denne nettsiden anvender cookies', 'Detaljer', 'Nødvendig ', 'Om'], other: 'Annet', internal: 'Intern/ekstern', hired: ['Jeg er ansatt hos', 'Jeg er ikke ansatt hos'],
  },
  da: {
    choose: 'Vælg', paper: 'Ansøgningsskema', applying: 'Du søger nu stillingen:', me: 'Personlige oplysninger', search: 'Log ind: Brugernavn', user: 'Brugernavn (e-mail)', pass: 'Adgangskode', login: 'Log ind', forgot: 'Glemt adgangskode?',
    Email: 'E-mail', EmailRepeat: 'Bekræft e-mail', Firstname: 'Fornavn', Lastname: 'Efternavn', Address: 'Adresse', Postinfo: ['Postnr./by', 'Postnummer', 'By'], Country: 'Land', Gender: ['Køn', [['M', 'Mand'], ['F', 'Kvinde'], ['N', 'Ikke-binær'], ['O', 'Anden kønsidentitet'], ['D', 'Ønsker ikke at svare']]],
    Phone: ['Mobil', 'Mobil'], countries: [['DK', 'Danmark', '45'], ['SE', 'Sverige', '46'], ['NO', 'Norge', '47'], ['GB', 'Storbritannien', '44'], ['CA', 'Canada', '1'], ['DE', 'Tyskland', '49'], ['US', 'USA', '1']],
    terms: 'Jeg har læst vilkårene og accepterer dem.', save: 'Gem', send: 'Send ansøgning', docs: 'Dokumenter', kinds: [['1', 'CV'], ['2', 'Øvrige dokumenter'], ['3', 'Billede'], ['4', 'Ansøgning']], pickFile: 'Vælg & upload', noKind: 'Vælg venligst dokumentkategori', none: 'Ingen dokumenter', cols: ['Dokumentnavn', 'Kategori', 'Handling'], cookies: ['Denne hjemmeside bruger cookies', 'Detaljer', 'Nødvendig ', 'Om'], other: 'Øvrige oplysninger', internal: 'Intern/ekstern ansøger', hired: ['Jeg er ansat hos', 'Jeg er ikke ansat hos'],
  },
};
const star = '<span class="fa fa-star" aria-hidden="true"></span>';
const list = (name, aria, auto, choose, options, { cls = 'CandidateInfoDdlDataField', none = '-1', chosen = '' } = {}) => `<select name="${P}${name}" id="${id(name)}" class="${cls}"${auto ? ` autocomplete="${auto}"` : ''} aria-label="${aria}" aria-required="true"><option value="${none}">${choose}</option>${options.map(([v, t]) => `<option value="${v}"${v === chosen ? ' selected="selected"' : ''}>${t}</option>`).join('')}</select>`;
const box = (name, aria, auto, cls = 'CandidateInfoDataField', need = true) => `<input name="${P}${name}" type="text" maxlength="255" id="${id(name)}" class="${cls}" autocomplete="${auto}"${need ? ' aria-required="true"' : ''} aria-label="${aria}">`;
const row = (key, label, control, { target, need = true } = {}) => `<tr id="${id(`TR_${key}`)}" class="rowClass"><td class="LeftColumn">${target ? `<label for="${id(target)}" id="${id(`Label_${key}`)}">${label}</label>` : `<span id="${id(`Label_${key}`)}">${label}</span>`} ${need ? star : ''}</td><td class="RightColumn">${control}<br><span class="ValidatorText"><span id="${id(`Validator_${key}`)}" style="display:none">Må fylles ut.</span></span></td></tr>`;
const part = (key, title, rows) => (rows ? `<tr id="${id(`TR_${key}`)}"><td><table id="${id(`Table_${key}`)}" class="Normal clsTableWidth"><tbody><tr><td colspan="2" class="ContainerHeader"><h3 class="ContainerHeader_H3"> <span id="${id(`Label_${key}Header`)}">${title}</span></h3></td></tr>${rows}</tbody></table></td></tr>` : '');

const ROWS = { // in the order of the page
  Email: (L) => row('Email', L.Email, box('TextBox_Email', L.Email, 'email'), { target: 'TextBox_Email' }),
  EmailRepeat: (L) => row('EmailRepeat', L.EmailRepeat, box('TextBox_EmailRepeat', L.EmailRepeat, 'email'), { target: 'TextBox_EmailRepeat' }),
  Firstname: (L) => row('Firstname', L.Firstname, box('TextBox_Firstname', L.Firstname, 'given-name'), { target: 'TextBox_Firstname' }),
  Lastname: (L) => row('Lastname', L.Lastname, box('TextBox_Lastname', L.Lastname, 'family-name'), { target: 'TextBox_Lastname' }),
  Address: (L) => row('Address', L.Address, box('TextBox_Address', L.Address, 'street-address'), { target: 'TextBox_Address' }),
  Postinfo: (L) => row('Postinfo', L.Postinfo[0], `${box('TextBox_Zip', L.Postinfo[1], 'postal-code', 'CandidateInfoDataFieldZip')} ${box('TextBox_City', L.Postinfo[2], 'address-level2', 'CandidateInfoDataFieldCity')}`, { target: 'TextBox_Zip' }),
  Country: (L, o) => row('Country', L.Country, list('DropDownList_Country', L.Country, 'country', L.choose, L.countries, { chosen: o.home }), { target: 'DropDownList_Country' }),
  Gender: (L) => row('Gender', L.Gender[0], list('DropDownList_Gender', L.Gender[0], 'sex', L.choose, L.Gender[1]), { target: 'DropDownList_Gender' }),
  BirthDate: (L) => row('BirthDate', L.BirthDate[0], [['Day', 'Date', Array.from({ length: 31 }, (_, i) => [i + 1, i + 1])], ['Month', 'Month', MONTHS.map((m, i) => [i + 1, m])], ['Year', 'Year', Array.from({ length: 90 }, (_, i) => [2026 - i, 2026 - i])]].map(([k, c, opts], i) => list(`DropDownList_BirthDate_${k}`, L.BirthDate[0], `bday-${k.toLowerCase()}`, L.BirthDate[i + 1], opts, { cls: `CandidateInfoDataField${c}` })).join(' ')),
  Phone: (L, o) => row('PhoneMobile', L.Phone[0], `<table class="clsTableCommonspacing"><tbody><tr><td><select name="${P}CountryCodeList_PhoneMobile" id="${id('CountryCodeList_PhoneMobile')}" class="form-select" autocomplete="tel-country-code"><option value="">${L.choose}</option>${L.countries.map(([c, t, code]) => `<option value="+${code}"${c === o.home ? ' selected="selected"' : ''}>${t}[+${code}]</option>`).join('')}</select></td><td class="colSeparator"></td><td>${box('TextBox_PhoneMobile', L.Phone[1], 'mobile', 'CandidateInfoPhoneTextBox')}<br></td></tr></tbody></table>`),
};
/** The Norwegian parts about education and work. */
const EDUCATION = (L) => row('EducationLevel', 'Utdanningsnivå', `<span id="${id('DropDownListCtrl_EducationLevel')}" autocomplete="educationlevel">${list('DropDownListCtrl_EducationLevel$DdList_0', 'Utdanningsnivå', '', L.choose, [['18731', '1-2 års høyere utdannelse'], ['18457', '4 år høyere utdanning'], ['18732', 'Bachelor'], ['6843', 'Handelsskole'], ['18458', 'Master'], ['18741', 'Phd'], ['6841', 'Universitet/Høyskole'], ['18730', 'Videregående skole'], ['18776', 'Fagbrev'], ['-3', 'Andre']])}</span>`, { target: 'DropDownListCtrl_EducationLevel$DdList_0' });
const WORK = (L) => row('YearsWorkExperience', 'Totalt antall år arbeidserfaring', list('DropDownList_YearsWorkExperience', 'Totalt antall år arbeidserfaring', 'years', L.choose, Array.from({ length: 51 }, (_, i) => [i, `${i} år`])), { target: 'DropDownList_YearsWorkExperience' })
  + row('CurrentPosition', 'Nåværende stilling', box('TextBox_CurrentPosition', 'Nåværende stilling', 'position', 'CandidateInfoDataField clsFloatLeft', false), { target: 'TextBox_CurrentPosition', need: false })
  + row('CurrentEmployer', 'Nåværende arbeidsgiver', box('TextBox_CurrentEmployer', 'Nåværende arbeidsgiver', 'organization', 'CandidateInfoDataField', false), { target: 'TextBox_CurrentEmployer', need: false });
const SOURCE = (L, chosen) => row('Referrer', 'Hvor fikk du vite om denne stillingen?', list('DropDownList_Referrer', 'Hvor fikk du vite om denne stillingen?', 'referenses', L.choose, [['5', 'Hjemmeside'], ['6', 'Intranett'], ['4622', 'Facebook'], ['4623', 'LinkedIn'], ['4624', 'Annet'], ['4625', 'Tipset av en bekjent'], ['4650', 'Finn.no']], { chosen }), { target: 'DropDownList_Referrer' });
const REFERENCES = (L) => row('References', 'Kan referencer oplyses efter aftale?', list('DropDownList_References', 'Kan referencer oplyses efter aftale?', 'referenses', L.choose, [['True', 'Ja'], ['False', 'Nej']]), { target: 'DropDownList_References' });
const INTERNAL = (L, short) => row('InternalExternal', L.internal, `<table id="${id('RadioButtonList_InternalExternal')}" class="CandidateInfoDdlDataField" groupname="InternalOrExternal" aria-label="${L.internal}" border="0"><tbody>${L.hired.map((t, i) => `<tr><td><input id="${id('RadioButtonList_InternalExternal')}_${i}" type="radio" name="${P}RadioButtonList_InternalExternal" value="${i ? 'False' : 'True'}"${i ? ' checked="checked"' : ''}><label for="${id('RadioButtonList_InternalExternal')}_${i}">${t} ${short}.</label></td></tr>`).join('')}</tbody></table>`, { target: 'RadioButtonList_InternalExternal', need: false });
function questionnaire(questions) {
  if (!questions.length) return '';
  const Q = 'QuestionnaireControl$ViewQuestionCollection_Ctrl$ViewQuestionGroupsSinglePage_SinglePage$ViewQuestionGroup_QuestionGroup_47$';
  return `<tr id="${id('TR_Questionnaire')}"><td colspan="2"><fieldset id="${id('FieldSet_Questionnaire')}"><div class="Div_QuestionCollectionContainer"><fieldset class="FieldSet_QuestionGroupContainer">${questions.map(({ key, label, type, options }, i) => {
    const kind = type === 'radio' ? 'RadioButtonList' : 'CheckBoxList', name = `${Q}ViewQuestion_Question_${232 + i}$${key}`;
    return `<div class="Div_QuestionGroupQuestion"><div class="Div_Question"><div class="Div_QuestionContainer" role="group" aria-labelledby="Literal_QuestionText_${232 + i}"><div class="Div_QuestionText"><span id="Literal_QuestionText_${232 + i}" class="Label_QuestionText">${label} </span> </div><div class="Div_AnswerGroupContainerMain"><div class="Div_AnswerOptionsContainer"><div class="Div_${kind}Container"><table id="${id(name)}" class="AnswerOptions${kind}_${kind}" border="0"><tbody><tr>${options.map((o, n) => `<td><span answeroptionid="${200 + i * 10 + n}"><input id="${id(name)}_${n}" type="${type === 'radio' ? 'radio' : 'checkbox'}" name="${P}${name}${type === 'radio' ? '' : `$${n}`}"${type === 'radio' ? ` value="${200 + i * 10 + n}"` : ''}><label for="${id(name)}_${n}">${o}</label></span></td>`).join('')}</tr></tbody></table></div></div></div></div></div></div>`;
  }).join('')}</fieldset></div></fieldset></td></tr>`;
}
const LETTER = `<tr id="${id('TR_CoverLetterWrapper')}"><td><table class="Normal clsTableWidth"><tbody><tr><td class="ContainerHeader"><h3 class="ContainerHeader_H3"> <div class="CustomTextViewer">Fortell oss om deg selv</div></h3></td></tr><tr id="${id('TR_CoverLetter')}"><td class="clsValign"><label for="${id('TextBox_CoverLetter')}" class="CustomTextViewer"><br>Skriv inn søknadstekst i dette feltet:<br><br>Husk å klikke <b>Lagre</b> hvis du trenger litt tid på å fylle ut skjemaet.</label> ${star}<textarea name="${P}TextBox_CoverLetter" rows="2" cols="20" id="${id('TextBox_CoverLetter')}" class="CandidateInfoDataFieldApplicationText" aria-label="[Key candidate.appFormPerson.personality.applicationText not found]" aria-required="true"></textarea><br></td></tr></tbody></table></td></tr>`;
const D = 'DocumentManager_Ctrl$';
const UPLOAD = (L) => `<tr><td><fieldset id="${id('FieldSet_Attachment')}"><table class="SinglePageUpload"><tbody><tr><td class="ContainerHeader"><h3 class="ContainerHeader_H3"> <div class="CustomTextViewer">${L.docs}</div></h3></td></tr><tr><td><ul><li><span class="RequiredDocument_Red">CV</span></li></ul></td></tr>
<tr><td><div id="ApplicationForm_DocumentManagerGrid"><div class="RadGrid RadGrid_Bootstrap" tabindex="0" role="grid" aria-readonly="true"><table class="rgMasterTable rgClipCells" border="0"><thead><tr role="row">${L.cols.map((c) => `<th scope="col" class="rgHeader" role="columnheader">${c}</th>`).join('')}</tr></thead><tbody><tr class="rgNoRecords" role="presentation"><td colspan="3"><div>${L.none}</div></td></tr></tbody></table></div></div></td></tr>
<tr><td><table class="clsTablewith"><tbody><tr><td><input type="file" name="${P}${D}FileUpload_CandidateDocument" id="${id(`${D}FileUpload_CandidateDocument`)}" onchange="UploadButton_Click();" aria-label="Select File" style="display:none">${list(`${D}DropDownList_DocumentCategory`, L.choose, '', L.choose, L.kinds, { cls: '', none: '9999' }).replace(' class=""', '').replace(' aria-required="true"', '')}</td><td><input type="submit" name="${P}${D}Button_ClientSelectAndUpload" value="${L.pickFile}" onclick="return OpenUploadBrowser(false);" id="${id(`${D}Button_ClientSelectAndUpload`)}"><input type="submit" name="${P}${D}Button_SelectAndUpload" value="" id="${id(`${D}Button_SelectAndUpload`)}" style="display:none"></td></tr></tbody></table></td></tr></tbody></table></fieldset></td></tr>`;

const SCRIPT = String.raw`
const form = document.getElementById('aspnetForm'), $id = (n) => document.getElementById(PRE.replaceAll('$', '_') + n), short = (n) => n.split('$').slice(-1)[0].replace(/^(?:TextBox|DropDownList|RadioButtonList|CheckBox)_/, '');
// the list for the country code ("dselect"), shortened
function dselectUpdate(button) { const target = button.closest('.dselect-wrapper').previousElementSibling, toggler = target.nextElementSibling.querySelector('.dropdown-toggle'); target.value = button.dataset.dselectValue; target.dispatchEvent(new Event('change')); toggler.focus(); target.nextElementSibling.querySelector('.dropdown-menu').classList.remove('show'); }
function dselectSearch(e, input) { const items = [...input.parentNode.querySelectorAll('.dropdown-item')], t = input.value.toLowerCase().trim(); items.forEach((i, n) => i.classList.toggle('d-none', !i.textContent.toLowerCase().includes(t) || (!!t && !n))); if (e.key === 'ArrowDown') items.find((i) => !i.classList.contains('d-none'))?.focus(); }
function dselect(el) {
  el.style.display = 'none';
  const shows = () => { const o = el.options[el.selectedIndex]; return o.value === '' ? '<span class="dselect-placeholder">' + o.innerHTML + '</span>' : o.value; };
  const items = () => '<input onkeydown="return event.key !== \'Enter\'" role="searchbox" aria-controls="country-list" onkeyup="dselectSearch(event, this)" type="text" class="form-control m-2" aria-label="Search" placeholder="Search" autofocus />' + [...el.options].map((o) => '<button class="dropdown-item' + (o.selected ? ' active' : '') + '" role="option" data-dselect-value="' + o.value + '" type="button" title="' + o.text + '" onclick="dselectUpdate(this)">' + o.text + '</button>').join('') + '<div class="dselect-no-results d-none p-3" role="alert">No results found</div>';
  el.insertAdjacentHTML('afterend', '<div class="dropdown dselect-wrapper " role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-owns="country-list"><button class=" btn border dropdown-toggle text-start" role="combobox" type="button" data-toggle="dropdown" aria-expanded="false" aria-controls="country-list">' + shows() + '</button><div class="dropdown-menu" role="listbox">' + items() + '</div></div>');
  const [toggler, menu] = el.nextElementSibling.children;
  el.addEventListener('change', () => { toggler.innerHTML = shows(); menu.innerHTML = items(); });
  toggler.addEventListener('click', () => { const on = menu.classList.toggle('show'); toggler.setAttribute('aria-expanded', on); }); // Bootstrap 4
  document.addEventListener('click', (e) => { if (!el.nextElementSibling.contains(e.target)) { menu.classList.remove('show'); toggler.setAttribute('aria-expanded', false); } });
}
// upload: the kind of document first, then the file box; the whole form is sent and the page comes back with what was typed
const KEY = 'server' + new URLSearchParams(location.search).get('ProjectId'); // one application per job
const kindBox = $id('DocumentManager_Ctrl_DropDownList_DocumentCategory'), server = JSON.parse(sessionStorage[KEY] ?? '{"values":{},"files":[]}');
function OpenUploadBrowser() { if (kindBox.value === '9999') alert(NOKIND); else $id('DocumentManager_Ctrl_FileUpload_CandidateDocument').click(); return false; }
function UploadButton_Click() { $id('DocumentManager_Ctrl_Button_SelectAndUpload').click(); return false; }
$id('DocumentManager_Ctrl_Button_SelectAndUpload')?.addEventListener('click', (e) => {
  e.preventDefault();
  const file = $id('DocumentManager_Ctrl_FileUpload_CandidateDocument').files[0], values = {};
  for (const el of form.elements) if (el.name && !/^(?:hidden|password|file|submit|image)$/.test(el.type)) values[el.id] = /radio|checkbox/.test(el.type) ? el.checked : el.value;
  if (file && kindBox.value !== '9999') server.files.push([file.name, kindBox.selectedOptions[0].text]);
  sessionStorage[KEY] = JSON.stringify({ values, files: server.files }); form.submit();
});
for (const [k, v] of Object.entries(server.values)) { const el = document.getElementById(k); if (!el) continue; if (typeof v === 'boolean') el.checked = el.defaultChecked = v; else if (el.localName === 'select') { if (el !== kindBox) for (const o of el.options) o.selected = o.defaultSelected = o.value === v; } else el.value = el.defaultValue = v; }
if (server.files.length) document.querySelector('.rgNoRecords').outerHTML = server.files.map(([n, c]) => '<tr class="rgRow" role="row"><td>' + n + '</td><td>' + c + '</td><td><input type="button" value="X" title="Slett"></td></tr>').join('');
if ($id('CountryCodeList_PhoneMobile')) dselect($id('CountryCodeList_PhoneMobile'));
$id('TextBox_EmailRepeat')?.addEventListener('paste', (e) => { e.preventDefault(); alert('Du kan ikke lime inn i dette feltet.'); });
window.__loads = sessionStorage.loads = Number(sessionStorage.loads || 0) + 1;
window.__answers = () => {
  const out = { documents: server.files.map(([n, c]) => c + ': ' + n).join(', ') };
  for (const el of form.elements) {
    if (!el.name || /^(?:hidden|password|file|submit|image|button)$/.test(el.type)) continue;
    const check = el.type === 'checkbox', key = /DdList_0$/.test(el.name) ? 'EducationLevel' : short(check && /\$\d+$/.test(el.name) ? el.name.replace(/\$\d+$/, '') : el.name), label = () => document.querySelector('label[for="' + el.id + '"]').textContent.trim();
    if (check) { if (el.checked) out[key] = [out[key], label()].filter(Boolean).join(', '); } else if (el.type === 'radio') { if (el.checked) out[key] = label(); } else out[key] = el.localName === 'select' ? (/^(?:-1|9999|)$/.test(el.value) ? '' : el.selectedOptions[0].text) : el.value;
  }
  return out;
};`;
const CSS = `body{font:14px Arial;margin:0}.rexbanner{display:flex;gap:10px;padding:8px;background:#eee}#loginbox{display:flex;gap:6px}input[type=text],select{height:28px}.CandidateInfoDataField{width:300px}.CandidateInfoDataFieldZip{width:70px}.CandidateInfoDataFieldApplicationText{display:block;width:560px;height:120px}.d-none{display:none!important}.dropdown{position:relative}.dropdown-menu{display:none;position:absolute;z-index:9;background:#fff;border:1px solid #888;max-height:260px;overflow:auto;width:240px}.dropdown-menu.show{display:block}.dropdown-item{display:block;width:100%;text-align:left}`;

/** What the cookie window lists: every name is a heading, 64 on the real page. */
const COOKIES = ['CookieConsent', 'HRMTS.AdReferrer', 'HRMTS.Browserwarning', 'HRMTS.Session.Candidate', 'ARRAffinity', 'ARRAffinitySameSite', ...Array.from({ length: 34 }, (_, i) => `${['_ga', 'rc', 'sid', '_sp_id'][i % 4]}_${i + 1}`)];
export const ALL = Object.keys(ROWS);
export function hrManager({ lang = 'no', job = 'Data analyst', employer = 'Fjordlys Energi', short = 'fjordlys', rows = ALL, home = 'US', education = false, source, references = false, letter = false, questions = [], cid = 2077 } = {}) {
  const L = LANGS[lang], o = { home };
  const cookies = `<div id="CybotCookiebotDialog" name="CybotCookiebotDialog" role="region" aria-labelledby="CybotCookiebotDialogBodyContentTitle" tabindex="-1" ng-non-bindable="" class="CybotMultilevel CybotCloseButtonEnabled" style="display:none"><div class="CybotCookiebotDialogContentWrapper"><div id="CybotCookiebotDialogTabContent"><div id="CybotCookiebotDialogBodyContentTitle" class="CybotCookiebotDialogBodyContentHeading" role="heading" aria-level="2">${L.cookies[0]}</div><div class="CybotCookiebotDialogSROnly" role="heading" aria-level="2">${L.cookies[1]}</div><button id="CybotCookiebotDialogDetailBodyContentCookieContainerNecessary" aria-expanded="false"><span id="CybotCookiebotDialogBodyLevelButtonNecessaryInlineLabel" role="heading" aria-level="3">${L.cookies[2]}</span> <span class="CybotCookiebotDialogDetailBulkConsentCount">7</span></button>${COOKIES.map((c) => `<strong class="CybotCookiebotDialogDetailBodyContentCookieInfoTitle" role="heading" aria-level="4">${c}</strong>`).join('')}<div class="CybotCookiebotDialogSROnly" role="heading" aria-level="2">${L.cookies[3]}</div></div></div></div>`;
  const html = inLanguage(htmlPage(`${cookies}<form name="aspnetForm" method="post" id="aspnetForm" enctype="multipart/form-data"><input type="hidden" name="__EVENTTARGET" value=""><input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="">
<span id="ctl00_ctl00_CustomerTemplate_Header"><div class="rexbanner"><div class="logo"></div><div id="loginpanel"><div id="loginbox"><input name="${LOGIN}TextBox_Username" type="text" id="${id('TextBox_Username', LOGIN)}" class="TextFieldLogin form-control" autocomplete="username" aria-label="${L.search}" placeholder="${L.user}"><input name="${LOGIN}TextBox_Password" type="password" id="${id('TextBox_Password', LOGIN)}" class="TextFieldLogin form-control" autocomplete="current-password" placeholder="${L.pass}"><a class="HyperLink_ForgottenPassword_NoPopup" href="../ForgottenPassword.aspx?customer=${short}">${L.forgot}</a><input type="submit" name="${LOGIN}Button_Login" value="${L.login}" class="LoginButton btn btn-primary" aria-label="${L.login}"></div></div></div>
<div id="ProjectDetailsBox"><span class="ProjectNamePreLabel"><div class="CustomTextViewer" customtextid="HrManager.Client.Web.Controls.DisplayProjectName.applyingFor" customerid="${cid}">${L.applying}</div></span><table><tbody><tr><td><span id="ctl00_ctl00_ContentPlaceHolder_MainContent_ProjectName_Label_ProjectName" class="ProjectName" role="heading">${job}</span></td></tr></tbody></table></div></span>
<div class="MainWrapper"><div id="masterDiv" role="main"><div id="CandidateSinglePageApplicationFormQuestionnaireClientWeb"><table id="${id('Table_PersonalDetails')}" class="tblPersonalInfo Table_PersonalDetails"><tbody>
${part('PersonalInfo', L.me, rows.map((r) => ROWS[r](L, o)).join('\n'))}${education ? part('Education', 'Utdanning', EDUCATION(L)) + part('Experience', 'Arbeidserfaring', WORK(L)) : ''}
${part('Other', L.other, (source !== undefined ? SOURCE(L, source) : '') + (references ? REFERENCES(L) : '') + INTERNAL(L, employer))}${questionnaire(questions)}${letter ? LETTER : ''}${UPLOAD(L)}
<tr id="${id('TR_Legal')}"><td><div class="ConsentContainer"><p>${employer} er dataansvarlig.</p><span class="CheckBoxConsent"><input id="${id('CheckBox_DisclaimerConsent')}" type="checkbox" name="${P}CheckBox_DisclaimerConsent"><label for="${id('CheckBox_DisclaimerConsent')}">${L.terms}</label></span></div></td></tr>
<tr><td colspan="2"><div class="clsFloatRight"><input type="submit" name="${P}Button_Save" value="${L.save}" id="${id('Button_Save')}" class="appFormSaveButtonClass"><input type="submit" name="${P}Button_Apply" value="${L.send}" id="${id('Button_Apply')}" class="appFormSaveButtonClass"></div></td></tr></tbody></table></div></div></div></form><script>const PRE = '${P}', NOKIND = '${L.noKind}';${SCRIPT}</script>`, { title: `Talentech - ${job} - ${L.paper}`, head: `<style>${CSS}</style>` }), lang);
  return () => html;
}

const MINE = { Email: 'jordan.testwell@example.com', EmailRepeat: 'jordan.testwell@example.com', Firstname: 'Jordan', Lastname: 'Testwell', Address: '1200 Barton Springs Rd' };
export const ME = { ...MINE, Address: /1200 Barton Springs Rd/, Zip: '78704', City: 'Austin', CountryCodeList_PhoneMobile: /\+1\]$/, PhoneMobile: '5125550143' };
export async function code(page, text) { await page.click('.dselect-wrapper .dropdown-toggle'); await page.type('.dselect-wrapper [role="searchbox"]', text); await page.click('.dselect-wrapper .dropdown-item:not(.d-none)'); }
export async function person(page, { rows = ALL, lang = 'no' } = {}) {
  for (const r of rows) {
    if (MINE[r]) await write(page, at(`TextBox_${r}`), MINE[r]);
    if (r === 'Postinfo') { await write(page, at('TextBox_Zip'), '78704'); await write(page, at('TextBox_City'), 'Austin'); }
    if (r === 'Country') await select(page, at('DropDownList_Country'), 'USA');
    if (r === 'Gender') await select(page, at('DropDownList_Gender'), LANGS[lang].Gender[1][1][1]);
    if (r === 'Phone') { await code(page, 'USA'); await write(page, at('TextBox_PhoneMobile'), '5125550143'); }
  }
}
/** The kind of document first, then the file; the page loads again. */
export const kindOf = (page, kind = 'CV') => select(page, at(`${D}DropDownList_DocumentCategory`), kind);
export const pickFile = (page) => Promise.all([page.waitForNavigation({ timeout: 8000 }), choose(page, () => page.click(at(`${D}Button_ClientSelectAndUpload`)))]);
export async function document_(page, kind) { await kindOf(page, kind); await pickFile(page); }
