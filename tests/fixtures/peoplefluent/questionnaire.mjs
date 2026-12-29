/**
 * PeopleFluent, the employer's questions and the voluntary self-identification. Each answer of the questionnaire is checked by
 * the server as soon as its box is left (a turning arrow, then a tick or a complaint); its lists are plain ones, not drawn over
 * like everywhere else. "Currently employed" is a parent question: the row below it is only shown for "Yes". The page goes to
 * the server as a whole, and comes back with all answers in it when something is missing.
 * From memory: the wording of the questions and the names of the boxes.
 */
import { act } from '../taleo/_act.mjs';
import { box, choose, html, next, select, site, text, type, url, wait } from './_peoplefluent.mjs';

const P = 'com.peopleclick.cp.formdata.', esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ICON = '<span class="pf-input-addon-icon"><i class="fa fa-check invisible" aria-hidden="true"></i><i class="fa fa-refresh fa-spin invisible" aria-hidden="true"></i></span>';
/** One question of the questionnaire: `kind` is 'radio', 'list', 'text' or 'area'. */
let nr = 0;
const ask = (code, label, kind, { options = ['Yes', 'No'], required = 1, data = 'S' } = {}) => {
  const n = ++nr, check = `validateQuestionnaire(${n}, ${!!required}, '1000', '', '', '${data}', this, '/careerscp/api/validate')`;
  return { need: required ? [code] : [], html: (v, e) => {
    const name = `name="${P}${code}"`, id = `id="${P}${code}"`;
    const control = kind === 'radio' ? options.map((o, i) => `<div class="radio"><label for="${P}${code}_${i}"><input type="radio" ${name} id="${P}${code}_${i}" value="${esc(o)}"${v[code] === o ? ' checked' : ''}> ${o}</label></div>`).join('')
      : kind === 'list' ? `<select class="form-control" ${name} ${id} onchange="${check}"><option value="">Select</option>${options.map((o) => `<option value="${esc(o)}"${v[code] === o ? ' selected' : ''}>${o}</option>`).join('')}</select>${ICON}`
        : kind === 'area' ? `<textarea class="form-control" ${name} ${id} onblur="${check}">${esc(v[code])}</textarea>${ICON}` : `<input type="text" class="form-control" ${name} ${id} value="${esc(v[code])}" onblur="${check}">${ICON}`;
    return `<div class="pf-rwd-questionnaireQuestion"><fieldset><legend><label${kind === 'radio' ? '' : ` for="${P}${code}"`}>${n}. ${label}</label>${required ? '<span class="glyphicon glyphicon-asterisk pf-rwd-required-field-icon" aria-hidden="true"></span><span class="pf-accessibility-hidden"> This field is required. </span>' : ''}</legend><div class="pf-rwd-answer${e[code] ? ' has-error' : ''}">${control}</div>${e[code] ? `<div id="dynamicError${n}" class="pf-rwd-error">${e[code]}</div>` : ''}<div class="pf-rwd-questionnaireAjaxError pf-rwd-error"></div></fieldset></div>`;
  } };
};
const YEARS = ['Less than 1 year', '1 - 3 years', '4 - 6 years', '7 - 9 years', '10 or more years'], LEVEL = ['High school diploma or GED', "Associate's degree", "Bachelor's degree", "Master's degree", 'Doctorate'];
const employer = text('CP_CURRENT_EMPLOYER', 'Current employer');
const questions = {
  path: 'questionnaire/Prescreen.html', heading: 'Questionnaire', items: [
    html('<p>Please answer the following questions.</p>'),
    ask('Q_AUTH', 'Are you legally authorized to work in the United States?', 'radio'), ask('Q_VISA', 'Will you now or in the future require sponsorship for employment visa status?', 'radio'),
    ask('Q_AGE', 'Are you at least 18 years of age?', 'list'), ask('Q_DEGREE', 'What is the highest level of education you have completed?', 'list', { options: LEVEL }),
    ask('Q_YEARS', 'How many years of professional work experience do you have?', 'list', { options: YEARS }), ask('Q_MOVE', 'Are you willing to relocate for this position?', 'radio'),
    ask('Q_PAY', 'What is your desired annual salary (USD)?', 'text', { data: 'N' }), ask('Q_START', 'When would you be available to start? (MM/DD/YYYY)', 'text', { data: 'D' }),
    ask('Q_NOW', 'Are you currently employed?', 'radio', { required: 0 }),
    { need: [], html: (v, e) => employer.html(v, e).replace('class="form-group', `${v.Q_NOW === 'Yes' ? '' : 'style="display:none" '}class="form-group`) },
    ask('Q_RELATIVE', 'Do you have any relatives who work here?', 'radio', { required: 0 }), ask('Q_WHY', 'Please describe your interest in this position.', 'area'),
    html(`<script>addEventListener('load', function () {
      validateQuestionnaire = function (n, required, max, high, low, data, el, url) { var s = jQuery(el), icons = s.next('.pf-input-addon-icon'), q = s.closest('.pf-rwd-questionnaireQuestion'); icons.children('.fa-check').addClass('invisible'); icons.children('.fa-refresh').toggleClass('invisible');
        jQuery.ajax({ method: 'POST', url: url, data: JSON.stringify({ isRequired: required, maxLengthString: max, maxValueString: high, minValueString: low, guiDataType: data, proposedValue: el.value, questionCounter: n }), contentType: 'application/json; charset=utf-8', dataType: 'json', cache: false }).done(function (r) { var said = r[Object.keys(r)[0]]; icons.children('.fa-refresh').toggleClass('invisible'); q.find('div[id^="dynamicError"]').remove(); q.find('.pf-rwd-questionnaireAjaxError').text(said); s.parent().toggleClass('has-error', said !== ''); if (said === '' && el.value !== '') icons.children('.fa-check').removeClass('invisible'); }).fail(function () { icons.children('.fa-refresh').addClass('invisible'); }); };
      jQuery('input[name="${P}Q_NOW"]').on('change', function () { var row = jQuery('#pf-rwd-formdata-CP_CURRENT_EMPLOYER-row'); if (this.value === 'Yes') row.show(); else { row.hide(); row.find('input').val(''); } });
    });</script>`),
  ],
  check: (v) => ({ ...(v.Q_PAY && !/^\d+([.,]\d+)*$/.test(v.Q_PAY) ? { Q_PAY: 'Please enter a number.' } : {}), ...(v.Q_START && !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v.Q_START) ? { Q_START: 'Please enter a date as MM/DD/YYYY.' } : {}) }),
};
const eeo = {
  path: 'jobApp/eeo.html', heading: 'Voluntary Self-Identification', items: [
    html('<p>Completion of this form is voluntary and will not affect your application.</p>'),
    select('CP_GENDER', 'Gender', [['F', 'Female'], ['M', 'Male'], ['N', 'I do not wish to answer']]), select('CP_ETHNICITY', 'Are you Hispanic or Latino?', [['Y', 'Yes, Hispanic or Latino'], ['N', 'No, not Hispanic or Latino'], ['X', 'I do not wish to answer']]),
    select('CP_RACE', 'Race', [['1', 'American Indian or Alaska Native'], ['2', 'Asian'], ['3', 'Black or African American'], ['4', 'Native Hawaiian or Other Pacific Islander'], ['5', 'Two or More Races'], ['6', 'White'], ['7', 'I do not wish to answer']]),
    select('CP_VETERAN', 'Protected Veteran Status', [['A', 'I identify as one or more of the classifications of protected veterans'], ['B', 'I am not a protected veteran'], ['C', 'I do not wish to answer']]),
    select('CP_DISABILITY', 'Disability Status', [['Y', 'Yes, I have a disability, or have had one in the past'], ['N', 'No, I do not have a disability and have not had one in the past'], ['X', 'I do not want to answer']]),
  ],
};
const answers = { Q_AUTH: 'Yes', Q_VISA: 'No', Q_AGE: 'Yes', Q_DEGREE: "Master's degree", Q_YEARS: '7 - 9 years', Q_MOVE: 'No', Q_PAY: /^110,?000$/, Q_START: '03/15/2027', Q_NOW: 'Yes', CP_CURRENT_EMPLOYER: 'Northwind Analytics' };
const who = { CP_GENDER: 'F', CP_ETHNICITY: 'N', CP_RACE: '2', CP_VETERAN: 'B', CP_DISABILITY: 'N' }, WHY = 'I like well kept data.';

