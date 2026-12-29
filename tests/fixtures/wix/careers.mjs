/**
 * The form block of Wix ("Wix Forms", React) on an employer's own domain. Markup read on one live careers page; what the upload
 * shows afterwards and what happens after sending are from memory. Lists to pull down, dates with a calendar, signatures and
 * addresses in several boxes exist in Wix too, but were not seen, so they are not here.
 *
 *  • Ids are long and random ("form-field-input-<guid>-comp-<id>-"); no box has a name, except check boxes: their name is the
 *    question itself.
 *  • The star is a hidden <span> inside the label, and the box repeats the question in aria-label, the phone box twice.
 *  • type="phone" does not exist: the browser makes a plain text box of it.
 *  • The question above a list of check boxes is a <div>, tied to the inner <fieldset> by aria-labelledby; "Other" stands apart.
 *  • Upload: a hidden file box in front of a button "Upload File"; the question belongs to the button.
 *  • The start date is a free text box with the hint "Date:".
 */
import { appPage } from '../../harness/pages.mjs';
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';

const G = { first: '82d28d0b-748b-4ade-fe73-a58c7f7f1ab9', last: 'd0fee646-633d-48ef-6506-d23c44577d42', email: '64399dcb-29b2-483a-98eb-0784fc903754', phone: 'd4236f47-845b-4cf5-666a-ba8b2280b650', address: '83d6e309-8bc6-4052-e170-fafbdb07e292', position: '20a2c8aa-f4af-48e6-a2ed-b5b914471334', licence: 'c24a4b7d-60f5-44b3-a9f7-512401eae5a3', start: '40c2ced1-5c1b-4e68-261b-30542abba69b', source: 'bf403587-959d-420b-00e9-6a70eac9e1af', referrer: '1d31e722-f730-4195-4382-41ba9bff3c47', cv: '4b0f155a-e748-438f-d059-c5ab9711ab5a', urls: '3f7dc341-72ca-43b3-b74f-2825b486eb04' };
const at = (k) => `[id="form-field-input-${G[k]}-comp-m2kd81xq-"]`;

