/**
 * PageUp career site (…careerpages.rec-marketing.dc<n>.pageuppeople.com or the employer's own domain): the "join us" form.
 * Copied from a real one (December 2026), employer and wording invented. What makes it special:
 *  - the form is not in the page at first: a <turbo-frame> fetches it and puts it in;
 *  - every label carries an invisible random code next to its words (.ada-unique-content, display: none);
 *  - the site has a second form with the same questions in a popup that only opens when the mouse leaves the page;
 *  - a job search box stands above it;
 *  - the page says that sending the form means agreeing to text messages, and has no box to tick for that.
 * Second page: the applicant changes the first name and empties the list; filling again must not bring anything back.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

const HOST = 'https://harborview-careers.careerpages.rec-marketing.dc2.pageuppeople.com', PAGE = '/pages/life-at-harborview', BLOCK = '2b8d4d14be302fda22b9706f716f6f12', EXIT = 'def5ad0d7351a7bb6a25756f40f2de27';
const FOCUS = [['cecf8bf7', 'Academic Advising / Support'], ['2d535baf', 'Administrative / Clerical'], ['5daddf46', 'Alumni Relations'], ['580552b4', 'Business / Accounting / Finance'], ['903d2d80', 'Data Analytics / Security'], ['a5c65397', 'Engineering'], ['5b29eb6f', 'Executive / Director / Management'], ['c3372b19', 'Human Resources'], ['3ebc2e75', 'Information Systems / Technology'], ['7e4366e5', 'Other'], ['8405b72c', 'Research / Scientific']];

/** One box, as the site draws it: `at` is the block's suffix, `n` the number of the question. */
const label = (id, words, kind, code, { required, small } = {}) => `<label for="${id}" class="form-template-field-label ${small ? 'sr-only ' : ''}${kind}">
  <span class="ada-label-text rich-text-label" data-turbo="false"> ${words} ${required ? '<small class="question-label-required">(required)</small>' : ''} </span>
  <span class="ada-unique-content">${code}</span></label>`;
const hidden = (at, n, kind) => `<input id="form_field_kind_${at}_${n}" type="hidden" value="${kind}" name="form_submission[fields_attributes][${n}][kind]">
  <input id="form_form_template_field_id_${at}_${n}" type="hidden" value="ffbff23ba579a7491943c8df27abf7${n}b" name="form_submission[fields_attributes][${n}][form_template_field_uid]">`;
const box = (at, n, key, words, kind, code, more = '', small = false) => `<div class="form-group form-template-field-${kind} ${key.replace('_', '-')}" data-form-template-field-binding="${key}_binding">${label(`form_${key}_${at}_${n}`, words, key.replace('_', '-'), code, { required: true, small })}
  <input class="form-control" maxlength="150" placeholder="${small ? words : ''}" required="required" title="" aria-required="true" data-candidate-field="candidate_${key}" id="form_${key}_${at}_${n}" size="150" type="${kind === 'email' ? 'email' : 'text'}" name="form_submission[fields_attributes][${n}][${kind}_value]" ${more}>${hidden(at, n, kind)}</div>`;
const send = (at) => `<div class="form-group form-group-submit" aria-live="polite" aria-atomic="true"><button name="next_step" type="submit" class="btn btn-primary" id="form_submit_${at}"><span class="submit-state submit-start">Send</span><span class="submit-state submit-in-progress"> Please wait... </span><span class="submit-state submit-finished"> Done </span></button></div>`;
const form = (at, body) => `<div class="call-to-action-create call-to-action-form candidate-unknown"><div class="errors"></div><form id="new_form_submission_${at}" class="form-template" data-turbo="true" enctype="multipart/form-data" action="${HOST}/call_to_actions/996583a8/form_submissions?page_id=691209bc" accept-charset="UTF-8" method="post">
  <input type="hidden" name="authenticity_token" value="YAO82QAp"><input type="hidden" name="container_id" id="container_id" value="call_to_action_container_${BLOCK}"><input type="hidden" name="exit_call_to_action_configuration_id" id="exit_call_to_action_configuration_id_${at}"><input type="hidden" name="pass_through" id="pass_through_${at}"><input type="hidden" name="form_submission_hp" value="true">${body}${send(at)}</form></div>`;

