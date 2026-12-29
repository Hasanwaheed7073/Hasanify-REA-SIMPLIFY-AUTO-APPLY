/**
 * Naukri (www.naukri.com/job-listings-<job>-<company>-<place>-<years>-<number>). FROM MEMORY: the site turned our visit away and one applies
 * with an account only. What is known from public descriptions and open-source tools, not checked: "Apply" opens a drawer in which a chat
 * asks the employer's questions one by one; choices are radio buttons under the last message, words go into a contenteditable box
 * ("Type message here..."), each answer is handed over with "Save"; pay is asked "in Lacs per annum", that is in 100,000 rupees; the
 * header holds the site's own search ("Enter keyword / designation / companies").
 */
import { appPage } from '../../harness/pages.mjs';
import { poll, press, sleep } from '../fountain/_tools.mjs';

const page = (turns) => () => appPage(`
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const TURNS = ${JSON.stringify(turns)};
function Drawer({ done }) {
  const [n, setN] = useState(0), [log, setLog] = useState([]), [pick, setPick] = useState(''), box = useRef(null), ask = TURNS[n]; window.__turn = n;
  const save = () => { const said = ask?.options ? pick : box.current.textContent.trim(); if (!said) return; window.__said = { ...window.__said, [ask.key]: said }; setLog([...log, { bot: ask.text }, { me: said }]); setPick(''); if (box.current) box.current.textContent = ''; setTimeout(() => setN(n + 1), 350); };
  window.__open = () => (ask?.options ? pick : box.current?.textContent.trim()) ?? '';
  return <div className="chatbot_Drawer chatbot_right"><div className="chatbot_DrawerContentWrapper"><div className="chatbot_Nav"><span>Copper Kettle Systems</span><span className="crossIcon" onClick={done}></span></div>
    <div className="chatbot_MessageContainer"><ul><li className="botItem chatbot_ListItem"><div className="botMsg msg"><div><span>Hi Jordan, thank you for showing interest. Kindly answer all the recruiter's questions to apply for the job.</span></div></div></li>
      {log.map((l, i) => <li key={i} className={(l.bot ? 'botItem' : 'userItem') + ' chatbot_ListItem'}><div className={(l.bot ? 'botMsg' : 'userMsg') + ' msg'}><div><span>{l.bot ?? l.me}</span></div></div></li>)}
      {ask ? <li className="botItem chatbot_ListItem"><div className="botMsg msg"><div><span>{ask.text}</span></div></div></li> : <li className="botItem chatbot_ListItem"><div className="botMsg msg"><div><span>Thank you for your responses.</span></div></div></li>}</ul></div>
    {ask && <div className="chatbot_InputContainer footerWrapper">{ask.options
      ? <div className="singleselect-radiobutton"><div className="singleselect-radiobutton-container">{ask.options.map((o) => <div className="ssrc__radio-btn-container" key={o}><input className="ssrc__radio" type="radio" id={o} name={'radio' + n} value={o} checked={pick === o} onChange={() => setPick(o)} /><label className="ssrc__label" htmlFor={o}>{o}</label></div>)}</div></div>
      : <div className="chatbot_InputWrapper"><div className="chatbot_SendMessageContainer"><div className="textAreaWrapper"><div ref={box} className="textArea" contentEditable suppressContentEditableWarning spellCheck={false} data-placeholder="Type message here..." id={'userInput__' + n + 'InputBox'}></div></div></div></div>}
      <div className="sendMsgbtn_container"><div className="send"><div className="sendMsg" tabIndex={0} onClick={save}>Save</div></div></div></div>}</div></div>;
}
function Page() {
  const [open, setOpen] = useState(false), [q, setQ] = useState('data analyst'), [where, setWhere] = useState(''); window.__search = { q, where };
  return <div><header><a href="/">naukri.com</a><div className="nI-gNb-search-bar"><div className="nI-gNb-sb__keywords"><input className="suggestor-input" placeholder="Enter keyword / designation / companies" type="text" maxLength="250" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="nI-gNb-sb__locations"><input className="suggestor-input" placeholder="Enter location" type="text" maxLength="250" autoComplete="off" value={where} onChange={(e) => setWhere(e.target.value)} /></div><button className="nI-gNb-sb__icon-wrapper"><span>Search</span></button></div></header>
    <main><section><h1 className="styles_jd-header-title">Data Analyst</h1><div className="styles_jd-header-comp-name"><a href="/copper-kettle-systems-jobs">Copper Kettle Systems</a></div><p>2 - 5 years · Not Disclosed · Bengaluru</p><button id="apply-button" onClick={() => setOpen(true)}>Apply</button><button>Save</button></section>
      <section><h2>Job description</h2><p>Keep our numbers right and explain them to people who cook.</p></section></main>{open && <Drawer done={() => setOpen(false)} />}</div>;
}
window.__answers = () => ({ ...window.__said, open: window.__open?.() ?? '', search: window.__search.q, where: window.__search.where });
createRoot(document.getElementById('app')).render(<Page />);`, {
  title: 'Data Analyst - Bengaluru - Copper Kettle Systems - 2 to 5 years of experience', body: '<div id="app"></div>',
  head: '<style>body{font:15px sans-serif;margin:16px}.nI-gNb-search-bar{display:flex;gap:8px}.chatbot_Drawer{position:fixed;right:0;top:0;width:420px;height:100%;background:#fff;border-left:1px solid #999;padding:12px}ul{list-style:none;padding:0}.msg{background:#eef;padding:8px;border-radius:8px;margin:6px 0}.userMsg{background:#dfd;text-align:right}.textArea{min-height:34px;border:1px solid #888;padding:6px}.textArea:empty::before{content:attr(data-placeholder);color:#888}.sendMsg{display:inline-block;background:#275df5;color:#fff;padding:8px 18px;margin-top:8px;cursor:pointer}.ssrc__radio-btn-container{display:inline-block;margin-right:12px}</style>',
});

const NOTICE = { key: 'notice', text: 'What is your notice period?', options: ['15 Days or less', '1 Month', '2 Months', '3 Months', 'More than 3 Months', 'Serving Notice Period'] };
const PAY = { key: 'pay', text: 'What is your expected CTC in Lacs per annum?' };
const url = 'https://www.naukri.com/job-listings-data-analyst-copper-kettle-systems-bengaluru-2-to-5-years-291226000123';
const start = async (p) => { await p.click('#apply-button'); await sleep(250); };
const choose = async (p, text) => { await press(p, '.ssrc__label', text); await press(p, '.sendMsg', 'Save'); await poll(() => p.evaluate(() => window.__turn > 0), 4000); await sleep(100); };

export default [
  {
    name: 'Naukri — the drawer asks for the pay in Lacs', url, page: page([PAY]), expect: { search: 'data analyst' }, blank: ['open', 'where'],
    before: (tab) => start(tab.page), human: start,
  },
  {
    name: 'Naukri — the drawer asks for the notice, the applicant answers something else', url, page: page([NOTICE, { key: 'python', text: 'How many years of experience do you have in Python?' }]), expect: { notice: '1 Month', search: 'data analyst' }, blank: ['open', 'where'],
    before: (tab) => start(tab.page), steps: async (tab, { check }) => { await check({ expect: { open: '15 Days or less' } }, 'notice'); await choose(tab.page, '1 Month'); await sleep(2500); await tab.fill(); },
    human: async (p) => { await start(p); await choose(p, '1 Month'); },
  },
];
