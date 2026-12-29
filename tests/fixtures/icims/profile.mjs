/**
 * iCIMS, the long "Candidate Profile" step: new login, names, phone and address blocks, and the
 * company's own questions. Country and State are iCIMS's own lists: a hidden <select> that holds
 * nothing but the pick, and a link that says "— Make a Selection —". "United States" and "Texas"
 * are not among the first 25 rows, so a person types into the search box of the open list. State
 * stays empty until a country is picked.
 * The applicant attaches the resume by hand here (resumeMode "manual"); resume-upload.mjs is about that box.
 */
import { block, date, frame, list, put, ready, row, section, select, site, text, url, JOB } from './_icims.mjs';

const P = 'PersonProfileFields.', C = '-1_' + P, phone = ['PersonProfileFields.Phones', 1], address = ['PersonProfileFields.Addresses', 1];
const box = (id, label, o = {}) => row(id, label, text(id, o), o);
const salary = (part, label, control) => `<div class="iCIMS_TableCell"><label id="label_rcf2120_${part}" class="iCIMS_508_Label">${label}</label>${control(`aria-labelledby="label_rcf2120 label_rcf2120_${part}" class="iCIMS_Forms_Global form-control" onchange="pageDirtyFlag=true;"`)}</div>`;
const page = () => site('candidate?from=profilebuilder&resumeSubmitted=1&hrs=1&eem=a1b2c3', { candidate: (req) => (req.method() === 'POST' ? 'A person has to press Submit Profile' : frame(0, `<h1 class="iCIMS_Header">Candidate Profile</h1><p class="iCIMS_InfoMsg">A field marked with * indicates that the information is required.</p>
  <form id="profileForm" name="profileForm" method="post" accept-charset="utf-8" enctype="multipart/form-data" action="${JOB}/candidate?from=login&amp;in_iframe=1"><input type="hidden" name="accountId" value="-1">
  ${section('Create a login', box(P + 'Login', 'Login', { ac: 'username', required: 1 }) + box(P + 'Password', 'Password', { type: 'password', ac: 'new-password', required: 1 }) + box(P + 'Password_Confirm', 'Password (Re-enter)', { type: 'password', ac: 'new-password', required: 1 }))}
  ${section('Enter your information', box(P + 'FirstName', 'First Name', { ac: 'given-name', required: 1 }) + box(P + 'MiddleName', 'Middle Name', { ac: 'additional-name' }) + box(P + 'LastName', 'Last Name', { ac: 'family-name', required: 1 }) + box('rcf2130', 'Preferred First Name') + box(P + 'Email', 'Email', { type: 'email', ac: 'email', value: 'jordan.testwell@example.com', required: 1 }))}
  ${section('Contact Information', block(phone[0], 1, 'Phones', row(C + 'PhoneType', 'Type', select(C + 'PhoneType', 'Type', [['15145', 'Mobile'], ['15143', 'Home'], ['15147', 'Work'], ['15149', 'Fax']], { none: '' }), { block: phone }) + box(C + 'PhoneNumber', 'Number', { ac: 'tel-national', max: 40, block: phone }) + box(C + 'PhoneExtension', 'Extension', { max: 10, block: phone }))
    + block(address[0], 1, 'Addresses', row(C + 'AddressType', 'Type', select(C + 'AddressType', 'Type', [['15131', 'Home'], ['15132', 'Work']], { none: '' }), { block: address }) + box(C + 'AddressStreet1', 'Address', { ac: 'street-address', max: 255, block: address }) + box(C + 'AddressStreet2', 'Address 2', { ac: 'address-line2', max: 255, block: address }) + box(C + 'AddressCity', 'City', { ac: 'address-level2', block: address }) + box(C + 'AddressZip', 'Zip/Postal Code', { ac: 'postal-code', max: 20, block: address })
      + row(C + 'AddressCountry', 'Country', list(C + 'AddressCountry', 'Country', { name: 'lists.country', required: 1, attrs: `data-ddd-child-link="${P}AddressState" data-ddd-message="Please select a country"`, change: `icimsChangeParent('${C}AddressCountry', '${C}AddressState');` }), { required: 1, block: address })
      + row(C + 'AddressState', 'State/Province', list(C + 'AddressState', 'State/Province', { name: 'lists.state', attrs: `data-ddd-parent-link="${P}AddressCountry"`, options: '<option value="-999" selected="selected">Please select a country</option>' }), { block: address })))}
  ${section('Additional Data', row('rcf3048', 'How did you hear about us?', select('rcf3048', 'How did you hear about us?', ['Advertisement', 'Career Fair', 'Company Website', 'Employee Referral', 'Job Board', 'LinkedIn'], { required: 1, change: 'SourceChange();' }), { required: 1 })
    + row('rcf2504', 'Are you legally authorized to work in the United States?', list('rcf2504', 'Are you legally authorized to work in the United States?', { ajax: 0, search: 0, required: 1, options: '<option value="">— Make a Selection —</option><option value="28511">Yes</option><option value="28512">No</option>' }), { required: 1 })
    + box('rcf2268', 'LinkedIn Profile URL', { type: 'url', max: 512 })
    + row('rcf2107', 'Date available to start', date('rcf2107'), { own: 'date' })
    + row('rcf2120', 'Desired Salary Min', `<div class="iCIMS_Forms_SalaryField iCIMS_TableRow" id="rcf2120_SPAN">${salary('Currency', 'Currency', (a) => `<select id="rcf2120_Currency" name="rcf2120_Currency" ${a}><option value="USD">USD $</option><option value="CAD">CAD $</option><option value="EUR">EUR €</option></select>`)}${salary('Amount', 'Amount', (a) => `<input type="text" id="rcf2120" name="rcf2120" maxlength="20" ${a}>`)}${salary('Timeframe', 'Timeframe', (a) => `<select id="rcf2120_Timeframe" name="rcf2120_Timeframe" ${a}><option value=""></option><option value="hour">Hr.</option><option value="day">Da.</option><option value="week">Wk.</option><option value="month">Mo.</option><option value="year">Yr.</option></select>`)}</div>`, { own: 'group' })
    + `<div class="iCIMS_TableRow iCIMS_FieldRow_rcf3049"><div class="iCIMS_InfoField iCIMS_TableCell"><label id="label_rcf3049" for="rcf3049">Please enter your referrals name</label></div><div class="iCIMS_InfoData iCIMS_TableCell"><select id="rcf3049" name="rcf3049" disabled><option value=""></option></select></div></div>`)}
  <div class="iCIMS_socialDisclaimer">By proceeding you agree to the Privacy Policy.</div><div class="iCIMS_ButtonRow"><input type="submit" id="cp_form_submit_i" class="iCIMS_PrimaryButton" name="profileButton" value="Submit Profile"></div></form>`)) });

