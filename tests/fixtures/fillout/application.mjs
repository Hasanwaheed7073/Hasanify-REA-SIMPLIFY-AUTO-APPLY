/**
 * Fillout, three steps. The page around the form, the short answers, the hidden block with its samples of every kind, the
 * choices (Headless UI), the list (react-select) and the upload (FilePond) are copied from one live form; the libraries are the
 * real ones. From memory: the long answer, what an upload does, and how one step follows the other.
 *
 *  • A question is rich text in a <div class="ql-editor">, no <label>; the box has only aria-label, no name and no id.
 *  • Beside the form lies a block of zero size with a sample of each kind, among them a second "Email" box and a list and choices
 *    that are switched off. They are part of the builder and must stay empty.
 *  • The address holds no employer. The tab says what the employer called the form; the steps on top are bare numbers.
 *  • A step's button carries the employer's own words; the last step ends with "Thank you".
 */
import { appPage, libPage, styles } from '../../harness/pages.mjs';
import { cv, mustKnow, retype } from '../wordpress/_site.mjs';

const app = `
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Select from 'react-select';
import { RadioGroup } from '@headlessui/react';
const { FilePond } = window; // the classic script on the page: version 4, like the live form's

const Rich = ({ id, children }) => <div className="relative w-full"><div className="RichLabel__RequiredContainerStyle-sc-6a4e2d59-0 ixdSvO"><div color="rgba(23, 21, 21, 1)" className="MarkdownStyles__MarkdownContainerStyles-sc-df0e8e9c-0 crZyXr"><div className="relative"><div className="QuillStyles-sc-4ab54db7-0 dVDgeo"><div id={id} className="ql-editor block! w-full bg-none! shadow-none! border-none! p-0!">{children}</div></div></div></div></div></div>;
const Label = ({ id, q, req }) => <div className="w-full font-medium mb-[14px]"><div className="flex w-full justify-between items-center fillout-field-label"><Rich id={id + '-label'}><p>{q}{req && <span className="fillout-required-asterisk" aria-label="Required question" title="Required question"> *</span>}</p></Rich></div></div>;
const Fault = ({ id, q, text }) => <div className={'grid transition-[grid-template-rows] duration-150 ease-out ' + (text ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}><div className="overflow-hidden"><div className={'flex items-center mt-2 origin-left fillout-error-validation-message' + (text ? '' : ' opacity-0 scale-50')} role="alert" id={id + '-error-sub-label'}><div></div><span className="sr-only">{q}:</span>{text}</div></div></div>;
const Row = ({ kind, id, children }) => <div className="flex w-full relative sm:flex-row flex-col"><div className="w-full min-w-0"><div className="pl-5"><div className={'border-2 border-transparent pr-5 mt-1 fillout-field-' + kind} id={'widget-' + id}>{children}</div></div></div></div>;
const Short = ({ id, q, req, type = 'text', value, onChange, fault }) => <div className="flex flex-col"><Label id={id} q={q} req={req} /><div className="PrimaryColorFocus__InputTheming-sc-1ac64e73-7 gJXOOH"><div className="relative w-full ">{type !== 'text' && <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none pl-3"></div>}
  {type === 'long' ? <textarea className="shadow-xs block w-full rounded-sm border-gray-300 text-sm" rows={3} placeholder="" aria-label={q} aria-describedby={id + '-error-sub-label'} aria-required={!!req} value={value} onChange={(e) => onChange(e.target.value)} /> : <input type={type} className="shadow-xs block w-full rounded-sm border-gray-300 text-sm" placeholder="" aria-label={q} aria-describedby={id + '-error-sub-label'} aria-required={!!req} value={value} onChange={(e) => onChange(e.target.value)} />}</div></div><Fault id={id} q={q} text={fault} /></div>;
const Choice = ({ id, q, req, options, value, onChange, disabled, fault }) => <div className="flex flex-col"><Label id={id} q={q} req={req} /><div className="relative"><div><RadioGroup value={value || null} onChange={onChange} disabled={disabled} aria-label={q} id="div-to-center-for-centered-style"><RadioGroup.Description aria-labelledby={id + '-error-sub-label'} /><div className="inline-flex gap-y-2 w-full flex-col sm:w-fit!">
  {options.map((o, k) => <div key={o} className="flex items-center group/two relative rounded-lg"><div className="BubbleOptionChoiceContainer-sc-8d883f7f-0 gpsMbr inline-flex flex-1 relative border shadow-xs focus:outline-hidden h-full"><RadioGroup.Option value={o} className="rounded-lg h-full flex items-center p-[9px] w-full"><span className="inline-flex items-center"><span className="shared__StyledSpan-sc-2a881dde-0 ePZZXg rounded-full flex items-center justify-center my-[3px]! p-[3px] mr-3 border"><div className="rounded-full w-[10px] h-[10px]"></div></span><span className="inline-flex flex-col"><RadioGroup.Label as="span" className="block min-w-[30px] mr-2 font-normal"><div id={id + '-' + k + '-label'}>{o}</div></RadioGroup.Label></span></span><span className="border-2 absolute -inset-px pointer-events-none rounded-lg" aria-hidden="true"></span></RadioGroup.Option></div></div>)}
</div></RadioGroup></div></div><Fault id={id} q={q} text={fault} /></div>;
const List = ({ id, q, req, options, value, onChange, disabled, fault }) => <div className="flex flex-col"><Label id={id} q={q} req={req} /><div><div className="PrimaryColorFocus__ReactSelectTheming-sc-1ac64e73-9 dULtCa"><Select classNamePrefix="react-select" aria-label={q} placeholder="" isDisabled={disabled} options={options.map((o) => ({ value: o, label: o }))} value={value ? { value, label: value } : null} onChange={(o) => onChange(o?.value ?? '')} /></div></div><Fault id={id} q={q} text={fault} /></div>;
function Upload({ id, q, req, onChange, fault }) {
  const at = useRef(null);
  useEffect(() => {
    const pond = FilePond.create(at.current, { name: 'filepond', allowMultiple: true, credits: ['https://pqina.nl/', 'Powered by PQINA'], labelIdle: '<div class=" flex flex-col items-center py-3"><div class="sr-only">' + q + '</div><div>Drag & drop a file or <span class="sr-only">press <kbd>Enter</kbd>to</span><span class="cursor-pointer underline">browse</span></div></div>',
      server: onChange && { process: (field, file, meta, load, error, progress) => { const xhr = new XMLHttpRequest(); xhr.open('POST', '/api/upload'); xhr.onload = () => load(xhr.responseText); xhr.onerror = () => error('failed'); xhr.send(file); }, revert: (key, load) => load() } });
    pond.on('processfile', (error, item) => { if (!error) onChange?.(item.filename); }); pond.on('removefile', () => onChange?.(''));
    return () => pond.destroy();
  }, []);
  return <div className="flex flex-col"><Label id={id} q={q} req={req} /><div><div className="Component__FilePondContainer-sc-9a392b17-0 dKvmGI"><div className="filepond--wrapper"><input ref={at} type="file" /></div></div></div><Fault id={id} q={q} text={fault} /></div>;
}

const YN = ['Yes', 'No'];
const STEPS = [
  [['short-answer', '89R3', 'first', 'First Name', { req: true }], ['short-answer', '3upP', 'last', 'Last Name', { req: true }], ['email-input', 'hqPY', 'email', 'Email', { req: true, type: 'email' }], ['short-answer', 'k2Wd', 'phone', 'Phone number', { req: true, type: 'tel' }], ['urlinput', 'pkrw', 'linkedin', 'LinkedIn Url', { type: 'url' }]],
  [['multiple-choice', 'v1Aa', 'authorized', 'Are you legally authorized to work in the United States?', { req: true, options: YN }], ['multiple-choice', 'v2Bb', 'sponsorship', 'Will you need visa sponsorship, now or in the future?', { req: true, options: YN }], ['multiple-choice', 'v3Cc', 'latte', 'Can you pour latte art?', { options: ['Yes', 'No', 'A heart, on a good day'] }], ['dropdown', 'v4Dd', 'source', 'How did you hear about this job?', { req: true, options: ['Instagram', 'LinkedIn', 'A friend', 'Walked past the shop'] }], ['short-answer', 'v5Ee', 'salary', 'Salary expectations (USD per year)', {}], ['long-answer', 'v6Ff', 'drink', 'What should be on our winter menu?', { type: 'long' }]],
  [['file-upload', 'w1Gg', 'resume', 'Upload your resume', { req: true }]],
];
function App() {
  const [v, setV] = useState({}), [step, setStep] = useState(0), [faults, setFaults] = useState({}), [done, setDone] = useState(false);
  window.__answers = () => ({ ...v, step: step + 1, samples: document.querySelector('#samples')?.dataset.used ?? '' });
  const set = (k) => (x) => setV((old) => ({ ...old, [k]: x })), used = () => { document.querySelector('#samples').dataset.used = 'yes'; };
  const onward = () => { const missing = Object.fromEntries(STEPS[step].filter(([, , k, , o]) => o.req && !v[k]).map(([, , k]) => [k, 'This field is required'])); setFaults(missing); if (Object.keys(missing).length) return; if (step < 2) setStep(step + 1); else setDone(true); };
  const KIND = { 'multiple-choice': Choice, dropdown: List, 'file-upload': Upload };
  const [first, setFirst] = useState('');
  return <div className="min-h-full h-full flex flex-col"><div id="flow-view"><div id="widget-layout-container" className="WidgetLayoutContainer__FontAndCustomCSSApplyer-sc-8f95afa-1 dwEGrk fl"><div className="flex w-full h-full justify-between overflow-hidden flex-col fillout-live-mode"><div id="form-step-widgets-container">
    <div id="nav-bar" className="flex items-center w-full"><nav aria-label="Progress"><ol role="list" className="flex items-center mb-0! relative">{STEPS.map((_, k) => <li key={k} className="flex items-center"><div className="ProgressBarWithSteps__ProgressStepStyles-sc-563cb59d-0 group flex items-center"><div className="progress-circle rounded-full border-2">{k === step && <span className="rounded-full" aria-hidden="true"></span>}</div><span className="ml-3 step-name line-clamp-2 flex">{k + 1}</span></div></li>)}</ol></nav></div>
    <div id="question-container" className="w-full flex flex-col sm:rounded-lg relative fillout-field-container"><div id="step-transition-container" key={step}>
      {done ? <Rich id="end"><p>Thank you</p></Rich> : <>
        {step === 0 && <><Row kind="text" id="otkp"><Rich id="otkp-label"><h1 className="ql-align-center">Join the crew</h1></Rich></Row><Row kind="paragraph" id="szZW"><Rich id="szZW-label"><p>We roast on Mondays and pour every day.</p></Rich></Row></>}
        {STEPS[step].map(([kind, id, k, q, o]) => { const Q = KIND[kind] ?? Short; return <Row key={id} kind={kind} id={id}><Q id={id} q={q} {...o} value={v[k] ?? ''} onChange={set(k)} fault={faults[k]} /></Row>; })}
        <Row kind="button" id={'go' + step}><div className="w-full flex justify-center space-x-2"><button type="button" className="shared__StyledButton-sc-b7fcdac5-0 fTglDV inline-flex items-center leading-4 font-medium" onClick={onward}><span className="max-w-full overflow-hidden"><div className="flex flex-col"><div>{step < 2 ? 'Keep going' : 'Send it in'}</div></div></span></button></div></Row></>}
    </div></div></div></div></div></div>
    <div id="samples" className="opacity-0 absolute w-0 h-0 overflow-hidden"><Short id="qudeF" q="Email" type="email" value={first} onChange={(x) => { setFirst(x); used(); }} /><Choice id="vWKbY" q="Type your question here" options={['Option 1', 'Option 2']} disabled onChange={used} /><List id="hzzRo" q="Type your question here" options={['Option 1', 'Option 2']} disabled onChange={used} /><Upload id="2px3a" q="Upload a file" onChange={used} /></div></div>;
}
createRoot(document.getElementById('__next')).render(<App />);`;

