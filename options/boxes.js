/**
 * Hasanify — What is typed into the boxes of the dashboard
 * ---------------------------------------------------------------------------
 * It is taken as it is meant: blanks around a text are cut off, and "21" is the
 * year 2021. What may not be meant is pointed out under the box and never
 * refused: a slip in red, or a note that says what a form will get. Both are
 * read the way a form is filled (shared/questions.js).
 */
(() => {
  'use strict';
  const { fullYear } = globalThis.HasanifySchema, { isSlow } = globalThis.HasanifyOptions, { tooGeneral } = globalThis.HasanifyReply;
  const Questions = globalThis.HasanifyQuestions, Places = globalThis.HasanifyPlaces;

  const slip = (words) => ({ words }), note = (words) => ({ words, isNote: true });
  /** `hint`: a slip or a note. Without one, what stands there goes. */
  function pointOut(el, hint) {
    const under = el.nextElementSibling?.matches('.slip, .note') ? el.nextElementSibling : null;
    if (hint && !hint.isNote) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    if (!hint) { under?.remove(); return; }
    const words = Object.assign(under ?? document.createElement('small'), { className: hint.isNote ? 'note' : 'slip', textContent: hint.words });
    if (!under) el.after(words);
  }

  // ── What may not be meant: (the text, the profile or the entry it is in) → a slip, a note or nothing ──

  const two = (n) => String(n).padStart(2, '0'), today = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const NO_NUMBER = 'Boxes that want a number stay empty';

  function pay(v, { preferences }) {
    const { amount, period } = Questions.payOf(v);
    if (amount == null) return note(`${NO_NUMBER}.`);
    if (amount < 10000 && !period && !preferences.salaryPeriod) return note('Per month or per hour? Choose it under “These amounts are”.');
    return v.replace(/\D/g, '') === String(amount) ? null : note(`Boxes that want a number get ${amount}.`);
  }
  function phone(v, { personal }) {
    const { code, digits, extension } = Questions.phoneOf(personal), n = digits.length;
    if (n > 13) return slip('This looks like more than one number. Keep one phone number here.');
    if (code === '1' && n !== 10) return slip(`With +1 a number has 10 digits. This one has ${n}.`);
    if (n < 6) return slip('This number looks too short.');
    return extension ? note(`Forms get ${digits}, and ${extension} where they ask for an extension.`) : null;
  }
  function grade(v) {
    const is = Questions.gradeOf(v);
    if (!is) return note(`${NO_NUMBER}.`);
    if (!is.scale) return note(`${NO_NUMBER}, unless you add what it is out of, like ${v}/${[4, 5, 10].find((most) => is.n <= most) ?? 100}.`);
    return v.includes(String(is.n)) ? null : note(`Boxes that want a number get ${is.n}.`);
  }
  function phrase(v, entry) {
    if (entry.source === 'learned') return null;
    if (!entry.isRegex) return tooGeneral(v) ? slip('These words are in many questions, and this answer would go into all of them. Add more of the question.') : null;
    try { new RegExp(v, 'i'); } catch (err) { return slip(`This expression can’t be read: ${err.message.split(': ').at(-1)}.`); }
    return isSlow(v) ? slip('This expression could take too long on a page, so it isn’t used. Make it simpler.') : null;
  }
  const link = (v) => (/^(?:https?:\/\/)?[^\s/.@]+(?:\.[^\s/.@]+)+(?:[/?#]\S*)?$/i.test(v) ? null : slip('This doesn’t look like a web address.'));

  const HINTS = {
    'personal.email': (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : slip('This e-mail address doesn’t look complete.')),
    'personal.phone': phone,
    'personal.phoneCountryCode': (v) => (Places.countryOfDial(v.replace(/\D/g, '').replace(/^00/, '')) ? null : slip('Write it like +1 or +44.')),
    'links.linkedin': link, 'links.github': link, 'links.portfolio': link, 'links.website': link, 'links.twitter': link, 'links.url': link,
    'preferences.desiredSalary': pay, 'preferences.currentSalary': pay,
    'preferences.earliestStartDate': (v) => (v < today() ? note('This day has passed. Choose a new one, or leave it empty.') : null),
    'experience.endDate': (v, e) => (!e.current && e.startDate && v < e.startDate ? slip('This is before the start.') : null),
    'education.endDate': (v, e) => (e.startDate && v < e.startDate ? slip('This is before the start.') : e.current && v < today().slice(0, 7) ? note('This date has passed. If you have finished, untick “I am still studying here”.') : null),
    'education.gpa': grade,
    'customAnswers.question': phrase,
    'customAnswers.answer': (v, entry) => (entry.question ? null : note('Not used yet: write some words of the question above.')),
  };

  // ── Boxes. Each function returns what shows the stored value again; nobody's typing is disturbed by it. ──

  /** read() → what is stored · write(value) · about() → the profile or the entry, for the hint of this `kind` */
  function bindText(el, { read, write, kind, about }) {
    const said = () => el.value.trim(), hint = () => (said() ? HINTS[kind]?.(said(), about()) : null);
    el.addEventListener('input', () => {
      write(said());
      const now = hint();
      pointOut(el, el.hasAttribute('aria-invalid') && now && !now.isNote ? now : null); // a slip stays until it is corrected; everything else waits until the box is left
    });
    el.addEventListener('change', () => { if (el.value !== said()) el.value = said(); pointOut(el, hint()); });
    return () => {
      const v = String(read() ?? '');
      if (el.tagName === 'SELECT' && v && ![...el.options].some((o) => o.value === v)) el.add(new Option(v, v)); // an answer that isn't in this list stays
      if (said() !== v) el.value = v; // a blank at the end of what is being typed is no difference
      if (el !== document.activeElement) pointOut(el, hint());
    };
  }

  /** "2018-06" → Jun 2018 · "2027-03-15" → Mar 15, 2027 */
  function inWords(date) {
    const [y, m, d] = String(date ?? '').split('-').map(Number);
    if (!y || !m) return '';
    const at = new Date(2000, m - 1, d || 1);
    at.setFullYear(y); // new Date(21, …) would be 1921
    return at.toLocaleDateString(undefined, { year: 'numeric', month: 'short', ...(d ? { day: 'numeric' } : {}) });
  }

  const PAUSE = 400; // ms
  const unfinished = new WeakMap(); // date box → what is left to do when the page is left with the cursor in it
  /**
   * A date box reports every key that makes a valid date: on the way to 2019 it says 0002 and 0020. So a date is taken over
   * once its year is one that somebody can mean and the typing has stopped. When the box is left, two digits are completed.
   */
  function bindDate(el, { read, write, kind, about }) {
    let timer = 0, shown = null;
    const year = () => Number(el.value.split('-')[0]), fits = () => (el.value ? fullYear(year()) === year() : !el.validity.badInput);
    const take = () => { clearTimeout(timer); if (fits() && el.value !== read()) { shown = el.value; write(el.value); } };
    const check = () => {
      if (fits()) { pointOut(el, el.value ? HINTS[kind]?.(el.value, about()) : null); return; }
      const kept = read() && read() !== el.value ? ` Hasanify keeps ${inWords(read())}.` : '';
      pointOut(el, slip((el.value ? `The year ${year()} can’t be right.` : 'This date isn’t complete.') + kept));
    };
    const done = () => {
      const meant = el.value && fullYear(year());
      if (meant && meant !== year()) el.value = el.value.replace(/^\d+/, String(meant));
      take();
      check();
    };
    el.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { take(); if (fits()) check(); }, PAUSE); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); });
    for (const type of ['blur', 'change']) el.addEventListener(type, () => { if (document.activeElement !== el) done(); }); // still in it: another window is in front, or the next key will come
    unfinished.set(el, done);
    return () => { if (read() !== shown) el.value = shown = read(); if (el !== document.activeElement) check(); };
  }
  const finish = () => unfinished.get(document.activeElement)?.();

  globalThis.HasanifyBoxes = Object.freeze({ bindText, bindDate, finish, inWords, today });
})();
