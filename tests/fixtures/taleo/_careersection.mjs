/**
 * Taleo Enterprise "careersection" application steps (<zone>.taleo.net/careersection/…/flow.jsf).
 * These pages are behind a sign-in, so the markup is not from our own visit: it
 * follows public descriptions of the real pages (ids, classes, label forms and
 * behaviour noted by open-source tools that fill them). Every step is its own
 * server-rendered page; the generated ids are far longer than their labels.
 */
import { htmlPage } from '../../harness/pages.mjs';

export const GP = 'et-ef-content-ftf-gp-j_id_id16pc9-';
export const FLOW = '/careersection/careersection/candidateacquisition/flow.jsf';
const star = '<img class="mandatory-img" alt="Mandatory field">';
const attr = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');

export const block = (id, label, control, required) => `<span class="entity-block"> <label for="${id}" class="entity-label"${required ? ` title="The field ${label} is mandatory."` : ''}>${required ? star : ''}${label}</label> <span class="entity-value">${control}</span> </span>`;
export const text = (id, label, { required, value, max = 110 } = {}) => block(id, label, `<input type="text" class="input-text" maxlength="${max}" value="${attr(value)}" id="${id}" name="${id}">`, required);
export const area = (id, label, { required, value } = {}) => block(id, label, `<textarea id="${id}" name="${id}" class="input-textarea" rows="5" cols="60">${attr(value)}</textarea>`, required);
/** options: ['11=Job Board', …] */
export const list = (id, options, { value, first = '<option value=""></option>', extra = '' } = {}) => `<select id="${id}" name="${id}" class="input-select" size="1"${extra}>${first}${options.map((o) => { const [v, t] = o.split('='); return `<option value="${v}"${v === value ? ' selected' : ''}>${t}</option>`; }).join('')}</select>`;
export const select = (id, label, options, o = {}) => block(id, label, list(id, options, o), o.required);
export const check = (id, label, on) => `<span class="entity-block"><span class="entity-value"><input type="checkbox" class="input-checkbox" id="${id}" name="${id}"${on ? ' checked' : ''}><label for="${id}">${label}</label></span></span>`;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Month and year lists under ONE label that belongs to the month. */
export const date = (id, label, { required, month, year } = {}) => block(`${id}.month`, label, `<span class="input-date-time">${list(`${id}.month`, MONTHS.map((m, i) => `${i}=${m}`), { value: month })} ${list(`${id}.year`, Array.from({ length: 60 }, (_, i) => `${2027 - i}=${2027 - i}`), { value: year })}</span>`, required);

/** A question with radio buttons, or boxes to tick: the question is the legend, the generated ids say nothing. */
export const choices = (name, legend, options, { box, required, cls = 'fs-508 questionAnswerPanel', entity = 'com.taleo.functionalcomponent.prescreening.entity.question.PossibleAnswer' } = {}) =>
  `<fieldset class="${cls}"><legend>${required ? star : ''}${legend}</legend>${options.map((o) => { const [v, t] = o.split('='); const id = `${name}_${entity}__${v}`; return `<span><label for="${id}"><input type="${box ? 'checkbox' : 'radio'}" class="input-${box ? 'checkbox' : 'radio'}" id="${id}" name="${name}" value="${v}">${t}</label></span>`; }).join('')}</fieldset>`;

const STEPS = ['Personal Information', 'Work Experience', 'Job Specific Questions', 'Diversity - Part 1', 'eSignature', 'Review and Submit'];
const cmd = (id) => `if (!event) {event = window.event;}cmdSubmit('et-ef','${id}',null, null, true);return false;`;
export const addLink = (id, label, title) => `<span class="action-bar"><a href="#" id="${id}" title="${title}" role="button" onclick="${cmd(id)}">${label}</a></span>`;
const buttons = (end) => `<span class="button-group">${['saveContinueCmd=Save and Continue', 'saveAsDraftCmd=Save as Draft', 'quitCmd=Quit'].map((b) => { const [id, t] = b.split('='); return `<input type="button" id="et-ef-content-ftf-${id}${end}" name="et-ef-content-ftf-${id}${end}" class="nav-btn" value="${t}" title="${t}" onclick="return false">`; }).join(' ')}</span>`;