const box = (q) => `#question-container [aria-label="${q}"]`, pick = (id, k) => `#widget-${id} [role=radio]:has(#${id}-${k}-label)`, go = '#question-container .fillout-field-button button';
const one = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, linkedin: 'https://www.linkedin.com/in/jordan-testwell-example' };
const two = { authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn', salary: /110,?000/ };
const next = async (p, n) => { await p.click(go); await p.waitForFunction((k) => window.__answers().step === k, { timeout: 5000 }, n); };
const end = async (p) => { await p.click(go); await p.waitForFunction(() => document.querySelector('#end')?.textContent === 'Thank you', { timeout: 5000 }); };

export default {
  name: 'Fillout — three steps; boxes with only aria-label, a hidden block of samples beside the form',
  url: 'https://forms.fillout.com/t/k7RwT2mVxDus', submits: true,
  page: async () => { const { html, routes } = await appPage(app, { title: 'Juniper Coffee - Barista Application', body: '<div id="__next"></div><div class="ReactModalPortal"></div><script src="/lib/filepond/dist/filepond.js"></script>', head: `${styles('filepond/dist/filepond.min.css')}<style>.opacity-0{opacity:0}.absolute{position:absolute}.relative{position:relative}.w-0{width:0}.h-0{height:0}.overflow-hidden{overflow:hidden}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}#question-container{max-width:640px;margin:auto}[role=radio]{border:1px solid #bbb;padding:6px;margin:4px;cursor:pointer}[role=radio][aria-checked=true]{border-color:#06c;background:#e8f1ff}ol{display:flex;list-style:none}</style>` }); return { html, routes: { ...routes, ...libPage({ scripts: ['filepond/dist/filepond.js'], body: '' }).routes } }; },
  routes: { '/api/upload': () => ({ body: 'file-77', type: 'text/plain', delay: 400 }) },
  expect: { ...one, phone: '5125550188', linkedin: '', ...two, resume: 'Jordan_Testwell_Resume.pdf' },
  blank: ['latte', 'drink', 'samples'],
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: one, blank: ['samples'] }, 'step 1');
    await mustKnow(tab, problems, { company: 'Juniper Coffee', title: 'Barista' });
    await retype(p, box('Phone number'), '5125550188');
    await retype(p, box('LinkedIn Url'), '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { phone: '5125550188', linkedin: '' } }, 'corrected and emptied answers, Autofill pressed again');
    await next(p, 2);
    await tab.settle();
    await check({ expect: two, blank: ['latte', 'drink', 'samples'] }, 'step 2, by itself');
    await next(p, 3);
    await tab.settle();
    await p.waitForFunction(() => window.__answers().resume, { timeout: 5000 }).catch(() => problems.push('step 3: the resume was not uploaded'));
    await end(p).catch(() => problems.push('step 3: the form could not be sent'));
    await new Promise((r) => setTimeout(r, 2500));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].company !== 'Juniper Coffee') problems.push(`tracker: expected one application for Juniper Coffee, got ${JSON.stringify(apps.map((a) => [a.company, a.title, a.status]))}`);
  },
  async human(p) {
    for (const [q, text] of [['First Name', 'Jordan'], ['Last Name', 'Testwell'], ['Email', one.email], ['Phone number', '5125550188']]) await retype(p, box(q), text);
    await next(p, 2);
    await p.click(pick('v1Aa', 0));
    await p.click(pick('v2Bb', 1));
    await p.click('#widget-v4Dd .react-select__control');
    await p.keyboard.type('Link');
    await p.keyboard.press('Enter');
    await retype(p, box('Salary expectations (USD per year)'), '110000');
    await next(p, 3);
    await (await p.waitForSelector('#question-container .filepond--browser')).uploadFile(cv());
    await p.waitForFunction(() => window.__answers().resume, { timeout: 8000 });
    await end(p);
  },
};
