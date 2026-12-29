/** Homerun's first step with every box an employer can switch on: two address lines under one label, a photo, education and experience as free text. */
import { pickResume } from '../bamboohr/_person.mjs';
import { BASIC, by, homerun } from './_apply.mjs';

const page = homerun({
  company: 'Acme Library Fund', title: 'Data Analyst', photo: true,
  personal: [...BASIC, { name: 'date_of_birth', label: 'Date of birth', required: true, placeholder: 'dd-mm-yyyy' }, { name: 'address', second: 'address2', label: 'Address', required: true }, { name: 'city', label: 'City', required: true }, { name: 'country', label: 'Country', required: true },
    { name: 'phone_number', label: 'Telephone number', required: true, type: 'tel' }, { name: 'website', label: 'Personal website', late: true }, { name: 'linkedin', label: 'LinkedIn', late: true }],
  areas: [{ name: 'education', label: 'Education', required: true }, { name: 'experience', label: 'Experience' }],
  questions: [{ key: 'why', id: 2339652, kind: 'area', label: 'Motivational letter: Why do you want to work here?' }],
});

const me = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone_number: /5125550143$/, country: 'United States', website: 'https://jordan.example.com', resume: 'Jordan_Testwell_Resume.pdf' };

export default [{
  name: 'Homerun — first step: two address lines under one label, photo, education and experience as text',
  url: 'https://acme-library.homerun.co/data-analyst/en/apply',
  page,
  expect: {
    ...me, city: 'Austin', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example',
    // The street once: "1200 Barton Springs Rd" + "Apt 4B", or both in the first box and the second one empty.
    address: /^1200 Barton Springs Rd(?:, Apt 4B)?$/,
    address2: (v) => !v || v === 'Apt 4B',
    // Two empty text areas. What the profile says about them is welcome, blank is fine too.
    education: (v) => !v || /University of Texas/.test(v), experience: (v) => !v || /Northwind/.test(v),
    step: '1',
  },
  blank: ['date_of_birth', 'photo', 'why', 'trap', 'robot'],
  async steps(tab, { problems }) {
    const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
    if (info.company !== 'Acme Library Fund' || info.title !== 'Data Analyst' || info.ats !== 'Homerun') problems.push(`the page is read as ${JSON.stringify(info)}`);
  },
  async human(p) {
    for (const [k, v] of Object.entries({ first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', address: '1200 Barton Springs Rd', address2: 'Apt 4B', city: 'Austin', country: 'United States', phone_number: '5125550143', website: 'https://jordan.example.com', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example' })) await by.type(p, k, v);
    await pickResume(p, '#resume_files');
    await new Promise((r) => setTimeout(r, 600));
  },
}, {
  name: 'Homerun — what the applicant changed or cleared stays that way, also after going to the next step and back',
  url: 'https://acme-library.homerun.co/data-analyst/en/apply',
  page,
  expect: { ...me, city: 'Dallas', linkedin: '', step: '1' },
  blank: ['date_of_birth', 'photo', 'why'],
  async steps(tab, { check }) {
    const p = tab.page;
    await check({ expect: { city: 'Austin', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example' } }, 'filled');
    await p.click('#city', { count: 3 }); await p.keyboard.type('Dallas');
    await p.click('#linkedin', { count: 3 }); await p.keyboard.press('Backspace');
    await new Promise((r) => setTimeout(r, 1200));
    await tab.fill();
    await check({ expect: { city: 'Dallas', linkedin: '' } }, 'pressed again');
    await by.next(p); await tab.settle({ quiet: 1500 });
    await p.click('.tab-pane.active .prev'); await tab.settle({ quiet: 2500 });
  },
  async human(p) {
    for (const [k, v] of Object.entries({ first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', city: 'Dallas', country: 'United States', phone_number: '5125550143', website: 'https://jordan.example.com' })) await by.type(p, k, v);
    await pickResume(p, '#resume_files');
    await new Promise((r) => setTimeout(r, 600));
    await by.next(p); await p.click('.tab-pane.active .prev');
  },
}];
