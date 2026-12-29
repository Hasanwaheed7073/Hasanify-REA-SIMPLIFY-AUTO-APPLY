/**
 * Elementor Pro forms on an employer's own domain. Markup read on three live pages (a marketing agency's "Apply now",
 * a plumber's form, and the demo of a widely used add-on), the libraries are the real ones.
 *
 *  • The phone box belongs to intl-tel-input through that add-on: the country comes from the visitor's address (here
 *    Pakistan), stands on the button as "+92", and the example number of that country is the placeholder. What is sent is
 *    the number with the country's code in front of it, unless the box itself starts with "+".
 *  • Questions that don't apply are hidden with a class; required ones hold a dummy ("cool23plugins", "000") until shown.
 *  • A list without an empty first line shows its first option before anybody chose.
 *  • Dates: flatpickr with typing allowed. Radios: the question is a <label for> that points to no element.
 *  • Steps: all steps stand in the page, "Next" checks the present one with the browser's own validation.
 *  • (The real phone box also has a pattern that Chrome refuses as invalid and ignores; it is left out here.)
 *  • From memory of the public scripts: the trap ("honeypot" field), the markup of the steps, the answer of the server,
 *    and that the form is emptied and goes back to its first step after it was sent.
 */
import { libPage, styles } from '../../harness/pages.mjs';
import { byHand, cv, mustKnow, retype, sends, wordpress } from '../wordpress/_site.mjs';

const at = (id) => `#form-field-${id}`, name = (id) => `form_fields[${id}]`;
const group = (type, id, inner, { col = 100, req, cls = '' } = {}) => `<div class="elementor-field-type-${type} elementor-field-group elementor-column elementor-field-group-${id} elementor-col-${col}${req ? ' elementor-field-required' : ''}${cls}">${inner}</div>`;
const label = (id, q) => `<label for="form-field-${id}" class="elementor-field-label">${q}</label>`;
const box = 'class="elementor-field elementor-size-sm elementor-field-textual"';
const text = (id, q, o = {}) => group(o.type ?? 'text', id, `${label(id, q)}<input size="1" type="${o.type ?? 'text'}" name="${name(id)}" id="form-field-${id}" ${box}${o.ph ? ` placeholder="${o.ph}"` : ''}${o.req ? ' required="required"' : ''}${o.type === 'tel' ? ' title="Only numbers and phone characters (#, -, *, etc) are accepted."' : ''}>`, o);
const select = (id, q, options, o = {}) => group('select', id, `${label(id, q)}<div class="elementor-field elementor-select-wrapper remove-before "><div class="select-caret-down-wrapper"><i aria-hidden="true" class="eicon-caret-down"></i></div><select name="${name(id)}" id="form-field-${id}" class="elementor-field-textual elementor-size-sm"${o.req ? ' required="required"' : ''}>${options.map((t) => `<option value="${t === '- Select -' ? '' : t}">${t}</option>`).join('')}</select></div>`, o);
const radio = (id, q, options, o = {}) => group('radio', id, `${label(id, q)}<div class="elementor-field-subgroup">${options.map((t, k) => `<span class="elementor-field-option"><input type="radio" value="${t}" id="form-field-${id}-${k}" name="${name(id)}"${o.req ? ' required="required"' : ''}> <label for="form-field-${id}-${k}">${t}</label></span>`).join('')}</div>`, o);
const date = (id, q, o = {}) => group('date', id, `${label(id, q)}<input type="text" name="${name(id)}" id="form-field-${id}" class="elementor-field elementor-size-sm elementor-field-textual elementor-date-field" placeholder="Select Date" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}">`, o);
const upload = (id, q, o = {}) => group('upload', id, `${label(id, q)}<input type="file" name="${name(id)}" id="form-field-${id}" class="elementor-field elementor-size-sm elementor-upload-field"${o.req ? ' required="required"' : ''}>`, o);
const area = (id, q, o = {}) => group('textarea', id, `${label(id, q)}<textarea class="elementor-field-textual elementor-field elementor-size-sm" name="${name(id)}" id="form-field-${id}" rows="4"></textarea>`, o);
const accept = (id, words, o = {}) => group('acceptance', id, `${label(id, 'Acceptance').replace('field-label"', 'field-label elementor-screen-only"')}<div class="elementor-field-subgroup"><span class="elementor-field-option"><input type="checkbox" name="${name(id)}" id="form-field-${id}" class="elementor-field elementor-size-sm elementor-acceptance-field"${o.req ? ' required="required"' : ''}> <label for="form-field-${id}">${words}</label></span></div>`, o);
const trap = (id) => group('text', id, `<input size="1" type="text" name="${name(id)}" id="form-field-${id}" class="elementor-field elementor-size-sm" style="display:none !important;">`);
const submit = (words) => `<div class="elementor-field-group elementor-column elementor-field-type-submit elementor-col-100 e-form__buttons"><button class="elementor-button elementor-size-sm" type="submit"><span class="elementor-button-content-wrapper"><span class="elementor-button-text">${words}</span></span></button></div>`;
const form = (title, fields) => `<div class="elementor elementor-812"><section class="elementor-section"><div class="elementor-widget-wrap elementor-element-populated"><div class="elementor-element elementor-widget elementor-widget-heading"><div class="elementor-widget-container"><h2 class="elementor-heading-title elementor-size-default">${title}</h2></div></div>
<div class="elementor-element elementor-element-5f4c94 elementor-button-align-stretch elementor-widget elementor-widget-form" data-id="5f4c94" data-element_type="widget" data-widget_type="form.default"><div class="elementor-widget-container"><form class="elementor-form" method="post" name="New Form" aria-label="New Form"><input type="hidden" name="post_id" value="812"><input type="hidden" name="form_id" value="5f4c94"><input type="hidden" name="referer_title" value="Careers"><input type="hidden" name="queried_id" value="812">
<div class="elementor-form-fields-wrapper elementor-labels-above">${fields}</div></form></div></div></div></section></div>`;