const app = `
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const G = ${JSON.stringify(G)}, idOf = (k, what = 'input') => 'form-field-' + what + '-' + G[k] + '-comp-m2kd81xq-';
const SOURCES = ['Friend', 'Social Media', 'Walk in', 'Current Employee', 'Job board site', 'Other'];
function App() {
  const [v, setV] = useState({ source: [] }), [bad, setBad] = useState([]), [sent, setSent] = useState(null), file = useRef(null);
  window.__answers = () => sent ?? { ...v, source: v.source.join() };
  const set = (k, x) => setV((old) => ({ ...old, [k]: x }));
  const Star = () => <span aria-hidden="true" className="sHbjjkq">*</span>;
  const Fault = ({ k }) => <div className="szgDjJb s__0oqQvY">{bad.includes(k) && <span>This field is required.</span>}</div>;
  const box = (k, q, { req, ...o } = {}) => <div key={k}><div><label id={idOf(k, 'label')} htmlFor={idOf(k)} className="shszO9W sdhUjO6">{q}{req && <Star />}</label></div><div><div className="snhl_76 snZ_6f6 sL5d0Ld"><div className="szgDjJb s__6antgZ"><div className="susTZ9L spGqdZN"><input id={idOf(k)} aria-invalid={bad.includes(k)} required={req} aria-label={q} type="text" className="sQlcdeh has-custom-focus" value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} {...o} /></div></div></div><Fault k={k} /></div></div>;
  const row = (...inner) => <div className="htcADB GLWhGq">{inner}</div>;
  const tick = (o, k) => <div key={o} className={'s__0rhMB0 s__83ZV08 djkpWV' + (v.source.includes(o) ? ' oDkF1eK--checked' : '')}><label className="sAAfxBd smsveAn"><input type="checkbox" className="setGvn_" tabIndex={0} id={'checkbox-' + (2692 + 3 * k)} name="How did you hear about us?" aria-invalid={false} checked={v.source.includes(o)} onChange={(e) => set('source', e.target.checked ? [...v.source, o] : v.source.filter((x) => x !== o))} /><span className="sMyO2_b"><span className="sQzZ4cI"></span></span><div className="sU3ferk"><div className="srD6D6M">{o}</div></div></label></div>;
  const send = () => { const missing = ['first', 'last', 'email', 'phone', 'address', 'position', 'start', 'source', 'cv'].filter((k) => !v[k] || !v[k].length); setBad(missing); if (!missing.length) setSent({ ...v, source: v.source.join() }); };
  return <form aria-label="Application Form" id="form-be403555-922e-4bc9-aa60-7a52847faeb5"><fieldset className="Yj1egJ"><div><div className="ckHV4G">
    {row(<div key="h"><div className="ElBhne"><h2 className="GIeqq x-3aR" id="viewer-39y6n36" tabIndex={-1}><span aria-hidden="true" id="apply-here-39y6n36"></span><strong><span>APPLY HERE</span></strong></h2></div></div>)}
    {row(box('first', 'First name', { req: true, autoComplete: 'given-name', placeholder: '' }), box('last', 'Last name', { req: true, autoComplete: 'family-name' }))}
    {row(box('email', 'Email', { req: true, autoComplete: 'email', type: 'email' }), box('phone', 'Phone', { req: true, autoComplete: 'tel', inputMode: 'tel', type: 'phone', 'aria-label': 'Phone. Phone' }))}
    {row(box('address', 'Address', { req: true, autoComplete: 'street-address' }))}{row(box('position', 'What position are you applying for?', { req: true }))}
    {row(box('licence', 'Are you a licensed stylist? If Yes, please list the license(s) you hold, state issued and the expiration date. '))}{row(box('start', 'When is your available start date?', { req: true, placeholder: 'Date:' }))}
    {row(<div key="s"><div><div id={idOf('source', 'label')} className="shszO9W sdhUjO6">How did you hear about us?<Star /></div></div><div><fieldset id={idOf('source')} aria-labelledby={idOf('source', 'label')} className="qIsPhZ s_Lfjnk"><div className="AOdmvk H21YCb">{SOURCES.slice(0, -1).map(tick)}</div><div className="scouQbV">{tick('Other', 5)}</div></fieldset><Fault k="source" /></div></div>)}
    {row(box('referrer', 'If referred by a current employee, who may we thank?', { placeholder: 'Employee name:' }))}
    {row(<div key="u"><div><label id={idOf('cv', 'label')} htmlFor={idOf('cv')} className="shszO9W sdhUjO6">Please upload your CV/Resume<Star /></label></div><div><div className="sWDpbXG"><div className="s__kzVw s__1vH0DD"><div className="s__6GcSQA"><input ref={file} className="s_XYBnm" type="file" accept=".doc, .docx, .odt, .pdf, .rtf, .txt" multiple onChange={(e) => { const f = e.target.files[0]; if (f) setTimeout(() => set('cv', f.name), 400); }} />
      <button id={idOf('cv')} aria-roledescription="File upload" aria-labelledby={idOf('cv', 'label') + ' R6qdb'} aria-required="true" type="button" className="s__4RNlIk sZJxsk_" tabIndex={0} aria-disabled="false" onClick={() => file.current.click()}><span className="s__5bHe9n"></span><span className="sD2kUmp s__2NGlS_"><span id="R6qdb">Upload File</span></span></button></div>{v.cv && <div className="uploaded"><span>{v.cv}</span><button type="button" aria-label={'Remove ' + v.cv} onClick={() => { file.current.value = ''; set('cv', ''); }}>×</button></div>}</div></div><Fault k="cv" /></div></div>)}
    {row(<div key="t"><div><label id={idOf('urls', 'label')} htmlFor={idOf('urls')} className="shszO9W sdhUjO6">Optional, share your professional profile URLs</label></div><div><textarea id={idOf('urls')} placeholder="" className="sucCcaG has-custom-focus" aria-label="Optional, share your professional profile URLs" aria-invalid="false" value={v.urls ?? ''} onChange={(e) => set('urls', e.target.value)} /></div></div>)}
    {row(<div key="b"><button aria-live="off" aria-label="Submit" type="button" className="s__4RNlIk sZJxsk_ s__5QJBNk" tabIndex={0} aria-disabled="false" onClick={send}><span className="sD2kUmp smr9BcV">Submit</span></button></div>)}
  </div><div role="status"><div>{sent && 'Thanks for submitting!'}</div></div><div role="alert"></div></div></fieldset></form>;
}
createRoot(document.getElementById('comp-m2kd81xq')).render(<App />);`;

