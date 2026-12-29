/**
 * A form block of Webflow (<site>.webflow.io or the employer's own domain), rebuilt from the live page of a restaurant.
 *
 *  • The page is called "Employment / Job Application", and so is its only heading.
 *  • The upload is a hidden file box behind a label with role=button; the file goes to a storage server as soon as it is chosen.
 *  • The newsletter box in the footer is a form of its own.
 *  • The thank-you and the error text stand hidden in the page from the start (.w-form-done / .w-form-fail).
 *  • From memory of webflow.js: styled radio buttons (the real one is transparent, the drawn one gets "w--redirected-checked"),
 *    what the upload shows while it runs, the exchange of the form for the thank-you text.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';

const text = (label, name, id, more) => `<div class="contact6_form-field-wrapper"><label for="${id}" class="field-label">${label}</label><input class="form-input w-input" maxlength="256" name="${name}" ${more} id="${id}" required=""></div>`;
const select = (label, name, options) => `<div class="contact6_form-field-wrapper"><label for="${name}" class="field-label">${label}</label><select id="${name}" name="${name}" class="select-field w-select"><option value="">Select one...</option>${options.map((o) => `<option value="${o}">${o}</option>`).join('')}</select></div>`;
const radio = (question, name, options) => `<div class="contact6_form-field-wrapper"><label class="field-label">${question}</label>${options.map((o) => `<label class="form_radio w-radio"><div class="w-form-formradioinput w-form-formradioinput--inputType-custom form_radio-icon w-radio-input"></div><input type="radio" name="${name}" id="${name}-${o}" style="opacity:0;position:absolute;z-index:-1" value="${o}"><span class="form_radio-label w-form-label" for="${name}-${o}">${o}</span></label>`).join('')}</div>`;
const upload = `<div id="w-node-b189-989f09c6" class="file-upload w-file-upload"><div class="w-file-upload-default"><input class="w-file-upload-input" accept="" name="Resume" aria-hidden="true" type="file" id="Resume" tabindex="-1"><label for="Resume" role="button" tabindex="0" class="button-3 w-file-upload-label"><div class="icon-6 w-icon-file-upload-icon" aria-hidden="true"></div><div class="text-2 w-inline-block">Upload Resume</div></label><div class="text-block-30 w-file-upload-info">Max file size 10MB.</div></div>
<div tabindex="-1" class="w-file-upload-uploading w-hidden"><div class="w-file-upload-uploading-btn"><div class="w-inline-block">Uploading...</div></div></div><div tabindex="-1" class="w-file-upload-success w-hidden"><div class="w-file-upload-file"><div class="w-file-upload-file-name">fileuploaded.jpg</div><div aria-label="Remove file" role="button" tabindex="0" class="w-file-remove-link"><div class="w-icon-file-upload-remove" aria-hidden="true"></div></div></div></div><div tabindex="-1" class="w-file-upload-error w-hidden"><div class="w-file-upload-error-msg">Upload failed. Max size for files is 10 MB.</div></div></div>`;
const done = (what) => `<div class="success-message w-form-done" tabindex="-1" role="region" aria-label="${what} success"><div>Thank you! Your submission has been received!</div></div><div class="error-message w-form-fail" tabindex="-1" role="region" aria-label="${what} failure"><div>Oops! Something went wrong while submitting the form.</div></div>`;
const body = `<div class="navbar-logo-left"><div class="navbar w-nav" role="banner"><a href="/" class="navbar-brand w-nav-brand">Osteria Lucca</a><nav role="navigation" class="nav-menu-wrapper w-nav-menu"><a href="/menu" class="nav-link">Menu</a><a href="/employment-job-application" aria-current="page" class="nav-link w--current">Employment</a></nav></div></div>
<section class="hero-heading"><div class="container-7"><h1 class="mega-heading-1">Employment / Job Application</h1></div></section>
<section class="section_contact6"><div class="contact6_component"><div class="contact6_form-block w-form"><form method="get" name="wf-form-Join-Us-Form" id="wf-form-Join-Us-Form" class="contact6_form" aria-label="Join Us Form">
<div class="contact6_form-field-2col">${text('Full Name', 'Name', 'Name-5', 'placeholder="Name (Required)" type="text"')}${text('Email', 'Email', 'Email-9', 'placeholder="Email (Required)" type="email"')}</div>
<div class="contact6_form-field-2col">${text('Phone', 'Phone', 'Phone-4', 'placeholder="Phone" type="tel"')}${select('Position', 'Position', ['Server', 'Experienced Bartender', 'Line Cook', 'Data Analyst', 'Busboy'])}</div>
${radio('Are you authorized to work in the United States?', 'Authorized', ['Yes', 'No'])}${select('How did you hear about us?', 'Source', ['Instagram', 'LinkedIn', 'Walked by', 'Other'])}${upload}
<div class="contact6_form-field-wrapper"><label for="Join-Message" class="field-label">Message</label><textarea id="Join-Message" name="Join-Message" maxlength="5000" placeholder="Type your message (Required)" required="" class="form-text-area w-input"></textarea></div>
<div class="contact6_button-wrapper"><input type="submit" class="form w-button" value="Submit"></div></form>${done('Join Us Form')}</div></div></section>
<section class="footer-light-2"><div class="footer-form w-form"><form id="wf-form-Footer-Form" name="wf-form-Footer-Form" method="get" class="footer-form-container" aria-label="Footer Form"><div class="footer-form-block"><input class="footer-form-field w-input" maxlength="256" name="Footer-Email-2" aria-label="Get product updates" placeholder="Sign up for emails!" type="email" id="Footer-Email-2" required=""><input type="submit" class="footer-form-submit w-button" value=""></div></form>${done('Footer Form')}</div><div class="footer-copyright-2">© Osteria Lucca</div></section>
<script>(() => {
  const box = document.querySelector('.w-file-upload'), file = document.getElementById('Resume'), show = (part) => ['default', 'uploading', 'success', 'error'].forEach((p) => box.querySelector('.w-file-upload-' + p).classList.toggle('w-hidden', p !== part));
  let stored = '';
  file.addEventListener('change', () => { const [f] = file.files; if (!f) return; show('uploading'); setTimeout(() => { stored = f.name; box.querySelector('.w-file-upload-file-name').textContent = f.name; show('success'); }, 700); });
  box.querySelector('.w-file-remove-link').addEventListener('click', () => { stored = ''; file.value = ''; show('default'); });
  document.addEventListener('change', (e) => { if (e.target.type === 'radio') document.querySelectorAll('input[name="' + e.target.name + '"]').forEach((r) => r.previousElementSibling.classList.toggle('w--redirected-checked', r.checked)); });
  window.__answers = () => { const d = new FormData(document.getElementById('wf-form-Join-Us-Form')), g = (n) => d.get(n) ?? ''; return { name: g('Name'), email: g('Email'), phone: g('Phone'), position: g('Position'), authorized: g('Authorized'), source: g('Source'), resume: stored, message: g('Join-Message'), newsletter: document.getElementById('Footer-Email-2').value }; };
})();</script>`;

export default {
  name: 'Webflow — form block on a page called "Employment / Job Application"',
  url: 'https://osteria-lucca.webflow.io/employment-job-application',
  page: htmlPage(body, { title: 'Employment / Job Application', head: '<meta content="Employment / Job Application" property="og:title"><style>body{font:14px sans-serif}.w-hidden,.w-form-done,.w-form-fail{display:none}.w-file-upload-input{width:.1px;height:.1px;opacity:0;overflow:hidden;position:absolute;z-index:-100}.w-radio-input{width:12px;height:12px;border:1px solid #888;border-radius:50%;display:inline-block}.w--redirected-checked{border:4px solid #38e}.w-radio,.field-label{display:block}.w-input,.w-select{display:block;width:300px}</style>' }),
  expect: { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, authorized: 'Yes', source: 'LinkedIn', resume: 'Jordan_Testwell_Resume.pdf' },
  blank: ['position', 'message', 'newsletter'],
  async steps(tab, { check, problems }) {
    await check({ expect: { source: 'LinkedIn' } }, 'first run');
    await mustKnow(tab, problems, { company: /^Osteria ?Lucca$/i, title: '' });
    await retype(tab.page, '#Name-5', 'Jo Testwell');
    await tab.page.select('#Source', '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { name: 'Jo Testwell' } }, 'corrected name, Autofill pressed again');
    await retype(tab.page, '#Name-5', 'Jordan Testwell');
    await tab.page.select('#Source', 'LinkedIn');
  },
  async human(page) {
    await byHand(page, { '#Name-5': 'Jordan Testwell', '#Email-9': 'jordan.testwell@example.com', '#Phone-4': '5125550143', 'label.w-radio': true, '#Source': 'LinkedIn', '#Resume': cv() });
    await page.waitForSelector('.w-file-upload-success:not(.w-hidden)', { timeout: 3000 });
  },
};
