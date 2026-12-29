/**
 * Formidable Forms (Pro) on an employer's own domain, with the real Dropzone. Markup read on the vendor's page for its
 * job application template.
 *
 *  • A name in two boxes: the first box carries the question "Name" and says "First" only in the small text below it; the
 *    second one's own label "Last" is invisible (visibility: hidden) and its aria-labelledby points to nothing.
 *  • The address: one question, six boxes; the label of the second line is once more "Address".
 *  • The upload: Dropzone (5.9.3) takes the plain file box out of the page and hangs its own, without any label, at the end of
 *    <body>. The form is sent without files: what counts is the number of the upload in a hidden field.
 *  • The trap stands at the end: "If you are human, leave this field blank."
 *  • From memory of the plug-in: the repeating section (each row has its own "Add" and "Remove", the server sends the new
 *    row), the signature pad ("Draw It / Type It"), the thank-you text.
 */
import { libPage, styles } from '../../harness/pages.mjs';
import { byHand, cv, DROPZONE_5, mustKnow, retype, sends, wordpress } from '../wordpress/_site.mjs';

const star = (req) => `<span class="frm_required">${req ? '*' : ''}</span>`, id = (n) => `field_k${n}x`, name = (n, part) => `item_meta[${n}]${part ? `[${part}]` : ''}`;
const field = (n, inner, cls = '') => `<div id="frm_field_${n}_container" class="frm_form_field form-field frm_top_container ${cls}">${inner}</div>`;
const label = (n, q, req) => `<label for="${id(n)}" id="${id(n)}_label" class="frm_primary_label">${q} ${star(req)}</label>`;
const text = (n, q, { type = 'text', req, below, cls = '' } = {}) => field(n, `${label(n, q, req)}<input type="${type}" id="${id(n)}" name="${name(n)}" value=""${req ? ' aria-required="true"' : ''} aria-invalid="false"${below ? ` aria-describedby="frm_desc_${id(n)}"` : ''}>${below ? `<div class="frm_description" id="frm_desc_${id(n)}">${below}</div>` : ''}`, `${req ? 'frm_required_field ' : ''}${cls}`);
const radio = (n, q, options, req) => field(n, `<div id="${id(n)}_label" class="frm_primary_label">${q} ${star(req)}</div><div class="frm_opt_container" aria-labelledby="${id(n)}_label" role="radiogroup"${req ? ' aria-required="true"' : ''}>${options.map((o, k) => `<div class="frm_radio" id="frm_radio_${n}-${k}"><label for="${id(n)}-${k}"><input type="radio" name="${name(n)}" id="${id(n)}-${k}" value="${o}"> ${o}</label></div>`).join('')}</div>`, 'vertical_radio');
const part = (n, key, words, { below, control, auto } = {}) => `<div id="frm_field_${n}-${key}_container" class="frm_form_field form-field"><label for="${id(n)}_${key}" class="frm_screen_reader frm_hidden">${words}</label>${control ?? `<input type="text" id="${id(n)}_${key}" value="" name="${name(n, key)}" aria-required="${key !== 'line2'}" aria-invalid="false" autocomplete="${auto}">`}${below ? `<div class="frm_description">${below}</div>` : ''}</div>`;
const address = (n) => field(n, `<div class="frm_primary_label" id="${id(n)}_label">Address ${star(true)}</div><fieldset aria-labelledby="${id(n)}_label"><legend class="frm_screen_reader frm_hidden">Address</legend><div class="frm_combo_inputs_container">${part(n, 'line1', 'Address', { auto: 'address-line1' })}${part(n, 'line2', 'Address', { auto: 'address-line2' })}${part(n, 'city', 'City', { below: 'City', auto: 'address-level2' })}${part(n, 'state', 'State/Province', { below: 'State/Province', auto: 'address-level1' })}${part(n, 'zip', 'Zip/Postal', { below: 'Zip/Postal', auto: 'postal-code' })}${part(n, 'country', 'Country', { below: 'Country', control: `<select name="${name(n, 'country')}" id="${id(n)}_country" aria-required="true" autocomplete="country-name"><option value=""></option>${['Canada', 'Mexico', 'Pakistan', 'United Kingdom', 'United States', 'Zambia'].map((c) => `<option value="${c}">${c}</option>`).join('')}</select>` })}</div></fieldset>`, 'frm_required_field frm_full');
const upload = (n, q) => field(n, `${label(n, q)}<input type="hidden" name="${name(n)}" value=""><div class="frm_dropzone frm_single_upload frm_clearfix" id="file${n}_dropzone" role="group"><div class="fallback"><input type="file" name="file${n}" id="${id(n)}"></div><div class="dz-message needsclick"><span class="frm_upload_text"><button type="button" aria-label="${q}. Drop a file here or click to upload. Maximum file size: 1.54MB">Drop a file here or click to upload</button></span><div class="frm_small_text"><p>Maximum file size: 1.54MB</p></div></div></div>`);
const signature = (n) => field(n, `${label(n, 'Signature')}<div class="sigPad" id="sigPad${n}"><ul class="sigNav"><li class="drawIt"><a href="#draw-it" class="current">Draw It</a></li><li class="typeIt"><a href="#type-it">Type It</a></li><li class="clearButton"><a href="#clear">Clear</a></li></ul><div class="sig sigWrapper"><div class="typed"><input type="text" name="${name(n, 'typed')}" class="name" id="${id(n)}" autocomplete="off"></div><canvas class="pad" width="300" height="60"></canvas><input type="hidden" name="${name(n, 'output')}" class="output"></div></div>`);
const form = (title, fields) => `<div class="frm_forms with_frm_style frm_style_formidable-style" id="frm_form_14_container"><form enctype="multipart/form-data" method="post" class="frm-show-form frm_js_validate frm_ajax_submit frm_pro_form" id="form_${title.toLowerCase().replace(/ /g, '-')}" aria-label="${title}"><div class="frm_form_fields"><fieldset role="none"><legend class="frm_screen_reader">${title}</legend><div class="frm_fields_container"><input type="hidden" name="frm_action" value="create"><input type="hidden" name="form_id" value="14"><input type="hidden" name="frm_hide_fields_14" value=""><input type="hidden" name="form_key" value="${title.toLowerCase().replace(/ /g, '-')}"><input type="hidden" name="item_meta[0]" value="">
${fields}
<div id="frm_field_199_container" class="frm_form_field form-field"><div class="frm_submit"><button class="frm_button_submit frm_final_submit" type="submit" formnovalidate="formnovalidate">Submit</button></div></div><div id="frm_field_200_container"><label for="field_trap">If you are human, leave this field blank.</label><input id="field_trap" type="text" class="frm_form_field form-field frm_verify" name="item_meta[200]" value=""></div></div></fieldset></div></form></div>`;

