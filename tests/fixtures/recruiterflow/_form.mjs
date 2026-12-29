/**
 * Recruiterflow: recruiterflow.com/<company>/jobs/<id>, or /db_<32 letters>/jobs/<id>. React draws the job and the form below it.
 *
 * From four live forms: address, titles, JSON-LD, order of the parts, tags, class names, ids (some occur twice), hints, words.
 * From the page's public script: every handler. What matters for filling:
 *   phone   intl-tel-input with the visitor's country; the site takes the number on keyup only
 *   lists   react-select in a portal. The question is a <p> above it, the box itself says "Click to view options".
 *           Enter picks nothing: it goes to the next box
 *   months  react-datepicker for months; typed keys are stopped
 *   yes/no  two buttons without a type, and "Clear" once one is chosen
 *   resume  uploaded at once; the parsed name, e-mail, phone and LinkedIn then go into the boxes that are still empty
 *   "I am currently working in this role" is only there on the last job, and takes the end date away
 * Libraries are the real ones in newer versions (react-select 5, react-datepicker 9, intl-tel-input 29 for 21).
 * Invented: agency, job, the questions about work permit, degree and source (their kinds are real), the answer of the resume parser.
 */
import fs from 'node:fs';
import path from 'node:path';
import { appPage, styles } from '../../harness/pages.mjs';

const APP = fs.readFileSync(path.join(import.meta.dirname, '_form.jsx'), 'utf8');
export const at = (company, id) => `https://recruiterflow.com/${company}/jobs/${id}`;
export const CURRENCIES = [{ value: 'USD', icon: '$' }, { value: 'EUR', icon: '€' }, { value: 'GBP', icon: '£' }, { value: 'MXN', icon: 'Mex$' }, { value: 'CAD', icon: 'C$' }];
const PARSED = { name: 'Jordan Testwell', email: 'jordan.testwell@example.com', phone: '(512) 555-0143', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example' };
const CSS = `<style>body{font:14px sans-serif;margin:0 auto;max-width:900px}.location-group,.full-name-inputs-wrapper,.date-picker-container,.yes-no-inputs,.range-inputs,.currency-range-select-number-input,.currency-select-number-input{display:flex;gap:8px}
.basic-info-inputs-container,.candidate-profile-inputs-container,.additional-info-inputs-container{flex-direction:column}.form-label{font-weight:700;margin:12px 0 4px}.input-styles{height:40px;min-width:200px;box-sizing:border-box}.number-input{min-width:110px;width:130px}.flag-currency-select{width:160px}.flag{display:inline-block;width:14px;height:10px;background:#88a}
.dnd-file-input-container{border:1px dashed #999;padding:14px}.hidden-on-desktop{display:none}.input-section-container{display:flex;justify-content:space-between;background:#eee;padding:8px;margin-top:16px}i{display:inline-block;width:12px;height:12px;background:#ccc}.selected{background:#cde}#rf-initial-page-loader{position:fixed;inset:0}</style>`;

export const recruiterflow = ({ agency = 'Larkspur Talent', job = 'Senior Data Analyst', questions = [], currencies = CURRENCIES, visitor = 'us', education }) => () => appPage(APP, {
  title: `Apply to ${job} at ${agency}`,
  head: `${styles('react-datepicker/dist/react-datepicker.css', 'intl-tel-input/dist/css/intlTelInput-no-assets.css')}${CSS}<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'JobPosting', title: job, hiringOrganization: { '@type': 'Organization', name: agency }, employmentType: 'FULL_TIME' })}</script>`,
  body: `<div id="react-root"></div><div id="rf-initial-page-loader"><div class="spinner-border" role="status"><span class="sr-only">Loading...</span></div></div><script>window.applyJobData = ${JSON.stringify({ job, questions, currencies, visitor, education, parsed: PARSED })}</script>`,
});
