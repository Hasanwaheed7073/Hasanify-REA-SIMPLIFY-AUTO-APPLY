/**
 * PCRecruiter job board: host.pcrecruiter.net/pcrbin/jobboard.aspx?<long token>, or ?uid=<database>.<agency>; older boards www2.
 * ASP.NET with jQuery and Bootstrap. The list, the job, the form and its next step all have the same address.
 *
 * From one live form (two visits): the address, "Registration Form" as title, both headings, the nine fields with their names,
 * ids, words and hints (every <label> is wrapped around its box), the capital letters of the lists, the hidden inputs, the button.
 * From the board's public scripts: what the page does.
 *   resume   the box is see-through, right over the button. The file goes up at once; the answer puts an id into the hidden
 *            input, shows the name, and empties the box
 *   phone    Cleave.js writes it anew with every key: 512 555 0143
 *   send     every [data-required] is looked at (a <ul> wants one tick), then the form is posted and the next page loads
 *   EEOC_Veteran, EEOC_VeteranType and EEOC_Disability get a "Details" link behind the box
 * Not seen: a second step. Its three EEOC boxes are known from the script, everything else on it is made up in the style of the
 * first one (agencies add their own fields, named "custom:…"). Invented: agency, job, tokens.
 */
import { libPage } from '../../harness/pages.mjs';

export const AT = 'https://host.pcrecruiter.net/pcrbin/jobboard.aspx?JOBSHAREINVENTED0TOKEN0FOR0TESTS0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const PATH = AT.split('?')[0];
const cell = (width, label, inner) => `<div class="col-sm-${width}"><label>${label}*<div class="form-group">${inner}</div></label></div>`;
const row = (...cells) => `<div class="row"> ${cells.join('\n ')} </div>`;
const box = (name, hint, more = '') => `<input autocomplete="on" class="form-control" type="text" id="${name}" name="${name}" value="" placeholder="${hint}*" title="${hint}" data-required="y" ${more}>`;
const list = (name, hint, options) => `<select name="${name}" id="${name}" class=" form-control ${name.replace(/\W/g, '_').toLowerCase()}" data-required="y" title="${hint}"><option default="default" class="form-control first-select-element" value="" selected="">${hint}*</option>${options.map((o) => `<option class="form-control" value="${o[0]}">${o[1]}</option>`).join('')}</select>`;
const same = (...words) => words.map((w) => [w, w]);
const STATES = Object.entries({ AL: 'ALABAMA', AK: 'ALASKA', AZ: 'ARIZONA', AR: 'ARKANSAS', CA: 'CALIFORNIA', CO: 'COLORADO', CT: 'CONNECTICUT', DE: 'DELAWARE', DC: 'DISTRICT OF COLUMBIA', FL: 'FLORIDA', GA: 'GEORGIA', HI: 'HAWAII', ID: 'IDAHO', IL: 'ILLINOIS', IN: 'INDIANA', KS: 'KANSAS', KY: 'KENTUCKY', LA: 'LOUISIANA', ME: 'MAINE', MN: 'MINNESOTA', MS: 'MISSISSIPPI', NM: 'NEW MEXICO', NY: 'NEW YORK', OK: 'OKLAHOMA', TN: 'TENNESSEE', TX: 'TEXAS', UT: 'UTAH', VA: 'VIRGINIA', WA: 'WASHINGTON', WV: 'WEST VIRGINIA', PR: 'US-PUERTO RICO' });

const FIRST = `<div class="container-fluid" data-templateid="3001">${row(
  cell(6, 'Upload Resume', `<div class="reguploadcontainer" id="attcontainer_attachment1" data-required="y"><div><div style="position: relative;" id="attachment1" type="button" class="btn btn-default uploadbutton searchButton"><span id="attachment1Text" aria-hidden="true">Upload Resume*</span><input aria-label="Upload Resume*" onchange="openAttachmentDialog(event, 'attachment1')" accept=".doc, .docx, .rtf, .txt, .pdf, .htm, .html, .odt" type="file" style="position: absolute; cursor: pointer; width: 100%; z-Index: 1; height: 100%; top: 0; left: 0; opacity: 0;"></div></div><div class="attachmentjabber"><input aria-hidden="true" type="hidden" name="Upload_Resume" id="Upload_Resume" value=""><span class="attachmentjabberlabel" style="display: none;"><span class="fileuploadspan"></span><a aria-label="Clear Uploaded File" href="/#" style="text-decoration: none; padding: 5px;" onclick="deleteJabber($(this)); return false;"><span class="fa-close-text" aria-hidden="true">x</span></a></span></div></div>`),
  cell(6, 'Email', box('Email_Address', 'Email Address', 'oninput="validateMail()" onblur="validateMail()" onkeyup="validateMail()"')))}
${row(cell(6, 'First Name', box('First_Name', 'First Name')), cell(6, 'Last Name', box('Last_Name', 'Last Name')))}
${row(cell(6, 'Primary Phone', box('Cell_Phone', '1 XXX XXX XXXX')), cell(6, 'Can Kestrel reach out via SMS regarding your application?', list('custom:Permission to Text', "'Yes' to opt in, or 'No' to decline.", same('YES', 'NO'))))}
${row(cell(4, 'Your Current City', box('City', 'City')), cell(4, 'Your Current State', list('State', 'State', STATES)), cell(4, 'Your Current Job Title', box('Title', 'Title')))}</div>`;

