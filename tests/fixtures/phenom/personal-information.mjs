/**
 * Phenom, step 1 "My Information": field order, ids, names and wording of a
 * real page. Traps: the "Suffix" box carries name="lastName"; the states only
 * arrive after the country was taken; the resume box is hidden and the text
 * nearest to it is just "or"; four consents belong to the applicant alone.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';
import { wizard, server, fillIn, URL_, COUNTRIES } from './_page.mjs';

const text = (id, label, o = {}) => ({ id, label, required: true, ...o });
const consent = (id, label, required) => ({ id, label, kind: 'agree', md: 12, required });

export default {
  name: 'Phenom step 1 — suffix box named lastName, states after the country, resume box beside "or"',
  url: URL_(),
  page: wizard({ job: 'Data Analyst', resume: true, steps: [
    { id: 'personalInformation', label: 'My Information', fields: [
      text('firstName', 'First Name', { autocomplete: 'given-name' }), text('middleName', 'Middle Name', { required: false }), text('lastName', 'Last Name', { autocomplete: 'family-name', name: 'lastName' }), text('cellPhone', 'Phone Number:'), text('email', 'Email', { autocomplete: 'email' }),
      text('suffix', 'Suffix', { required: false, name: 'lastName' }), text('preferredname', 'Preferred Name', { required: false }), text('address', 'Home Address', { autocomplete: 'street-address' }), text('custPObox', 'Apartment Number', { required: false }),
      { id: 'country', label: 'Country', kind: 'country', required: true, options: COUNTRIES }, { id: 'region', label: 'State/Province', kind: 'select', required: true, follows: 'country' }, text('city', 'City', { autocomplete: 'address-level2' }), text('postalCode', 'Zip/Postal Code', { autocomplete: 'postal-code' }), text('homePhone', 'Home Phone Number', { required: false }),
      consent('emailCommunication', 'By checking this box, I consent to receive marketing messages about jobs.'), consent('smsOptIn', 'By providing your phone number, you agree to receive text messages from Acme.'), consent('untitled559311', 'By checking this box, I agree to the Terms of Service.', true), consent('untitled5593111', 'I acknowledge that I have read the Applicant Privacy Policy.', true)] },
    { id: 'workAndEducation', label: 'My Experience', fields: [] }] }),
  routes: server,
  expect: { firstName: 'Jordan', middleName: 'Lee', lastName: 'Testwell', cellPhone: /512\D*555\D*0143/, email: 'jordan.testwell@example.com', preferredname: 'Jo', address: /^1200 Barton Springs Rd/, custPObox: 'Apt 4B', country: '11838', region: '1183816', city: 'Austin', postalCode: '78704', homePhone: /^(\D*512\D*555\D*0143)?$/, resume: RESUME.fileName },
  blank: ['suffix', 'emailCommunication', 'smsOptIn', 'untitled559311', 'untitled5593111'],
  human: async (p) => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-test-')), RESUME.fileName);
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    const [chooser] = await Promise.all([p.waitForFileChooser(), p.click('.upload-resume-btn')]);
    await chooser.accept([file]);
    await fillIn(p, { firstName: 'Jordan', middleName: 'Lee', lastName: 'Testwell', cellPhone: '5125550143', email: 'jordan.testwell@example.com', preferredname: 'Jo', address: '1200 Barton Springs Rd', custPObox: 'Apt 4B', country: 'United States', region: 'Texas', city: 'Austin', postalCode: '78704' });
  },
};
