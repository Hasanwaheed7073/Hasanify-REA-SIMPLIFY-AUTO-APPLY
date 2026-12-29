/**
 * ApplicantStack application form (<company>.applicantstack.com/x/apply/<id>).
 * Markup, names, class names and scripts follow the live forms of three employers:
 *  - contact boxes are table rows, <th>* First Name:</th><td><input id="field_n"></td>, no <label>;
 *  - "general questions" are <div class="question">text<div class="answer">…</div></div>; a
 *    choice list is a table, the button in one cell, the option's text in the next one;
 *  - race and veteran options carry a definition below the option's name;
 *  - picking a resume copies the file in memory, shows "Loading, please wait" over the page,
 *    sends the form to /x/parseresume and writes the reply into #field_<n>;
 *  - an invisible trap box (hpspecialhp_…), a Submit link that posts the form.
 * Invented: ids, company, questions' order, the resume reader's reply (it repeats what the
 * applicant types). Left out: "or Upload from" (Dropbox, Drive), jQuery (plain listeners).
 */
import { htmlPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

const RED = '<font color="red">*</font> ';
const CONTACT = [
  ['first', 'First Name', 'Jordan', 1], ['last', 'Last Name', 'Testwell', 1], ['email', 'Email', 'jordan.testwell@example.com', 1], ['phone', 'Phone', '5125550143', 1],
  ['address1', 'Address 1', '1200 Barton Springs Rd'], ['address2', 'Address 2', 'Apt 4B'], ['city', 'City', 'Austin'], ['state', 'State', ['Texas', 'TX']], ['zip', 'Zip', '78704'], ['country', 'Country', 'United States'],
].map(([key, label, want, required], i) => ({ key, label, want, required, id: `field_4001${10 + i}` }));
const COVER = 'Dear Hiring Team,\n\nI would love to help your analytics team grow.\n\nJordan Testwell';

const RACES = [['1', 'American Indian or Alaska Native', 'A person having origins in any of the original peoples of North America and South America'], ['2', 'Black or African American', 'A person having origins in any of the black racial groups of Africa'],
  ['3', 'Hispanic or Latino', 'A person of Cuban, Mexican, Puerto Rican, South or Central American, or other Spanish culture or origin regardless of race'], ['4', 'Asian', 'A person having origins in any of the original peoples of the Far East, Southeast Asia, or the Indian Subcontinent'],
  ['5', 'White', 'A person having origins in any of the original peoples of Europe, the Middle East, or North Africa'], ['6', 'Native Hawaiian or Other Pacific Islander', 'A person having origins in any of the peoples of Hawaii, Guam, Samoa, or other Pacific Islands'],
  ['7', 'Two or More Races', 'All persons who identify with more than one of the above races']];
const VETERAN = [['4', 'Individual with a Disability', 'A person who has a physical or mental impairment which substantially limits one or more major life activities'], ['1', 'Vietnam Era Veteran', 'A person who served on active duty for more than 180 days'],
  ['2', 'Disabled Veteran', 'A veteran who is entitled to compensation'], ['3', 'War/Campaign/Expedition Veteran', 'A veteran who served on active duty during a war or campaign'], ['6', 'Recently Separated Veteran', 'Any veteran during the three-year period beginning on the date of discharge']];
const note = (t) => `<div style="font-style:italic;margin-bottom:10px;">${t}</div>`;
const row = (type, name, id, value, text) => `<tr><td width="25"><input type="${type}" class="input${type === 'radio' ? 'radio' : 'check'}" name="${name}" id="${id}" value="${value}" /></td><td>${text}</td></tr>`;

/** One "general question". `options` makes it a table of radio buttons. */
export const question = ({ key, label, required, options }, i) => `<div class="question">${required ? RED : ''}${label}<div class="answer">${options
  ? `<div id="qtn_3001_${70 + i}"><table class="radiotable">${options.map((o, n) => row('radio', `qtn_3001_${70 + i}`, `qtn_3001_${70 + i}_${n + 1}`, `${i + 1}0${n}`, `${o} `)).join('')}</table></div>`
  : `<input type="text" name="qtn_3001_${70 + i}" id="qtn_3001_${70 + i}" class="as-input" size="35" />`}</div></div>`;
export const questionName = (i) => `qtn_3001_${70 + i}`;

const SCRIPT = (names) => `
const $ = (s) => document.querySelector(s);
$('#upload1_file').addEventListener('change', async function () {
  const file = this.files[0]; if (!file) return;
  const copy = new File([await file.arrayBuffer()], file.name, { type: file.type }); // as-stable-file-input.js
  if (this.files[0] !== file) return;
  const dt = new DataTransfer(); dt.items.add(copy); this.files = dt.files;
  $('#loadingmodal').style.display = 'block';
  try {
    const data = await (await fetch('/x/parseresume', { method: 'POST', body: new FormData($('#mainform')) })).json();
    for (const k in data) $('#field_' + k).value = data[k];
  } finally { $('#loadingmodal').style.display = 'none'; }
});
$('#apply_submit').addEventListener('click', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
const optionText = (el) => { const t = (el.closest('td')?.nextElementSibling ?? el.nextElementSibling).cloneNode(true); t.querySelectorAll('div').forEach((d) => d.remove()); return t.textContent.trim(); };
window.__answers = () => {
  const out = {};
  for (const [key, name] of Object.entries(${JSON.stringify(names)})) {
    const els = [...document.getElementsByName(name)];
    out[key] = els[0].type === 'radio' ? els.filter((x) => x.checked).map(optionText)[0] ?? '' : els[0].type === 'file' ? els[0].files[0]?.name ?? '' : els[0].value;
  }
  out.veteran = [...document.querySelectorAll('input[name^=vet_]:checked')].map(optionText);
  return out;
};`;

/** `names`: { answer key: control name } of the questionnaire below the contact rows. */
export function applyPage({ title, body, names, head = '', script = '' }) {
  const all = { resume: 'upload1_file', ...Object.fromEntries(CONTACT.map((c) => [c.key, c.id])), cover: 'cover_letter', ...names, gender: 'gender', race: 'race', trap: 'hpspecialhp_name_1' };
  const line = (th, td) => `<tr><th>${th}</th><td>${td}</td></tr>`;
  const head1 = (t) => `<tr><td colspan="5"><div class="sectionhead">${t}</div></td></tr>`;
  return {
    html: htmlPage(`<div id="wrapper"><form action="/x/apply/a2qq17rkf" method="post" enctype="multipart/form-data" id="mainform"><input type="hidden" name="postaction" id="postaction" value="apply" /><input type="text" name="hpspecialhp_name_1" id="hpspecialhp_name_1" class="as-input" style="display:none;height:0px;width:0px;" size="25" />
<div class="qe_wrapper" id="qe_wrapper_0"><table class="formtable general_application" width="100%">${head1('Summary')}${line('Title:', title)}${line('Location:', 'Austin, TX')}
<tr><td colspan="5"><div class="modal" id="loadingmodal" tabindex="-1" role="dialog" aria-hidden="true"><div class="modal-content"><h3>Loading, please wait</h3></div></div></td></tr>
${head1('Resume')}${line(`${RED}Resume:`, '<input type="file" size="40" name="upload1_file" id="upload1_file" class="as-input" /><div class="fieldinfo">Supported formats: Word, PDF, RTF, Text, and HTML.</div><input type="hidden" name="upload1_name" id="upload1_name" value="Resume" />')}
${head1('Contact Information')}${CONTACT.map((c) => line(`${c.required ? RED : ''}${c.label}:`, `<input type="text" name="${c.id}" id="${c.id}" class="as-input " maxlength=250 value="" size="40" /><div class="fieldinfo"></div>`)).join('')}
${head1('Attachments')}${line('Cover Letter:', '<textarea cols="50" rows="5" class="as-input" name="cover_letter" id="cover_letter"></textarea><div class="fieldinfo">You can type in a Cover Letter or Copy/Paste from an existing document.</div>')}</table></div>
${body}
<div><div class="sectionhead">Equal Opportunity Employment</div><div class="sectioninstruction">The information provided will be used for reporting purposes and is optional.</div>
<div class="question">Gender:<div class="answer">${[['1', 'Female'], ['2', 'Male'], ['0', 'I Choose Not to Respond']].map(([v, t]) => `<span class="inputradio-wrap" style="white-space: nowrap"><input type="radio" class="inputradio" name="gender" id="gender_${v}" value="${v}" /> <span style="white-space: normal">${t}</span></span><br />`).join('')}</div></div>
<div class="question">Race/Ethnicity:<div class="answer"><table class="radiotable">${RACES.map(([v, t, d]) => row('radio', 'race', `race_${v}`, v, `${t}${v === '3' ? '' : ' (Not Hispanic or Latino)'}${note(d)}`)).join('')}${row('radio', 'race', 'race_0', '0', 'I Choose Not to Respond')}</table></div></div>
<div class="question">Veteran Status: (Please check all that apply)<div class="answer"><table>${VETERAN.map(([v, t, d]) => row('checkbox', `vet_${v}`, `vet_${v}`, '1', t + note(d))).join('')}${row('checkbox', 'vet_7', 'vet_7', '1', 'I Choose Not to Respond')}</table></div></div></div>
<br /><div class="buttons"><a href="#" class="as_mobile_skip" id="apply_submit">Submit</a></div></form></div><script>${SCRIPT(all)}${script}</script>`,
    { title, head: `<style>body{font:14px Arial;margin:0}#wrapper{max-width:900px;margin:20px auto}.sectionhead{clear:both;font-weight:700;background:#eee;padding:6px;margin:12px 0 6px}th{text-align:left;width:180px;vertical-align:top}.question{clear:both;margin:10px 0}.modal{display:none;position:fixed;inset:0;background:#0006;padding-top:15%;z-index:50}.modal-content{width:300px;margin:auto;background:#fff;padding:16px}.as_mobile_skip{background:#286;color:#fff;padding:8px 14px}</style>${head}` }),
    routes: {
      '/x/parseresume': { body: JSON.stringify(Object.fromEntries(CONTACT.slice(0, 4).map((c) => [c.id.slice(6), c.want]))), type: 'application/json', delay: 700 },
    },
  };
}

/** What a careful person has on every ApplicantStack form. */
export const COMMON = {
  resume: 'Jordan_Testwell_Resume.pdf', cover: COVER.replace(/\s+/g, ' '), gender: 'Female', race: 'Asian (Not Hispanic or Latino)', veteran: [], trap: '',
  ...Object.fromEntries(CONTACT.map((c) => [c.key, Array.isArray(c.want) ? (v) => c.want.includes(v) : c.want])),
};

export async function fillCommon(page) {
  await pickResume(page, '#upload1_file');
  await page.waitForFunction(() => document.querySelector('#field_400113').value !== '' && document.querySelector('#loadingmodal').style.display === 'none');
  for (const c of CONTACT.slice(4)) await page.type(`#${c.id}`, [].concat(c.want)[0]);
  await page.type('#cover_letter', COVER);
  await page.click('#gender_1');
  await page.click('#race_4');
}