const body = `<div id="SITE_CONTAINER"><div id="site-root"><div id="masterPage"><header id="SITE_HEADER" tabindex="-1"><nav aria-label="Site"><ul><li><a href="/">Home</a></li><li><a href="/services">Services</a></li><li><a href="/careers" aria-current="page">Careers</a></li></ul></nav></header>
<main id="PAGES_CONTAINER" tabindex="-1"><section id="comp-k1"><div data-testid="richTextElement"><h1 class="font_0">JOIN OUR FAMILY</h1></div><div data-testid="richTextElement"><p class="font_8">We cut, colour and laugh a lot.</p></div></section><section id="comp-k2"><div id="comp-m2kd81xq"></div></section></main>
<footer id="SITE_FOOTER"><p class="font_8">© 2026 by Harbor Lane Salon</p></footer></div></div></div>`;
const mine = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, address: /^1200 Barton Springs Rd\b.*Austin.*(TX|Texas),? 78704/, start: /2027/, cv: 'Jordan_Testwell_Resume.pdf', source: (v) => ['', 'Job board site', 'Social Media'].includes(v ?? ''), urls: (v) => !v || /linkedin/.test(v) };
const send = async (p) => { await p.click('button[aria-label="Submit"]'); await p.waitForFunction(() => /Thanks/.test(document.querySelector('[role=status]').textContent), { timeout: 5000 }); };

export default {
  name: 'Wix — application form on a salon’s own site',
  url: 'https://www.harborlanesalon.com/careers', submits: true,
  page: () => appPage(app, { title: 'Careers | Harbor Lane Salon', body, head: '<meta name="generator" content="Wix.com Website Builder"><meta property="og:site_name" content="Harbor Lane Salon"><meta property="og:title" content="Careers | Harbor Lane Salon"><style>.s_XYBnm{display:none}.setGvn_{position:absolute;opacity:0;width:16px;height:16px;margin:0}.sMyO2_b{display:inline-block;width:14px;height:14px;border:1px solid #444}.oDkF1eK--checked .sMyO2_b{background:#444}.sU3ferk{display:inline-block;margin-left:6px}fieldset{border:0}.htcADB{display:flex;gap:16px;margin:0 0 14px}</style>' }),
  expect: { ...mine, phone: '5125550188', referrer: '', position: 'Salon manager' },
  blank: ['licence'],
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: mine, blank: ['position', 'licence', 'referrer'] }, 'first Autofill');
    await mustKnow(tab, problems, { company: 'Harbor Lane Salon', title: '' });
    await retype(p, at('phone'), '5125550188');
    await retype(p, at('start'), '');
    await retype(p, at('position'), 'Salon manager');
    await tab.settle();
    await tab.fill();
    await check({ expect: { phone: '5125550188', start: '', position: 'Salon manager' } }, 'corrected and emptied answers, Autofill pressed again');
    await retype(p, at('start'), 'March 15, 2027');
    if (!(await tab.answers()).source) await p.click('#checkbox-2704');
    await send(p).catch(() => problems.push('the form could not be sent'));
    await new Promise((r) => setTimeout(r, 2500));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].company !== 'Harbor Lane Salon') problems.push(`tracker: expected one application for Harbor Lane Salon, got ${JSON.stringify(apps.map((a) => [a.company, a.title, a.status]))}`);
  },
  async human(p) {
    await byHand(p, { [at('first')]: 'Jordan', [at('last')]: 'Testwell', [at('email')]: mine.email, [at('phone')]: '5125550188', [at('address')]: '1200 Barton Springs Rd, Apt 4B, Austin, TX 78704', [at('position')]: 'Salon manager', [at('start')]: 'March 15, 2027', '#checkbox-2704': true });
    const [chooser] = await Promise.all([p.waitForFileChooser({ timeout: 5000 }), p.click(at('cv'))]);
    await chooser.accept([cv()]);
    await p.waitForSelector('.uploaded', { timeout: 5000 });
    await send(p);
  },
};
