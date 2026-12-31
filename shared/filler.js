/**
 * Hasanify — Filler (shared)
 * ---------------------------------------------------------------------------
 * Puts one answer into one control and checks that it stuck.
 *
 *   fill(field, plan, help)      → { status, value, review, why }
 *        status: 'filled' · 'as-is' (was right already) · 'no-option' · 'no-value' · 'failed' ·
 *                'left' (the choices of a list show that this isn't ours to answer)
 *   compare(field, plan, help)   → { current, same, wanted }   without touching anything
 *
 * `field.words` is HasanifyControls.describe(field); `plan` comes from
 * HasanifyQuestions.plan (or from a saved answer). `help` is what only the
 * whole form can tell:
 *   replan(options)   plan again, now that the choices of a list are known
 *   phone             { code, digits, local (see HasanifyQuestions.phoneOf), country, there: the calling code of the employer's country or '', codeBox, areaBox: boxes of their own }
 *   calm({ plain })   resolves when the applicant pauses: some controls need the focus. `plain`: this one doesn't
 */
(() => {
  'use strict';
  const C = globalThis.HasanifyControls;
  const Q = globalThis.HasanifyQuestions;
  const O = globalThis.HasanifyOptions;
  const Calendar = globalThis.HasanifyCalendar;
  const { norm, make } = O;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ═════════════════════════════════════════════════════════════════════════
  // 1. What to type
  // ═════════════════════════════════════════════════════════════════════════

  /** Is a country with this calling code theirs? America's +1 has many: "1876" is Jamaica. */
  const isTheirs = (dial, { digits, code }) => !dial || `${code}${digits}`.startsWith(dial);
  /** Every way to write the phone number, best first for this box. Bare digits are a number in the country of the box, or of the employer. */
  function phoneForms(field, el, phone) {
    const { digits, code, local, codeBox, areaBox, there } = phone, ten = code === '1' && digits.length === 10;
    if (areaBox && digits.length === 10) return [digits.slice(3), `${digits.slice(3, 6)}-${digits.slice(6)}`];
    if (el.type === 'number' || !code) return [digits];
    const { dial, typed } = C.flagOf(field), hint = el.placeholder ?? '', american = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    const bare = ten ? [digits, american, american.replace(/\((\d+)\) /, '$1-')] : dial || codeBox ? [digits, local] : [local, digits];
    const whole = [`+${code}${digits}`, ...(ten ? [`+1 ${bare[2]}`] : []), `00${code}${digits}`, `${code}${digits}`];
    const abroad = dial && !codeBox ? !isTheirs(dial, phone) : !codeBox && !!there && there !== code;
    const atHome = codeBox || (!typed && (dial ? !abroad : ten && there === code));
    // "(555) 555-5555" in the empty box: write it that way. "+49 176 123 4455": they want the country code in front.
    const shape = /[+(]?[\dXx_#][\dXx_#()\s./-]{5,}[\dXx_#]/.exec(hint)?.[0] ?? '', slots = (shape.match(/[\dXx_#]/g) ?? []).length;
    const shaped = [digits, `${code}${digits}`].filter((d) => slots === d.length && (d === digits ? !abroad && !/^\+|^0/.test(shape) : shape.startsWith('+')) && !(d !== digits && codeBox)).map((d) => { let i = 0; return shape.replace(/[\dXx_#]/g, () => d[i++]); });
    const forms = codeBox ? bare : abroad ? whole : atHome && !/^\D{0,8}\+\d/.test(hint) ? [...bare, ...whole] : [...whole, ...bare];
    return [...new Set([...shaped, ...forms])].filter((t) => t.length <= C.roomIn(el));
  }
  /** Is the applicant's number in the box, and the country it shows theirs? "512 555 0143" in a box set to Germany is somebody else's number. */
  function hasPhone(field, phone) {
    const { digits, code, codeBox, areaBox } = phone, value = C.read(field), has = value.replace(/\D/g, '');
    if (areaBox) return digits.endsWith(has) && has.length >= 7;
    const front = has.slice(0, -digits.length), whole = /^\(?\+/.test(value);
    if (!digits || !has.endsWith(digits) || !(codeBox || isTheirs(C.flagOf(field).dial, phone))) return false;
    return new RegExp(whole ? `^${code}0?$` : `^(?:|0|8|06|(?:00|011)?${code}0?)$`).test(front);
  }

  /** Does the day stand before the month here? America writes 3 April as 4/3, nearly everybody else as 3/4. */
  const dayFirst = ({ lang = '' }, { there = '' } = {}) => (/^(?!en)[a-z]|^en-(?:GB|AU|NZ|IE|ZA|IN)\b/i.test(lang) || (!!there && there !== '1'));
  /** Other ways to write a date, for boxes that refuse the first one. */
  function dateForms({ y, m, d }, room, daysFirst) {
    const mm = O.pad(m), dd = O.pad(d || 1), start = daysFirst ? `${dd}/${mm}` : `${mm}/${dd}`;
    return [`${start}/${y}`, `${y}-${mm}-${dd}`, ...(d && room < 10 ? [`${start}/${O.pad(y % 100)}`] : []), `${mm}/${y}`, `${y}-${mm}`];
  }

  const isPhone = ({ key, answer }, help) => key === 'personal.phone' && !!help.phone?.digits && answer.type !== 'remembered';
  /** Every way to write the answer, best first: also its other names (TX, US, the first letter of a middle name). */
  function forms(field, plan, help, el) {
    const { answer, key } = plan, { words = {} } = field;
    if (isPhone(plan, help)) return phoneForms(field, el, help.phone);
    const first = Q.textFor(answer, { ...words, type: el.type ?? words.type });
    const list = [first];
    if (answer.type === 'date') list.push(...dateForms(answer.date, C.roomIn(el), dayFirst(words, help.phone)));
    if (/^(?:number|dial)$/.test(answer.type) || /salary/.test(key ?? '')) list.push(String(answer.value ?? ''), String(first).replace(/[^\d.]/g, ''));
    if (/^links\./.test(key ?? '') && first) list.push(/^https?:/i.test(first) ? first.replace(/^https?:\/\/(?:www\.)?/i, '') : `https://${first}`);
    if (el.type === 'url' && first && !/^https?:/i.test(first)) list.unshift(`https://${first}`);
    if (answer.type !== 'dial') list.push(...(answer.candidates ?? []));
    return [...new Set(list.map((t) => String(t ?? '')).filter(Boolean))];
  }
  /** A long text without its end: whole sentences or lines of it, or as many of the skills as fit. '' for anything that isn't true any more when a part is missing. */
  function shorten(plan, text, room) {
    const items = itemsOf(plan)?.map((a) => a.text) ?? [];
    while (items.length && items.join(', ').length > room) items.pop();
    if (items.length || itemsOf(plan)) return items.join(', ');
    const end = Math.max(0, ...[...text.slice(0, room + 1).matchAll(/(?<=\p{L}{3}|[\d)"'”’%])[.!?…]+(?=\s)|[。！？](?=.)|\S(?=\s*\n)/gu)].map((m) => m.index + m[0].length));
    return end >= 40 ? text.slice(0, end) : '';
  }
  /** The texts that answer this box and fit in, best first. */
  function texts(field, plan, help, el = field.rich ?? field.el) {
    const all = forms(field, plan, help, el), room = C.roomIn(el), fit = all.filter((t) => t.length <= room);
    return fit.length || !all.length ? fit : [shorten(plan, all[0], room)].filter(Boolean);
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 2. Same answer, written differently?
  // ═════════════════════════════════════════════════════════════════════════

  const squash = (v) => norm(String(v ?? '').replace(/^https?:\/\/(?:www\.)?/i, '').replace(/\/+$/, '')).replace(/ /g, '');
  const numbers = (v) => (String(v).match(/\d+/g) ?? []).map(Number).join(',');
  /** The amount a text stands for, however it is written: "$110,000.00", "110.000,00 €", "110 000", "2 weeks". null: it is no amount. */
  function amountIn(text) {
    const m = /^\D{0,12}(\d+(?:\.\d+)?)\D{0,12}$/.exec(O.digits(String(text ?? '').replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1')));
    return m && Number(m[1]);
  }
  const isBare = (v) => /^[$€£₹]?\s*[\d\s.,/-]+\s*(?:[A-Z]{3}|[$€£₹])?$/.test(String(v).trim());
  /** Case, punctuation, "https://", phone format, 1/2020 or 01/2020, "$110,000" or "110000". */
  function sameText(current, wanted) {
    const a = squash(current), b = squash(wanted);
    if (!a || !b) return a === b;
    if (a === b) return true;
    const da = String(current).replace(/\D/g, ''), db = String(wanted).replace(/\D/g, '');
    const callable = (v) => /^[+\d\s().-]{7,}$/.test(String(v).trim());
    if (callable(current) && callable(wanted) && Math.min(da.length, db.length) >= 7) return da.endsWith(db) || db.endsWith(da);
    if (isBare(current) && isBare(wanted)) {
      const x = amountIn(current), y = amountIn(wanted);
      return x != null && y != null ? x === y : numbers(current) === numbers(wanted) || (da === db && da.length > 2);
    }
    // A long description is compared on its words: boxes cut and reformat it.
    return b.length > 200 && a.length > 150 && (b.startsWith(a.slice(0, 150)) || a.startsWith(b.slice(0, 150)));
  }

  function chosen(field, options) {
    if (field.kind === 'select') return options.flatMap((o, i) => (o.el.selected && !O.isPlaceholder(o) ? [i] : []));
    return field.members.flatMap((m, i) => (C.isOn(m) ? [i] : []));
  }
  /** What a single check box should be: true, false, or null when the answer doesn't settle it. */
  function wantsTick(field, { answer }) {
    if (answer.type === 'bool') return answer.value;
    const hit = O.choose([{ text: field.words.label, value: '' }], answer);
    return hit ? true : null;
  }

  /** Is this what a list calls the answer? */
  const says = (a, text) => a.select?.([{ i: 0, text, value: '' }])?.score >= 72 || sameText(text, a.text ?? '') || (a.candidates ?? []).some((t) => sameText(text, t));

  function compare(field, plan, help = {}) {
    const current = C.read(field), { answer } = plan;
    if (!answer) return { current, same: true, wanted: '' };
    switch (field.kind) {
      case 'calendar': return { current, same: answer.type !== 'date' || Calendar.sameDate(current, answer.date) === true, wanted: answer.text ?? '' };
      case 'text': case 'textarea': {
        if (answer.type === 'date' && field.kind === 'text' && Calendar.sameDate(current, answer.date)) return { current, same: true, wanted: '' };
        const list = texts(field, plan, help);
        if (isPhone(plan, help) && field.kind === 'text') return { current, same: hasPhone(field, help.phone), wanted: list[0] ?? '' };
        const same = list.some((t) => sameText(current, t)) || (answer.candidates ?? []).some((t) => sameText(current, t)) || (answer.type === 'place' || answer.type === 'street' || answer.suggest ? answer.select?.([{ i: 0, text: current, value: '' }])?.score >= 85 : false);
        return { current, same: !!same, wanted: list[0] ?? '' };
      }
      case 'select': case 'radio': case 'checkbox-group': {
        const options = C.optionsOf(field), multi = field.kind === 'checkbox-group' || !!field.el.multiple;
        const hit = O.choose(options, answer, { multi });
        if (!hit) return { current, same: true, wanted: '' };
        const now = chosen(field, options);
        return { current, same: multi ? hit.picks.every((i) => now.includes(i)) : now.length === 1 && now[0] === hit.picks[0], wanted: hit.picks.map((i) => options[i].text).join(', ') };
      }
      case 'checkbox': { const want = wantsTick(field, plan); return { current, same: want == null || want === !!current, wanted: want ? 'Yes' : 'No' }; }
      case 'date': {
        if (answer.type !== 'date') return { current, same: true, wanted: '' };
        const { y, m, d } = answer.date, has = current.split('-');
        const want = ['y', 'm', 'd'].filter((k) => field.parts[k]).map((k) => ({ y, m, d: d || 1 })[k]);
        const same = has.length === want.length && has.every((v, i) => Number(v) === want[i] || norm(v).slice(0, 3) === norm(O.MONTHS[want[i] - 1]).slice(0, 3) || (i === 0 && String(want[i]).endsWith(v)));
        return { current, same, wanted: want.join('-') };
      }
      case 'file': return { current, same: true, wanted: '' };
      default: {
        const wanted = answer.text ?? '';
        if (!current) return { current, same: false, wanted };
        const many = answer.items?.length > 1 ? answer.items : null;
        return { current, same: many ? many.some((a) => says(a, current)) : says(answer, current) || norm(current).split(' ').length > 1 && ` ${norm(current)} `.includes(` ${norm(wanted)} `), wanted };
      }
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 3. Boxes to type into
  // ═════════════════════════════════════════════════════════════════════════

  const LIST_KEYS = /^(?:skills\.(?:technical|languages|certifications)|workAuth\.countries)$/;
  const itemsOf = ({ answer, key }) => answer.items ?? (LIST_KEYS.test(key ?? '') && answer.text ? answer.text.split(/\s*,\s*/).filter(Boolean).map((t) => make.text(t)) : null);

  /** A plain box that offers places or names while you type. */
  const offers = (el) => el.matches('[aria-autocomplete], [role="combobox"], [list], .pac-target-input, [class*="autocomplete" i], [class*="typeahead" i]') || /start typing|type to search|search for|^search \w/i.test(el.placeholder ?? '');
  const refused = (el) => { const v = el.validity; return !!v && (v.patternMismatch || v.typeMismatch || v.badInput || v.stepMismatch || v.rangeOverflow || v.rangeUnderflow); };

  /** Type and take one of the suggestions. → the result, or null when the box offers nothing. */
  async function fromSuggestions(field, plan, { sure }) {
    const { answer } = plan;
    const menu = C.openMenu({ ...field, kind: 'combobox' });
    try {
      const queries = [...new Set([...(answer.candidates ?? [answer.text]), ...(answer.searches ?? [])].filter(Boolean))].slice(0, 4);
      let offered = false;
      for (const [n, query] of queries.entries()) {
        const state = await menu.search(query, { patience: sure || offered ? 2600 : n ? 500 : 800 });
        if (!state) return null;
        if (state.rows.length) {
          offered = true;
          const hit = O.choose(state.rows, answer);
          if (hit && hit.score >= 72 && await menu.pick(state.rows[hit.picks[0]])) { await sleep(60); return { status: 'filled', review: hit.review, picked: true }; }
        } else if (!state.empty && !state.loading && !sure) return offered ? { status: 'no-option' } : null;
      }
      return offered ? { status: 'no-option' } : null;
    } finally { menu.done(); }
  }

  /**
   * A date. Boxes with a calendar read "03/04/2027" or "2027" their own way, some without a word,
   * so what is typed is only good when the box still shows that date afterwards. Without a hint how
   * it should be written the calendar itself is the safest way.
   */
  async function fillDateBox(field, plan, help) {
    await help.calm?.();
    const opening = Calendar.watch(field); // some open their calendar as soon as something is typed
    try { return await dateInto(field, plan, help, opening); } finally { opening.done(); }
  }
  async function dateInto(field, plan, help, opening) {
    const { date } = plan.answer, { el, words = {} } = field, before = el.value;
    const native = /^(?:date|month|week|datetime-local)$/.test(el.type), known = native || !!Q.dateParts(words);
    /** Is it this date the box shows? "03" and "March" alone can't tell, and are only fine when nothing more was typed. */
    const right = (text) => { const v = C.read(field); return !!v && (Calendar.sameDate(v, date) ?? Calendar.sameDate(text, date) == null); };
    const list = texts(field, plan, help);
    let taken = ''; // goes in, though the rules of the box want something else
    const type = async (text) => {
      await C.fillText(field, text === list[0] ? (e) => texts(field, plan, help, e)[0] ?? text : text, { tab: true });
      for (const ms of [0, 30, 90]) { await sleep(ms); if (!right(text)) return false; }
      if (refused(el)) taken ||= text;
      return !refused(el);
    };
    /** "04/03/2027" is the third of April in America, and the fourth of March elsewhere. */
    const unsure = (text) => !known && /^(?:en\b|$)/i.test(words.lang ?? '') && date.d <= 12 && date.d !== date.m && /^\d\d\/\d\d\/\d+$/.test(text);
    if (known && await type(list[0])) return { status: 'filled' };
    if (native && taken) return { status: 'filled', review: 'The page may not take this date. Please check.' };
    const how = native ? 'none' : await Calendar.pick(field, date, { quick: true, opening });
    if (how === 'picked' && right()) return { status: 'filled' };
    // "March 15, 2027" says it without a doubt, unless a date picker reads it
    for (const text of known ? list.slice(1) : how === 'none' ? list : [...list.slice(1), list[0]]) if (text && await type(text)) return { status: 'filled', review: how === 'blocked' ? 'The page may not take this date. Please check.' : unsure(text) ? 'Day and month may be swapped. Please check.' : '' };
    if (how === 'far' && await Calendar.pick(field, date, { longest: 15000 }) === 'picked' && right()) return { status: 'filled' };
    if (taken) { await C.fillText(field, taken, { tab: true }); if (right(taken)) return { status: 'filled', review: 'The page may want this written differently' }; }
    if (el.value !== before) await C.fillText(field, before, { tab: true }); // the old one, or none, is better than a wrong one
    return how === 'blocked' ? { status: 'no-option', why: 'This date can’t be chosen here' } : { status: 'failed' };
  }
  async function fillCalendar(field, plan, help) {
    if (plan.answer.type !== 'date') return { status: 'no-value' };
    await help.calm?.();
    const how = await Calendar.pick(field, plan.answer.date, { longest: 15000 });
    if (how === 'picked' && C.read(field)) return Calendar.sameDate(C.read(field), plan.answer.date) === false ? { status: 'filled', review: 'Check this date' } : { status: 'filled' };
    return how === 'blocked' ? { status: 'no-option', why: 'This date can’t be chosen here' } : { status: 'failed' };
  }

  /**
   * A phone number. Many boxes have a country of their own and start with that of the site or of the visitor: what counts is what
   * the box shows in the end. "+1…" switches most of them, the others are asked for their list of countries.
   */
  async function fillPhone(field, plan, help) {
    const { phone } = help, before = field.el.value, was = C.complaintOf(field);
    /** Choose their country in the list of the box. → does it show that country now? */
    const choose = async (el, kind) => { await fill({ el, kind, words: { label: 'Phone country code' } }, { key: 'personal.phoneCountryCode', answer: make.dialCode(phone.code, phone.country) }, { calm: help.calm, anew: true }); field = C.renew(field); return isTheirs(C.flagOf(field).dial || '?', phone); };
    /** → does the box hold the number, also a moment later? */
    const holds = async () => { for (const ms of [0, 30, 60]) { await sleep(ms); if (!hasPhone(field, phone)) return false; } return true; };
    const minds = () => { const says = C.complaintOf(field); return refused(field.el) || (!!says && says !== was); };
    await help.calm?.({ plain: true });
    const { select, dial } = C.flagOf(field);
    if (select && !isTheirs(dial || '?', phone)) await choose(select, 'select');
    for (let tries = 0; tries < 2; tries++) {
      const forms = phoneForms(field, field.el, phone);
      let taken = '';
      for (const text of forms) {
        await C.fillText(field, text);
        if (!await holds()) continue;
        if (!minds()) return { status: 'filled' };
        taken ||= text;
      }
      if (taken) { await C.fillText(field, taken); return { status: 'filled', review: 'The page may want this written differently' }; }
      if (forms.length && !C.read(field)) { await C.pasteText(field, forms[0]); if (await holds()) return { status: 'filled' }; }
      const flag = C.flagOf(field);
      if (tries || !flag.button || isTheirs(flag.dial || '?', phone) || !await choose(flag.button, 'listbox')) break;
    }
    if (field.el.value !== before) await C.fillText(field, before);
    return { status: 'failed', why: isTheirs(C.flagOf(field).dial, phone) ? '' : 'The phone box shows another country' };
  }

  /** "512" "555" "0143": only a number that is written that way. */
  async function fillPieces(field, plan, help) {
    const { code, digits } = isPhone(plan, help) ? help.phone : {};
    await help.calm?.({ plain: true });
    return { status: code === '1' && digits.length === 10 && await C.fillPieces(field, [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)]) ? 'filled' : 'failed' };
  }

  const TOO_LONG = 'Too long for this box. Please write a shorter answer.', SHORTENED = 'Shortened to fit. Please check.';
  /** → the outcome, or null for a box that takes plain text */
  async function fillTags(field, items) {
    const out = await C.fillTags(field, items.map((a) => a.text));
    if (!out) return null;
    if (!out.made) return { status: 'failed', why: 'This box takes one skill at a time. Please add them yourself.' };
    return { status: out.isNew ? 'filled' : 'as-is', review: out.odd ? `The page made “${out.odd}” of one of them. Please check.` : out.made < items.length ? SHORTENED : '' };
  }
  async function fillBox(field, plan, help) {
    if (field.pieces) return fillPieces(field, plan, help);
    if (plan.answer.type === 'date' && field.kind === 'text') return fillDateBox(field, plan, help);
    if (isPhone(plan, help) && field.kind === 'text') return fillPhone(field, plan, help);
    const el = field.rich ?? field.el;
    const items = itemsOf(plan);
    await help.calm?.({ plain: !field.rich });
    const tags = items && field.kind === 'text' && await fillTags(field, items);
    if (tags) return tags;
    const all = forms(field, plan, help, el), list = texts(field, plan, help, el), before = el.value;
    if (!list.length) return all.length ? { status: 'failed', why: TOO_LONG } : { status: 'no-value' };
    if (!field.rich && field.kind === 'text' && (plan.answer.suggest || (offers(field.el) && plan.answer.type !== 'date'))) {
      await help.calm?.();
      const hit = await fromSuggestions(field, plan, { sure: offers(field.el) });
      if (hit?.status === 'filled') return hit;
    }
    const amount = isBare(list[0]) || /^(?:number|duration)$/.test(plan.answer.type) || /salary/.test(plan.key ?? '') ? amountIn(list[0]) : null, cents = amount == null ? '' : String(Math.round(amount * 100));
    /** What the page made of a text: is its end missing, or is it another amount? */
    const spoiled = (text, now) => { const n = amount == null ? null : amountIn(now), a = squash(now), b = squash(text); return n != null ? n !== amount : a !== b && b.startsWith(a); };
    let got = '', text = '', made = '', taken = ''; // made: what the page turned it into · taken: goes in, though the rules of the page want another form
    for (let i = 0; i < list.length; i++) {
      text = list[i];
      got = await C.fillText(field, i ? text : (e) => texts(field, plan, help, e)[0] ?? text);
      if (got && !field.rich && spoiled(text, got)) {
        made = got;
        got = '';
        list.push(...[amountIn(made) * 100 === amount && cents, shorten(plan, all[0], made.length)].filter((t) => t && !list.includes(t))); // the last two digits are cents; only so much fits
      } else if (got) { if (!refused(el)) break; taken ||= text; }
    }
    if (taken && (!got || refused(el))) got = await C.fillText(field, text = taken);
    if (!got && !made && el.isConnected && !field.rich) got = await C.pasteText(field, text = list[0]);
    if (!got && !made && el.isConnected && !field.rich && !plan.answer.suggest) { // only takes what it offers
      const hit = await fromSuggestions(field, { ...plan, answer: { candidates: [list[0]], ...plan.answer } }, { sure: false });
      if (hit) return hit;
    }
    if (plan.answer.suggest) { await sleep(offers(field.el) ? 500 : 250); got = field.el.isConnected ? field.el.value : got; } // some wipe what wasn't picked
    // "Select an option from the list": other words stand in the box, but the page doesn't take them.
    if (got && !field.rich && field.kind === 'text' && offers(field.el)) {
      await sleep(plan.answer.suggest ? 0 : 350);
      if (/\b(?:select|choose|pick)\b.*\b(?:list|options?|suggestions?|dropdown)\b/i.test(C.complaintOf(field) ?? '')) { await C.fillText(field, before, { tab: true }); return { status: 'no-option' }; }
    }
    if (!got) {
      if (el.isConnected && !field.rich && el.value !== before) await C.fillText(field, before);
      return { status: 'failed', why: !made ? '' : amount == null ? TOO_LONG : `The page turns this into ${made}. Please check.` };
    }
    return { status: 'filled', review: el.isConnected && refused(el) ? 'The page may want this written differently' : all.includes(text) || text === cents ? '' : SHORTENED };
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 4. Lists, choices, dates, files
  // ═════════════════════════════════════════════════════════════════════════

  /** Questions with one true answer: what a page has chosen before in a list for several would be sent along with it. */
  const ONE_TRUE = /^(?:workAuth\.citizenship|address\.country)$/;
  const stays = (texts) => (texts.length ? `${texts.map((t) => `“${t}”`).join(', ')} was chosen already. Please check.` : '');

  async function fillSelect(field, plan, help) {
    const options = C.optionsOf(field), { multiple } = field.el;
    const hit = O.choose(options, plan.answer, { multi: multiple });
    if (!hit) return { status: 'no-option' };
    await help.calm?.({ plain: true });
    const only = ONE_TRUE.test(plan.key ?? ''), other = multiple && !only ? chosen(field, options).filter((i) => !hit.picks.includes(i)).map((i) => options[i].text) : [];
    const drawn = C.drawnFor(field), out = { status: 'filled', review: hit.review || stays(other) };
    if (!await C.fillSelect(field, hit.picks, { only })) return { status: 'failed' };
    if (!drawn || await drawn.follows()) return out;
    drawn.undo(); // the drawn list tells the page only of what is new
    const { status } = await fillList(drawn.field, plan, { calm: help.calm });
    if (status === 'filled' && compare(field, plan).same && (!only || chosen(field, C.optionsOf(field)).length === hit.picks.length)) return out;
    return await C.fillSelect(field, hit.picks, { only }) ? { ...out, review: 'The page shows something else here. Please check.' } : { status: 'failed' };
  }

  const isNative = (el) => el.localName === 'input'; // choices drawn by the page take the focus when they are pressed
  async function fillChoice(field, plan, help) {
    const options = C.optionsOf(field), multi = field.kind === 'checkbox-group';
    const hit = O.choose(options, plan.answer, { multi });
    if (!hit) return { status: 'no-option' };
    const { members } = field;
    await help.calm?.({ plain: members.every(isNative) });
    // Yes and No as two check boxes: ticking one unticks the other only on some sites.
    if (multi && !plan.answer.items && hit.picks.length === 1) for (const [i, m] of members.entries()) if (i !== hit.picks[0] && C.isOn(m)) await C.choose(field, m, false);
    for (const i of hit.picks) if (!await C.choose(field, members[i], true)) return { status: 'failed', why: C.isSilent(field) ? 'The page doesn’t show which answer is chosen. Please check.' : '' };
    if (hit.picks.length > 1) await C.choose(field, members[hit.picks[0]], true); // buttons that take one answer only: the best one
    return { status: 'filled', review: hit.review };
  }

  async function fillTick(field, plan, help) {
    const want = wantsTick(field, plan);
    if (want == null) return { status: 'no-option' };
    if (C.isOn(field.el) === want) return { status: 'as-is' };
    await help.calm?.({ plain: isNative(field.el) });
    return await C.choose(field, field.el, want) ? { status: 'filled' } : { status: 'failed' };
  }

  /** More than one answer fits in: chips, tags, "select all that apply". */
  const takesMany = (field) => !!field.el.multiple || !!C.closest(field.el, '[aria-multiselectable="true"]') || !!C.shellOf(field).querySelector('[class*="multi" i], [aria-multiselectable="true"], [class*="chip" i], [class*="tag" i]') || /[a-z]multi|multi[-_ ]?select/i.test(`${field.el.className} ${C.shellOf(field).className}`);

  /** What to type into a list's search box: the answer, its other names, then less of it (lists spell schools and places their own way). */
  function searchesFor({ text = '', candidates = [], searches = [] }) {
    const whole = text.replace(/^the\s+/i, '').trim();
    const start = whole.split(/\s+(?:at|-|–|—)\s+|\s*[,(/]\s*/i)[0];
    const all = [text, ...searches, ...candidates.slice(0, 3), whole, start, start.split(/\s+/).slice(0, 3).join(' ')].map((t) => String(t ?? '').trim());
    return [...new Set(all)].filter((t) => t.length > 1 && t.length < 80).slice(0, 6);
  }

  const INVITES = /\b(?:press|hit) (?:enter|return)\b|\b(?:add|create)\b/i; // "Press Enter to add “SQL”"
  async function fillList(first, plan, help) {
    await help.calm?.();
    let field = first, done = false;
    const menu = C.openMenu(field);
    const beside = (answers) => stays(menu.had.split(', ').filter((t) => t && !answers.some((a) => says(a, t)) && C.read(C.renew(field)).includes(t)));
    const best = (rows, now) => { const hit = rows.length ? O.choose(rows, now.answer) : null; return hit ? { ...hit, row: rows[hit.picks[0]] } : null; };
    /** Find one answer in the open list: what is drawn, then a search for it, then all the rest. */
    const find = async (now, state, { least = 55, one = false } = {}) => {
      const rows = state?.rows ?? [];
      let top = best(rows, now);
      if (top?.score >= 90) return top;
      if (top?.score >= 72 && rows.length <= 60) return best(await menu.everything(), now) ?? top; // a short list: nothing better to be found by searching
      if (!menu.searchBox()) { if (rows.length) top = best(await menu.everything(), now) ?? top; return top && top.score >= least ? top : null; }
      let query = '', sig = state?.sig, answered = false, silent = 0;
      // Slow servers: places and schools have to be picked, so they are worth the wait. A job title may simply not be on the list.
      const slow = !rows.length && (now.answer.type === 'place' || /location|address|school/i.test(now.key ?? ''));
      for (const [n, text] of searchesFor(now.answer).entries()) {
        const before = C.read(field);
        const found = await menu.search(text, slow && !n ? { patience: 3600 } : {});
        if (!found) break;
        if (menu.taken(before)) return { taken: true, score: 100, review: '' };
        if (!rows.length && !found.rows.length && !found.empty && !found.loading && ++silent === (one ? 1 : 2)) return null; // no list, whatever is typed
        answered ||= found.empty || (found.rows.length > 0 && found.sig !== sig);
        sig = found.sig;
        let hit = best(found.rows, now);
        // Eighteen towns are called Austin, and the list shows ten: the others come with scrolling.
        if (!n && (!hit || hit.score < 72) && found.rows.length >= 8 && now.answer.type === 'place') hit = best(await menu.everything(80, { grows: true }), now) ?? hit;
        if (hit && hit.score >= 72) return hit;
        if (hit && (!top || hit.score > top.score)) { top = hit; query = text; }
      }
      if (one && answered) return null; // the search works, so this skill isn't in there; no other choice will do instead
      const all = await menu.search(query);
      top = all?.rows.length ? best(query ? all.rows : await menu.everything(), now) : null;
      return top && top.score >= least ? top : null;
    };
    try {
      let state = await menu.open();
      if (!state && !menu.searchBox()) return { status: 'failed' };
      // The choices are known now. They may say that something else is asked, or that it isn't for us to answer.
      const known = state?.rows.length ? help.replan?.(state.rows.map((r) => r.text)) : null;
      if (known && (known.status === 'leave' || (known.status !== 'answer' && plan.assumed))) return { status: 'left', plan: known };
      const use = known?.status === 'answer' ? known : plan;
      const many = itemsOf(use);
      if (many && many.length > 1 && (takesMany(field) || LIST_KEYS.test(use.key ?? ''))) {
        let picked = 0, silent = 0;
        for (const item of many) {
          if (!field.el.isConnected) field = C.renew(field);
          const now = menu.look();
          if (picked && !now.rows.length && !(now.empty && menu.searchBox())) state = await menu.open();
          const hit = await find({ answer: item }, state, { least: 85, one: true });
          if (hit && (hit.taken || await menu.pick(hit.row, { keepOpen: true }))) picked++;
          state = menu.look();
          if (picked || state.rows.length || state.loading || (state.empty && !INVITES.test(state.sig))) continue;
          if (silent++) break;
          const tags = await fillTags(field, many); // no list of its own: it takes what is typed
          if (tags && tags.status !== 'failed') { done = true; return { ...tags, plan: use }; }
        }
        done = picked > 0;
        return picked ? { status: 'filled', review: beside(many), plan: use } : { status: 'no-option', plan: use };
      }
      let hit = await find(use, state);
      for (let depth = 0; hit; depth++) {
        if (hit.taken || await menu.pick(hit.row)) { done = true; return { status: 'filled', review: hit.review || (takesMany(field) ? beside([use.answer]) : ''), plan: use, picked: true }; }
        if (!menu.deeper || depth === 3) return { status: 'failed', plan: use };
        hit = await find(use, menu.deeper); // the answer is among the rows of this category, or the search knows where it is
      }
      // Never offers anything: a box that takes free text after all?
      if (field.kind === 'combobox' && !field.el.readOnly && field.el.isConnected && use.answer.text && !menu.look().rows.length && !state?.rows.length) {
        const got = await C.fillText(field, texts(field, use, help)[0] ?? '');
        await sleep(300);
        if (got && C.read(field)) { done = true; return { status: 'filled', review: 'Not picked from the list', plan: use, loose: true }; }
      }
      return { status: 'no-option', plan: use, empty: !state?.rows.length && !menu.look().rows.length };
    } finally {
      if (done) {
        const open = () => menu.el.isConnected && menu.expanded();
        await sleep(20);
        for (let i = 0; i < 7 && open() && !itemsOf(plan); i++) await sleep(40); // lists that fade out close by themselves
        if (open() || menu.keeper()) await menu.close({ picked: true }); else menu.done();
        if (menu.el.isConnected) C.leave(menu.el);
      } else await menu.close({ clear: true });
    }
  }

  async function fillDate(field, plan, help) {
    if (plan.answer.now) { const at = C.stillThere(field); return at ? fill(Object.assign(at.part, { words: at.part.words ?? { label: 'Year' } }), plan, { calm: help.calm }) : { status: 'no-option' }; }
    if (plan.answer.type !== 'date') return { status: 'no-value' };
    await help.calm?.();
    const { date } = plan.answer;
    const pick = async (f, part) => {
      const only = make.date({ y: date.y, m: date.m, d: date.d || 1 });
      const out = await fill(Object.assign(f, { words: f.words ?? { label: { m: 'Month', d: 'Day', y: 'Year' }[part] } }), { answer: part === 'd' ? make.number(date.d || 1, { text: String(date.d || 1) }) : only, key: plan.key }, { calm: help.calm });
      return out.status === 'filled' || out.status === 'as-is';
    };
    if (!await C.fillDate(field, date, pick)) return { status: 'no-option' };
    for (const ms of [0, 60, 200]) { await sleep(ms); if (C.read(field)) return { status: 'filled' }; }
    return { status: 'failed' };
  }

  /** { fileName, mimeType, dataUrl } → File */
  function fileFrom({ dataUrl, fileName, mimeType }) {
    const [, meta = '', b64 = ''] = /^data:([^,]*),(.*)$/s.exec(dataUrl) ?? [];
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], fileName || 'resume.pdf', { type: mimeType || meta.split(';')[0] || 'application/pdf' });
  }
  /** Does the page take this kind of file (accept=".pdf,.docx")? */
  function accepts(el, file) {
    const list = (el.accept ?? '').toLowerCase().split(/[,;\s]+/).filter(Boolean);
    const name = file.name.toLowerCase(), type = file.type.toLowerCase();
    // "pdf" without its dot means nothing to the browser, but says what the page wants (Dayforce).
    return !list.length || list.some((t) => (t.startsWith('.') ? name.endsWith(t) : t.endsWith('/*') ? type.startsWith(t.slice(0, -1)) : t.includes('/') ? t === type : name.endsWith(`.${t}`)) || t === '*' || t === '*/*');
  }
  async function fillFile(field, plan) {
    const { file } = plan.answer;
    if (field.opener) return { status: await C.attachThrough(field, file) };
    if (!accepts(field.el, file)) return { status: 'no-option', why: `This page doesn’t take .${file.name.split('.').pop()} files` };
    C.attach(field.el, file);
    return { status: 'filled' };
  }

  const WAYS = { text: fillBox, textarea: fillBox, select: fillSelect, radio: fillChoice, 'checkbox-group': fillChoice, checkbox: fillTick, combobox: fillList, listbox: fillList, date: fillDate, calendar: fillCalendar, file: fillFile };

  async function fill(field, plan, help = {}) {
    if (!plan.answer) return { status: 'no-value' };
    if (plan.answer.type === 'file' ? field.kind !== 'file' : field.kind === 'file') return { status: 'no-value' };
    if (field.kind !== 'file' && !help.anew) { const now = compare(field, plan, help); if (now.current && now.same) return { status: 'as-is', value: now.current }; }
    const out = await WAYS[field.kind](field, plan, help);
    const after = C.renew(field);
    return { ...out, field: after, value: after.kind === 'file' ? '' : C.read(after) };
  }

  /** Take an answer of ours out again. → 'failed' where there is no way back: a drawn list, radio buttons, a list without "Select…" */
  async function empty(field, help = {}) {
    await help.calm?.({ plain: !field.rich && field.kind !== 'date' });
    if (field.kind === 'text' || field.kind === 'textarea') await C.fillText(field, '', { tab: field.kind === 'text' });
    else if (field.kind === 'select') { const i = C.optionsOf(field).findIndex(O.isPlaceholder); if (i >= 0) await C.fillSelect(field, [i]); }
    else if (field.kind === 'checkbox' || field.kind === 'checkbox-group') { for (const m of field.members ?? [field.el]) if (C.isOn(m)) await C.choose(field, m, false); }
    else if (field.kind === 'date') for (const part of Object.values(field.parts)) await empty(part, help);
    return { status: C.read(C.renew(field)) ? 'failed' : 'filled' };
  }

  /**
   * Say once more what stands in these boxes: the page has only now begun to listen. All in one go, because after the first
   * answer it hears it may draw the others anew, as empty as it believes them to be, also those the applicant filled in.
   */
  function repeat(boxes) {
    const say = (el, text) => { el.value = text; C.fire(el, new InputEvent('input', { bubbles: true, composed: true, inputType: text ? 'insertText' : 'deleteContentBackward', data: text || null })); };
    for (const { el, value, from, to } of boxes.map((b) => ({ el: b, value: b.value, from: b.selectionStart, to: b.selectionEnd }))) {
      if (el.type === 'file') C.fire(el, new Event('change', { bubbles: true }));
      else if (el.type === 'checkbox' || el.type === 'radio') {
        // The page knows a change from the state it saw last: it has to see the box without its tick first. No other choice is pressed for that.
        el.checked = false;
        C.fire(el, new Event('click', { bubbles: true }));
        if (!el.checked) C.act(() => el.click());
      } else {
        say(el, '');
        say(el, value);
        if (from != null && el.getRootNode().activeElement === el) el.setSelectionRange(from, to);
      }
    }
  }

  globalThis.HasanifyFiller = Object.freeze({ fill, empty, repeat, compare, sameText, texts, fileFrom, accepts, takesMany });
})();
