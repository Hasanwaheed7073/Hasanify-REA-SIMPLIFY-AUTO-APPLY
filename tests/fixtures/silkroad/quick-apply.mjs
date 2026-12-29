/**
 * SilkRoad, "Submit Your Resume/CV" (…/Apply/QuickApply/0): one short page with a name, an e-mail address and a resume.
 * On the second page nobody presses the button: the setting "Autofill automatically on known ATS sites" is on (its
 * default) and the address is the board's own, so filling has to start by itself.
 */
import { documentOf, put, HOST, PORTAL, COMPANY } from './_silkroad.mjs';

const ID = 'Apply_ApplyToJob_';
const box = (id, name, label, type, more = '') => `<div class="sr-form__field"><label class="sr-form__label" for="${ID}${id}">* ${label}</label>
  <input ${more}class="sr-form__input" id="${ID}${id}" maxlength="30" name="${name}" placeholder="${label}" type="${type}" value="" /><div class="sr-form__helper"><span class="field-validation-valid" id="${ID}${id}_Validation"></span></div></div>`;
const page = () => documentOf(`<section class="sr-banner"></section><section class="sr-breadcrumb"><div class="sr-wrapper sr-wrapper--large"><a href="${PORTAL}?useSavedSearch=True" class="sr-button sr-button--with-icon" id="Base_BackToJobs_BackLink"><span class="sr-breadcrumb__text">${COMPANY} Jobs</span></a></div></section>
  <section id="${ID}FormSection" class=""><div class="sr-wrapper sr-wrapper--large"><form action="${PORTAL}/Apply/QuickApply?jobId=0" class="sr-form" enctype="multipart/form-data" id="${ID}ApplyForm" method="post"><h1 class="sr-margin--none">Submit Your Resume/CV</h1>
  <div id="Apply_OpenSubmission_BodyText">No job that matches? Send your resume/CV and we will see whether one of our openings fits.</div><input id="JobId" name="JobId" type="hidden" value="0" /><input id="ConsentDate" name="ConsentDate" type="hidden" value="" />
  <div class="sr-wrapper sr-wrapper--small">${box('FirstName', 'FirstName', 'First Name', 'text', 'autofocus="autofocus" ')}${box('LastName', 'LastName', 'Last Name', 'text')}${box('Email', 'Email', 'Email Address', 'email').replace('maxlength="30"', 'maxlength="100"')}
  <div class="sr-form__field"><label class="sr-form__label" for="${ID}File">* Resume/CV</label><input aria-label="Please upload a Resume/CV file." id="${ID}File" name="Resume" type="file" value="" /><div class="sr-form__helper"><span class="field-validation-valid" id="${ID}File_Validation"></span></div></div></div>
  <div class="sr-align--text-center"><button type="submit" id="${ID}SubmitButton" class="sr-button sr-button--large sr-button--primary">Submit</button></div></form></div></section>`, `Submit Your Resume/CV - ${COMPANY}`);

const form = {
  name: 'SilkRoad — quick application', url: `${HOST}${PORTAL}/Apply/QuickApply/0`, page,
  expect: { FirstName: 'Jordan', LastName: 'Testwell', Email: 'jordan.testwell@example.com', Resume: /^(Jordan_Testwell_Resume\.pdf)?$/ },
  async human(page) { await put(page, 'FirstName', 'Jordan'); await put(page, 'LastName', 'Testwell'); await put(page, 'Email', 'jordan.testwell@example.com'); },
};
export default [form, { ...form, name: "SilkRoad — quick application fills by itself on the board's own address", auto: true }];