const row = (k) => { const t = (n, q, kind = 'input') => `<div id="frm_field_${n}-60-${k}_container" class="frm_form_field form-field frm_top_container"><label for="${id(n)}-${k}" id="${id(n)}-${k}_label" class="frm_primary_label">${q} ${star()}</label>${kind === 'input' ? `<input type="text" id="${id(n)}-${k}" name="item_meta[60][${k}][${n}]" value="">` : `<textarea id="${id(n)}-${k}" name="item_meta[60][${k}][${n}]" rows="3"></textarea>`}</div>`;
  return `<div id="frm_section_60-${k}" class="frm_repeat_sec frm_repeat_60${k ? '' : ' frm_first_repeat'}"><input type="hidden" name="item_meta[60][row_ids][]" value="${k}">${t(61, 'Company')}${t(62, 'Job Title')}${t(63, 'Start Date')}${t(64, 'End Date')}${t(65, 'Responsibilities', 'area')}<div class="frm_form_field frm_repeat_buttons"><a href="#" class="frm_add_form_row frm_button" data-parent="60" aria-label="Add"><svg viewBox="0 0 20 20" width="12" height="12"><path d="M9 1h2v18H9z"/></svg> Add</a> <a href="#" class="frm_remove_form_row frm_button" data-key="${k}" data-parent="60" aria-label="Remove"><svg viewBox="0 0 20 20" width="12" height="12"><path d="M1 9h18v2H1z"/></svg> Remove</a></div></div>`; };