const SECOND = `<div class="container-fluid" data-templateid="3002">${row(cell(6, 'Work Authorization', list('custom:Work Authorization', 'Work Authorization', same('US CITIZEN', 'GREEN CARD', 'H1B', 'OPT / CPT', 'TN VISA', 'OTHER'))), cell(6, 'Desired Hourly Rate', box('custom:Hourly Rate', '$ / hr')))}
${row(`<div class="col-sm-6"><label>Which arrangements would you accept?*</label><ul class="list-unstyled" data-required="y">${['W2', '1099', 'CORP TO CORP'].map((o) => `<li><label><input type="checkbox" name="custom:Arrangement" value="${o}"> ${o}</label></li>`).join('')}</ul></div>`, cell(6, 'How did you hear about us?', list('custom:Source', 'Source', same('INDEED', 'LINKEDIN', 'REFERRAL', 'OTHER'))))}
${row(cell(4, 'Gender', list('EEOC_Gender', 'Gender', same('FEMALE', 'MALE', 'I DO NOT WISH TO SELF-IDENTIFY'))), cell(4, 'Race/Ethnicity', list('EEOC_Race', 'Race/Ethnicity', same('AMERICAN INDIAN OR ALASKA NATIVE', 'ASIAN', 'BLACK OR AFRICAN AMERICAN', 'HISPANIC OR LATINO', 'WHITE', 'TWO OR MORE RACES', 'I DO NOT WISH TO SELF-IDENTIFY'))), cell(4, 'Veteran Status', list('EEOC_Veteran', 'Veteran Status', same('I AM A PROTECTED VETERAN', 'I AM NOT A PROTECTED VETERAN', 'I DO NOT WISH TO SELF-IDENTIFY'))))}
${row(cell(6, 'Veteran Type', list('EEOC_VeteranType', 'Veteran Type', same('DISABLED VETERAN', 'RECENTLY SEPARATED VETERAN', 'ACTIVE DUTY WARTIME VETERAN', 'NOT APPLICABLE'))), cell(6, 'Disability Status', list('EEOC_Disability', 'Disability Status', same('YES, I HAVE A DISABILITY', 'NO, I DO NOT HAVE A DISABILITY', 'I DO NOT WISH TO ANSWER'))))}</div><div id="eeoc-data" class="modal" style="display:none"></div>`;

