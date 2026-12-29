/**
 * Phone boxes with a country of their own: the real libraries, and a few drawn by hand. A number only counts when the
 * country the box shows is the applicant's too: "512 555 0143" in a box set to Germany is somebody else's number.
 * window.phone() is what the page itself has recorded. Rows: harness/control.mjs.
 */
import { appPage, libPage, styles } from '../harness/pages.mjs';

const recorded = (want) => ({ state: 'window.phone()', want });
const AMERICAN = recorded('+15125550143');
const lives = (code, phone) => ({ profile: { personal: { phone, phoneCountryCode: code } }, ...recorded(code + phone) });
const BRITISH = lives('+44', '7400123456'), INDIAN = lives('+91', '8123456789'), GERMAN = lives('+49', '15123456789');
/** Nothing is written, and the applicant hears why. */
const LEFT = { status: 'failed', why: 'The phone box shows another country', value: '' };

const flags = (options) => () => libPage({ css: ['intl-tel-input/dist/css/intlTelInput-no-assets.css'], scripts: ['intl-tel-input/dist/js/intlTelInputWithUtils.js'],
  body: '<form><p><label for="p">Phone</label><br><input type="tel" id="p" name="p"></p></form>', js: `const t = intlTelInput(document.querySelector('#p'), ${options}); window.phone = () => t.getNumber();` });
