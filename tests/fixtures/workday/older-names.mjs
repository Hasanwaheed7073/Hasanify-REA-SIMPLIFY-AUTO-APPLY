import { htmlPage } from '../../harness/pages.mjs';

/**
 * The names Workday used until a few years ago (legalNameSection_firstName, phone-device-type, workExperience-1, …), as older
 * open-source fillers know them. FROM MEMORY: the site served in December 2026 no longer uses them. A guard, nothing more.
 * One job and one school are open and there is no "Add" button, although the profile has two of each.
 */
let n = 0;
const row = (name, label, control) => `<div data-automation-id="formField-${name}"><label for="input-${++n}">${label}<abbr title="required">*</abbr></label><div>${control(`id="input-${n}" data-automation-id="${name}"`)}</div></div>`;
const text = (name, label) => row(name, label, (a) => `<input type="text" ${a}>`);
const list = (name, label, options) => row(name, label, (a) => `<button type="button" aria-haspopup="listbox" value="" ${a} data-options="${options.join('|')}">Select One</button>`);
const date = (name, label, parts) => `<div data-automation-id="formField-${name}"><label>${label}</label><div data-automation-id="dateInputWrapper">${parts.map((p) => `<div data-automation-id="dateSection${p}"><input role="spinbutton" type="text" id="input-${++n}" data-automation-id="dateSection${p}-input" aria-label="${p}" size="4"></div>`).join('/')}</div></div>`;

const body = `<div data-automation-id="contactInformationPage">
  <div data-automation-id="legalNameSection"><h4>Legal Name</h4>${text('legalNameSection_firstName', 'First Name')}${text('legalNameSection_lastName', 'Last Name')}</div>
  <div data-automation-id="addressSection"><h4>Address</h4>${text('addressSection_addressLine1', 'Address Line 1')}${text('addressSection_city', 'City')}${list('addressSection_countryRegion', 'State', ['Arizona', 'Tennessee', 'Texas', 'Utah'])}${text('addressSection_postalCode', 'Postal Code')}</div>
  <div data-automation-id="phoneSection"><h4>Phone</h4>${list('phone-device-type', 'Phone Device Type', ['Home', 'Mobile', 'Work'])}${text('phone-number', 'Phone Number')}${text('phone-extension', 'Phone Extension')}</div></div>
<div data-automation-id="workExperienceSection"><h3>Work Experience</h3><div data-automation-id="workExperience-1"><h4>Work Experience 1</h4>
  ${text('jobTitle', 'Job Title')}${text('company', 'Company')}${text('location', 'Location')}${row('currentlyWorkHere', 'I currently work here', (a) => `<input type="checkbox" ${a}>`)}
  ${date('startDate', 'From', ['Month', 'Year'])}${date('endDate', 'To', ['Month', 'Year'])}${row('description', 'Role Description', (a) => `<textarea ${a}></textarea>`)}</div></div>
<div data-automation-id="educationSection"><h3>Education</h3><div data-automation-id="education-1"><h4>Education 1</h4>
  ${text('school', 'School or University')}${list('degree', 'Degree', ['Associate', 'Bachelors', 'Masters', 'Doctorate'])}${text('gpa', 'Overall Result (GPA)')}${date('firstYearAttended', 'From', ['Year'])}${date('lastYearAttended', 'To (Actual or Expected)', ['Year'])}</div></div>`;

const page = htmlPage(`<style>[role=listbox]{position:absolute;background:#fff;border:1px solid;margin:0;padding:0;list-style:none} li{padding:6px}</style>${body}<script>
  const known = {}; // what the site has been told: a value counts once its box reports a change
  const name = (el) => { const f = el.closest('[data-automation-id^=formField-]').dataset.automationId.slice(10), p = /dateSection(\\w+)-input/.exec(el.dataset.automationId); return p ? f + p[1] : f; };
  addEventListener('change', (e) => { known[name(e.target)] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; });
  addEventListener('click', (e) => {
    const b = e.target.closest('button[aria-haspopup]'); document.querySelector('ul[role=listbox]')?.remove();
    if (!b) return;
    const r = b.getBoundingClientRect(), ul = document.createElement('ul'); ul.setAttribute('role', 'listbox'); ul.style.left = r.left + scrollX + 'px'; ul.style.top = r.bottom + scrollY + 'px';
    for (const t of b.dataset.options.split('|')) { const li = document.createElement('li'); li.setAttribute('role', 'option'); li.textContent = t; li.onclick = () => { b.textContent = t; known[name(b)] = t; }; ul.append(li); }
    document.body.append(ul);
  });
  window.__answers = () => ({ ...known });
</script>`);

export default {
  name: 'Workday — older names of sections and fields (from memory)',
  url: 'https://acme.wd1.myworkdayjobs.com/en-US/Careers/job/Austin-TX/Senior-Data-Analyst_R-1042/apply/applyManually',
  page,
  async human(p) {
    const box = (f, inner = 'input, textarea') => `[data-automation-id="formField-${f}"] ${inner.split(', ').join(`, [data-automation-id="formField-${f}"] `)}`;
    for (const [f, v] of Object.entries({ legalNameSection_firstName: 'Jordan', legalNameSection_lastName: 'Testwell', addressSection_addressLine1: '1200 Barton Springs Rd', addressSection_city: 'Austin', addressSection_postalCode: '78704', 'phone-number': '5125550143',
      jobTitle: 'Senior Data Analyst', company: 'Northwind Analytics', location: 'Austin, TX', description: 'Built dashboards and forecasting models for the retail team.', school: 'University of Texas at Austin', gpa: '3.8', firstYearAttended: '2016', lastYearAttended: '2018' })) await p.type(box(f), v);
    for (const [part, v] of [['Month', '03'], ['Year', '2021']]) await p.type(`[data-automation-id=formField-startDate] [data-automation-id=dateSection${part}-input]`, v);
    await p.click(box('currentlyWorkHere'));
    for (const [f, t] of [['addressSection_countryRegion', 'Texas'], ['phone-device-type', 'Mobile'], ['degree', 'Masters']]) { await p.click(box(f, 'button')); await (await p.waitForSelector(`::-p-xpath(//li[text()="${t}"])`)).click(); }
  },
  expect: {
    legalNameSection_firstName: 'Jordan', legalNameSection_lastName: 'Testwell', addressSection_addressLine1: /^1200 Barton Springs Rd(?:, Apt 4B)?$/, addressSection_city: 'Austin', addressSection_countryRegion: 'Texas', addressSection_postalCode: '78704', 'phone-device-type': 'Mobile', 'phone-number': /^\(?512\)?[- ]?555-?0143$/,
    jobTitle: 'Senior Data Analyst', company: 'Northwind Analytics', location: 'Austin, TX', currentlyWorkHere: 'true', startDateMonth: /^0?3$/, startDateYear: '2021', description: 'Built dashboards and forecasting models for the retail team.',
    school: 'University of Texas at Austin', degree: 'Masters', gpa: '3.8', firstYearAttendedYear: '2016', lastYearAttendedYear: '2018',
  },
  blank: ['phone-extension', 'endDateMonth', 'endDateYear'],
};
