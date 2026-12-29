/**
 * Phone first: the number, "Send code", then the code from the text message. A PATTERN of hiring sites for hourly work, on Fountain's address
 * only so that the extension treats it as an application page: Fountain's own code step has one named box (see other-pages.mjs). The code
 * usually goes into six boxes for one digit each (the way react-otp-input builds them): type "tel" so that phones show the number pad,
 * filled one after the other, the last digit sends the code. Whatever is typed there is sent at once. So nothing may be typed there.
 */
import { appPage } from '../../harness/pages.mjs';
import { poll, press, sleep, write } from './_tools.mjs';

const page = (how) => () => appPage(`
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const HOW = ${JSON.stringify(how)};
function Boxes({ onFull }) {
  const [v, set] = useState(Array(6).fill('')), refs = useRef([]); window.__code = v.join('');
  const put = (i, x) => { const d = x.replace(/[^0-9]/g, '').slice(-1), next = v.map((o, n) => (n === i ? d : o)); set(next); if (d) refs.current[i + 1]?.focus(); if (next.every(Boolean)) onFull(next.join('')); };
  const paste = (e) => { e.preventDefault(); const t = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6).split(''); const next = v.map((o, n) => t[n] ?? o); set(next); if (next.every(Boolean)) onFull(next.join('')); };
  return <div className="otp" style={{ display: 'flex', gap: 8 }}>{v.map((d, i) => <input key={i} ref={(n) => { refs.current[i] = n; }} type="tel" inputMode="numeric" maxLength={1} autoComplete={HOW.once ? 'one-time-code' : 'off'} aria-label={HOW.named ? 'Please enter OTP character ' + (i + 1) : undefined}
    value={d} onChange={(e) => put(i, e.target.value)} onPaste={paste} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Backspace' && !v[i]) refs.current[i - 1]?.focus(); }} />)}</div>;
}
function App() {
  const [phone, setPhone] = useState(''), [step, setStep] = useState(1); window.__phone = phone;
  return <main><h1>Team Member at Sunny Side Diner</h1>{step === 1
    ? <form onSubmit={(e) => { e.preventDefault(); if (phone.replace(/[^0-9]/g, '').length >= 10) setTimeout(() => setStep(2), 400); }}><h2>Let's start with your phone number</h2><label htmlFor="mobile">Mobile phone number</label><input id="mobile" name="mobile" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <p>We will text you a code.</p><button type="submit">Send code</button></form>
    : <form onSubmit={(e) => e.preventDefault()}><h2>Enter the code</h2><p>We sent it to your phone. It is valid for 10 minutes.</p><Boxes onFull={(c) => { window.__tried = [...(window.__tried ?? []), c]; }} /><button type="button">Send it again</button> <button type="submit">Verify</button></form>}</main>;
}
window.__answers = () => ({ phone: window.__phone.replace(/[^0-9]/g, '').replace(/^1(?=[0-9]{10}$)/, ''), code: window.__code ?? '', tried: (window.__tried ?? []).join(' ') });
createRoot(document.getElementById('app')).render(<App />);`, { title: 'Apply to Sunny Side Diner', body: '<div id="app"></div>', head: '<style>body{font:16px sans-serif;margin:30px}label{display:block}input{padding:8px;font-size:16px}.otp input{width:34px;text-align:center}</style>' });

const url = 'https://web.fountain.com/apply/sunny-side-diner/opening/team-member-austin';
const send = async (p) => { await press(p, 'button', 'Send code'); await poll(() => p.$('.otp'), 5000); };
const make = (name, how) => ({
  name: `Phone first — ${name}`, url, page: page(how), expect: { phone: '5125550143' }, blank: ['code', 'tried'],
  steps: async (tab, { check }) => { await check({ expect: { phone: '5125550143' } }, 'number'); await send(tab.page); await sleep(3500); await tab.settle({ timeout: 30000 }); await check({ blank: ['code', 'tried'] }, 'on its own'); await tab.fill(); },
  human: async (p) => { await write(p, '#mobile', '5125550143'); await send(p); },
});
export default [
  make('six boxes that say what they are', { named: true, once: true }),
  make('six boxes marked for one-time codes only', { named: false, once: true }),
  make('six boxes without a name', { named: false, once: false }),
];