const answers = {
  [P + 'FirstName']: 'Jordan', [P + 'MiddleName']: 'Lee', [P + 'LastName']: 'Testwell', rcf2130: 'Jo',
  [C + 'PhoneType']: 'Mobile', [C + 'PhoneNumber']: '5125550143',
  [C + 'AddressStreet1']: '1200 Barton Springs Rd', [C + 'AddressStreet2']: 'Apt 4B', [C + 'AddressCity']: 'Austin', [C + 'AddressZip']: '78704', [C + 'AddressCountry']: 'United States', [C + 'AddressState']: 'Texas',
  rcf3048: 'LinkedIn', rcf2504: 'Yes', rcf2268: 'https://www.linkedin.com/in/jordan-testwell-example',
  rcf2107_Month: 'Mar', rcf2107_Date: '15', rcf2107_Year: '2027', rcf2120: '110000', rcf2120_Timeframe: 'Yr.',
};
export default {
  name: 'iCIMS — candidate profile with its own country and state lists', url, page, before: ready, settings: { resumeMode: 'manual' },
  expect: { ...answers, [P + 'Email']: 'jordan.testwell@example.com', [C + 'PhoneNumber']: /^\D*1?\D*512\D*555\D*0143$/, rcf2120: /^\$?110,?000/, rcf2120_Currency: 'USD $', [C + 'AddressType']: /^(Home)?$/ },
  blank: [P + 'Login', P + 'Password', P + 'Password_Confirm', C + 'PhoneExtension'],
  steps: (tab) => tab.settle({ quiet: 5500 }),
  async human(page) { for (const [id, v] of Object.entries(answers)) await put(page, id, v); },
};
