/**
 * Homebase (app.joinhomebase.com/loc/<place>/job/<job>-<id>): hiring page of small shops and cafés. Rebuilt from the live DOM of two jobs
 * (Dec 2026), filled there too. One page: the job, then "Apply to this job" at its foot. Material UI; the label is an own element above
 * the box; what is typed is repeated in a <span> behind the box; the phone box masks its number and hands on the bare digits; two boxes
 * for job alerts are ticked by the site, and that is left alone; the resume goes into a hidden file input behind a line of text.
 */
import { appPage } from '../../harness/pages.mjs';
import { readAs, retype, sleep, write } from '../fountain/_tools.mjs';
import { resumeFile } from '../harri/_apply.mjs';

const at = (place, job) => `https://app.joinhomebase.com/loc/${place}/job/${job}`;
const page = ({ job, company, place, notice }) => () => appPage(`
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Box, Button, Checkbox, Divider, FormControl, FormControlLabel, InputLabel, TextField, Typography } from '@mui/material';

const masked = (n) => (n.length > 6 ? '(' + n.slice(0, 3) + ') ' + n.slice(3, 6) + '-' + n.slice(6) : n.length > 3 ? '(' + n.slice(0, 3) + ') ' + n.slice(3) : n);
function Line({ id, name, label, value, onChange, touched, onBlur, type = 'text', mode = type, placeholder }) {
  const wrong = touched && !value;
  return <FormControl><Box><Box><InputLabel htmlFor={id} shrink required sx={{ position: 'static', transform: 'none' }}><Typography component="p" className="required">{label}</Typography></InputLabel></Box>
    <Box><TextField id={id} name={name} type={type} fullWidth required error={wrong} placeholder={placeholder} aria-describedby={id + '-helper'} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}
      slotProps={{ htmlInput: { inputMode: mode } }} label="" /><span style={{ position: 'absolute', visibility: 'hidden' }}>{value}</span><div>{wrong ? 'This field is required' : ''}</div></Box></Box></FormControl>;
}
function Page() {
  const [v, set] = useState({ firstName: '', lastName: '', email: '', phone: '', zip: '', jobAlertsRole: true, jobAlertsLocation: true, lieDetectorNoticeAcknowledged: false }), [touched, touch] = useState({}), [file, setFile] = useState(null);
  const box = useRef(null), form = useRef(null); window.__v = v; window.__file = file;
  const line = (name, label, more = {}) => <Line id={':r' + name + ':'} name={name} label={label} value={v[name]} touched={touched[name]} onChange={(x) => set((s) => ({ ...s, [name]: x }))} onBlur={() => touch((s) => ({ ...s, [name]: true }))} {...more} />;
  const tick = (name, words) => <FormControlLabel control={<Checkbox name={name} value="true" checked={v[name]} onChange={(e) => { const on = e.target.checked; set((s) => ({ ...s, [name]: on })); }} />} label={<Typography component="p">{words}</Typography>} />;
  return <div><Typography variant="h1">${job}</Typography><Button variant="contained" onClick={() => form.current.scrollIntoView()}>Apply</Button><a href="/cmp/${place}"><span>${company}</span></a><p>Posted 5 days ago</p><Divider />
    <p>$14 per hour</p><p>Part-time • Weekdays</p><p>Mornings and Afternoons</p><h2>Job description</h2><p>Serve our guests, keep the counter clean and help the team where it is needed.</p>
    <div id="jobRequestApplicationForm" ref={form}><h2>Apply to this job</h2><p>Just fill out the fields below to apply</p><Divider />
      <form action="#" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}>
        <div>{line('firstName', 'First name')}{line('lastName', 'Last name')}</div><div>{line('email', 'Email', { type: 'email' })}</div>
        <div>{line('phone', 'Phone', { type: 'tel', placeholder: '(___) ___-____', value: masked(v.phone), onChange: (x) => { const n = x.replace(/[^0-9]/g, ''); set((s) => ({ ...s, phone: (n.length === 11 && n[0] === '1' ? n.slice(1) : n).slice(0, 10) })); } })}{line('zip', 'Zip code')}</div>
        <div>{tick('jobAlertsRole', 'Receive alerts for more ${job} jobs in Milwaukee')}{tick('jobAlertsLocation', 'Receive alerts for more jobs from ${company}')}</div>
        ${notice ? `<div>{tick('lieDetectorNoticeAcknowledged', 'I have read and understood the notice about lie detector tests.')}</div>` : ''}
        <div><input ref={box} type="file" accept=".doc,.docx,.pdf,.txt" style={{ display: 'none' }} onChange={(e) => { setFile(e.target.files[0] ?? null); window.__uploads = (window.__uploads || 0) + 1; }} />
          <div><p className="JobPage__resume-link" style={{ cursor: 'pointer' }} onClick={() => box.current.click()}>{file ? file.name : 'Upload resume (optional)'}</p><p>We accept .pdf, .doc, .docx, or .txt (max 10MB)</p></div></div>
        <Button variant="contained" type="submit"><span>Submit application</span></Button></form></div></div>;
}
window.__answers = () => { const v = window.__v; return { ...v, jobAlertsRole: v.jobAlertsRole ? 'on' : 'off', jobAlertsLocation: v.jobAlertsLocation ? 'on' : 'off', lieDetectorNoticeAcknowledged: v.lieDetectorNoticeAcknowledged ? 'yes' : '', resume: window.__file?.name ?? '' }; };
createRoot(document.getElementById('react-app-root')).render(<Page />);`, {
  title: `Apply for the ${job} job`, body: '<div class="global-wrapper"><div class="body-container body-content"><div class="js-flash-notice" id="notice"></div><div class="main-wrapper"><div id="react-app-root"></div></div></div></div>',
  head: `<meta property="og:site_name" content="Homebase"><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'JobPosting', title: job, hiringOrganization: { '@type': 'Organization', name: company } })}</script>`,
});