/** The scripts of the plug-in and of its add-ons, in own words. */
const SITE = `<script>jQuery(($) => {
  $('.elementor-date-field').each(function () { flatpickr(this, { allowInput: true }); });
  const send = () => { const $form = $('.elementor-form'); $form.find('.elementor-message').remove();
    $.ajax({ url: '/wp-admin/admin-ajax.php', type: 'POST', data: new FormData($form[0]), processData: false, contentType: false, dataType: 'json' }).done((r) => { $form.trigger('submit_success').trigger('reset'); $form.append('<div class="elementor-message elementor-message-success" role="alert">' + r.data.message + '</div>'); }); };
  $('.elementor-form').on('submit', (e) => { e.preventDefault(); send(); });
  // the phone box
  $('.elementor-field-type-tel input[data-country]').each(function () { const el = this;
    const iti = intlTelInput(el, { initialCountry: el.dataset.country, separateDialCode: true, strictMode: false, formatOnDisplay: false, formatAsYouType: true, containerClass: 'cfefp-intl-container', useFullscreenPopup: false, customPlaceholder: (example) => example });
    const code = () => '+' + iti.getSelectedCountry().dialCode, whole = () => { const v = el.value.replace(/[^0-9+]/g, ''); return !v || v.startsWith('+') ? v : code() + v; };
    window.__phone = whole;
    document.querySelector('.elementor-field-type-submit button').addEventListener('click', (e) => { el.value = whole(); if (el.value && !iti.isValidNumber()) { e.preventDefault(); e.stopImmediatePropagation(); $(el).after('<span class="elementor-message elementor-message-danger elementor-help-inline elementor-form-help-inline" role="alert">The phone number is not valid.</span>'); } }, true); });
  // questions that depend on another one
  $('[data-if]').each(function () { const $g = $(this), [on, is] = $g.data('if').split('='), $f = $g.find('input, select'), need = $f.prop('required');
    const look = () => { const want = $('[name="form_fields[' + on + ']"]:checked').val() === is; if (want === !$g.hasClass('cfef-hidden') && $g.data('ready')) return; $g.data('ready', 1).toggleClass('cfef-hidden', !want); if (need) $f.val(want ? '' : $f.attr('type') === 'number' ? '000' : 'cool23plugins'); };
    $('[name="form_fields[' + on + ']"]').on('change', look); look(); });
  // steps
  const $steps = $('.e-form__step'); let step = 0; const show = (n) => { step = n; $steps.each((i, s) => $(s).toggleClass('elementor-hidden', i !== n)); $('.e-form__indicators__indicator').each((i, s) => $(s).toggleClass('e-form__indicators__indicator--state-active', i === n).toggleClass('e-form__indicators__indicator--state-inactive', i > n)); };
  if ($steps.length) { show(0); $('.e-form__buttons__wrapper__button-next').on('click', () => { const bad = $steps.eq(step).find('input, select, textarea').get().find((f) => !f.checkValidity()); if (bad) bad.reportValidity(); else show(step + 1); }); $('.e-form__buttons__wrapper__button-previous').on('click', () => show(step - 1)); $('.elementor-form').on('submit_success', () => setTimeout(() => show(0))); }
});</script>`;
const SCRIPTS = ['jquery/dist/jquery.min.js', 'flatpickr/dist/flatpickr.min.js', 'intl-tel-input/dist/js/intlTelInputWithUtils.min.js'], CSS = ['flatpickr/dist/flatpickr.min.css', 'intl-tel-input/dist/css/intlTelInput.min.css'];
const STYLE = `<style>.cfef-hidden,.elementor-hidden{display:none!important}.elementor-screen-only{position:absolute;top:-10000em;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);border:0}.elementor-field-group{margin:0 0 10px}.elementor-field-group>label{display:block}</style>`;
const page = (title, html, map) => () => ({
  html: wordpress({ site: 'Cedar Stone Bakery', title, body: html, head: styles(...CSS) + STYLE, foot: SCRIPTS.map((s) => `<script src="/lib/${s}"></script>`).join('') + SITE + sends(map, '.elementor-form') + '<script>{ const all = window.__answers; window.__answers = () => ({ ...all(), ...(window.__phone ? { phone: window.__phone() } : {}) }); }</script>' }),
  routes: { ...libPage({ scripts: SCRIPTS, body: '' }).routes, '/wp-admin/admin-ajax.php': () => ({ body: JSON.stringify({ success: true, data: { message: 'Your submission was successful.', data: [] } }), type: 'application/json', delay: 200 }) },
});