const main = `<turbo-frame id="turbo_frame_page_block_${BLOCK}"><div class="page-block" id="page_block_${BLOCK}"><div class="call-to-action form-call-to-action" id="call_to_action_container_${BLOCK}"><div class="block-content"><h2><strong>Don't miss your chance to join Harborview!</strong></h2><p>Tell us who you are and we will let you know about openings that fit.</p></div>
  ${form('4_0', `${box('4_0', 0, 'first_name', 'First Name', 'string', 'b0a72bb4', 'autocomplete="given-name"')}${box('4_0', 1, 'last_name', 'Last Name', 'string', '97771d2c', 'autocomplete="family-name"')}${box('4_0', 2, 'email', 'Email', 'email', '3264492f', 'autocomplete="email"')}
  <div class="form-group form-template-field-file">${label('form_resume_upload_4_0_3', 'Resume Upload', 'resume-upload', '3e09dd26')}<input class="form-control" accept="application/pdf,.doc,.docx,.xml,application/msword,application/rtf" title="" aria-describedby="form_resume_upload_4_0_3_hint" id="form_resume_upload_4_0_3" type="file" name="form_submission[fields_attributes][3][file]"><div class="form-text" id="form_resume_upload_4_0_3_hint">Accepted formats: PDF, DOC, DOCX, RTF</div>${hidden('4_0', 3, 'file')}</div>
  <div class="form-group form-template-field-dropdown career-focus">${label('form_career_focus_4_0_4', 'Career Focus', 'career-focus', '6db62125')}<select class="form-control" title="" id="form_career_focus_4_0_4" name="form_submission[fields_attributes][4][form_template_field_option_uid]"><option value="" label=" "></option>${FOCUS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>${hidden('4_0', 4, 'dropdown')}</div>`)}
  <p>By submitting this form, you consent to receive text messages related to available jobs. Message and data rates may apply.</p></div></div></turbo-frame>`;
const popup = `<turbo-frame id="turbo_frame_exit_call_to_action_${EXIT}"><div class="call-to-action form-call-to-action" id="exit_call_to_action_${EXIT}"><div class="html-content"><h2>Before you go...</h2><p>Join our Talent Community.</p></div>
  ${form('exit_call_to_action', `${box('exit_call_to_action', 0, 'first_name', 'First Name', 'string', '13f770b0', 'autocomplete="given-name"', true)}${box('exit_call_to_action', 1, 'last_name', 'Last Name', 'string', '722f6754', 'autocomplete="family-name"', true)}${box('exit_call_to_action', 2, 'email', 'Email', 'email', '1d00aa1e', 'autocomplete="email"', true)}`)}</div></turbo-frame>`;

const page = htmlPage(`<nav class="navbar"><a href="/">Harborview Institute</a> <a href="/jobs/search">Search jobs</a></nav>
  <form class="job-search-form" action="/jobs/search" method="get"><label for="query" class="sr-only">Search by keyword</label><input type="text" id="query" name="query" class="form-control job-search-control" placeholder="Search by job title, keyword or location" autocomplete="off"><button type="submit" class="btn">Search</button></form>
  <div class="page-row"><h1>Life at Harborview</h1><p>Teaching, research and the people who keep both going.</p></div>
  <div class="page-row"><turbo-frame id="turbo_frame_page_block_${BLOCK}" src="${PAGE}/blocks/${BLOCK}?postfix=4_0"><div class="spinner-container text-center">Loading</div></turbo-frame></div>
  <div class="modal fade" id="exit_modal" tabindex="-1" role="dialog"><div class="modal-dialog"><button type="button" class="btn-close" aria-label="Close">x</button><turbo-frame id="turbo_frame_exit_call_to_action_${EXIT}" src="/exit_call_to_actions/${EXIT}"></turbo-frame></div></div>
  <script>
  // Turbo's part: fetch what a frame points to and put the frame of the same id in its place.
  document.querySelectorAll('turbo-frame[src]').forEach(function (f) { fetch(f.getAttribute('src')).then(function (r) { return r.text(); }).then(function (t) {
    var got = new DOMParser().parseFromString(t, 'text/html').getElementById(f.id); f.replaceChildren.apply(f, [].slice.call(got.childNodes)); f.setAttribute('complete', ''); }); });
  document.addEventListener('mouseleave', function () { if (!window.__stay) document.getElementById('exit_modal').classList.add('show'); });
  document.querySelector('.btn-close').addEventListener('click', function () { document.getElementById('exit_modal').classList.remove('show'); });
  window.__answers = function () {
    var val = function (id) { var e = document.getElementById(id); return e ? e.value : ''; }, file = document.getElementById('form_resume_upload_4_0_3'), list = document.getElementById('form_career_focus_4_0_4');
    return { first: val('form_first_name_4_0_0'), last: val('form_last_name_4_0_1'), email: val('form_email_4_0_2'), resume: file && file.files[0] ? file.files[0].name : '', focus: list && list.value ? list.selectedOptions[0].text : '', search: val('query'),
      popup: ['first_name_exit_call_to_action_0', 'last_name_exit_call_to_action_1', 'email_exit_call_to_action_2'].map(function (id) { return val('form_' + id); }).join('') }; };
  </script>`, { title: 'Life at Harborview | Harborview Institute', head: `<style>body{margin:0;font:16px/1.5 Arial,sans-serif}.navbar,.page-row,.job-search-form{padding:12px 30px}.form-group{margin-bottom:16px}.form-control{display:block;width:100%;max-width:520px;box-sizing:border-box;padding:6px 12px;font:inherit}label{display:inline-block;margin-bottom:4px}.ada-unique-content,.modal,.submit-in-progress,.submit-finished{display:none}.modal.show{display:block;position:fixed;inset:60px 20%;background:#fff;border:1px solid #888;padding:20px;z-index:10}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}</style>` });

const frame = (html) => ({ body: `<html><head><meta name="csrf-param" content="authenticity_token"></head><body>${html}</body></html>`, delay: 500 });
const routes = { [`${PAGE}/blocks/${BLOCK}`]: () => frame(main), [`/exit_call_to_actions/${EXIT}`]: () => frame(popup) };
const expect = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', resume: 'Jordan_Testwell_Resume.pdf', focus: (v) => !v || /Data Analytics|Information Systems|Research/.test(v) };
const type = async (page, id, value) => { await page.click(`#${id}`, { count: 3 }); await page.keyboard.press('Backspace'); await page.keyboard.type(value); await page.keyboard.press('Tab'); };
const byHand = async (page, first = 'Jordan') => {
  await page.waitForSelector('#form_first_name_4_0_0'); await page.evaluate(() => { window.__stay = true; });
  await type(page, 'form_first_name_4_0_0', first); await type(page, 'form_last_name_4_0_1', 'Testwell'); await type(page, 'form_email_4_0_2', 'jordan.testwell@example.com'); await pickResume(page, '#form_resume_upload_4_0_3');
};

export default [
  { name: 'PageUp — talent form on a career site', url: HOST + PAGE, page, routes, expect, blank: ['search', 'popup'],
    async human(page) { await byHand(page); await page.focus('#form_career_focus_4_0_4'); await page.keyboard.type('Data Ana'); } },
  { name: 'PageUp — talent form, changed by the applicant', url: HOST + PAGE, page, routes, expect: { ...expect, first: 'Jo', focus: 'Human Resources' }, blank: ['search', 'popup'],
    async steps(tab, { check }) {
      const { page } = tab;
      await page.evaluate(() => { window.__stay = true; });
      await type(page, 'form_first_name_4_0_0', 'Jo');
      await page.focus('#form_career_focus_4_0_4'); await page.keyboard.type('Human'); await page.keyboard.press('Tab');
      await new Promise((r) => setTimeout(r, 1500));
      await check({ expect: { first: 'Jo', focus: 'Human Resources' } }, 'a moment after the change');
      await tab.fill();
    },
    async human(page) { await byHand(page, 'Jo'); await page.focus('#form_career_focus_4_0_4'); await page.keyboard.type('Human'); await page.keyboard.press('Tab'); } },
];
