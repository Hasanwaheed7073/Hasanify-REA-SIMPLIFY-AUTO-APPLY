/**
 * Avature — the shorter register form of another real employer. Three things differ from register.mjs:
 *  - one section without a title: "Work history" and "Education history" are plain paragraphs, and only the
 *    aria-labelledby of the group around the rows says which block a "Start date" belongs to;
 *  - the state list is disabled ("Not required") until a country is chosen and its states came from the server
 *    (the options are added first, then the list is enabled: copied from the site's public script);
 *  - the required privacy box arrives ticked. It is the applicant's to read: nobody touches it.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';
import { wizard, enterAll } from './_wizard.mjs';

const COUNTRIES = [[1, 'Afghanistan'], [10, 'Antigua and Barbuda'], [39, 'Canada'], [142, 'Mexico'], [230, 'United Kingdom'], [231, 'United States'], [232, 'United States Minor Outlying Islands']];
const STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Kansas', 'New Mexico', 'New York', 'Texas', 'Virginia', 'West Virginia'].map((text, i) => ({ value: 4798 + i, text }));

const country = { html: `<div class="fieldSpec CountryField fieldSpecPadder" id="fieldSpecContainer182"><label class="WizardFieldLabel tc_formLabel" for="182" id="182-label">Country</label><div class="tc_formField"><select id="182" class="countryFieldSelect WizardFieldInputContainer WizardFieldInput" name="182" tabindex="0" data-country-type="1"><option class="WizardFieldInput" value="">Select a country</option>${COUNTRIES.map(([v, t]) => `<option class="WizardFieldInput" value="${v}">${t}</option>`).join('')}</select><input type="hidden" id="countryField1" name="countryField1" value="182"></div></div>` };
const upload = { html: `<div class="fieldSpec wide FileField fieldSpecPadder" id="fieldSpecContainer339"><label class="WizardFieldLabel tc_formLabel" for="339" id="339-label">Upload your resume</label><div class="description WizardFieldDescription tc_formDescription" id="339-description"><font size="2"><em>Not needed again if you did it in the previous step</em></font></div><div id="fileInput_339" class="tc_formField"><input type="hidden" name="file_339_fileNumber" value=""><input type="file" name="file_339" id="339" tabindex="0" class="wide FileField WizardFieldInputContainer WizardFieldInput" data-check-oversize="1" aria-labelledby="339-label" aria-describedby="339-description"></div></div>` };
const privacy = { html: `<div class="fieldSpec wide AcceptCheckboxField isRequired fieldSpecPadder" id="fieldSpecContainer185"><fieldset><legend class="WizardFieldLabel tc_formLabel" id="185-label">I acknowledge<span aria-hidden="true" class="labelRequiredIcon"> *</span></legend><div class="description WizardFieldDescription tc_formDescription" id="185-description">I have read the privacy policy and consent to its terms.</div><div class="AcceptCheckboxFieldContainer tc_formField"><label for="185" class="tc_formSublabel WizardFieldInput"></label><input id="185" type="checkbox" tabindex="0" value="1" class="wide" name="185" aria-describedby="185-description" data-required="true" required="true" aria-required="true" checked></div></fieldset></div>` };
const yesNo = [[18, 'Yes'], [19, 'No']], month = { type: 'month', kind: 'DateFormField' }, list = 'SelectFormField';
const DEGREES = [[9866, 'High School/GED/Equivalent'], [90, 'Associate'], [91, 'Bachelor'], [9867, 'Masters/MBA'], [9868, 'Other Advanced Degree (PhD, JD, MD, etc.)'], [9869, 'Other Degree (Not Listed)'], [3262020, 'None']];

const sections = [
  { id: 173, title: '', items: [
    { id: 313, label: 'Salutation', kind: 'SalutationField', options: [[1, 'Mr.'], [2, 'Ms.'], [3, 'Mrs.'], [6, 'Mx.'], [4, 'Dr.'], [5, 'Prof.']], required: true },
    { id: 174, label: 'First name', autocomplete: 'given-name', required: true }, { id: 175, label: 'Last name', autocomplete: 'family-name', required: true },
    { id: 176, label: 'Email', type: 'email', kind: 'EmailField', autocomplete: 'email', required: true }, { id: 177, label: 'Phone', type: 'tel', autocomplete: 'tel' },
    { id: 178, label: 'Current Position', autocomplete: 'organization-title' }, { id: 179, label: 'Employer', autocomplete: 'organization' },
    country, { id: 181, label: 'State / Province', kind: list, autocomplete: 'address-level1', options: [] }, { id: 180, label: 'City', kind: 'CityField', autocomplete: 'address-level2' },
    { id: 183, label: 'Work history', columns: [{ column: 1, label: 'Company' }, { column: 2, label: 'Position title' }, { column: 6, label: 'Is current position?', kind: list, options: yesNo }, { column: 4, label: 'Start date', ...month }, { column: 5, label: 'End date', ...month }] },
    { id: 184, label: 'Education history', columns: [{ column: 1, label: 'Degree name' }, { column: 2, label: 'Type of Degree', kind: list, options: DEGREES }, { column: 3, label: 'School Name' }, { column: 4, label: 'Graduation Year', ...month }] },
    upload ] },
  { id: 713, title: '', items: [privacy] } ];

const names = { salutation: 313, firstName: 174, lastName: 175, email: 176, phone: 177, position: 178, employer: 179, country: 182, state: 181, city: 180, resume: 339, acknowledged: 185,
  job0Company: '183-1-0', job0Title: '183-2-0', job0Current: '183-6-0', job0Start: '183-4-0', job0End: '183-5-0', school0Degree: '184-1-0', school0Type: '184-2-0', school0Name: '184-3-0', school0End: '184-4-0' };

const states = `<script>{
  const country = document.querySelector('.countryFieldSelect[data-country-type="1"]'), state = document.getElementById('181');
  const option = (value, label) => { const o = document.createElement('option'); o.setAttribute('class', 'WizardFieldInput'); o.value = value; o.textContent = label; return o; };
  const only = (label) => { while (state.firstChild) state.removeChild(state.lastChild); const o = option('', label); o.setAttribute('selected', 'selected'); state.append(o); };
  const show = (found) => { only('Select an option'); for (const s of found) state.append(option(s.value, s.text)); if (found.length) state.removeAttribute('disabled'); else { state.setAttribute('disabled', true); only('Not required'); } };
  show([]);
  country.addEventListener('change', async () => { if (!country.value) return show([]); const r = await fetch('/careers/_wizardPortalLocationsSearchApi/byCountry', { method: 'POST', body: JSON.stringify({ fieldId: '181', target: 'state', criteria: { country: country.value } }) }); show((await r.json()).results); });
}</script>`;

const contact = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: '5125550143', position: 'Senior Data Analyst', employer: 'Northwind Analytics', country: 'United States', city: 'Austin' };
const rows = { job0Company: 'Northwind Analytics', job0Title: 'Senior Data Analyst', job0Current: 'Yes', job0Start: '2021-03', school0Degree: 'Master of Science', school0Type: 'Masters/MBA', school0Name: 'University of Texas at Austin', school0End: '2018-05' };

export default {
  name: 'Avature — short form: blocks named only by a paragraph, states after the country, privacy box ticked by the site',
  url: 'https://acmevets.avature.net/careers/Register?jobId=28001',
  page: wizard({ sections, names, title: 'Data Analyst', company: 'Acme Vets', extra: states }),
  routes: { '/careers/_wizardPortalLocationsSearchApi/byCountry': (req) => ({ delay: 500, type: 'application/json', body: JSON.stringify({ results: JSON.parse(req.postData()).criteria.country === '231' ? STATES : [] }) }) },
  // Where the employer is, nothing on the page tells: the phone number may have its country code.
  expect: { ...contact, phone: /^(\+1)?5125550143$/, state: 'Texas', ...rows, school0Degree: /^Master of Science/, resume: RESUME.fileName, acknowledged: 'yes' },
  blank: ['salutation', 'job0End'],
  human: async (page) => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-test-')), RESUME.fileName);
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    await enterAll(page, names, contact);
    await page.waitForFunction(() => !document.getElementById('181').disabled);
    await enterAll(page, names, { state: 'Texas', ...rows });
    const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('[id="339"]')]);
    await chooser.accept([file]);
  },
};
