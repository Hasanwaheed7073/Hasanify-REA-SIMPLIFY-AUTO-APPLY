/**
 * BrassRing, "Education History" and "Work Experience". Markup and behaviour come from the site's public template:
 *  - "Add experience" puts the new entry on TOP, the older ones move down and get new ids (empname0 becomes empname1);
 *  - the labels are tied to their boxes only by aria-labelledby;
 *  - months are typed like the site shows them ("Mar-2021"), anything else is refused; the button beside the box opens
 *    jQuery UI's calendar with months instead of days;
 *  - "This is my most recent work experience" can be ticked for one entry only and makes the end date optional;
 *  - "Done" checks the entry and turns it into text.
 * School and degree are the list widget again, but keep text that is not in the list. Nobody fills in why they left.
 */
import { apply, list, next, pick, type, url, wait } from './_brassring.mjs';

const star = '<span class="requiredFieldIndicator">*</span>';
const box = (id, label, { required, cls = '', labelId = `${id}-label` } = {}) => `<li><div class="fieldcontain">${required ? star : ''}<label class="EduExpLabel" id="${labelId}">${label}</label>
  <div class="textInputWrapper"><input type="text" class="${required ? 'required nohtml' : cls}"${required ? ' aria-required="true"' : ''} id="${id}" name="${id}" aria-labelledby="${labelId}"></div></div></li>`;
const month = (id, labelId, label, cls) => `<span class="fieldcontain">${star}<label id="${labelId}-label">${label}</label> <input id="${id}" tabindex="0" type="text" name="${id}" class="monthyear ${cls} required" aria-labelledby="${labelId}-label" placeholder="MMM-YYYY"></span>`;
const area = (id, name, label) => `<li><div class="fieldcontain"><label id="${name}{i}-label">${label}</label><br><textarea class="expTextArea nohtml" id="${id}" rows="4" cols="80" name="${name}{i}" aria-labelledby="${name}{i}-label" maxlength="4000"></textarea></div></li>`;
const school = (name, label, required) => list(name, label, { required }).replace('<div class="fieldcontain autocomplete">', '<li><div class="fieldcontain">').replace(/ name="(schoolname|degree)"/, ` name="${name}-input"`)
  .replace('<div class="ui-input-search ui-complete">', `$&<input type="hidden" id="${name}-hidden" value="">`) + '</li>';
const buttons = '<li><button type="button" class="primaryButton" aria-label="Done"><span class="button-label">Done</span></button> <a href="#cancel" class="cancel">Cancel</a></li>';
const FORMS = { // "{i}" is the place in the list
  exp: `<ul class="experienceList exp{i}" role="presentation">${box('empname{i}', 'Company', { required: 1 })}${box('jobtitle{i}', 'Job title', { required: 1 })}
    <li class="topParagraph"><p role="presentation" class="inlineTextGroup">${month('monthstartyear-{i}', 'startyear{i}', 'Start date', 'startmonthYear')} <span class="dateSeparator">to</span> ${month('monthendyear-{i}', 'endyear{i}', 'End date', 'endmonthYear')}</p>
    <div class="ui-radio"><input type="checkbox" name="chkexprecent{i}" aria-labelledby="chkexprecent{i}-label" id="chkexprecent{i}"> <label id="chkexprecent{i}-label">This is my most recent work experience</label></div></li>
    ${area('responsibilitiesControl', 'responsibilities', 'Responsibilities')}${area('ReasonForLeavingTextarea', 'ReasonForLeaving', 'Reason for leaving')}${buttons}</ul>`,
  edu: `<ul class="educationList edu{i}" role="presentation">${school('education_{i}_0_schoolname_slt_0', 'School name', 1)}${box('gradyear{i}', 'Graduation year', { cls: 'year yearranges' })}
    <li><div class="fieldcontain"><div class="ui-radio"><input type="checkbox" name="chkrecent{i}" id="chkrecent{i}"> <label for="chkrecent{i}">This is my most recent education</label></div></div></li>
    ${box('edumajor{i}', 'Major area of study', { required: 1 })}${school('education_{i}_0_degree_slt_0', 'Degree')}${box('gpa{i}', 'GPA', { cls: 'gpa' })}${buttons}</ul>`,
};
const page = { title: 'Education and work experience', html: `<div class="ProfileInfoBox"><h1 class="thick ProfileInfoHeaderText">Education History</h1><div class="EduExpAddText">You may include up to 3 of the most relevant schools or programs you have attended.</div>
  <div class="AddEduExpLink"><a id="addEdu" href="#">Add education</a></div><div id="editEduForm" role="form" aria-label="Add education form" data-own></div></div>
  <div class="ProfileInfoBox"><h1 class="thick ProfileInfoHeaderText">Work Experience</h1><div class="EduExpAddText">You may include up to 7 of your most recent positions.</div>
  <div class="AddEduExpLink"><a id="addExp" href="#">Add experience</a></div><div id="editExpForm" role="form" aria-label="Add experience form" data-own></div></div>` };

