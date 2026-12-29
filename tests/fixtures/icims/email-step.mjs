/**
 * iCIMS, the page behind "Apply": one e-mail box, inside a frame of the career site.
 * The person ticks the privacy box and presses Next (a CAPTCHA follows on the real site),
 * so the extension may only fill the e-mail address. Rebuilt from public captures.
 */
import { frame, inner, ready, site, url, JOB } from './_icims.mjs';

const page = () => site('login?step=email', {
  login: (req) => (req.method() === 'POST' ? 'A person has to press Next' : frame(null, `<div id="iCIMS_ErrorMessage_login" class="iCIMS_Message iCIMS_ErrorMessage iCIMS_NoDisplay" tabindex="-1"></div>
    <div class="container-fluid iCIMS_SignUpContainer"><div class="modal-dialog modal-lg"><div class="modal-content modal-body"><div id="iCIMS_Header" tabindex="-1"><h1 class="iCIMS_Header">Enter Your Information</h1></div>
    <form id="enterEmailForm" class="iCIMS_SignIn" method="post" accept-charset="utf-8" enctype="multipart/form-data" action="${JOB}/login?step=email&amp;in_iframe=1">
      <label for="email">Email</label><input type="email" autocomplete="email" id="email" name="css_loginName" class="form-control" value="" aria-describedby="iCIMS_ErrorMessage_login">
      <div id="gdpr_container"><input type="hidden" id="consentCaptureTitle" value="Privacy Policy"><div id="gdpr_legal_text" tabindex="-1">Holloway Labs uses what you send to consider you for this job.</div>
        <div class="checkbox gdpr_wrapper no_space"><label for="accept_gdpr"><input type="checkbox" id="accept_gdpr" name="accept_gdpr" value="1" aria-required="true" aria-describedby="icims_accept_gdpr_desc" onchange="document.getElementById('enterEmailSubmitButton').disabled = !this.checked"> I agree</label><span id="icims_accept_gdpr_desc" class="sr-only">You must accept the privacy policy before you can continue.</span></div></div>
      <input id="enterEmailSubmitButton" type="submit" class="iCIMS_PrimaryButton gdprAnswerSubmitButton" value="Next" disabled></form></div></div></div>`, { heading: 'Login' })),
});

export default {
  name: 'iCIMS — e-mail step in a frame', url, page, before: ready,
  expect: { css_loginName: 'jordan.testwell@example.com' }, blank: ['accept_gdpr'],
  async human(page) { await inner(page).click('#email'); await page.keyboard.type('jordan.testwell@example.com'); },
};
