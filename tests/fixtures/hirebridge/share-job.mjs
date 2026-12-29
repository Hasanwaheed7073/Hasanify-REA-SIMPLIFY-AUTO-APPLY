import { htmlPage } from '../../harness/pages.mjs';
import { readAs } from './_webforms.mjs';

/**
 * Hirebridge, the public page of a job (recruit.hirebridge.com/v3/careercenter/v2/details.aspx?cid=…&jid=…), after one
 * live page: "Share" opens the dialog "Email This Job", with a box for the applicant's own address and one for the
 * address of the person it goes to. Real: ids, names, classes, labels, placeholders of the dialog. Invented:
 * company and job. The employer's name is in the JobPosting data of the page. Left out: the reCAPTCHA of the dialog, Bootstrap (a plain script opens the dialog).
 */
const box = (id, label, placeholder, type = 'email', named = true) => `<label for="${id}" class="field-label">${label}</label><br> <input ${named ? `name="ctl00$pageContent$MailThisJob$${id}" ` : ''}type="${type}" id="${id}" class="form-control MailFormControl" placeholder="${placeholder}">`;
const page = htmlPage(`<form name="aspnetForm" method="post" action="./details.aspx?cid=8142&amp;jid=361207" id="aspnetForm"><input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="">
<div class="container"><h1><span id="ctl00_pageContent_lblTitle">Data Reporting Specialist</span></h1><h2>Agency-Wide</h2>
<a href="#" id="share" class="btn btn-default">Share</a> <a href="../../application/JobApplyLogin.aspx?cid=8142&amp;jid=361207" class="btn btn-primary">Apply</a>
<h3>About Fernhollow Services</h3><p>Keeps the numbers of forty programs in order.</p></div>
<div id="dlgMailJob" class="modal" data-backdrop="static" role="dialog"><div class="modal-dialog"><div class="modal-content"><div class="modal-header"><button type="button" class="close" data-dismiss="modal">×</button> <span>Email This Job</span></div>
<div class="modal-body"><div class="row"><div class="col-md-10"><div class="row"><div class="col-xs-6" id="divMailFromFirstName">${box('MailFromFirstName', 'Your First Name', 'Your First Name')}</div><div class="col-xs-6" id="divMailFromLastName">${box('MailFromLastName', 'Your Last Name', 'Your Last Name')}</div></div>
<div id="divMailFromEmail">${box('MailFromEmail', 'Your E-Mail Address', 'Your E-Mail')}</div>
${box('MailToEmail', 'E-Mail Address to Share With', 'E-Mail Address To Share With', 'email', false)} ${box('MailSubject', 'Subject', 'E-Mail Subject', 'text', false)}
<label for="Mail_Message" class="field-label">Message</label><br> <textarea rows="5" id="Mail_Message" class="form-control MailFormControl" placeholder="Include a Message"></textarea></div></div></div>
<div class="modal-footer"><button type="button" id="btnMailLink" class="btn btn-primary">Send E-Mail</button> <button type="button" class="btn btn-default" data-dismiss="modal">Close</button></div></div></div></div></form>
<script>
const dialog = document.querySelector('#dlgMailJob');
document.querySelector('#share').addEventListener('click', (e) => { e.preventDefault(); dialog.style.display = 'block'; });
dialog.querySelectorAll('[data-dismiss]').forEach((b) => b.addEventListener('click', () => { dialog.style.display = 'none'; }));
document.querySelector('#btnMailLink').addEventListener('click', () => { window.__submitted = (window.__submitted || 0) + 1; });
window.__answers = () => Object.fromEntries([...dialog.querySelectorAll('.MailFormControl')].map((x) => [x.id, x.value]));
</script>`, { title: 'Data Reporting Specialist #361207 Headquarters', head: `<script type="application/ld+json">${JSON.stringify({ '@context': 'http://schema.org', '@type': 'JobPosting', title: 'Data Reporting Specialist', hiringOrganization: { '@type': 'Organization', name: 'Fernhollow Services' } })}</script><style>body{font:14px Arial}.modal{display:none;position:fixed;inset:0;background:#0006}.modal-dialog{width:600px;margin:40px auto;background:#fff;padding:16px}.form-control{width:95%}</style>` });

export default {
  name: 'Hirebridge — "Email This Job" to somebody else',
  url: 'https://recruit.hirebridge.com/v3/careercenter/v2/details.aspx?cid=8142&jid=361207', page,
  before: (tab) => tab.page.click('#share'),
  expect: { MailFromFirstName: /^(Jordan)?$/, MailFromLastName: /^(Testwell)?$/, MailFromEmail: /^(jordan\.testwell@example\.com)?$/ },
  blank: ['MailToEmail', 'MailSubject', 'Mail_Message'],
  async human(p) { await p.click('#share'); await p.type('#MailFromFirstName', 'Jordan'); await p.type('#MailFromLastName', 'Testwell'); await p.type('#MailFromEmail', 'jordan.testwell@example.com'); },
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Data Reporting Specialist', company: 'Fernhollow Services', ats: 'Hirebridge' }),
};