const cafe = { job: 'Barista', company: 'Copper Kettle Coffee', place: 'copper-kettle-coffee' };
const PERSON = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: '5125550143', zip: '78704', resume: 'Jordan_Testwell_Resume.pdf' };
const ALERTS = { jobAlertsRole: 'on', jobAlertsLocation: 'on' }; // as the site set them
const hand = async (p) => {
  for (const [name, text] of [['firstName', 'Jordan'], ['lastName', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['phone', '5125550143'], ['zip', '78704']]) await write(p, `input[name="${name}"]`, text);
  await (await p.$('input[type="file"]')).uploadFile(resumeFile()); await sleep(60);
};
/** The applicant goes by another name, wants no phone calls and no alerts. */
const change = async (p) => { await retype(p, 'input[name="firstName"]', 'Jo'); await retype(p, 'input[name="phone"]', ''); await p.click('input[name="jobAlertsRole"]'); await sleep(80); };

export default [
  { name: 'Homebase — application under the job', url: at(cafe.place, 'barista-9x2z4j'), page: page(cafe), expect: { ...PERSON, ...ALERTS }, human: hand },
  {
    name: 'Homebase — which job at which employer', url: at(cafe.place, 'barista-9x2z4j'), page: page(cafe), expect: { firstName: 'Jordan' }, human: hand,
    steps: (tab, { problems }) => readAs(tab, problems, { company: 'Copper Kettle Coffee', title: 'Barista', ats: 'Homebase' }),
  },
  {
    name: 'Homebase — the applicant\'s corrections stay, a notice to acknowledge is left', url: at('sunny-side-diner-12', 'line-cook-4bl88m'), page: page({ job: 'Line Cook', company: 'Sunny Side Diner', place: 'sunny-side-diner-12', notice: true }),
    expect: { ...PERSON, firstName: 'Jo', phone: '', jobAlertsRole: 'off', jobAlertsLocation: 'on' }, blank: ['lieDetectorNoticeAcknowledged'],
    steps: async (tab, { check, problems }) => {
      await check({ expect: { ...PERSON, ...ALERTS } }, 'filled'); await change(tab.page); await sleep(10500); await tab.fill();
      const n = await tab.page.evaluate(() => window.__uploads); if (n !== 1) problems.push(`the resume was handed over ${n} times`);
    },
    human: async (p) => { await hand(p); await change(p); },
  },
];