const tick = async (page, code, words) => (await page.evaluateHandle((n, w) => [...document.getElementsByName(n)].find((r) => r.value === w).closest('label'), P + code, words)).click();
async function byHand(page) {
  await page.waitForSelector(box('Q_WHY'));
  for (const [k, w] of [['Q_AUTH', 'Yes'], ['Q_VISA', 'No'], ['Q_MOVE', 'No'], ['Q_NOW', 'Yes']]) await tick(page, k, w);
  await choose(page, 'Q_AGE', 'Yes'); await choose(page, 'Q_DEGREE', 'Master'); await choose(page, 'Q_YEARS', '7'); await type(page, 'Q_PAY', '110000'); await type(page, 'Q_START', '03/15/2027'); await type(page, 'CP_CURRENT_EMPLOYER', 'Northwind Analytics');
}
/** The server's word on one answer: nothing, or what is wrong with it. */
const routes = { '/careerscp/api/validate': (req) => { const q = JSON.parse(req.postData()), v = q.proposedValue, said = q.isRequired && !v ? 'This field is required.' : q.guiDataType === 'N' && v && !/^\d+([.,]\d+)*$/.test(v) ? 'Please enter a number.' : q.guiDataType === 'D' && v && !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v) ? 'Please enter a date as MM/DD/YYYY.' : ''; return { type: 'application/json', delay: 200, body: JSON.stringify({ [q.questionCounter]: said }) }; } };
const pages = () => site([questions, eeo]), ready = (tab) => tab.page.waitForSelector(box('Q_WHY')), go = async (page) => { const said = await next(page); if (said !== true) throw new Error(said); };