const react = (imports, jsx, css = []) => () => appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; ${imports}
  function App() { const [v, set] = useState(''), [country, setCountry] = useState('GB'); window.phone = () => (/^\\d/.test(v ?? '') ? '+' : '') + (v ?? ''); return <form><p>Contact</p><div style={{ width: 360 }}><label htmlFor="p">Phone</label>${jsx}</div></form>; }
  createRoot(document.getElementById('root')).render(<App />);`, { head: styles(...css) });
const codeInside = (props) => react(`import PI from 'react-phone-input-2'; const PhoneInput = PI.default ?? PI;`, `<PhoneInput value={v} onChange={(x) => set(x)} inputProps={{ id: 'p', type: 'tel' }} ${props} />`, ['react-phone-input-2/lib/style.css']);
const selectOnFlag = (props) => react(`import PhoneInput from 'react-phone-number-input';`, `<PhoneInput id="p" value={v} onChange={set} ${props} />`, ['react-phone-number-input/style.css']);

/** A button with the flag and the code, a list behind it, and a box that keeps nothing but digits. `lands`: [ISO, name, code] */
const LANDS = [['DE', 'Germany', '49'], ['IE', 'Ireland', '353'], ['GB', 'United Kingdom', '44'], ['US', 'United States', '1']];
const listBehind = ({ lands = LANDS, shows = (l) => `<span class="fi fi-${l[0].toLowerCase()}"></span> +${l[2]}` } = {}) => ({
  html: `<form><p>Contact</p><div><label for="p">Mobile phone</label><div style="display:flex;position:relative"><button type="button" id="b" aria-haspopup="menu" aria-expanded="false"></button><input id="p" type="tel" autocomplete="off"><ul id="l" role="menu" hidden style="position:absolute;top:24px;background:#fff"></ul></div></div></form>`,
  js: `const lands = ${JSON.stringify(lands)}, shows = ${shows}; let now = lands.find((l) => l[0] === 'GB') ?? lands[0]; const b = $('#b'), l = $('#l'), p = $('#p');
    const draw = () => { b.innerHTML = shows(now); }, open = (on) => { l.hidden = !on; b.setAttribute('aria-expanded', on); }; draw();
    l.innerHTML = lands.map((x) => '<li role="menuitem" tabindex="-1" data-iso="' + x[0] + '">' + x[1] + ' <span>+' + x[2] + '</span></li>').join('');
    b.addEventListener('click', () => open(l.hidden)); l.addEventListener('click', (e) => { const row = e.target.closest('li'); if (row) { now = lands.find((x) => x[0] === row.dataset.iso); draw(); open(false); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
    p.addEventListener('input', () => { p.value = p.value.replace(/\\D/g, ''); }); window.phone = () => (p.value ? '+' + now[2] + p.value : '');`,
});
/** One number in three boxes, as Wufoo draws them. */
const inPieces = (more = '') => ({ html: `<ul><li><label>Phone Number</label><div style="display:flex">${[3, 3, 4].map((n) => `<span><input type="tel" size="${n}" maxlength="${n}"></span>`).join('<span>-</span>')}</div></li><li><label for="c">City</label><input id="c"></li></ul>`,
  js: `const boxes = [...document.querySelectorAll('[maxlength]')]; ${more} window.phone = () => boxes.map((b) => b.value).join('|');` });
/** A site that says what it doesn't like when the box is left. */
const complains = (test, words) => ({ html: `<p>Contact</p><div><label for="p">Phone</label><input id="p" type="tel" autocomplete="off"><small id="e" class="error" hidden>${words}</small></div>`, js: `const p = $('#p'), e = $('#e'); p.addEventListener('blur', () => { const bad = !!p.value && !(${test}).test(p.value); e.hidden = !bad; p.setAttribute('aria-invalid', bad); });` });

/** Tally's box: the code of the visitor's country is there as soon as the box has the focus, digits without "+" belong to that country, and the flag only shows up with the first digit. */
const tally = {
  html: `<h3 id="q">Phone number</h3><div><div style="position:relative"><input id="p" type="tel" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="q" placeholder="+1234567890" autocomplete="tel"><span id="f"></span></div></div>`,
  js: `const p = $('#p'), names = { 1: 'United States of America', 92: 'Pakistan', 51: 'Peru', 44: 'United Kingdom' }; let code = '92', d = '';
    const draw = () => { p.value = d ? '+' + d : ''; $('#f').innerHTML = d ? '<button type="button" aria-label="Country" aria-haspopup="listbox" aria-expanded="false"><img width="20" height="14" alt="' + (names[code] ?? '') + ' flag"></button>' : ''; };
    p.addEventListener('focus', () => { if (!d) { d = code; draw(); } }); p.addEventListener('blur', () => { if (d.length < 3) { d = ''; draw(); } });
    p.addEventListener('input', () => { const digits = p.value.replace(/\\D/g, ''); d = digits && !p.value.includes('+') ? code + digits : digits; code = Object.keys(names).sort((a, b) => b.length - a.length).find((c) => d.startsWith(c)) ?? code; draw(); }); window.phone = () => (d ? '+' + d : '');`,
};

export const PHONES = [
  // ── The country is chosen, or typed with the number ───────────────────────
  { name: 'intl-tel-input, set to the United Kingdom', page: flags(`{ initialCountry: 'gb' }`), ...AMERICAN, again: 'as-is' },
  { name: 'intl-tel-input, set to Mexico, the code beside the number', page: flags(`{ initialCountry: 'mx', separateDialCode: true }`), ...AMERICAN },
  { name: 'intl-tel-input, set to India', page: flags(`{ initialCountry: 'in' }`), ...AMERICAN },
  { name: 'intl-tel-input, set to Germany, the code inside the number', page: flags(`{ initialCountry: 'de', separateDialCode: false }`), ...AMERICAN },
  { name: 'intl-tel-input, set to Pakistan, takes every character', page: flags(`{ initialCountry: 'pk', separateDialCode: true, strictMode: false, formatOnDisplay: false }`), ...AMERICAN },
  { name: 'intl-tel-input, set to the United States', page: flags(`{ initialCountry: 'us' }`), ...AMERICAN, again: 'as-is' },
  { name: 'intl-tel-input, set to the United States, a British applicant', page: flags(`{ initialCountry: 'us' }`), ...BRITISH, again: 'as-is' },
  { name: 'intl-tel-input, set to the United States, an Indian applicant', page: flags(`{ initialCountry: 'us' }`), ...INDIAN },
  { name: 'intl-tel-input, set to the United Kingdom, an Indian applicant', page: flags(`{ initialCountry: 'gb' }`), ...INDIAN },
  { name: 'intl-tel-input, set to the United States, a German applicant', page: flags(`{ initialCountry: 'us' }`), ...GERMAN },
  { name: 'intl-tel-input, no country chosen yet', page: flags('{}'), ...AMERICAN, again: 'as-is' },
  { name: 'react-phone-input-2, set to the United Kingdom', page: codeInside('country="gb"'), ...AMERICAN, again: 'as-is' },
  { name: 'react-phone-input-2, set to the United States, a British applicant', page: codeInside('country="us"'), ...BRITISH },
  { name: 'react-phone-input-2 without the code in the box: ten digits, not nine', page: codeInside('country="us" disableCountryCode disableCountryGuess'), ...recorded('+5125550143') },
  { name: 'react-phone-input-2 without the code in the box, set to the United Kingdom', page: codeInside('country="gb" disableCountryCode disableCountryGuess'), ...recorded('+5125550143'), after: `!!document.querySelector('.selected-flag .us')` },
  { name: 'react-phone-number-input, set to the United Kingdom', page: selectOnFlag('defaultCountry="GB"'), ...AMERICAN, again: 'as-is' },
  { name: 'react-phone-number-input, set to the United States, a German applicant', page: selectOnFlag('defaultCountry="US"'), ...GERMAN },
  { name: 'react-phone-number-input, a code that can’t be typed over, set to the United Kingdom', page: selectOnFlag('international countryCallingCodeEditable={false} defaultCountry="GB"'), ...AMERICAN, again: 'as-is' },
  { name: 'react-phone-number-input, a code that can’t be typed over, set to the United States', page: selectOnFlag('international countryCallingCodeEditable={false} defaultCountry="US"'), ...AMERICAN },
  { name: 'react-phone-number-input, a code that can’t be typed over, a British applicant', page: selectOnFlag('international countryCallingCodeEditable={false} defaultCountry="US"'), ...BRITISH },
  { name: 'Tally: the visitor’s code appears with the focus', ...tally, ...AMERICAN, again: 'as-is' },
  { name: 'Tally: a British applicant', ...tally, ...BRITISH },
  { name: 'a list behind the flag, the box keeps digits only', ...listBehind(), ...AMERICAN, value: '5125550143', after: `document.querySelector('#l').hidden` },
  { name: 'a list behind the flag, a German applicant', ...listBehind(), ...GERMAN },
  { name: 'a list behind the flag, which is only a picture', ...listBehind({ shows: `(l) => '<svg width="20" height="14" role="img"><title>' + l[1] + '</title></svg><span aria-hidden="true">▾</span>'` }), ...AMERICAN },

  // ── The site doesn't take this country ────────────────────────────────────
  { name: 'intl-tel-input with two countries to choose from, not ours: the whole number, and no flag', page: flags(`{ initialCountry: 'gb', onlyCountries: ['gb', 'ie'] }`), ...AMERICAN, value: /^\+1 512/ },
  { name: 'react-phone-input-2 takes the first digits for the code of Peru, whoever types them', page: codeInside('country="us" disableCountryCode'), ...LEFT },
  { name: 'react-phone-number-input with two countries to choose from, not ours', page: selectOnFlag('international countryCallingCodeEditable={false} defaultCountry="GB" countries={["GB", "IE"]}'), ...LEFT },
  { name: 'react-phone-input-2 with two countries to choose from, not ours', page: codeInside('country="gb" onlyCountries={["gb", "ie"]}'), ...LEFT },
  { name: 'a list behind the flag without our country', ...listBehind({ lands: LANDS.slice(0, 3) }), ...LEFT, after: `document.querySelector('#l').hidden && window.phone() === ''` },

  // ── One number in three boxes ─────────────────────────────────────────────
  { name: 'three boxes for 3, 3 and 4 digits: each gets its part', ...inPieces(), value: '5125550143', ...recorded('512|555|0143'), again: 'as-is' },
  { name: 'three boxes, and the page goes on to the next one by itself', ...inPieces(`for (const [i, el] of boxes.entries()) el.addEventListener('keyup', () => { if (el.value.length === el.maxLength) boxes[i + 1]?.focus(); });`), ...recorded('512|555|0143') },
  { name: 'three boxes for ten digits, a British applicant: nothing goes in', ...inPieces(), ...BRITISH, status: 'failed', value: '', want: '||' },
  { name: 'three boxes of which the last takes nothing: the others stay as they were', ...inPieces(`boxes[2].addEventListener('input', () => { boxes[2].value = ''; });`), status: 'failed', value: '', ...recorded('||') },

  // ── With or without the country code ──────────────────────────────────────
  { name: 'an employer abroad gets the country code', html: '<label for="p">Phone</label><input id="p" type="tel">', phone: { there: '49' }, value: '+15125550143', again: 'as-is' },
  { name: 'an employer nobody knows the country of gets it too', html: '<label for="p">Phone</label><input id="p" type="tel">', phone: { there: '' }, value: '+15125550143' },
  { name: 'an employer at home gets the ten digits', html: '<label for="p">Phone</label><input id="p" type="tel">', phone: { there: '1' }, value: '5125550143' },
  { name: 'a list for the code stands beside the box: digits only', html: '<label for="p">Phone</label><input id="p" type="tel">', phone: { there: '49', codeBox: true }, value: '5125550143' },
  { name: 'the site wants no country code, and says so', ...complains('/^\\D*(\\d\\D*){10}$/', 'Enter a valid 10-digit phone number'), phone: { there: '' }, value: '5125550143' },
  { name: 'the site wants a country code, and says so', ...complains('/^\\+/', 'Please start with your country code, e.g. +49'), phone: { there: '1' }, value: '+15125550143' },
  { name: 'the site likes no way to write it: ours stays, to be checked', ...complains('/^0[1-9]\\d+$/', 'Please enter a valid number'), phone: { there: '49' }, value: '+15125550143', review: /written differently/ },
];
