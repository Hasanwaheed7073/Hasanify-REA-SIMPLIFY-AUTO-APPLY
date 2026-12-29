/**
 * Jotform's "card" layout, rebuilt from the live DOM: a START page, then one card per question.
 *
 *  • All cards are in the page from the start; Next only moves the class "isVisible" along
 *    (the following card carries aria-hidden, the others are hidden by the stylesheet).
 *  • Every question's text reads "Phone Number* This field is required. Area Code".
 *  • The visible date box is labelled just "Date"; the question belongs to a second, hidden date input.
 *  • Picking a radio moves on by itself. Next refuses while a required card is empty.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { poll, sleep } from '../../harness/browser.mjs';

const YES_NO = ['Yes', 'No'];
const cards = [
  { n: 23, t: 'dropdown', keys: ['position'], q: 'Position Applying For', options: ['Gallery host', 'Data analyst', 'Caretaker'] },
  { n: 98, t: 'checkbox', keys: ['source'], q: 'How did you hear about this position?', options: ['Newspaper', 'LinkedIn', 'Job Fair', 'Other'] },
  { n: 1, t: 'fullname', keys: ['firstName', 'lastName'], q: 'Full Name' },
  { n: 5, t: 'phone', keys: ['areaCode', 'phoneNumber'], q: 'Phone Number' },
  { n: 33, t: 'radio', keys: ['over18'], q: 'Are you at least 18 years old?', options: YES_NO },
  { n: 30, t: 'datetime', keys: ['startDate'], q: 'Date You Can Start' },
  { n: 12, t: 'textarea', keys: ['whyUs'], q: 'Why do you want to work here?' },
];
const expect = { source: 'LinkedIn', firstName: 'Jordan', lastName: 'Testwell', areaCode: '512', phoneNumber: /^555.?0143$/, over18: 'Yes', startDate: '2027-03-15' };
const hand = { ...expect, position: 'Data analyst', phoneNumber: '5550143', startDate: '03152027' };

const field = (type, id, name, key, text, by, extra = '') => `<div class="jfField" data-type="${type}"><input type="${type === 'areaCode' || type === 'phone' ? 'tel' : 'text'}" id="${id}" name="${name}" data-key="${key}" class="form-textbox validate[required] jfInput-input hasSublabel" data-component="${type}" required aria-required="true" aria-labelledby="${by} sublabel_${id}" value="" ${extra}><label class="jfField-sublabel" for="${id}" id="sublabel_${id}">${text}</label></div>`;
const choice = (c, T) => `<div role="${T === 'Radio' ? 'radiogroup' : 'group'}" id="input_group_${c.n}" aria-labelledby="label_${c.n}" class="jfQuestion-fields form-single-column" data-component="${c.t}">${c.options.map((o, i) => `<div class="jfField form-${c.t}-item"><label data-id="label_input_${c.n}_${i}" class="jf${T} withoutImage"><input type="${c.t}" class="jf${T}-input form-${c.t} validate[required]" name="q${c.n}_${c.keys[0]}${c.t === 'checkbox' ? '[]' : ''}" data-key="${c.keys[0]}" id="input_${c.n}_${i}" required aria-describedby="label_${c.n}" value="${o}"><div class="jf${T}-label"><span class="jf${T}-customInput"><span class="jf${T}-customInputIcon"></span></span><span class="jf${T}-labelText">${o}</span></div></label></div>`).join('')}</div>`;
const body = {
  dropdown: (c) => `<div class="jfQuestion-fields"><div class="jfField"><select class="form-dropdown jfDropdown-select validate[required]" id="input_${c.n}" name="q${c.n}_${c.keys[0]}" data-key="${c.keys[0]}" required aria-labelledby="label_${c.n}"><option value="">Please Select</option>${c.options.map((o) => `<option>${o}</option>`).join('')}</select></div></div>`,
  checkbox: (c) => choice(c, 'Checkbox'),
  radio: (c) => choice(c, 'Radio'),
  fullname: (c) => `<div class="jfQuestion-fields" role="group" id="input_group_${c.n}">${field('first', `first_${c.n}`, `q${c.n}_fullName[first]`, c.keys[0], 'First Name', `label_${c.n}`, 'autocomplete="given-name"')}${field('last', `last_${c.n}`, `q${c.n}_fullName[last]`, c.keys[1], 'Last Name', `label_${c.n}`, 'autocomplete="family-name"')}</div>`,
  phone: (c) => `<div class="jfQuestion-fields" role="group" id="input_group_${c.n}">${field('areaCode', `input_${c.n}_area`, `q${c.n}_phoneNumber${c.n}[area]`, c.keys[0], 'Area Code', `label_${c.n}`, 'autocomplete="tel-area-code" size="6"')}${field('phone', `input_${c.n}_phone`, `q${c.n}_phoneNumber${c.n}[phone]`, c.keys[1], 'Phone Number', `label_${c.n}`, 'autocomplete="tel-local" size="12"')}</div>`,
  datetime: (c) => `<div class="jfQuestion-fields isCompoundField"><div class="jfField isFilled" data-type="liteDate"><input type="date" id="input_${c.n}" class="form-textbox jfInput-input jfCardDateInput isHidden" max="2100-12-30" aria-hidden="true" style="display:none" value="">
    <input id="lite_mode_${c.n}" data-date="${c.keys[0]}" class="form-textbox validate[required, limitDate, validateLiteDate] jfCardDateInput jfInput-input" type="text" size="12" maxlength="12" data-format="mmddyyyy" required data-seperator="-" placeholder="mm-dd-yyyy" aria-required="true" value=""><span class="jfField-svgWrapper forDate" tabindex="0" role="button" aria-label="Open calendar to choose a date"></span><label class="jfField-sublabel" for="lite_mode_${c.n}" id="sublabel_input_${c.n}">Date</label></div>
    <div style="display:none">${[['month', 2], ['day', 2], ['year', 4]].map(([p, l]) => `<div class="jfField isHidden" data-type="${p}"><input type="tel" id="${p}_${c.n}" name="q${c.n}_clickTo${c.n}[${p}]" size="${l}" maxlength="${l}" tabindex="-1" required aria-required="true" aria-labelledby="label_${c.n} sublabel_${c.n}_${p}" value=""><label for="${p}_${c.n}" id="sublabel_${c.n}_${p}">${p}</label></div>`).join('')}</div></div>`,
  textarea: (c) => `<div class="jfQuestion-fields"><div class="jfField"><textarea id="input_${c.n}" class="form-textarea validate[required] jfTextarea" name="q${c.n}_${c.keys[0]}" data-key="${c.keys[0]}" required aria-required="true" aria-labelledby="label_${c.n}"></textarea></div></div>`,
};
const FOR = { dropdown: 'input_', textarea: 'input_', datetime: 'input_' };
const card = (c, i) => `<li class="form-line" data-type="control_${c.t}" id="id_${c.n}"><div id="cid_${c.n}" class="jfCard-wrapper" style="width:940px"><div class="jfCard${c.t === 'radio' ? ' canMoveAuto' : ''}" data-type="control_${c.t}"><div class="jfCard-index">${i + 1}</div>
  <div class="jfCard-question"><label for="${FOR[c.t] ?? 'input_group_'}${c.n}" class="jfQuestion-label isLeftAlign" id="label_${c.n}"><span class="jsQuestionLabelContainer jfQuestionLabelContainer" role="heading" aria-level="2">${c.q}</span><span class="jfRequiredStar">* <span class="jfRequiredStar-message">This field is required.</span></span></label><span class="jfQuestion-description" id="id_${c.n}_description"><span></span></span><div class="jfCard-mobileError"></div>${body[c.t](c)}</div>
  <div class="jfCard-actions"><button type="button" class="jfInput-button forPrev u-left" aria-label="Previous" data-testid="previousButton_${i}">Previous</button>${i < cards.length - 1 ? `<button type="button" class="jfInput-button forNext u-right" aria-label="Next" data-testid="nextButton_${i}">Next</button>` : '<button type="submit" class="jfInput-button forSubmit u-right" aria-label="Submit" data-testid="submitButton">Submit</button>'}</div></div></div></li>`;

const SITE = `(${function site() {
  const wraps = [...document.querySelectorAll('.jfCard-wrapper')];
  let at = -1;
  window.__card = () => at;
  const go = (n) => { at = n; scrollTo(0, 0); wraps.forEach((w, i) => { w.className = `jfCard-wrapper${i === n ? ' isVisible' : i === n + 1 ? ' nextQuestion' : ''}`; if (i === n + 1) w.setAttribute('aria-hidden', 'true'); else w.removeAttribute('aria-hidden'); }); };
  const empty = (w) => { const els = [...w.querySelectorAll('[required]')]; return els.some((e) => (/radio|checkbox/.test(e.type) ? !els.some((x) => x.checked) : !e.value.trim())); };
  const next = () => { if (empty(wraps[at])) wraps[at].querySelector('.jfCard-mobileError').textContent = 'This field is required.'; else go(at + 1); };
  document.getElementById('jfCard-welcome-start').onclick = () => { document.querySelector('.jfWelcome').style.display = 'none'; document.querySelector('form').style.display = ''; go(0); };
  for (const b of document.querySelectorAll('.forNext')) b.onclick = next;
  for (const b of document.querySelectorAll('.forPrev')) b.onclick = () => at && go(at - 1);
  for (const r of document.querySelectorAll('.canMoveAuto input')) r.addEventListener('change', () => setTimeout(next, 500));
  for (const el of document.querySelectorAll('[id^=lite_mode_]')) {
    el.addEventListener('input', (e) => { if (e.inputType === 'insertText' && e.data?.length === 1 && /^\d{2}$|^\d{2}-\d{2}$/.test(el.value)) el.value += '-'; });
    el.addEventListener('blur', () => { const m = /^(\d\d)[/-](\d\d)[/-](\d{4})$/.exec(el.value.trim()); ['month', 'day', 'year'].forEach((p, k) => { document.getElementById(`${p}_${el.id.slice(10)}`).value = m ? m[k + 1] : ''; }); });
  }
  window.__answers = () => {
    const out = {};
    for (const el of document.querySelectorAll('[data-key]')) { if (/radio|checkbox/.test(el.type)) { if (el.checked) out[el.dataset.key] = [...(out[el.dataset.key] ?? []), el.value]; } else out[el.dataset.key] = el.value; }
    for (const el of document.querySelectorAll('[data-date]')) { const v = (p) => document.getElementById(`${p}_${el.id.slice(10)}`).value; out[el.dataset.date] = v('year') && `${v('year')}-${v('month')}-${v('day')}`; }
    return out;
  };
}})()`;

const CSS = '<style>body{font-family:sans-serif}li{list-style:none}.jfCard-wrapper{display:none}.jfCard-wrapper.isVisible{display:block}.jfCard{padding:40px;border:1px solid #ccc}.jfQuestion-label{display:block;font-size:22px;margin-bottom:16px}.jfRequiredStar-message{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.jfRadio-input,.jfCheckbox-input{opacity:0;position:absolute}.jfRadio-label,.jfCheckbox-label{padding:8px 24px;border:1px solid #bbb;margin:4px 0;cursor:pointer}input:checked+div{background:#cfe}</style>';

const current = (page) => page.evaluate(() => window.__card());
async function next(page, i) {
  await sleep(700); // a picked radio moves on by itself
  if (await current(page) === i) await page.click(`[data-testid="nextButton_${i}"]`);
  await poll(async () => await current(page) > i, 2500);
}
async function byHand(page, c, keys) {
  for (const k of keys) {
    const want = hand[k];
    if (c.t === 'radio' || c.t === 'checkbox') await page.click(`label:has([data-key="${k}"][value="${want}"])`);
    else if (c.t === 'dropdown') await page.select(`[data-key="${k}"]`, want);
    else { await page.click(`[data-key="${k}"], [data-date="${k}"]`); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.type(String(want)); await page.keyboard.press('Tab'); }
  }
}

export default {
  name: 'Jotform — card layout, one question at a time',
  url: 'https://form.jotform.com/810000000000001',
  page: htmlPage(`<div class="jfWelcome"><div class="jfWelcome-title">Larkspur Gallery: application</div><button class="jfWelcome-button" id="jfCard-welcome-start" type="button">START</button></div>
<form class="jotform-form" id="810000000000001" name="form_810000000000001" action="https://submit.jotform.com/submit/810000000000001" method="post" autocomplete="on" novalidate style="display:none"><ul class="jfForm-all">${cards.map(card).join('\n')}<li style="display:none">Should be Empty:<input name="website" aria-hidden="true" type="hidden" value=""></li></ul></form><script>${SITE}</script>`, { title: 'Application', head: CSS }),
  expect,
  blank: ['whyUs'],
  before: async (tab) => { await tab.page.click('#jfCard-welcome-start'); await sleep(200); },
  // The applicant presses Next on each card, after correcting whatever is missing or wrong.
  async steps(tab, { check, problems }) {
    for (const [i, c] of cards.entries()) {
      const want = Object.fromEntries(c.keys.filter((k) => k in expect).map((k) => [k, expect[k]]));
      await poll(async () => { const a = await tab.answers(); return Object.keys(want).every((k) => a[k]?.length); }, i ? 6000 : 500);
      await tab.settle();
      await check({ expect: want, blank: c.keys.filter((k) => !(k in expect)) }, `card ${i + 1}`);
      if (i === cards.length - 1) break;
      const have = await tab.answers();
      const right = (k) => (expect[k] instanceof RegExp ? expect[k].test(have[k] ?? '') : k in expect ? String(have[k] ?? '') === expect[k] : false);
      if (await current(tab.page) === i) await byHand(tab.page, c, c.keys.filter((k) => k in hand && !right(k)));
      await next(tab.page, i);
      if (await current(tab.page) !== i + 1) { problems.push(`card ${i + 2} was never reached`); return; }
    }
  },
  async human(page) {
    await page.click('#jfCard-welcome-start');
    for (const [i, c] of cards.entries()) {
      await byHand(page, c, c.keys.filter((k) => k in hand));
      if (i < cards.length - 1) await next(page, i);
    }
  },
};