export const page = ({ step, job, body, answers = '{}', script = '' }) => htmlPage(`<form id="et-ef" name="et-ef" method="post" action="${FLOW}" enctype="application/x-www-form-urlencoded"><span class="careersection"><span class="masterbody">
<input id="et-ef:flowHeader:Logged" type="hidden" name="et-ef:flowHeader:Logged" value="true"><a id="et-ef-flowHeader-gotoContent" href="#mainContent" class="hidden-audible">Go to the main content section.</a>
<span class="headersection"><span class="username">Welcome. You are signed in.</span> <a href="/careersection/ext/jobsearch.ftl">Job Search</a> <a href="/careersection/ext/mysubmissions.ftl">My Jobpage</a></span>
<span id="et-ef-content-ftf-mastercontentpanel" class="mainsection"><span class="page-header"><h1 class="no-change-header"><span class="titlepage">${step}</span></h1></span><span class="applyingfor">Applying for: ${job} (Job Number: 2600123)</span>
<table class="datatrain-table" role="presentation"><tbody><tr><td><fieldset><legend class="hidden-audible">Application steps</legend><ul class="datatrain-t">${STEPS.map((s) => `<li><div class="${s === step ? 'datatrain-focus' : 'datatrain-no-focus'}"><div class="datatrain-wagon"><span>${s}</span></div></div></li>`).join('')}</ul></fieldset></td></tr></tbody></table>
<span class="page-info-panel subtitle"><span class="paging-info-data">Step ${STEPS.indexOf(step) + 1} out of 6</span></span>${buttons('')}
${body}
${buttons('Bottom')}</span></span></span>
<input type="hidden" name="javax.faces.ViewState" id="javax.faces.ViewState" value="sample" autocomplete="off"><input type="hidden" id="jsfCmdId" name="jsfCmdId"><input type="hidden" id="jsfCmdParams" name="jsfCmdParams"><input type="hidden" id="lang" name="lang" value="en"></form>
<style>.hidden-audible { position: absolute; left: -9999px } .entity-block, .questionAnswerPanel { display: block; margin: 8px 0 } .entity-label { display: inline-block; width: 220px } .datatrain-t li { display: inline-block; margin-right: 12px }</style>
<script>
function cmdSubmit(form, id) { document.getElementById('jsfCmdId').value = id; document.forms[form].submit(); }
const el = (id) => document.getElementById(id);
const val = (id) => { const e = el(id); return !e ? '' : e.tagName === 'SELECT' ? (e.selectedIndex > 0 ? e.options[e.selectedIndex].text : '') : e.type === 'checkbox' ? (e.checked ? 'yes' : '') : e.value; };
const picked = (name) => [...document.getElementsByName(name)].filter((x) => x.checked).map((x) => x.closest('label').textContent.trim());
${script}
window.__answers = () => (${answers});
</script>`, { title: `${step} - ${job}` });

/** A person: { id: text }. Lists are chosen by their text, boxes are typed into and left with Tab. */
export async function enter(p, values) {
  for (const [id, value] of Object.entries(values)) {
    const css = `[id="${id}"]`;
    const e = await p.waitForSelector(css, { visible: true });
    if (await e.evaluate((n) => n.tagName === 'SELECT')) {
      await p.waitForFunction((s, t) => { const n = document.querySelector(s); return !n.disabled && [...n.options].some((o) => o.text.trim() === t); }, {}, css, value);
      await p.select(css, await e.evaluate((n, t) => [...n.options].find((o) => o.text.trim() === t).value, value));
    } else { await e.click(); await e.type(value); }
    await p.keyboard.press('Tab');
  }
}
/** A person clicking the answer `text` of the question whose legend contains `question`. */
export async function tick(p, question, text) {
  const label = await p.evaluateHandle((q, t) => [...[...document.querySelectorAll('fieldset')].find((f) => f.querySelector(':scope > legend')?.textContent.includes(q)).querySelectorAll('label')].find((l) => l.textContent.trim() === t), question, text);
  await label.click();
}
