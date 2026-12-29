import { htmlPage } from '../../harness/pages.mjs';

/**
 * BirdDogHR (now Arcoro): the application, https://jobs.ourcareerpages.com/jobapplication/<job>?appsource=<board>.
 * Markup from a live job; how entries are added, saved, edited and removed, and how a read resume is shown, follow the site's public script.
 *  • Nothing in the contact, work and education part has a name or an id; labels are plain <div>s, buttons are <a> without href.
 *  • Work and education start empty. "Add …" draws a small form and hides itself; "Save …" checks the required boxes, replaces the form by plain
 *    text and shows "Add …" again. An end date is required and free text, also for the job the applicant still has.
 *  • Questions: a <span>, then bare radio buttons followed by the words Yes and No; every question uses the same ids again.
 *  • The document has no title; the header says "Job Application for:", the employer in an <h3> and the job in an <h2> below it.
 * Shortened: the state list, the surveys' explanations and the statement at the end. Invented: company, job, the employer's own questions.
 */
const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', CA: 'California', CO: 'Colorado', FL: 'Florida', NV: 'Nevada', NY: 'New York', OK: 'Oklahoma', TX: 'Texas', UT: 'Utah', WA: 'Washington', ON: 'Ontario', QC: 'Quebec', JAL: 'Jalisco' };
const T = (key, label, more = {}) => ({ key, label, type: 'text', ...more });
const need = { required: true };
/** The sections of step 2, as the site's own description of the form lists them. */
export const SECTIONS = [
  { id: 'contactInfo', heading: 'Contact Information', fields: [T('email', 'Email', { ...need, auto: 'email' }), T('first', 'First Name', { ...need, auto: 'given-name' }), T('last', 'Last Name', { ...need, auto: 'family-name' }), T('street', 'Street Address', { auto: 'street-address' }), T('city', 'City', { ...need, auto: 'address-level2' }),
    { key: 'state', label: 'State/Province', type: 'state', ...need }, T('zip', 'Postal Code', { ...need, auto: 'postal-code' }), T('phone', 'Main Phone', { ...need, auto: 'tel' }), T('altPhone', 'Alternate Phone'),
    { key: 'workedHere', label: 'Have you worked for this company before? ', type: 'list', options: ['YES ', 'NO '], ...need }, T('workedWhen', 'If yes, give dates (year to year) and Location '),
    { key: 'texts', label: 'Would you like to Opt-In to receive SMS messaging to and from hiring recruiters and managers about this job:', type: 'choice', options: [['Main', 'Main Phone'], ['Alternate', 'Alternate Phone'], ['OptOut', 'Opt-Out']] }] },
  { id: 'workExp', heading: 'Work Experience', many: 10, required: true, note: 'Please include your last three employers. List your most recent employment first.', fields: [T('title', 'Job Title', need), T('company', 'Company Name', need), T('start', 'Start Date', need), T('end', 'End Date', need), T('boss', 'Immediate Supervisor'), T('bossPhone', "Supervisor's Phone"), { key: 'reason', label: 'Reason for Leaving', type: 'area' }, { key: 'text', label: 'Job Description', type: 'area', ...need }] },
  { id: 'education', heading: 'Education', many: 5, required: true, note: 'Please indicate your highest grade completed along with the name of the institution attended.', fields: [T('school', 'Institution Name', need), T('major', 'Major'), T('grade', 'Grade'), T('start', 'Start Date'), T('end', 'End Date', need), { key: 'notes', label: 'Notes', type: 'area' }] },
  { id: 'additionalItems', heading: 'Additional Resume Items', many: 5, fields: [T('title', 'Title'), T('date', 'Date Info'), { key: 'notes', label: 'Notes', type: 'area' }] },
  { id: 'socialMedia', heading: 'Social Media', fields: [T('linkedin', 'LinkedIn URL'), T('facebook', 'Facebook URL'), T('twitter', 'Twitter'), T('skype', 'Skype')] },
];
export const QUESTIONS = [
  { id: 7207981, key: 'authorized', yesNo: true, text: 'Are you legally authorized to work in the United States?' },
  { id: 7207982, key: 'machines', yesNo: true, text: 'Do you have 2+ years of work experience operating construction equipment such as bulldozers or graders?' },
  { id: 7207983, key: 'referred', text: 'Were you referred by a current Halden Grid employee? If yes, who? If no, type N/A' },
  { id: 7207984, key: 'sponsorship', yesNo: true, text: 'Will you now or in the future require sponsorship to work in the United States?' },
];
const STEPS = [['inputchoice', 'Select Input Method'], ['page1', 'Contact Info'], ['page2', 'Questions'], ['eeocSurvey', 'Voluntary Surveys'], ['agreements', 'Agreements'], ['previewApplication', 'Preview']];
const actions = (next, last) => `<div class="form-actions" style="margin-top: 20px; text-align: right"><b style="float: left"><span style="color:#2ca242;">Next: </span> ${next}</b><a class="btn-prev button">Go back</a> <a class="${last ? 'bd-submit-app' : 'btn-next'} button button-primary">${last ? 'Submit Application' : 'Continue'}</a> <a class="btn-savewip button">Save my work...</a></div>`;
const radio = (name, value, words) => `<span style="display:flex"><span style="margin-right: 4px;"><input type="radio" name="${name}" class="appInfo eeo" value="${value}"></span><span>${words}</span></span>`;
const bare = (name, value, words) => `<input type="radio" name="${name}" class="appInfo eeo" value="${value}"> ${words} <br>`;
const none = '<em>I don’t wish to answer</em>';