/** The applicant would move after all, wants more, and starts later. The answer the page still needs is forgotten: it comes back. */
async function change(page) { await tick(page, 'Q_MOVE', 'Yes'); await type(page, 'Q_PAY', '125000'); await choose(page, 'Q_YEARS', '10'); await wait(1200); }
const changed = { ...answers, Q_MOVE: 'Yes', Q_PAY: '125000', Q_YEARS: '10 or more years' };

export default [{
  name: 'PeopleFluent — questionnaire, then self-identification', url, page: pages, routes, before: ready, settings: { preSubmitCheck: false }, expect: { ...answers, ...who, Q_WHY: WHY }, blank: ['Q_RELATIVE'],
  async steps(tab, { check, problems }) {
    await tab.settle({ quiet: 1500 }); await check({ expect: answers, blank: ['Q_RELATIVE', 'Q_WHY'] }, 'questions'); await type(tab.page, 'Q_WHY', WHY);
    let said; await act(tab, async () => { said = await next(tab.page); }); if (said !== true) problems.push(`the site sent the page back: ${said}`);
  },
  async human(page) { await byHand(page); await type(page, 'Q_WHY', WHY); await go(page); for (const [k, w] of [['CP_GENDER', 'Female'], ['CP_ETHNICITY', 'No'], ['CP_RACE', 'Asian'], ['CP_VETERAN', 'I am not'], ['CP_DISABILITY', 'No']]) await choose(page, k, w); },
}, {
  name: 'PeopleFluent — a questionnaire the site sends back after the applicant changed answers', url, page: pages, routes, before: ready, settings: { preSubmitCheck: false }, expect: changed, blank: ['Q_WHY'],
  async steps(tab, { check, problems }) {
    await tab.settle({ quiet: 1500 }); await change(tab.page); await check({ expect: changed }, 'just changed');
    let said; await act(tab, async () => { said = await next(tab.page); }); if (said === true) problems.push('the page should have come back');
    await check({ expect: changed }, 'the page is back'); await tab.fill(); await tab.settle({ quiet: 1500 });
  },
  async human(page) { await byHand(page); await change(page); const said = await next(page); if (!/Q_WHY/.test(said)) throw new Error(`expected a refusal, got ${said}`); },
}];