const JS = `
let uploads = 0;
function openAttachmentDialog(e, id) {
  const file = e.target.files[0]; if (!file) return;
  const data = new FormData(); data.append('file0', file); data.append('type', 'FILE'); data.append('action', 'tempattachment'); uploads++;
  $.ajax({ url: '/pcrbin/jobboard.aspx', type: 'POST', data, cache: false, dataType: 'json', processData: false, contentType: false }).done((answer) => {
    const at = $('#attcontainer_' + id);
    at.find('.fileuploadspan').html(file.name); at.find('.attachmentjabberlabel').show();
    at.find('input[type="hidden"]').val(answer.tempfilename).attr('data-filename', file.name);
    at.find('input[type="file"]').val(undefined);
  });
}
function deleteJabber(item) { const at = item.closest('.attachmentjabber'); at.find('input[type="hidden"]').val('').removeAttr('data-filename'); at.find('.attachmentjabberlabel').hide(); }
function validateMail() { const again = document.getElementById('Confirm_Email_Address'); if (!again) $('#email_message').hide(); }
function validateForm() {
  let bad = null;
  $('*[data-required]').each(function () {
    const el = $(this), wrong = this.tagName === 'DIV' ? !el.find('input[data-filename]').length : this.tagName === 'UL' ? !el.find('input:checked').length : el.val() === '';
    el.toggleClass('reqField', wrong); if (wrong) bad ??= el;
  });
  $('.validatemessage').toggle(!!bad);
  if (bad) return false;
  if (!$('#__more').length) { window.__submitted = (window.__submitted ?? 0) + 1; return false; }
  return true;
}
$(function () {
  $('#Email_Address').attr('type', 'email'); $('#Cell_Phone').attr('type', 'tel');
  // cleave.js 1.0.2, phoneRegionCode "US"
  $('#Cell_Phone').on('input', function () { const d = this.value.replace(/[^\\d+]/g, ''), us = /^\\d/.test(d) && d.length > 3; const v = us ? [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ') : d; if (v !== this.value) this.value = v; });
  for (const id of ['EEOC_Veteran', 'EEOC_VeteranType', 'EEOC_Disability']) $('#' + id).closest('div').append("<a href='#eeoc-data' class='veteranDetails'>Details</a>");
});
window.__answers = () => {
  const out = { uploads: uploads || '' }, form = document.getElementById('regForm');
  for (const [k, v] of new FormData(form)) if (!/^(?:action|registration|method|joid|pcr-id|__more)$/.test(k)) out[k] = k in out && k === 'custom:Arrangement' ? [].concat(out[k], v) : v;
  if ('Upload_Resume' in out) out.Upload_Resume = out.Upload_Resume ? form.querySelector('#Upload_Resume').dataset.filename : '';
  return out;
};`;
const CSS = `<style>body{margin:0}.container-fluid{max-width:800px;margin:0 auto}.row{display:flex;gap:16px;margin:10px 0}.col-sm-6{width:50%}.col-sm-4{width:33%}label{display:block}.form-control{display:block;height:34px;width:96%;box-sizing:border-box}li label{display:inline-block}.btn{border:1px solid #888;padding:8px 14px;text-align:center}.reqField{border:1px solid red}.fa-close-text{display:inline-block;width:14px}
.fa-close-text::before{content:"";font-family:arial}h1{font-size:22px;text-align:center}.searchContainer h1{display:none}</style>`;

/** steps: how many pages. The next one replaces this one under the same address once the form is sent. */
export const pcrecruiter = ({ job = 'Senior Data Analyst', agency = 'Kestrel Staffing', site = 'https://www.kestrelstaffing.example', steps = 1 } = {}) => () => {
  const draw = (n) => libPage({
    title: 'Registration Form', scripts: ['jquery/dist/jquery.min.js'], js: JS, head: `<meta name="viewport" content="width=device-width">${CSS}`,
    body: `<header style="padding: 10px; text-align:center"><a href="${site}/jobs/search/"><img alt="${agency}" src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" width="120" height="40" border="0"></a></header>
<div role="main" class="topbottomcontainer"><div class="topPage"><div role="search" class="searchContainer"><div class="noBg"><div class="searchHeader"><div class="text-center col2 searchtitle"><h1 class="litejobtitle" id="resultcount">Please Complete This Form</h1></div></div></div><div class="noBg container-fluid"><input aria-hidden="true" type="hidden" name="radiusError" id="radiusError" value="Please enter a City, State or Zip code when using Radius."></div></div></div>
<div class="bottomPage"><div role="form" class="reg"><h1 class="litejobtitle registerjobtitle">${job}</h1><form name="regForm" id="regForm" method="POST" action="/pcrbin/jobboard.aspx" onsubmit="return validateForm(this);"><div class="validatemessage" style="display:none;">PLEASE COMPLETE ALL REQUIRED FIELDS</div><div>${n === 1 ? FIRST : SECOND}</div>
<input aria-hidden="true" type="hidden" name="action" id="action" value="registration"><input aria-hidden="true" type="hidden" name="registration" id="registration" value="y"><input aria-hidden="true" type="hidden" name="method" id="method" value="none_oauth"><input aria-hidden="true" type="hidden" name="joid" id="joid" value="100000000000001"><input aria-hidden="true" type="hidden" name="pcr-id" id="pcr-id" value="SW52ZW50ZWQ=">${n < steps ? '<input type="hidden" id="__more" name="__more" value="y">' : ''}
<div class="pager text-center"><button type="submit" class="btn btn-default btn-jobboard btn-submit">SUBMIT</button></div></form></div></div></div>`,
  });
  const first = draw(1), html = (n) => ({ body: draw(n).html, type: 'text/html; charset=utf-8' });
  return { html: first.html, routes: { ...first.routes, [PATH]: (req) => (req.method() === 'GET' ? html(1) : req.isNavigationRequest() ? html(2) : { body: JSON.stringify({ filename: 'x', tempfilename: '6D1F0E5C-TEST.pdf' }), type: 'application/json', delay: 400 }) } };
};