function grids(FORMS) {
  const $ = window.jQuery, MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  // jQuery UI's calendar with months, like the site's own plugin
  const days = $.datepicker._generateHTML;
  $.datepicker._generateHTML = function (inst) {
    if (!inst.settings.monthPicker) return days.call(this, inst);
    const y = inst.drawYear, years = Array.from({ length: 60 }, (_, i) => new Date().getFullYear() + 1 - i);
    return `<div class="ui-datepicker-header"><div class="ui-datepicker-title"><select class="ui-datepicker-year" data-handler="selectYear" data-event="change">${years.map((v) => `<option value="${v}"${v === y ? ' selected' : ''}>${v}</option>`).join('')}</select></div></div><table class="ui-datepicker-calendar">${[0, 1, 2, 3].map((r) => `<tr>${[0, 1, 2].map((c) => `<td data-handler="selectDay" data-event="click" data-month="${r * 3 + c}" data-year="${y}"><div role="button" tabindex="0" class="ui-state-default" aria-label="${MONTHS[r * 3 + c]} ${y}">${MONTHS[r * 3 + c]}</div><a href="#" data-date="1" style="display:none">1</a></td>`).join('')}</tr>`).join('')}</table>`;
  };
  const all = { exp: [], edu: [] }, limit = { exp: 7, edu: 3 }, say = {};
  const val = (el) => (el?.type === 'checkbox' ? el.checked : (el?.value ?? '').trim());
  const read = (kind, el) => { const f = (s) => val(el.querySelector(s)); return kind === 'exp'
    ? { name: f('input[id^=empname]'), title: f('input[id^=jobtitle]'), start: f('.startmonthYear'), end: f('.endmonthYear'), recent: f('[type=checkbox]'), duties: f('#responsibilitiesControl'), reason: f('#ReasonForLeavingTextarea') }
    : { name: f('[id*=schoolname][role=combobox]'), year: f('.year'), recent: f('[type=checkbox]'), major: f('input[id^=edumajor]'), degree: f('[id*=degree][role=combobox]'), gpa: f('.gpa') }; };
  /** What the site would send: one record for each entry, named after its company or school. */
  const collect = () => {
    for (const k of Object.keys(window.BR.own)) delete window.BR.own[k];
    for (const kind of ['exp', 'edu']) { window.BR.own[kind] = all[kind].length; all[kind].forEach((e) => { const d = e.saved ?? read(kind, e.el); for (const [k, v] of Object.entries(d)) if (k !== 'name') window.BR.own[`${kind}: ${d.name || '(no name)'}: ${k}`] = v; }); }
  };
  /** The ids follow the place in the list, so they change when a new entry comes in on top. The boxes stay the same. */
  const number = (kind) => all[kind].forEach((e, i) => e.el.querySelectorAll('*').forEach((n) => (n.template ?? []).forEach(([a, t]) => n.setAttribute(a, t.replace('{i}', i)))));
  function edit(kind, e) {
    $(e.el).html(FORMS[kind]);
    e.el.querySelectorAll('*').forEach((n) => { n.template = [...n.attributes].filter((a) => a.value.includes('{i}')).map((a) => [a.name, a.value]); });
    number(kind);
    if (kind === 'exp') $(e.el).find('.monthyear').datepicker({ monthPicker: true, stepMonths: 12, showOn: 'button', buttonText: 'Choose [date] from calendar', dateFormat: 'M-yy', minDate: '-100 Y', maxDate: '+1 Y', onClose(v) { if (v) { $(this).trigger('change'); valid(this); } } });
    if (e.saved) { const d = e.saved; e.saved = null; for (const [s, v] of kind === 'exp' ? [['input[id^=empname]', d.name], ['input[id^=jobtitle]', d.title], ['.startmonthYear', d.start], ['.endmonthYear', d.end], ['#responsibilitiesControl', d.duties], ['#ReasonForLeavingTextarea', d.reason]] : [['[id*=schoolname][role=combobox]', d.name], ['.year', d.year], ['input[id^=edumajor]', d.major], ['[id*=degree][role=combobox]', d.degree], ['.gpa', d.gpa]]) e.el.querySelector(s).value = v; e.el.querySelector('[type=checkbox]').checked = d.recent; }
  }
  const complain = (el, t) => { const row = $(el).closest('.fieldcontain'); row.children('span.error').remove(); row.toggleClass('invalid', !!t); $(el).attr('aria-invalid', t ? 'true' : null); if (t) row.append($('<span class="error">').text(t)); return !t; };
  function valid(el) {
    const v = el.value.trim(), m = /^([A-Z][a-z]{2})-(\d{4})$/.exec(v);
    if (el.classList.contains('required') && !v) return complain(el, 'This field is required.');
    if (el.classList.contains('monthyear') && v && !(m && MONTHS.includes(m[1]))) return complain(el, 'Please enter a valid month and year in the MMM-YYYY.');
    if (el.classList.contains('year') && v && !(+v > 1926 && +v < 2037)) return complain(el, 'Please choose a year after 1926 and before 2037.');
    return complain(el, '');
  }
  /** "Done": every box of the entry has to be right, then the entry is shown as text. */
  function save(kind, e) {
    if (e.saved) return true;
    const bad = [...e.el.querySelectorAll('input:not([type=hidden]):not([type=checkbox]), textarea')].filter((el) => !valid(el));
    if (bad.length) { bad[0].focus(); say[kind] = bad[0].name; return false; }
    e.saved = read(kind, e.el); const i = all[kind].indexOf(e), id = kind === 'exp' ? 'Exp' : 'Edu';
    $(e.el).html(`<ul><li><h2 class="required lblbold"></h2></li><li>${Object.values(e.saved).slice(1).filter((v) => typeof v === 'string').map(() => '<span></span> ').join('')}</li></ul><a href="#" class="update" id="update${id}${i}"><label>Update</label></a> <a href="#" class="remove"><label>Remove</label></a>`);
    e.el.querySelector('h2').textContent = e.saved.name; const texts = Object.values(e.saved).slice(1).filter((v) => typeof v === 'string'); e.el.querySelectorAll('span').forEach((s, n) => { s.textContent = texts[n]; });
    collect(); return true;
  }
  const add = (kind) => { if (all[kind].length >= limit[kind]) return; const e = { el: Object.assign(document.createElement('div'), { className: 'widgetcontent widgetinner EduExpInformation' }) }; document.getElementById(kind === 'exp' ? 'editExpForm' : 'editEduForm').prepend(e.el); all[kind].unshift(e); edit(kind, e); collect(); };
  window.BR.wire.push(() => {
    if (!document.getElementById('addExp')) return;
    $('#addExp').on('click', (ev) => { ev.preventDefault(); setTimeout(() => add('exp'), 60); }); $('#addEdu').on('click', (ev) => { ev.preventDefault(); setTimeout(() => add('edu'), 60); });
    $('#editExpForm, #editEduForm').on('click', 'button.primaryButton, a', function (ev) {
      ev.preventDefault(); const kind = this.closest('#editExpForm') ? 'exp' : 'edu', e = all[kind].find((x) => x.el.contains(this)); if (!e) return;
      if (this.matches('.primaryButton')) save(kind, e); else if (this.matches('.update')) edit(kind, e); else if (this.matches('.remove, .cancel')) { e.el.remove(); all[kind].splice(all[kind].indexOf(e), 1); }
      collect();
    }).on('change', '[type=checkbox]', function () {
      const kind = this.closest('#editExpForm') ? 'exp' : 'edu';
      if (this.checked) all[kind].forEach((e) => { if (e.saved && !e.el.contains(this)) e.saved.recent = false; const c = e.el.querySelector('[type=checkbox]'); if (c && c !== this) c.checked = false; });
      all[kind].forEach((e) => { const end = e.el.querySelector('.endmonthYear'), now = e.el.querySelector('[type=checkbox]')?.checked; if (end) { end.classList.toggle('required', !now); $(end.parentNode).children('.requiredFieldIndicator').toggle(!now); } });
      collect();
    }).on('input change', () => collect());
    collect();
    // Going on saves what is still open; an entry that is not right keeps the person here.
    document.getElementById('shownext').addEventListener('click', (ev) => { const bad = ['exp', 'edu'].flatMap((k) => all[k].filter((e) => !save(k, e))); if (bad.length) ev.stopPropagation(); }, true);
  });
}