const repeater = `<div id="frm_field_60_container" class="frm_form_field frm_section_heading form-field"><h3 class="frm_pos_top frm_section_spacing">Work Experience</h3><div role="group">${row(0)}</div></div>`;
const SITE = `<script>jQuery(($) => {
  $('.frm_dropzone').each(function () { const $box = $(this), $hidden = $box.closest('.frm_form_field').find('input[type=hidden]'); new Dropzone(this, { url: '/wp-admin/admin-ajax.php', maxFiles: 1, paramName: this.id.replace('_dropzone', ''), addRemoveLinks: true, params: { action: 'frm_submit_dropzone' } }).on('success', (f, answer) => $hidden.val(JSON.parse(answer)[0])).on('removedfile', () => $hidden.val('')); });
  $(document).on('click', '.frm_add_form_row', (e) => { e.preventDefault(); $.post('/wp-admin/admin-ajax.php?row=' + $('.frm_repeat_60').length, (html) => $('.frm_repeat_60').last().after(html)); });
  $(document).on('click', '.frm_remove_form_row', (e) => { e.preventDefault(); $(e.currentTarget).closest('.frm_repeat_sec').remove(); });
});</script>`;
const STYLE = '<style>.frm_screen_reader,.frm_hidden{position:absolute!important;clip:rect(1px,1px,1px,1px);width:1px;height:1px;overflow:hidden}.frm_hidden_container>.frm_primary_label{visibility:hidden}.frm_primary_label{display:block;font-weight:700}.frm_form_fields fieldset{border:0;margin:0;padding:0}#frm_field_200_container{position:absolute!important;left:-9999px}.sigWrapper .typed{height:55px}.sigWrapper canvas{border:1px solid #ccc}.sigWrapper .typed input{width:290px}ul.sigNav li{display:inline}</style>';
const SCRIPTS = ['jquery/dist/jquery.min.js', 'dropzone/dist/dropzone-min.js'];
const page = (title, fields, map, formTitle = 'Job Application') => () => ({
  html: wordpress({ site: 'Maple Creek Animal Clinic', title, body: form(formTitle, fields), head: styles('dropzone/dist/dropzone.css') + STYLE, foot: DROPZONE_5 + SCRIPTS.map((s) => `<script src="/lib/${s}"></script>`).join('') + SITE + sends(map, '.frm-show-form') }),
  routes: { ...libPage({ scripts: SCRIPTS, body: '' }).routes, '/wp-admin/admin-ajax.php': (_, url) => (url.searchParams.has('row') ? { body: row(Number(url.searchParams.get('row'))), type: 'text/html', delay: 250 } : { body: '["4711"]', type: 'text/html', delay: 300 }) },
});
const one = { first: name(20), last: name(21), email: name(22), home: name(23), mobile: name(24), street: name(25, 'line1'), apt: name(25, 'line2'), city: name(25, 'city'), state: name(25, 'state'), zip: name(25, 'zip'), country: name(25, 'country'), hours: name(26), eligible: name(27), resume: name(28), signature: name(29, 'typed'), drawn: name(29, 'output'), trap: name(200) };
const jobs = Object.fromEntries([0, 1, 2].flatMap((k) => [['company', 61], ['title', 62], ['from', 63], ['to', 64], ['duties', 65]].map(([w, n]) => [`${w}${k + 1}`, `item_meta[60][${k}][${n}]`])));

const present = { full: 'Jordan Lee Testwell', email: 'jordan.testwell@example.com', company1: 'Northwind Analytics', title1: 'Senior Data Analyst', from1: /^0?3\/(0?1\/)?2021$|^March 2021$/, to1: (v) => !v || /present|current/i.test(v), duties1: /Built dashboards/ };
const older = { company2: 'Contoso Retail', title2: 'Data Analyst', from2: /^0?6\/(0?1\/)?2018$|^June 2018$/, to2: /^0?2\/((01|28)\/)?2021$|^February 2021$/, duties2: /weekly sales reporting/ };

