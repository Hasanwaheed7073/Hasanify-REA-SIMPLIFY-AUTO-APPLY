import { htmlPage } from '../../harness/pages.mjs';
import { STATES } from '../hirebridge/_webforms.mjs';

/**
 * PeopleAdmin / PowerSchool (<university>.peopleadmin.com, or a domain of the school's own): the application, one tab
 * after the other. "Next" posts the form (#edit_submission) and the server sends the whole next page.
 *
 * Real, from public pages, their script and one university's guide for applicants: the head and frame of the site; how
 * a box is written (a red star, <label>, a line break, the box: the public log-in and registration form, which the
 * guide calls the same form); #edit_submission, #form_view, .form_container, h2.tab; jQuery UI calendars on every box
 * called …_date; required questions as a numbered list; the order personal information → supplemental questions →
 * documents → "Certify and Submit" (tick a box, enter your initials). From memory: the entries of the work history and
 * the references, field names. Invented: university, job, the questions (worded like published ones).
 */
export const SCHOOL = 'Fernwood State University', JOB = 'Institutional Research Analyst';
const star = '<span class="reqd">*</span> ';
const row = (must, id, label, control) => `<div class="row"><div class="col-lg-12"${must ? ' aria-required="true"' : ''}>${must ? star : ''}<label for="${id}">${label}</label><br>${control}<br></div></div>`;
export const box = (id, label, { must = false, cls = '' } = {}) => row(must, id, label, `<input type="text" name="submission[${id}]" id="${id}" class="${must ? 'requiredJS ' : ''}${cls}"${must ? ' required="required"' : ''} value="">`);
export const area = (id, label, { must = false } = {}) => row(must, id, label, `<textarea name="submission[${id}]" id="${id}" rows="6" cols="60"${must ? ' required="required"' : ''}></textarea>`);
export const pick = (id, label, options, { must = false } = {}) => row(must, id, label, `<select name="submission[${id}]" id="${id}"${must ? ' required="required"' : ''}><option value=""></option>${options.map((o) => `<option value="${o}">${o}</option>`).join('')}</select>`);
export const YES_NO = ['Yes', 'No'], US = STATES.map((s) => s.name);
/** Supplemental questions: a numbered list, the question before its answer. */
export const asked = (list) => `<p><span class="reqd">Required fields are indicated with an asterisk (*).</span></p><ol>${list.map(([id, words, kind, must = true]) => `<li>${must ? star : ''}<label for="${id}">${words}</label><br>${Array.isArray(kind) ? `<select name="submission[${id}]" id="${id}"><option value="">Please select</option>${kind.map((o) => `<option value="${o}">${o}</option>`).join('')}</select>` : kind === 'area' ? `<textarea name="submission[${id}]" id="${id}" rows="6" cols="60"></textarea>` : `<input type="text" name="submission[${id}]" id="${id}" value="">`}</li>`).join('')}</ol>`;

const NAMES = ['Personal Information', 'Employment History', 'References', 'Supplemental Questions', 'Certify and Submit'];
const CSS = 'body{font:14px Arial}.reqd{color:#c00}.form_container{border:1px solid #ccc;padding:12px;margin-bottom:12px}h2.tab{font-size:18px}.builder_entry{border-top:1px dotted #999;margin-top:14px}.hidden{display:none}.nav li{display:inline;margin-right:12px}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.ui-datepicker{display:none;position:absolute;background:#fff;border:1px solid #999}';

/** One page as the server sends it. */
const sheet = (at, inner, sent, { host }) => htmlPage(`<div id="wrapperDiv" class="container"><div id="skipToMainContent"><a href="#content_inner" class="sr-only sr-only-focusable">Skip to Main Content</a></div><div id="mainBodyDiv"><div id="header"><div class="wrapper"><div class="header-inner container"><a class="text-hide" href="/" title="Home"><img alt="alternate_text_here" src="data:," class="img-responsive"></a></div></div></div>
<div id="contentWrapper"><div id="nav" class="navBG"><div class="navbar navbar-default" role="navigation"><ul id="navLinks" class="nav navbar-nav"><li class="list-group-item"><a href="/">Home</a></li><li class="list-group-item"><a href="/postings/search">Search Jobs</a></li><li class="list-group-item"><a href="/logout">Log Out</a></li></ul></div></div>
<div id="content" class="mainContent"><div id="content_inner"><h2>${JOB}</h2><div class="btn-group"><button type="button" class="btn dropdown-toggle">${NAMES[at]}</button><ul class="dropdown-menu hidden">${NAMES.map((n, i) => `<li><a href="#" tab="${i}">${n}</a></li>`).join('')}</ul></div>
<form class="form" id="edit_submission" action="/submissions/48213" accept-charset="UTF-8" method="post" novalidate="novalidate"><input name="utf8" type="hidden" value="&#x2713;"><input type="hidden" name="_method" value="patch"><input type="hidden" name="tab" value="${at}">
<div id="form_view"><h2 class="tab">${NAMES[at]}</h2><div class="form_container">${inner}</div></div><input type="submit" name="commit" value="${at === NAMES.length - 1 ? 'Submit this Application' : 'Next'}" class="btn btn-props local-color"></form></div></div></div>
<div id="footer" class="mainContent"><p>Copyright © ${SCHOOL}</p></div></div></div>
<form id="check_session_timeout" action="/session/check_timeout_callback" accept-charset="UTF-8" method="post"><input name="utf8" type="hidden" value="&#x2713;"></form><div id="timeout-message" class="hidden">To ensure the security of your data, you will be logged out due to inactivity.</div>
<script>
const SENT = ${JSON.stringify(sent)};
for (const [k, v] of Object.entries(SENT)) { const el = document.getElementById(k); if (el) el.value = v; }
window.__answers = () => { const out = { ...SENT }; for (const el of document.querySelectorAll('#edit_submission [name^="submission["]')) if (el.type !== 'checkbox' && el.type !== 'radio' || el.checked) out[el.id] = el.value; return out; };
</script>`, {
  title: `${SCHOOL} ${host ? 'Employment Site' : 'Portal'} | ${JOB}`,
  head: `<link rel="stylesheet" media="all" href="https://pa-hrsuite-production.s3.amazonaws.com/3121-responsive.css"><style>${CSS}</style>`,
}).replace(/addEventListener\('submit'.*?\}\);/, "addEventListener('submit', (e) => { if (e.target.elements.tab?.value === '4' || e.target.id !== 'edit_submission') { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; } });"); // "Next" really posts; the last button must never be pressed

/** `tabs`: what stands on each of the five pages. The server keeps what was posted. */
export const application = (tabs, { host = '' } = {}) => () => {
  const sent = {}, send = (at) => sheet(at, tabs[at], sent, { host });
  return {
    html: send(0),
    routes: {
      'https://pa-hrsuite-production.s3.amazonaws.com/3121-responsive.css': { body: '', type: 'text/css' },
      '/submissions/48213': (req) => {
        const posted = new URLSearchParams(req.postData() ?? '');
        for (const [k, v] of posted) { const id = /^submission\[(\w+)\]$/.exec(k)?.[1]; if (id) sent[id] = v; }
        return send(Math.min(Number(posted.get('tab')) + 1, NAMES.length - 1));
      },
    },
  };
};
export const url = (host = 'fernwood.peopleadmin.com') => `https://${host}/submissions/48213/edit`;
export const next = (page) => Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('[name=commit]')]);