const YN = ['Yes', 'No'], LINKEDIN = 'https://www.linkedin.com/in/jordan-testwell-example';
const one = { name: name('name'), email: name('email'), phone: name('mobile'), linkedin: name('field_2b91c0e'), employed: name('working'), employer: name('field_28bb16b'), years: name('field_4c9e15a'), sponsorship: name('field_77c0d12'), source: name('field_57db5ed'), start: name('start_date'), resume: name('field_f0d1996'), about: name('message'), agree: name('field_00099a4'), trap: name('field_a1b2c3d') };
const two = { first: name('name'), last: name('field_78a1768'), email: name('email'), phone: name('field_14a2605'), authorized: name('authorized'), education: name('field_b51ea33'), salary: name('field_fb63183'), agree: name('field_00099a4') };

export default [{
  name: 'Elementor — careers page, the phone box starts with the visitor’s country (+92)',
  url: 'https://www.cedarstonebakery.com/careers/',
  page: page('Join Our Team', form('Apply Now', [
    text('name', 'Your Full Name', { req: true, col: 50, ph: 'John Smith' }), text('email', 'Your Email', { type: 'email', req: true, col: 50 }), text('mobile', 'Your Mobile Number', { type: 'tel', req: true }).replace('size="1"', 'size="1" data-country="pk"'), trap('field_a1b2c3d'), text('field_2b91c0e', 'LinkedIn Profile', { type: 'url' }),
    radio('working', 'Are you currently employed?', YN, { req: true }),
    text('field_28bb16b', 'Current Employer', { req: true }).replace('<div ', '<div data-if="working=Yes" '), text('field_4c9e15a', 'Total Years of Experience', { type: 'number', req: true }).replace('<div ', '<div data-if="working=Yes" '),
    select('field_77c0d12', 'Do you need visa sponsorship?', YN, { req: true }), radio('field_57db5ed', 'How did you hear about us?', ['Facebook', 'LinkedIn', 'Walk-in', 'Friend']), date('start_date', 'When can you start?'),
    upload('field_f0d1996', 'Upload Your Resume', { req: true }), area('message', 'Tell us about yourself'), accept('field_00099a4', 'I agree to receive calls and text messages about job openings.'), submit('Send'),
  ].join('\n')), one),
  expect: { name: 'Jordan Lee Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', linkedin: LINKEDIN, employed: 'Yes', employer: 'Northwind Analytics', years: /^(8|9)$/, sponsorship: 'No', source: 'LinkedIn', start: '2027-03-15', resume: 'Jordan_Testwell_Resume.pdf' },
  blank: ['about', 'agree', 'trap'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Cedar Stone Bakery', title: '' });
    await retype(tab.page, at('field_2b91c0e'), '');
    await retype(tab.page, at('field_28bb16b'), 'Northwind Analytics Inc');
    await tab.settle();
    await tab.fill();
    await check({ expect: { linkedin: '', employer: 'Northwind Analytics Inc' } }, 'corrected and emptied answers, Autofill pressed again');
    await retype(tab.page, at('field_2b91c0e'), LINKEDIN);
    await retype(tab.page, at('field_28bb16b'), 'Northwind Analytics');
  },
  async human(p) {
    await byHand(p, { [at('name')]: 'Jordan Lee Testwell', [at('email')]: 'jordan.testwell@example.com', '.iti__selected-country': true });
    await p.waitForSelector('.iti__search-input', { visible: true });
    await p.keyboard.type('United States');
    await p.waitForFunction(() => [...document.querySelectorAll('.iti__country')].filter((c) => c.checkVisibility()).length < 5); // the list follows a moment later
    await p.keyboard.press('Enter');
    await byHand(p, { [at('mobile')]: '5125550143', [at('field_2b91c0e')]: LINKEDIN, [at('working-0')]: true, [at('field_28bb16b')]: 'Northwind Analytics', [at('field_4c9e15a')]: '8', [at('field_77c0d12')]: 'No', [at('field_57db5ed-1')]: true });
    await p.click(at('start_date'));
    await p.keyboard.type('2027-03-15');
    await p.keyboard.press('Tab');
    await byHand(p, { [at('field_f0d1996')]: cv() });
  },
}, {
  name: 'Elementor — two steps; the form is emptied after it was sent and must stay empty',
  url: 'https://www.cedarstonebakery.com/careers/pastry-chef/',
  submits: true,
  page: page('Pastry Chef', form('Apply for this position', `<div class="e-form__indicators e-form__indicators--type-number_text">${['Contact', 'Your work'].map((t, i) => `<div class="e-form__indicators__indicator"><div class="e-form__indicators__indicator__number e-form__indicators__indicator--shape-circle">${i + 1}</div><label class="e-form__indicators__indicator__label">${t}</label></div>`).join('<div class="e-form__indicators__indicator__separator"></div>')}</div>
<div class="elementor-field-type-step elementor-field-group elementor-column elementor-field-group-step1 elementor-col-100 e-form__step">${text('name', 'First Name', { req: true })}${text('field_78a1768', 'Last Name', { req: true })}${text('email', 'Email', { type: 'email', req: true })}${text('field_14a2605', 'Phone', { type: 'tel', req: true })}
<div class="e-form__buttons elementor-field-group"><div class="e-form__buttons__wrapper elementor-field-type-next"><button type="button" class="elementor-button elementor-size-sm e-form__buttons__wrapper__button e-form__buttons__wrapper__button-next">Next</button></div></div></div>
<div class="elementor-field-type-step elementor-field-group elementor-column elementor-field-group-step2 elementor-col-100 e-form__step elementor-hidden">${radio('authorized', 'Are you legally authorized to work in the United States?', YN, { req: true })}${select('field_b51ea33', 'Highest Education', ['- Select -', 'High School', 'Associate Degree', 'Bachelor’s Degree', 'Master’s Degree', 'Ph.D.'], { req: true })}${text('field_fb63183', 'Expected Salary')}${accept('field_00099a4', 'I certify that the information above is true.', { req: true })}
<div class="e-form__buttons elementor-field-group"><div class="e-form__buttons__wrapper elementor-field-type-previous"><button type="button" class="elementor-button elementor-size-sm e-form__buttons__wrapper__button e-form__buttons__wrapper__button-previous">Previous</button></div>${submit('Submit application')}</div></div>`), two),
  expect: { first: '', last: '', email: '', phone: '', authorized: '', education: '', salary: '', agree: '' },
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Cedar Stone Bakery', title: 'Pastry Chef' });
    await check({ expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: /^(\+?1)?\D*512\D*555\D*0143$/, authorized: '', education: '' } }, 'step 1');
    await tab.page.click('.e-form__buttons__wrapper__button-next');
    await tab.settle();
    await check({ expect: { first: 'Jordan', authorized: 'Yes', education: 'Master’s Degree', salary: /^\$?110,?000/, agree: '' } }, 'step 2 fills by itself');
    await tab.page.click(at('field_00099a4'));
    await tab.page.click('.elementor-field-type-submit button');
    await tab.page.waitForSelector('.elementor-message-success', { timeout: 5000 }).catch(() => problems.push('the form was never sent'));
    await new Promise((r) => setTimeout(r, 3500)); // the assistant looks at the page again 0.9 and 2.5 s after a click
    await tab.settle();
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].company !== 'Cedar Stone Bakery' || apps[0].title !== 'Pastry Chef') problems.push(`tracker: expected one application, Pastry Chef at Cedar Stone Bakery, got ${JSON.stringify(apps.map((a) => [a.company, a.title, a.status]))}`);
  },
  async human(p) {
    await byHand(p, { [at('name')]: 'Jordan', [at('field_78a1768')]: 'Testwell', [at('email')]: 'jordan.testwell@example.com', [at('field_14a2605')]: '5125550143', '.e-form__buttons__wrapper__button-next': true, [at('authorized-0')]: true, [at('field_b51ea33')]: 'Master’s Degree', [at('field_fb63183')]: '110000', [at('field_00099a4')]: true, '.elementor-field-type-submit button': true });
    await p.waitForSelector('.elementor-message-success');
    await new Promise((r) => setTimeout(r, 100));
  },
}];