export default [{
  name: 'Formidable Forms — application at an animal clinic',
  url: 'https://www.maplecreekanimalclinic.com/careers/veterinary-technician/',
  page: page('Veterinary Technician', [
    text(20, 'Name', { req: true, below: 'First', cls: 'frm_first frm_half' }), text(21, 'Last', { req: true, below: 'Last', cls: 'frm_hidden_container frm_half' }).replace('<input ', `<input aria-labelledby="${id(21)}_lbl" `),
    text(22, 'Email', { type: 'email', req: true }), text(23, 'Home Phone', { type: 'tel' }), text(24, 'Mobile Phone', { type: 'tel', req: true }), address(25),
    radio(26, 'Employment Desired', ['Full-time', 'Part-time', 'Full- or Part- time'], true), radio(27, 'Are you legally eligible to work in the U.S.?', ['Yes', 'No'], true), upload(28, 'Attach Resume'), signature(29),
  ].join('\n'), one),
  expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', home: (v) => !v || v.replace(/\D/g, '').endsWith('5125550143'), mobile: /^(\+?1)?\D*512\D*555\D*0143$/, street: '1200 Barton Springs Rd', apt: 'Apt 4B', city: 'Austin', state: /^(Texas|TX)$/, zip: '78704', country: 'United States', eligible: 'Yes', resume: '4711' },
  blank: ['hours', 'signature', 'drawn', 'trap'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Maple Creek Animal Clinic', title: 'Veterinary Technician' });
    await retype(tab.page, `#${id(24)}`, '5125550199');
    await retype(tab.page, `#${id(25)}_line2`, '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { mobile: '5125550199', apt: '' } }, 'corrected and emptied answers, Autofill pressed again');
    await retype(tab.page, `#${id(24)}`, '5125550143');
    await retype(tab.page, `#${id(25)}_line2`, 'Apt 4B');
  },
  async human(p) {
    await byHand(p, { [`#${id(20)}`]: 'Jordan', [`#${id(21)}`]: 'Testwell', [`#${id(22)}`]: 'jordan.testwell@example.com', [`#${id(24)}`]: '5125550143', [`#${id(25)}_line1`]: '1200 Barton Springs Rd', [`#${id(25)}_line2`]: 'Apt 4B', [`#${id(25)}_city`]: 'Austin', [`#${id(25)}_state`]: 'Texas', [`#${id(25)}_zip`]: '78704', [`#${id(25)}_country`]: 'United States', [`#${id(27)}-0`]: true });
    const [chooser] = await Promise.all([p.waitForFileChooser(), p.click('.frm_dropzone button')]);
    await chooser.accept([cv()]);
    await p.waitForFunction((n) => document.querySelector(`[name="${n}"]`).value, { timeout: 4000 }, name(28));
  },
}, {
  name: 'Formidable Forms — work history in rows that "Add" brings from the server',
  url: 'https://www.maplecreekanimalclinic.com/careers/kennel-assistant/',
  page: page('Kennel Assistant', `${text(20, 'Full Name', { req: true })}${text(22, 'Email', { type: 'email', req: true })}${repeater}`, { full: name(20), email: name(22), ...jobs, trap: name(200) }),
  expect: { ...present, company2: '', title2: '', from2: '', to2: '', duties2: '', company3: '', title3: '' }, // at the end only the present job is left
  blank: ['trap'],
  async steps(tab, { check, problems }) {
    await check({ expect: { ...present, ...older, company3: '', title3: '' } }, 'both jobs');
    for (const row of (await tab.page.$$('.frm_repeat_60')).slice(1)) await (await row.$('.frm_remove_form_row')).click(); // the applicant takes the older job out again
    await tab.settle();
    await tab.fill();
    const rows = await tab.page.$$eval('.frm_repeat_60', (all) => all.length);
    if (rows !== 1) problems.push(`the applicant took the row of the older job out, now there are ${rows} rows`);
  },
  async human(p, tab) {
    const put = (k, v) => byHand(p, Object.fromEntries(v.map((t, i) => [`#${id(61 + i)}-${k}`, t])));
    await byHand(p, { [`#${id(20)}`]: 'Jordan Lee Testwell', [`#${id(22)}`]: 'jordan.testwell@example.com' });
    await put(0, ['Northwind Analytics', 'Senior Data Analyst', '03/2021', 'Present', 'Built dashboards and forecasting models for the retail team.']);
    await p.click('.frm_add_form_row');
    await p.waitForSelector(`#${id(61)}-1`);
    await put(1, ['Contoso Retail', 'Data Analyst', '06/2018', '02/2021', 'Owned weekly sales reporting and A/B test analysis.']);
    if (!/weekly sales reporting/.test((await tab.answers()).duties2)) throw new Error('the second row was not filled');
    await p.click('#frm_section_60-1 .frm_remove_form_row');
  },
}, {
  // The plug-in makes the form's id, its hidden legend and its aria-label out of the name the employer gave it.
  name: 'Formidable Forms — the form is called "Employment": that is the page, not the work history',
  url: 'https://www.maplecreekanimalclinic.com/careers/groomer/',
  page: page('Groomer', `${text(30, 'Name', { req: true })}${text(22, 'Email', { type: 'email', req: true })}${text(24, 'Phone', { type: 'tel', req: true })}${radio(27, 'Are you legally eligible to work in the U.S.?', ['Yes', 'No'], true)}${text(31, 'How did you hear about us?')}`, { full: name(30), email: name(22), phone: name(24), eligible: name(27), source: name(31), trap: name(200) }, 'Employment'),
  expect: { full: 'Jordan Lee Testwell', email: 'jordan.testwell@example.com', phone: /^(\+?1)?\D*512\D*555\D*0143$/, eligible: 'Yes', source: 'LinkedIn' },
  blank: ['trap'],
  async human(p) {
    await byHand(p, { [`#${id(30)}`]: 'Jordan Lee Testwell', [`#${id(22)}`]: 'jordan.testwell@example.com', [`#${id(24)}`]: '5125550143', [`#${id(27)}-0`]: true, [`#${id(31)}`]: 'LinkedIn' });
  },
}];