const T = true, F = false;
export const entries = {
  exp: 2, edu: 2,
  'exp: Northwind Analytics: title': 'Senior Data Analyst', 'exp: Northwind Analytics: start': 'Mar-2021', 'exp: Northwind Analytics: end': '', 'exp: Northwind Analytics: recent': T, 'exp: Northwind Analytics: duties': 'Built dashboards and forecasting models for the retail team.', 'exp: Northwind Analytics: reason': '',
  'exp: Contoso Retail: title': 'Data Analyst', 'exp: Contoso Retail: start': 'Jun-2018', 'exp: Contoso Retail: end': 'Feb-2021', 'exp: Contoso Retail: recent': F, 'exp: Contoso Retail: duties': 'Owned weekly sales reporting and A/B test analysis.', 'exp: Contoso Retail: reason': '',
  'edu: University of Texas at Austin: year': '2018', 'edu: University of Texas at Austin: major': 'Statistics', 'edu: University of Texas at Austin: degree': /^Master/, 'edu: University of Texas at Austin: gpa': /^3\.8/,
  'edu: Texas State University: year': '2016', 'edu: Texas State University: recent': F, 'edu: Texas State University: major': 'Mathematics', 'edu: Texas State University: degree': /^Bachelor/, 'edu: Texas State University: gpa': /^3\.6/,
};
/** Fill one entry by hand: the newest one is always number 0. */
export async function addJob(page, [company, title, start, end, duties]) {
  await page.click('#addExp'); await wait(200);
  await type(page, 'empname0', company); await type(page, 'jobtitle0', title); await type(page, 'monthstartyear-0', start);
  if (end) await type(page, 'monthendyear-0', end); else await page.click('#chkexprecent0');
  await page.click('.exp0 #responsibilitiesControl'); await page.keyboard.type(duties); await page.click('.exp0 .primaryButton'); await wait(100);
}
export async function addSchool(page, [school, year, major, degree, gpa, recent]) {
  await page.click('#addEdu'); await wait(200);
  await pick(page, 'education_0_0_schoolname_slt_0', school, school.slice(0, 10)); await type(page, 'gradyear0', year); await type(page, 'edumajor0', major);
  await pick(page, 'education_0_0_degree_slt_0', degree, degree.slice(0, 5)); await type(page, 'gpa0', gpa); if (recent) await page.click('#chkrecent0');
  await page.click('.edu0 .primaryButton'); await wait(100);
}
export const historyPage = () => apply([page], { more: `(${grids})(${JSON.stringify(FORMS)});` });

export default {
  name: 'BrassRing — education and work experience, new entries on top', url, page: historyPage,
  before: (tab) => tab.page.waitForSelector('#addExp'), expect: entries,
  async steps(tab, { problems }) {
    await tab.settle({ quiet: 3000 });
    await next(tab.page, 1).catch(async () => problems.push(`the site refused the page: ${await tab.page.$$eval('.error', (l) => l.map((x) => `${x.parentNode.querySelector('label')?.textContent}: ${x.textContent}`).join(' | '))}`));
  },
  async human(page) {
    await page.waitForSelector('#addExp');
    await addSchool(page, ['Texas State University', '2016', 'Mathematics', "Bachelor's Degree", '3.6']);
    await addSchool(page, ['University of Texas at Austin', '2018', 'Statistics', "Master's Degree", '3.8', true]);
    await addJob(page, ['Contoso Retail', 'Data Analyst', 'Jun-2018', 'Feb-2021', 'Owned weekly sales reporting and A/B test analysis.']);
    await addJob(page, ['Northwind Analytics', 'Senior Data Analyst', 'Mar-2021', '', 'Built dashboards and forecasting models for the retail team.']);
    await next(page, 1);
  },
};
