import { appPage } from '../../harness/pages.mjs';

/**
 * The months of a job in one control for two dates, the real libraries: Ant Design (typed, counts only when both ends are there) and
 * React Aria (month, day and year of both ends are parts of one box, all under the same name).
 */
const past = { experience: [{ company: 'Contoso Retail', title: 'Data Analyst', location: 'Dallas, TX', employmentType: 'Full-time', startDate: '2018-06', endDate: '2021-02', current: false, description: 'Owned weekly sales reporting.' }] };
const page = (imports, control, read) => () => appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; ${imports}
function App() { const [v, set] = useState({ company: '', title: '' }), [range, setRange] = useState(null); window.__answers = () => ({ ...v, from: ${read('0', 'start')} ?? '', to: ${read('1', 'end')} ?? '' });
  const box = (k, label) => <div className="field"><label htmlFor={k}>{label}</label><input id={k} value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></div>;
  return <form><h2>Work experience</h2>{box('company', 'Company')}{box('title', 'Job title')}<div className="field">${control}</div></form>; }
createRoot(document.getElementById('root')).render(<App />);`);
const base = { url: 'https://careers.acme.example/apply/52', profile: past, expect: { company: 'Contoso Retail', title: 'Data Analyst', from: /^2018-06/, to: /^2021-02/ } };
const names = async (page) => { for (const [id, text] of [['company', 'Contoso Retail'], ['title', 'Data Analyst']]) { await page.click(`#${id}`); await page.keyboard.type(text); } };
const ant = (props, dates) => ({
  ...base, page: page(`import { DatePicker } from 'antd';`, `<label>Employment dates *</label><DatePicker.RangePicker value={range} onChange={setRange} ${props} />`, (i) => `range?.[${i}]?.format('YYYY-MM-DD')`),
  human: async (page) => { await names(page); await page.click('.ant-picker-input input'); for (const date of dates) { await page.keyboard.type(date); await page.keyboard.press('Enter'); await new Promise((r) => setTimeout(r, 150)); } },
});

export default [
  { name: 'Generic — the months of a job, Ant Design', ...ant('picker="month"', ['2018-06', '2021-02']) },
  { name: 'Generic — the first and the last day of a job, Ant Design', ...ant('', ['2018-06-01', '2021-02-01']) },
  { name: 'Generic — the first and the last day of a job, React Aria', ...base,
    page: page(`import { DateRangePicker, Label, Group, DateInput, DateSegment, Button } from 'react-aria-components';`,
      `<DateRangePicker value={range} onChange={setRange}><Label>Employment dates</Label><Group><DateInput slot="start">{(s) => <DateSegment segment={s} />}</DateInput><span aria-hidden="true">–</span><DateInput slot="end">{(s) => <DateSegment segment={s} />}</DateInput><Button>▼</Button></Group></DateRangePicker>`,
      (i, end) => `range?.${end}?.toString()`),
    human: async (page) => { await names(page); await page.click('[data-type="month"]'); await page.keyboard.type('0601201802012021'); } },
];
