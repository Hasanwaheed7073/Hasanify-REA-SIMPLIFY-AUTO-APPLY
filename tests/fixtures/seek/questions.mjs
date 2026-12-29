/**
 * SEEK (www.seek.com.au/job/<number>/apply/role-requirements), step "Answer employer questions". FROM MEMORY: the site turned our visit
 * away and the application needs a login. Public knowledge, not checked: the address, the names of the four steps, the standard questions
 * and that pay is offered as "$60k … $140k". Everything around them is simplified (native lists, ticks and radio buttons under labels).
 * The point: the step names no country, only the address does. A salary in "$" is in Australian dollars here, the applicant's is in US
 * dollars; the right to work, the driving licence and the background check are for the applicant.
 */
import { appPage } from '../../harness/pages.mjs';
import { retype, sleep } from '../fountain/_tools.mjs';

const RIGHTS = ["I'm an Australian citizen", "I'm a permanent resident and/or New Zealand citizen", 'I have a family/partner visa with no restrictions', 'I have a student visa', 'I require sponsorship to work for a new employer'];
const PAY = ['$60k or less', '$70k', '$80k', '$90k', '$100k', '$110k', '$120k', '$130k', '$140k or more'];
const page = (extra = '') => () => appPage(`
import { useId, useState } from 'react';
import { createRoot } from 'react-dom/client';
function Pick({ label, options, value, onChange }) { const id = useId(); return <div><label htmlFor={id}><span>{label}</span></label><div><select id={id} value={value} onChange={(e) => onChange(e.target.value)}><option value="">Select an option</option>{options.map((o) => <option key={o} value={'A_' + options.indexOf(o)}>{o}</option>)}</select></div></div>; }
function Radios({ name, label, options, value, onChange }) { return <fieldset><legend><span>{label}</span></legend>{options.map((o, i) => <div key={o}><input type="radio" id={name + i} name={name} value={'A_' + i} checked={value === o} onChange={() => onChange(o)} /><label htmlFor={name + i}>{o}</label></div>)}</fieldset>; }
function Ticks({ name, label, options, value, onChange }) { return <fieldset><legend><span>{label}</span></legend>{options.map((o, i) => <div key={o}><input type="checkbox" id={name + i} name={name} value={'A_' + i} checked={value.includes(o)} onChange={(e) => onChange(e.target.checked ? [...value, o] : value.filter((x) => x !== o))} /><label htmlFor={name + i}>{o}</label></div>)}</fieldset>; }
const RIGHTS = ${JSON.stringify(RIGHTS)}, PAY = ${JSON.stringify(PAY)};
function Step() {
  const [d, set] = useState({ rights: '', pay: '', licence: '', check: '', languages: [], note: '' }), put = (k) => (v) => set((s) => ({ ...s, [k]: v })); window.__d = d;
  return <div><header><a href="/" aria-label="SEEK">SEEK</a><nav aria-label="Main"><a href="/">Job search</a> <a href="/profile/me">Profile</a> <a href="/career-advice/">Career advice</a></nav></header>
    <main><p>Applying for</p><h1>Data Analyst</h1><p>Copper Kettle Systems</p><a href="/job/81234567">View job description</a>
    <ol aria-label="Progress"><li>Choose documents</li><li aria-current="step">Answer employer questions</li><li>Update SEEK Profile</li><li>Review and submit</li></ol>
    <form noValidate onSubmit={(e) => { e.preventDefault(); window.__next = (window.__next || 0) + 1; }}><h2>Answer employer questions</h2>
      <Pick label="Which of the following statements best describes your right to work in Australia?" options={RIGHTS} value={d.rights} onChange={put('rights')} />
      <Pick label="What's your expected annual base salary?" options={PAY} value={d.pay} onChange={put('pay')} />
      <Radios name="q3" label="Do you have a current Australian driver's licence?" options={['Yes', 'No']} value={d.licence} onChange={put('licence')} />
      <Radios name="q4" label="Are you willing to undergo a pre-employment background check?" options={['Yes', 'No']} value={d.check} onChange={put('check')} />
      <Ticks name="q5" label="Which of the following languages are you fluent in?" options={['English', 'Mandarin', 'Cantonese', 'Italian']} value={d.languages} onChange={put('languages')} />${extra}
      <button type="button">Back</button> <button type="submit"><span>Continue</span></button></form></main></div>;
}
window.__answers = () => { const d = window.__d, text = (list, v) => (v ? list[Number(v.slice(2))] : ''); return { ...d, rights: text(RIGHTS, d.rights), pay: text(PAY, d.pay), languages: d.languages.join(', ') }; };
createRoot(document.getElementById('app')).render(<Step />);`, { title: 'Apply for Data Analyst | SEEK', body: '<div id="app"></div>', head: '<style>body{font:16px sans-serif;margin:24px;max-width:760px}form>div,fieldset{margin:16px 0}nav a{margin-right:12px}</style>' });

const url = 'https://www.seek.com.au/job/81234567/apply/role-requirements';
const LEFT = ['rights', 'pay', 'licence', 'check'];
/** As people do it with the keyboard: into the list, the first letters, on with Tab. */
const own = async (p) => { for (const [n, words] of [[1, 'I have a fam'], [2, '$130']]) { await p.focus(`form > div:nth-of-type(${n}) select`); await p.keyboard.type(words); await p.keyboard.press('Tab'); } await p.click('#q31'); await retype(p, '#note', 'JT'); };
const NOTE = `<div><label htmlFor="note">Preferred name for our badge</label><input id="note" value={d.note} onChange={(e) => put('note')(e.target.value)} /></div>`;
export default [
  { name: 'SEEK — employer questions: pay in Australian dollars, rights and checks are left', url, page: page(), expect: { languages: 'English' }, blank: LEFT, human: async (p) => { await p.click('#q50'); } },
  {
    name: 'SEEK — the applicant\'s own answers stay', url, page: page(NOTE), expect: { rights: RIGHTS[2], pay: '$130k', languages: 'English', licence: 'No', note: 'JT' }, blank: ['check'],
    steps: async (tab) => {
      await own(tab.page); await sleep(10500); await tab.fill();
    },
    human: async (p) => { await own(p); await p.click('#q50'); },
  },
];
