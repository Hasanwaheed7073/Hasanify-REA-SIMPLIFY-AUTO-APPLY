import { MONTHS, URL, US, application, checks, choose, list, radios, text, tick, yearsBack } from './_application.mjs';

/**
 * NEOGOV, steps "Additional" (certificates and licences, skills, languages) and "References", each with an entry the
 * applicant opened. A reference is somebody else: his name, title, e-mail, phone and address are never the
 * applicant's, although every box is called just like the applicant's own ("Name", "Email Address", "City"). Real:
 * the kinds of entries, "No Expiration", the levels of a skill, Personal/Professional. From memory: the boxes of an
 * entry and their words.
 */
const years = yearsBack(2036, 1970);
const entry = (name, inner) => `<li><div class="box-container edit-dialog"><div class="box"><div class="container-fluid">${inner}</div></div><div class="box box-last"><div class="form-actions"><button type="button" class="btn btn-app-primary" data-section-name="${name}">Save</button> <button type="button" class="btn btn-app-secondary" data-section-name="${name}">Cancel</button></div></div></div></li>`;
const section = (title, inner) => `<div class="section-container"><h3>${title}</h3><div class="items-list"><ul>${inner}</ul></div></div>`;
const date = (key, legend, months) => `<fieldset><legend>${legend}</legend><div class="row-fluid">${list(`${key}Month`, 'Month', months)}${list(`${key}Year`, 'Year', years)}</div></fieldset>`;
const next = '<div class="form-actions"><button type="button" class="btn btn-large btn-app-primary">Next</button></div>';

const additional = () => application('additional-info', `<div class="page-header"><h2>Additional Information</h2></div>
${section('Certificates and Licenses', entry('Certificates and Licenses', `<div class="row-fluid">${text('certType', 'Type', { required: true })}${text('certNumber', 'Number')}${text('certIssuedBy', 'Issued By')}${text('certSpecialization', 'Specialization')}</div>${date('certIssued', 'Date Issued', MONTHS)}${date('certExpires', 'Date Expires', [...MONTHS, 'No Expiration'])}`))}
${section('Skills', entry('Skills', `<div class="row-fluid">${text('skillName', 'Skill', { required: true })}</div><fieldset><legend>Experience</legend><div class="row-fluid">${text('expYears', 'Years')}${text('expMonths', 'Months')}</div></fieldset>${radios('level', 'Level', ['Beginner', 'Intermediate', 'Expert'])}`))}
${section('Languages', entry('Languages', `<div class="row-fluid">${text('language', 'Language', { required: true })}</div>${checks('ability', 'Ability', ['Speak', 'Read', 'Write'])}`))}${next}`);

const references = () => application('references', `<div class="page-header"><h2>References</h2></div><p class="description">Please give two people who know your work.</p>
${section('References', entry('References', `${radios('referenceType', 'Reference Type', ['Personal', 'Professional'])}<div class="row-fluid">${text('referenceName', 'Name', { required: true })}${text('referencePosition', 'Position/Title')}${text('referenceEmail', 'Email Address')}${text('referencePhone', 'Phone', { required: true })}${text('referenceAddress', 'Address')}${text('referenceCity', 'City')}${list('referenceState', 'State', US)}${text('referenceZip', 'Zip Code')}</div>`))}${next}`);

const oneOf = (...ok) => (v) => ok.includes(v);
export default [
  {
    name: 'NEOGOV — certificates, skills and languages', url: URL, page: additional,
    // The profile has one certificate (only its name), four skills and two languages. Leaving them to the applicant is fine too.
    expect: { certType: oneOf('', 'AWS Certified Data Analytics'), skillName: oneOf('', 'SQL', 'Python', 'Tableau', 'dbt'), language: oneOf('', 'English', 'Spanish') },
    blank: ['certNumber', 'certIssuedBy', 'certSpecialization', 'certIssuedMonth', 'certIssuedYear', 'certExpiresMonth', 'certExpiresYear', 'expYears', 'expMonths', 'level'],
    async human(page) { await page.type('#certType', 'AWS Certified Data Analytics'); await page.type('#skillName', 'SQL'); await page.type('#language', 'English'); await tick(page, 'ability', 'Speak'); },
  },
  {
    name: 'NEOGOV — a reference is not the applicant', url: URL, page: references, expect: { referenceName: '' },
    blank: ['referenceType', 'referenceName', 'referencePosition', 'referenceEmail', 'referencePhone', 'referenceAddress', 'referenceCity', 'referenceState', 'referenceZip'],
    async human(page) { await choose(page, 'referenceState', 'Ohio'); await choose(page, 'referenceState', 'Select'); }, // it can be used; what goes in is not known
  },
];