/** parsed: what the site reads from an uploaded resume, { contactInfo: {…}, workExp: [{…}], education: [{…}] }. */
export const application = ({ company = 'Halden Grid', job = 'Data Analyst', parsed = {} } = {}) => htmlPage(`
<form method="post" action="./4100200?appsource=HALDENBOARD" id="form1"><input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="x">
<section id="header"><div class="container"><img src="data:," alt="${company} logo"></div></section>
<section id="pageheader"><div class="container"><div class="row">Job Application for: <h3>${company}</h3><h2>${job} </h2> Reno, NV&nbsp;&nbsp;&nbsp;89501<br></div></div></section>
<section id="main-content"><div class="container"><div class="row"><div id="configurableApplicationDefinition"><div id="ca_tabs" class="ui-tabs ui-corner-all ui-widget ui-widget-content">
<div class="four columns sidebar" style="float: right;"><div class="jobsteps"><h4>Job Application Steps</h4><ul role="tablist" class="ui-tabs-nav">${STEPS.map(([id, text], i) => `<li role="tab" class="ui-tabs-tab" aria-controls="${id}" aria-labelledby="ui-id-${i + 1}"><a href="#${id}" class="ui-tabs-anchor" id="ui-id-${i + 1}"><div id="number">${i + 1}</div> ${text}</a></li>`).join('')}</ul></div></div>
<div class="eight columns">
<div id="inputchoice" class="ui-tabs-panel" role="tabpanel"><div id="inputChoiceAppSection" class="control-group"><h4 id="lblInputMethodHeading">Resume Data</h4><label class="control-label">Enter Resume Information:</label><div class="controls">
  <label class="radio"><input type="radio" name="entryType" id="entryTypeUpload" checked value="uploadContainerWrapper">Upload resume (Note: scanned documents cannot be uploaded)</label>
  <label class="radio"><input type="radio" name="entryType" id="entryTypeCopyPaste" value="copyPaste">Copy/paste resume information</label>
  <label class="radio"><input type="radio" name="entryType" id="entryTypeManualEntry" value="manualEntry">Manual entry (<strong>Note:</strong> this will take you to the "Contact Info" tab)</label></div></div>
  <div id="copyPaste" class="bd-entry-type" style="display: none;"><label class="control-label">Paste resume information in the text box below.</label><textarea name="copyPasteData" id="copyPasteData" class="span8" rows="8"></textarea><a class="bd-resume-parse button button-primary">Continue</a></div>
  <div id="uploadContainerWrapper" class="bd-entry-type"><legend>Using Resume Upload</legend><i><p>Once processing is complete you will be taken to the "Contact Info" tab for verification of the data.</p></i>
    <div class="k-upload k-upload-async k-upload-empty" role="application"><div class="k-dropzone k-upload-dropzone"><div class="k-upload-button-wrap"><div class="k-button k-upload-button" tabindex="0" role="button"><span class="k-button-text">Click here to select a resume</span></div><input name="files" id="resumeUpload" type="file" data-role="upload" aria-label="Click here to select a resume" tabindex="-1" aria-hidden="true" class="k-hidden"></div></div></div></div></div>
<div id="page1" class="ui-tabs-panel" role="tabpanel"></div>
<div id="page2" class="restricted ui-tabs-panel" role="tabpanel">${QUESTIONS.map((q) => `<div class="customQuestions"><span id="${q.yesNo ? 'statusQuestStr' : 'customQuestStr'}" jcf_id="${q.id}">${q.text}</span><br>
  ${q.yesNo ? `<input type="radio" id="rbStatusYes" name="rbStatusYesNo${q.id}" value="Yes"> Yes <input type="radio" id="rbStatusNo" name="rbStatusYesNo${q.id}" value="No"> No<br>` : '<textarea id="customAnswer" name="customAnswer" class="" rows="5" cols="60"></textarea><br>'}<br></div>`).join('')}${actions('Voluntary Survey (4/6)')}</div>
<div id="eeocSurvey" class="restricted ui-tabs-panel" role="tabpanel"><div id="eeocSurveyAppSection" class="appSection"><h4>Voluntary EEO Questionnaire:</h4><div id="aaText">The information you supply will be used for statistical purposes only.</div><br>
  <div class="data-entry"><label>Please select from the following options:</label><label><br>Race/Ethnicity:</label>
  ${[['White', 'White (Not Hispanic or Latino): '], ['Black', 'Black or African American (Not Hispanic or Latino): '], ['Hispanic', 'Hispanic or Latino: '], ['Asian', 'Asian (Not Hispanic or Latino): '], ['TwoOrMore', 'Two or more races (Not Hispanic or Latino): ']].map(([v, t]) => radio('eeo_ethnicity', v, `<b>${t}</b>A person having origins in one of these groups.`)).join('')}<input type="radio" name="eeo_ethnicity" class="appInfo eeo" value=""> ${none}<br>
  <label>Sex</label>${bare('eeo_gender', 'Male', 'Male')}${bare('eeo_gender', 'Female', 'Female')}${bare('eeo_gender', '', none)}</div></div>
  <div id="veteranSurveyAppSection"><h4>Voluntary Veteran Self-Identification Form:<br></h4><div id="vetText">If you belong to any of the categories of protected veterans, please indicate it below.</div><div class="data-entry"><label>Please select one of the following:</label>
  ${bare('eeo_vet_status', 'Protected Veteran', 'I belong to one or more of the classifications of protected veteran listed above')}${bare('eeo_vet_status', 'Non-Protected Veteran', 'I am not a protected veteran (I served in the military but do not fall into any veteran categories listed above)')}${bare('eeo_vet_status', 'Non-Veteran', 'I am not a veteran (I did not serve in the military)')}${bare('eeo_vet_status', '', none)}</div></div>${actions('Agreements (5/6)')}</div>
<div id="agreements" class="restricted ui-tabs-panel" role="tabpanel"><div index="0" class="appSection editableAppSection agreementsAppSection"><h4>Terms and Conditions</h4><p class="format_text_as_html">I certify that all answers are true and complete.</p><input type="checkbox" class="cbAgreement" value="yes"> I understand and accept the terms described above <br><br>Signature: <input class="signAgreement" type="text"></div>${actions('Preview (6/6)')}</div>
<div id="previewApplication" class="majorAppSection restricted ui-tabs-panel" role="tabpanel"><div id="previewApplicationContent"></div>${actions('', true)}</div>
</div></div></div></div></div></section></form>
<script>
(() => {
  const SECTIONS = ${JSON.stringify(SECTIONS)}, STATES = ${JSON.stringify(STATES)}, PARSED = ${JSON.stringify(parsed)}, STEPS = ${JSON.stringify(STEPS.map(([id]) => id))};
  const $ = (at, root = document) => root.querySelector(at), all = (at, root = document) => [...root.querySelectorAll(at)];
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const star = '<span class="requiredField"> * </span> ';
  const editor = (f, i, value = '') => { // renderAddEditFieldConfigDisplay
    const group = make('<div class="displayFieldGroup ' + (f.type === 'area' ? '' : f.type === 'choice' ? 'twelve columns' : 'six columns') + '" index="' + i + '"><div class="topFieldLabel">' + f.label + (f.required ? star : '') + '</div></div>');
    const box = f.type === 'state' ? make('<select class="inputField u-full-width"><option value=""> -- select a location --</option>' + Object.entries(STATES).map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('') + '</select>')
      : f.type === 'list' ? make('<select class="inputField u-full-width"><option value=""> -- select a value --</option>' + f.options.map((o) => '<option value="' + o + '">' + o + '</option>').join('') + '</select>')
      : f.type === 'area' ? make('<textarea rows="1" cols="1" class="defaultTextAreaDisplay inputField" placeholder="' + f.label + '"></textarea>')
      : f.type === 'choice' ? make('<div style="padding-bottom: 10px; padding-left: 30px">' + f.options.map(([v, t]) => '<label class="radio"><input type="radio" class="inputField" name="applicant_sms_phone_choice_group" id="applicant_sms_phone_choice_' + v + '" value="' + v + '"><span class="languageText">' + t + '</span></label>').join('') + '</div>')
      : make('<input type="text" placeholder="' + f.label + '" class="inputField u-full-width" autocomplete="' + (f.auto ?? 'none') + '">');
    if (f.type !== 'choice') box.value = value;
    group.append(box); group.field = f; return group;
  };
  const shown = (section, item, values) => { // renderSingleItemEnclosureDisplay
    item.values = values; const view = $('.displayTemplate', item); view.innerHTML = '<div class="action-icons"><i style="cursor: pointer; margin-right: 10px;" class="fa fa-pencil-square-o bd-gray item-edit"></i> <i style="cursor: pointer;" class="fa fa-trash bd-gray item-remove"></i></div>';
    section.fields.forEach((f, i) => { const g = make('<div class="displayFieldGroup" index="' + i + '"><b><div></div>' + f.label + '</b><br><div class="format_text_as_html displayFieldValue"></div></div>'); $('.displayFieldValue', g).textContent = values[f.key] ?? ''; view.append(g); });
    view.append(make('<hr class="itemSeparation">')); view.style.display = ''; $('.addEditTemplate', item).replaceChildren(); $('.addEditTemplate', item).style.display = 'none';
  };
  const enclosure = () => make('<div class="singleItemEnclosure"><div class="displayTemplate Dozer" style="display:none"></div><div class="addEditTemplate Dozer"></div></div>');
  const edit = (section, item, values = {}) => {
    const form = $('.addEditTemplate', item); section.fields.forEach((f, i) => form.append(editor(f, i, values[f.key])));
    form.append(make('<div class="Dozer" style="text-align: right"><a class="button btnItemCancel">Cancel</a><a class="button button-primary btnItemOK">Save ' + section.heading + '</a></div>')); form.style.display = ''; $('.displayTemplate', item).style.display = 'none';
  };
  const page1 = $('#page1'), sectionOf = (el) => { const box = el.closest('.displayAppSection'); return { box, section: SECTIONS[+box.getAttribute('index')] }; };
  SECTIONS.forEach((s, n) => {
    const box = make('<div id="' + s.id + '" class="displayAppSection" index="' + n + '"><h4 style="font-weight: 300;"><label class="control-label"></label>' + s.heading + (s.required ? ' <span class="requiredSection"> * </span> ' : '') + '</h4>' + (s.note ? '<div class="format_text_as_html">' + s.note + '</div><br>' : '') + '<div class="itemListEnclosure"></div></div>');
    if (s.many) box.append(make('<div class="Dozer"><a class="button add-entry button-primary-alt"><i class="fa fa-plus" style="margin-right: 10px;"></i> Add ' + s.heading + '</a></div>')); else s.fields.forEach((f, i) => box.append(editor(f, i)));
    page1.append(box);
  });
  page1.insertAdjacentHTML('beforeend', ${JSON.stringify(actions('Employer Questions (3/6)'))});
  const show = (id) => STEPS.forEach((s, i) => { const on = s === id; document.getElementById(s).style.display = on ? '' : 'none'; const tab = all('[role=tab]')[i]; tab.setAttribute('aria-selected', on); tab.classList.toggle('ui-tabs-active', on); if (on) document.getElementById(s).classList.remove('restricted'); });
  show('inputchoice');
  const complain = (text) => { window.__said = (window.__said ?? []).concat(text); }; // the site shows a small window; it needs no answer
  const valueOf = (g) => (g.field.type === 'choice' ? $('input:checked', g)?.value ?? '' : $('.inputField', g).value);
  const save = (button) => { // .btnItemOK
    const { box, section } = sectionOf(button), item = button.closest('.singleItemEnclosure'), groups = all('.addEditTemplate .displayFieldGroup', item);
    const missing = groups.find((g) => g.field.required && !valueOf(g).trim());
    if (missing) { complain(missing.field.label + ' is required'); $('.inputField', missing).focus(); return false; }
    shown(section, item, Object.fromEntries(groups.map((g) => [g.field.key, valueOf(g)])));
    if ($('.itemListEnclosure', box).childElementCount < section.many) $('.add-entry', box).style.display = '';
    return true;
  };
  document.addEventListener('click', (e) => {
    const at = (cls) => e.target.closest(cls), id = STEPS.find((s) => document.getElementById(s).style.display !== 'none');
    if (at('.ui-tabs-anchor')) { e.preventDefault(); const to = at('.ui-tabs-anchor').getAttribute('href').slice(1); if (document.getElementById(to).classList.contains('restricted')) complain('The current/prior pages have not been completed yet.'); else show(to); }
    if (at('.add-entry')) { const { box, section } = sectionOf(at('.add-entry')), item = enclosure(); at('.add-entry').style.display = 'none'; edit(section, item); $('.itemListEnclosure', box).append(item); }
    if (at('.btnItemOK')) save(at('.btnItemOK'));
    if (at('.btnItemCancel')) { const { box } = sectionOf(at('.btnItemCancel')), item = at('.singleItemEnclosure'); if (!item.values) item.remove(); else { $('.displayTemplate', item).style.display = ''; $('.addEditTemplate', item).replaceChildren(); } $('.add-entry', box).style.display = ''; }
    if (at('.item-edit')) { const { box, section } = sectionOf(at('.item-edit')), item = at('.singleItemEnclosure'); edit(section, item, item.values); $('.add-entry', box).style.display = 'none'; }
    if (at('.item-remove')) { const { box } = sectionOf(at('.item-remove')); at('.singleItemEnclosure').remove(); $('.add-entry', box).style.display = ''; } // after "Are you sure you want to remove this section?"
    if (at('.btn-next')) {
      if (id === 'page1') {
        for (const open of all('.addEditTemplate').filter((f) => f.children.length)) if (!save($('.btnItemOK', open))) return;
        const missing = all('.displayAppSection > .displayFieldGroup').find((g) => g.field.required && !valueOf(g).trim()); if (missing) return complain(missing.field.label + ' is required');
        const empty = SECTIONS.find((s) => s.required && !$('#' + s.id + ' .singleItemEnclosure')); if (empty) return complain(empty.heading + ' is required');
      }
      show(STEPS[STEPS.indexOf(id) + 1]); scrollTo(0, 0);
    }
    if (at('.btn-prev')) show(STEPS[Math.max(0, STEPS.indexOf(id) - 1)]);
    if (at('.bd-submit-app')) window.__submitted = (window.__submitted || 0) + 1;
  });
  document.addEventListener('change', async (e) => {
    if (e.target.name === 'entryType') { all('.bd-entry-type').forEach((b) => { b.style.display = b.id === e.target.value ? '' : 'none'; }); if (e.target.value === 'manualEntry') show('page1'); }
    if (e.target.id === 'resumeUpload' && e.target.files.length) { // sent at once and read; the entries found are drawn as if they had been saved
      const body = new FormData(); body.append('files', e.target.files[0]); window.__resume = e.target.files[0].name;
      await fetch('/jobapplication/ParseResume', { method: 'POST', body });
      for (const g of all('#contactInfo > .displayFieldGroup')) if (PARSED.contactInfo?.[g.field.key]) $('.inputField', g).value = PARSED.contactInfo[g.field.key];
      for (const s of SECTIONS.filter((x) => x.many)) for (const values of PARSED[s.id] ?? []) { const item = enclosure(); $('#' + s.id + ' .itemListEnclosure').append(item); shown(s, item, values); }
      show('page1'); complain('Please review the resume information that was extracted for accuracy');
    }
  });
  /** One line for each saved entry, and "open: …" for one that isn't saved. */
  const line = (item, keys) => { const groups = all('.addEditTemplate .displayFieldGroup', item), v = groups.length ? Object.fromEntries(groups.map((g) => [g.field.key, valueOf(g)])) : item.values; return (groups.length ? 'open: ' : '') + keys.map((k) => v[k] ?? '').join(' / '); };
  window.__answers = () => {
    const out = {}, items = (id) => all('#' + id + ' .singleItemEnclosure');
    for (const g of all('#contactInfo > .displayFieldGroup, #socialMedia > .displayFieldGroup')) out[g.field.key] = valueOf(g).trim();
    ['job1', 'job2', 'job3'].forEach((k, i) => { out[k] = items('workExp')[i] ? line(items('workExp')[i], ['title', 'company', 'start', 'end']) : ''; });
    ['school1', 'school2', 'school3'].forEach((k, i) => { out[k] = items('education')[i] ? line(items('education')[i], ['school', 'major', 'start', 'end']) : ''; });
    out.jobText = items('workExp').map((i) => line(i, ['text'])).join(' // '); out.jobOther = items('workExp').map((i) => line(i, ['boss', 'bossPhone', 'reason']).replace(/open: | \\/ /g, '')).join('');
    out.grades = items('education').map((i) => line(i, ['grade'])).join(' // '); out.more = items('additionalItems').length ? 'added' : '';
    for (const q of ${JSON.stringify(QUESTIONS)}) out[q.key] = q.yesNo ? $('input[name=rbStatusYesNo' + q.id + ']:checked')?.value ?? '' : $('[jcf_id="' + q.id + '"]').closest('.customQuestions').querySelector('textarea').value;
    for (const [k, n] of [['race', 'eeo_ethnicity'], ['sex', 'eeo_gender'], ['veteran', 'eeo_vet_status']]) out[k] = $('input[name=' + n + ']:checked') ? $('input[name=' + n + ']:checked').value || 'declined' : '';
    out.agrees = $('.cbAgreement').checked ? 'yes' : ''; out.signature = $('.signAgreement').value; out.pasted = $('#copyPasteData').value; out.resume = window.__resume ?? '';
    out.step = STEPS.find((s) => document.getElementById(s).style.display !== 'none');
    return out;
  };
})();
</script>`, { head: '<style>.k-hidden { display: none } .displayFieldGroup { margin: 6px 0 } .inputField { min-width: 220px } .button { display: inline-block; border: 1px solid #999; padding: 3px 10px; cursor: pointer } .fa { display: inline-block; width: 14px; height: 14px; background: #999 } [role=tab] { list-style: none }</style>' })
  .replace(/<title>[^<]*<\/title>/, '<title></title>');
