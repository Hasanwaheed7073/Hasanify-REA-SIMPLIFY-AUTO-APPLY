/**
 * Hasanify — Options (shared)
 * ---------------------------------------------------------------------------
 * "Which of these choices says what the applicant would say?"
 *
 * Forms offer the same answer in endless wordings: "No", "I am not a protected
 * veteran", "3-5 years", "$100k – $120k", "US-TX", "Another State in the US",
 * "LinkedIn Jobs". Each kind of answer gets a small object that knows how to
 * recognise itself in a list:
 *
 *   { text, select(list) → { i, score, review? } | null, items? }
 *
 *   text     what to type when the field is a plain text box
 *   select   picks from [{ i, text, value }]; null = none of them fits, leave it
 *   items    for "select all that apply": one answer object per box to tick
 *
 * Pure functions: no DOM, no extension APIs. Exposes globalThis.HasanifyOptions.
 */
(() => {
  'use strict';
  const Places = globalThis.HasanifyPlaces;

  // ── Text ────────────────────────────────────────────────────────────────

  const LETTERS = { ß: 'ss', ø: 'o', ł: 'l', đ: 'd', æ: 'ae', œ: 'oe', ı: 'i' };

  /**
   * Any label, option or attribute as lower-case words:
   *   "legalNameSection_firstName" → "legal name section first name"
   *   "urls[LinkedIn]"             → "urls linked in"
   *   "Prénom (légal) *"           → "prenom legal"
   *   "U.S. / C++ / الاسم"          → "us cplusplus الاسم"
   */
  const norm = (s) => String(s ?? '')
    .replace(/(?<![A-Za-z.])(?:[A-Za-z]\.){2,}/g, (m) => m.replace(/\./g, ''))
    .replace(/\b(Java|Type|Coffee)Script\b/g, '$1script').replace(/\b(Postgre|My|No|Lite|Pl)SQL\b/g, '$1sql').replace(/\bc\+\+/gi, 'cplusplus').replace(/\b([cf])#/gi, '$1sharp').replace(/(^|\s)\.net\b/gi, '$1dotnet')
    .replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .normalize('NFKD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
    .toLowerCase().replace(/[ßøłđæœı]/g, (c) => LETTERS[c])
    .replace(/['’‘`´]/g, '').replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();

  const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /** Is this a pattern like "(\w+ ?)+", a repeated group with a repetition in it? On a long question that can take minutes, and the page stands still. */
  function isSlow(pattern) {
    const text = String(pattern).replace(/\\./g, '_').replace(/\[[^\]]*\]/g, '_'), groups = []; // each one: is there a repetition in it?
    for (let i = 0; i < text.length; i++) {
      const closes = text[i] === ')', repeats = /^(?:[*+]|\{\d*,\})/.test(text.slice(i + (closes ? 1 : 0))), inside = closes && groups.pop();
      if (inside && repeats) return true;
      if ((inside || repeats) && groups.length) groups[groups.length - 1] = true;
      if (text[i] === '(') groups.push(false);
    }
    return false;
  }
  const stripNotes = (s) => String(s ?? '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  const hasWord = (folded, word) => ` ${folded} `.includes(` ${word} `);

  /** "Select…", "Choose one", "--": the empty state of a dropdown, never an answer. */
  const PLACEHOLDER = /^(?:[-–—.\s]*|(?:please )?(?:select|choose|pick)(?: (?:one|an?|the|your|from|option|value|below|here|country|state|answer|.{0,24}\.\.\.).*)?|none specified|(?:none|nothing|not)(?: yet)? (?:selected|chosen|answered)(?: yet)?|make a selection|no selection|yes ?(?:\/|or|\|) ?no|(?:click|tap|press) (?:here )?to (?:select|choose|pick).*|start typing.*|type (?:or|and|to) (?:search|select|choose|pick|find|filter).*|search|loading|(?!ich\b)(?:\S+ ){0,3}(?:aus)?wahlen(?: sie(?: .{0,30})?)?|kein wert|keine auswahl|nichts? (?:aus)?gewahlt|choisi(?:r|ssez)(?: .*)?|selectionnez.*|selecc?ion[ae].*|(?:elija|elige|escolha|scegli|kies)(?: .*)?|selezion.*|selecteer.*|(?:velg|vælg|vaelg|välj|valj|valitse|wybierz|vyberte|vyber|seciniz|odaberite)(?: .{0,30})?)[\s.…]*$/i;
  const NO_CHOICE = /^\s*[-–—_*.<[(]+\s*(?:none|null|empty)\s*[-–—_*.>\])]+\s*$/i; // "-None-"
  const isPlaceholder = (o) => {
    const t = String(o.text ?? '').normalize('NFKD').replace(/\p{M}+/gu, '').trim();
    return PLACEHOLDER.test(t) || PLACEHOLDER.test(t.replace(/^[\s–—_*<[(-]+|[\s–—_*>\])-]+$/g, '')) || NO_CHOICE.test(t) || (!t && !o.value);
  };

  const DECLINE = /\b(decline|declined|prefer not|rather not|choose not|undisclosed|not specified|not declared|no answer|(?:do not|dont|not) (?:wish|want|care|like|intend) to|(?:not|refuse) to (?:say|answer|disclose|self|identify|state|respond|specify)|keine angabe|(?:prefere|prefiero|prefiro) (?:ne pas|no|nao)|not to be (?:asked|identified))\b/;
  const SELF_DESCRIBE = /self describe|self identify as|describe (?:myself|yourself)|another (?:identity|gender|way|option)|my own words|not listed/;
  const NONE_OF_THESE = /^(?:no )?(?:none|neither)(?: of (?:the|these|them|those).*| apply.*| applies.*|)$|^(?:not|does not|do not|doesnt|dont) (?:applicable|apply)\b|^n a$|none of (?:the|these) (?:above|apply|options|following)|question does not apply/;
  const OTHER = /^(?:other|others|another|something else|elsewhere|sonstige|autre|otro|outro|andere)\b(?! (?:than|state|states))/;
  const NEGATION = /\b(no|not|dont|do not|does not|doesnt|didnt|havent|hasnt|never|none|cannot|cant|wont|will not|non|neither|nor|without)\b/;

  /** 'yes' | 'no' | '' from how the option starts. */
  function polarity(text) {
    const raw = String(text ?? '').trim();
    const t = norm(raw);
    if (/^(yes|yep|true|oui|sim|tak|evet)\b/.test(t) || /^(y|ja|si|da|hai|1)$/.test(t) || /^(ja|s[ií]|da)\b\s*[,.;:–-]/i.test(raw) || /^(是|はい|نعم|예|네)/.test(raw)) return 'yes';
    if (/^(no|nope|false|nein|nee|nao|nej|hayir)\b/.test(t) && !/^no (preference|one|experience|degree)\b/.test(t)) return 'no';
    if (/^(n|non|nie|ne|0)$/.test(t) || /^(non|nie)\b\s*[,.;:–-]/i.test(raw) || /^(否|いいえ|لا|아니)/.test(raw)) return 'no';
    return '';
  }

  /** Signs that make two choices of the same words: "< 5 years" and "5+ years", "A-" and "A+". */
  const signsOf = (s) => (String(s ?? '').replace(/\s+/g, '').match(/[<>≤≥]|\d\+|(?<![\p{L}\d])[A-F][+-](?![\p{L}\d])/gu) ?? []).map((x) => x.at(-1)).join('');

  /** How well an option matches a wanted string: 100 same, 85 starts with it, 72 contains it, 62 part of it, up to 58 for shared words. */
  function textScore(optText, wanted) {
    const o = norm(optText), d = norm(wanted);
    if (!o || !d) return 0;
    if ((hasWord(o, d) || hasWord(d, o)) && signsOf(optText) !== signsOf(wanted)) return 0;
    if (o === d) return 100;
    if (hasWord(o, d)) return o.startsWith(d) ? 85 : 72;
    if (o.length >= 3 && hasWord(d, o)) return 62;
    const counts = (w) => w.length > 2 || /\d/.test(w);
    const dt = new Set(d.split(' ').filter(counts)), ot = o.split(' ').filter(counts);
    if (!dt.size || !ot.length) return 0;
    return Math.round((ot.filter((w) => dt.has(w)).length / Math.max(dt.size, ot.length)) * 58);
  }

  const best = (scored) => scored.reduce((a, b) => (b && b.score > 0 && (!a || b.score > a.score) ? b : a), null);
  const only = (list) => (list.length === 1 ? list[0] : null);
  const CLOSEST = 'Closest matching option';
  const MIN = 55;

  // ── Numbers, ranges, durations ──────────────────────────────────────────

  const WORD_NUMBERS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20 };
  const TIMES = [[/^k$/, 1e3], [/^(?:la|lp)/, 1e5], [/^cr/, 1e7]];
  /** "$100k – $120,000" → "100000 - 120000", "80-90k" → "80000 - 90000", "₹40,00,000" → "4000000", "35 lakh" → "3500000" */
  const digits = (text) => String(text ?? '').toLowerCase().replace(/[–—−]/g, '-').replace(/[()]/g, ' ')
    .replace(/\b\d{1,3}(?:,\d{2})+,\d{3}\b/g, (n) => n.replace(/,/g, '')).replace(/\d{1,3}(?: \d{3})+(?=\s*(?:€|eur|kr|zł|pln|czk|huf|sek|nok|dkk|chf)(?![a-z]))/g, (n) => n.replace(/ /g, ''))
    .replace(/(\d)[.,'\u00a0\u202f](?=\d{3}(?:\D|$))/g, '$1').replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d+(?:\.\d+)?)(\s?(?:-|to|and|bis)\s?[$€£₹]?\s?)(\d+(?:\.\d+)?)\s?(k|lakhs?|lacs?|lpa|crores?|cr)\b/g, (m, a, mid, b, unit) => (+a < 1000 ? `${a}${unit}${mid}${b}${unit}` : m))
    .replace(/(\d+(?:\.\d+)?)\s?(k|lakhs?|lacs?|lpa|crores?|cr)\b/g, (_, n, unit) => String(Math.round(n * TIMES.find(([rx]) => rx.test(unit))[1]))).replace(/(\d+(?:\.\d+)?)\s?(?:m|mm|million)\b(?!onth)/g, (_, n) => String(Math.round(n * 1e6)))
    .replace(/[$€£₹]|\b(?:usd|eur|gbp|cad|aud|inr)\b/g, ' ').replace(new RegExp(`\\b(${Object.keys(WORD_NUMBERS).join('|')})\\b`, 'g'), (w) => WORD_NUMBERS[w])
    .replace(/\s+/g, ' ').trim();

  /** What an option like "3-5 years", "5+", "Less than 2", "2020 or earlier" covers: { lo, hi } (hi exclusive when open), or null. */
  function numberRange(text) {
    const t = digits(text).replace(/\b(\d+) (?:à|a|bis|hasta|tot) (\d+)/g, '$1 to $2').replace(/^\s*(?:\+|plus|mehr|mas|più|piu|meer) (?:de|als|di|dan) (?=\d)/, 'more than ').replace(/^(?:moins|weniger|menos|meno|minder) (?:de|als|di|dan) (?=\d)/, 'less than ');
    if (/^(none|no experience|no)\b/.test(t) || /\bno (?:prior |professional |relevant )?experience\b/.test(t)) return { lo: 0, hi: 0 };
    let m;
    if ((m = /(\d+(?:\.\d+)?)\s*(?:out of|of|\/)\s*\d/.exec(t))) return { lo: +m[1], hi: +m[1] };
    if ((m = /(\d+(?:\.\d+)?)[^\d]{0,12}?\s*(?:-|to|and|through|bis|a)\s*(?:less than |under )?(\d+(?:\.\d+)?)/.exec(t)) && +m[2] > +m[1]) return { lo: +m[1], hi: +m[2] };
    if ((m = /(\d+(?:\.\d+)?)\s*(?:years?|yrs?|months?|weeks?|days?)?\s*(?:\+|or more|plus|and (?:above|over|more|up)|or (?:above|over|later|higher))/.exec(t))) return { lo: +m[1], hi: Infinity };
    if ((m = /(?:more than|over|above|greater than|>)\s*(\d+(?:\.\d+)?)/.exec(t))) return { lo: +m[1], hi: Infinity, above: true };
    if ((m = /(?:at least|minimum(?: of)?|min|≥|from)\s*(\d+(?:\.\d+)?)/.exec(t))) return { lo: +m[1], hi: Infinity };
    if ((m = /(\d+(?:\.\d+)?)\s*(?:years?|yrs?|months?|weeks?|days?)?\s*(?:or (?:less|earlier|fewer|below|before|under)|and (?:below|under|earlier))/.exec(t))) return { lo: -Infinity, hi: +m[1] };
    if ((m = /(?:up to|max(?:imum)?(?: of)?|within|≤)\s*(\d+(?:\.\d+)?)/.exec(t))) return { lo: -Infinity, hi: +m[1] };
    if ((m = /(?:less than|under|fewer than|below|before|<)\s*(\d+(?:\.\d+)?)/.exec(t))) return { lo: -Infinity, hi: +m[1], below: true };
    if ((m = /^(\d+(?:\.\d+)?) (?:years?|yrs?|ans?|anos?|jahre?n?|ann[oi]|jaar|ar|lat)\b\D{0,24}$/.exec(t))) return { lo: +m[1], hi: +m[1] };
    if ((m = /^[^\d]{0,12}(\d+(?:\.\d+)?)\D{0,12}$/.exec(t))) return { lo: +m[1], hi: +m[1] };
    return null;
  }

  /** How well a range describes n (0 = it doesn't). "3-5" and "5+" both fit 5: the one that starts there wins. */
  function rangeFit(r, n) {
    if (!r) return 0;
    if (r.lo === r.hi) return r.lo === n ? 96 : 0;
    if (r.hi === Infinity) return (r.above ? n > r.lo : n >= r.lo) ? 90 + 1.9 * Math.max(0, r.lo) / Math.max(n, 1) : 0; // of "1+", "5+" and "7+" the last one says most
    if (r.lo === -Infinity) return (r.below ? n < r.hi : n <= r.hi) ? 90 + 1.9 * Math.max(0, n) / Math.max(r.hi, 1) : 0;
    if (n >= r.lo && n < r.hi) return 92;
    if (n === r.hi) return 86;
    return n > r.hi && n < r.hi + 1 && r.hi < 60 ? 80 : 0; // 5.5 years → "3-5"
  }

  const UNIT_DAYS = [[/\b(?:days?|tage?n?|jours?|dias?|giorn[oi]|dage?n?)\b/, 1], [/\b(?:weeks?|wks?|wochen?|semaines?|semanas?|settiman[ae]|weken|veck\w+|uk?ger|tydzien|tygodni\w*)\b/, 7], [/\b(?:months?|mos?|monate?n?|mois|mes(?:es)?|mes[ei]|maand(?:en)?|manader|maneder|miesiac\w*|miesiec\w*)\b/, 30], [/\b(?:years?|yrs?|jahre?n?|annees?|ans|anos?|ann[oi]|jaar|jaren)\b/, 365]];
  const COUNTED = /(\d+(?:\.\d+)?)[\s-]*(?:day|week|wk|month|year|yr|tag|woche|monat|jahr|jour|semaine|mois|annee|ans\b|dia|semana|mes|ano|giorn|settiman|ann[oi]\b|dag|weke|maand|jaar|jare|tydz|tygod|miesi)/;
  const JUST_ONE = /\b(?:an?|eine?[nr]?|une?|un[ao]|een) (?:week|month|year|woche|monat|jahr|semaine|mois|semana|mes|settimana|mese|maand)\b/;
  /** Days in the unit a text names ("in weeks" → 7), or undefined. */
  const durationUnit = (text) => UNIT_DAYS.find(([rx]) => rx.test(norm(text)))?.[1];
  /** "Within 2 weeks" → { lo: -∞, hi: 14 } days. */
  function durationRange(text) {
    const t = norm(text);
    if (/\b(immediate|immediately|asap|right away|now|no notice|none|available now|straight away)\b/.test(t) && !/\d/.test(t)) return { lo: 0, hi: 0 };
    const unit = durationUnit(text);
    const one = COUNTED.exec(digits(text).normalize('NFKD').replace(/\p{M}+/gu, ''))?.[1] ?? (JUST_ONE.test(t) ? 1 : null);
    const r = unit ? numberRange(text) ?? (one == null ? null : { lo: +one, hi: +one }) : null;
    return r && { ...r, lo: r.lo * unit, hi: r.hi * unit };
  }

  // ── Answer kinds ────────────────────────────────────────────────────────

  /** Free text, most specific phrasing first; later ones only count when nothing better matches. */
  function text(candidates, { type } = {}) {
    const list = [candidates].flat().filter((c) => c != null && c !== '').map(String);
    return {
      type: type ?? 'text', text: list[0] ?? '', candidates: list,
      select: (opts) => {
        const hit = best(opts.map((o) => ({ i: o.i, score: Math.max(...list.map((c, k) => Math.max(textScore(o.text, c), textScore(o.value, c) - 5) - (k ? 3 : 0))) })));
        return hit && hit.score >= MIN ? { ...hit, review: hit.score < 72 ? CLOSEST : '' } : null;
      },
    };
  }

  /** A yes or no and nothing else. */
  const BARE = /^\p{L}+$/u;
  /**
   * Yes or no. `truth(sentence)` says whether an option written as a statement
   * ("I am willing to relocate") is true of the applicant: true, false, null when
   * it can't be judged, 'unknown' when it claims something the profile doesn't
   * know ("Yes, I live nearby"). Such a claim is never chosen.
   */
  function bool(value, { truth = () => null, no = 'No', yes = 'Yes' } = {}) {
    return {
      type: 'bool', value, text: value ? yes : no,
      select: (opts) => {
        const want = value ? 'yes' : 'no';
        const side = opts.filter((o) => (polarity(o.text) || polarity(o.value)) === want);
        if (side.length === 1) {
          const says = truth(side[0].text);
          if (says === true || (says == null && BARE.test(norm(side[0].text)))) return { i: side[0].i, score: 100 };
          // "No, I am looking for remote work" next to "I'm elsewhere but would relocate": the no says more than no, and the other may be the true one.
          const others = opts.filter((o) => { const t = norm(o.text); return !polarity(o.text) && !DECLINE.test(t) && !OTHER.test(t) && !NONE_OF_THESE.test(t); });
          const hit = only(others.filter((o) => truth(o.text) === true));
          return hit ? { i: hit.i, score: 92 } : says != null || others.length ? null : { i: side[0].i, score: 100 };
        }
        if (side.length > 1) {
          // "No" next to "No, but I would relocate": the bare word, or the one whose details are true.
          const bare = side.find((o) => BARE.test(norm(o.text)));
          const fits = only(side.filter((o) => truth(o.text) === true));
          if (fits) return { i: fits.i, score: 95 };
          if (bare) return { i: bare.i, score: 90 };
          // "Yes, no restriction" next to "Yes, but I will need sponsorship": the one that isn't false.
          const left = side.filter((o) => { const says = truth(o.text); return says == null || says === true; });
          return left.length === 1 && left.length < side.length ? { i: left[0].i, score: 85 } : null;
        }
        const none = !value && opts.find((o) => NONE_OF_THESE.test(norm(o.text)));
        if (none) return { i: none.i, score: 80 };
        const byTruth = statements(truth).select(opts);
        if (byTruth) return byTruth;
        if (opts.some((o) => polarity(o.text))) return null;
        // Statements we can't judge: only when exactly one of them leans the right way.
        const lean = only(opts.filter((o) => { const t = norm(o.text); return !DECLINE.test(t) && !OTHER.test(t) && NEGATION.test(t) === !value; }));
        return lean && opts.length <= 4 ? { i: lean.i, score: 65, review: CLOSEST } : null;
      },
    };
  }

  /** Options are sentences about the applicant: take the true one, or "None of the above" when every other one is false. */
  function statements(truth, { text: typed = '' } = {}) {
    return {
      type: 'statement', text: typed,
      select: (opts) => {
        const real = opts.filter((o) => { const t = norm(o.text); return !DECLINE.test(t) && !NONE_OF_THESE.test(t) && !OTHER.test(t) && !SELF_DESCRIBE.test(t); });
        const verdicts = real.map((o) => truth(o.text));
        const hit = real[verdicts.indexOf(true)];
        if (hit) return { i: hit.i, score: 92 };
        const none = opts.find((o) => NONE_OF_THESE.test(norm(o.text)));
        return none && real.length && verdicts.every((v) => v === false) ? { i: none.i, score: 88 } : null;
      },
    };
  }

  /** A number, matched against numbers and ranges. `exact` is the same with its fraction: seven months are "less than a year", not "no experience". */
  function number(n, { text: typed, candidates = [], exact = n } = {}) {
    const fit = (o) => {
      const r = numberRange(o.text);
      if (r && r.lo === r.hi) return r.lo === n && (exact === n || /\d/.test(o.text)) ? 96 : 0;
      return rangeFit(r, exact);
    };
    return {
      type: 'number', value: n, text: typed ?? String(n),
      select: (opts) => best(opts.map((o) => ({ i: o.i, score: fit(o) })))
        ?? (candidates.length ? text(candidates).select(opts) : null),
    };
  }

  /** A stretch of time in days ("2 weeks"), or how far away a start date is. */
  function duration(days, { text: typed = '', date } = {}) {
    const wide = (r) => (r.lo === r.hi ? 0 : Math.min(r.hi, 720) - Math.max(r.lo, 0));
    return {
      type: 'duration', text: typed, date, days,
      select: (opts) => {
        const exact = text(typed).select(opts);
        if (exact?.score === 100) return exact;
        const fits = opts.map((o) => ({ i: o.i, r: durationRange(o.text) })).filter(({ r }) => r && (r.lo === r.hi ? Math.abs(r.lo - days) <= Math.max(3, days * 0.12) : rangeFit(r, days) > 0));
        fits.sort((a, b) => wide(a.r) - wide(b.r));
        return fits.length ? { i: fits[0].i, score: 90 } : null;
      },
    };
  }

  /**
   * A calendar date { y, m, d }. `part` limits it to the month or year list of
   * a split date; `days` lets it match "Within 2 weeks" style lists.
   */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const pad = (n) => String(n).padStart(2, '0');
  /** The same months in the other languages forms are written in. */
  const MONTHS_ABROAD = ['januar janner janvier enero janeiro gennaio januari styczen', 'februar fevrier febrero fevereiro febbraio februari luty', 'marz mars marzo marco maart marzec marts', 'avril abril aprile kwiecien', 'mai mayo maio maggio mei maj', 'juni juin junio junho giugno czerwiec', 'juli juillet julio julho luglio lipiec', 'aout agosto augustus sierpien augusti', 'septembre septiembre setembro settembre wrzesien', 'oktober octobre octubre outubro ottobre pazdziernik', 'novembre noviembre novembro listopad', 'dezember decembre diciembre dezembro dicembre december grudzien desember'].map((x) => x.split(' '));
  const SEASONS = [[/\b(?:winter|hiver|invierno|inverno)\b/, [12, 1, 2, 3]], [/\b(?:spring|fruhling|fruhjahr|printemps|primavera)\b/, [3, 4, 5, 6]], [/\b(?:summer|sommer|ete|verano|estate)\b/, [6, 7, 8]], [/\b(?:fall|autumn|herbst|automne|otono|autunno)\b/, [9, 10, 11, 12]]];
  const YEAR = /(?<!\d)(?:19|20)\d\d(?!\d)/g;
  const seasonOf = (t) => SEASONS.findIndex(([rx]) => rx.test(t));
  /** Does "Winter 2026" follow the fall of 2026 ('late') or come before the spring of 2026 ('early')? The entry beside it in the list tells; '' when none does. */
  function wintersOf(texts) {
    const list = texts.map((x) => ({ term: seasonOf(norm(x)), y: +(x.match(YEAR)?.[0] ?? 0) }));
    const says = (o, n) => (!n?.y ? '' : (n.term === 3 && n.y === o.y) || (n.term === 1 && n.y === o.y + 1) ? 'late' : (n.term === 3 && n.y === o.y - 1) || (n.term === 1 && n.y === o.y) ? 'early' : '');
    const votes = new Set(list.flatMap((o, i) => (o.term === 0 ? [says(o, list[i - 1]), says(o, list[i + 1])] : [])).filter(Boolean));
    return votes.size === 1 ? [...votes][0] : '';
  }
  const QUARTER = /\bq ?([1-4])\b|\b([1-4])(?:st|nd|rd|th)? quarter\b/, HALF = /\bh ?([12])\b|\b(?:(first|1st)|second|2nd) half\b/;
  const monthNames = (t) => t.split(' ').map((w) => MONTHS.findIndex((x) => w === norm(x) || w === norm(x).slice(0, 3) || (w === 'sept' && x === 'September')) + 1).filter(Boolean);
  const from = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  /** The part of a year a text names, as months counted through the years (year × 12 + month), and how many months wide it is. null: it names none. Terms overlap: June is the end of spring and the start of summer. */
  function partOf(textValue, y, winters) {
    const t = norm(textValue), on = (list, year = y) => list.map((m) => year * 12 + m);
    const terms = SEASONS.filter(([rx]) => rx.test(t)).map(([, list]) => list);
    if (terms.length) {
      const turn = new RegExp(`${y}\\s*[-–—/]\\s*(?:${y + 1}|${String(y + 1).slice(2)})(?!\\d)`).test(textValue) ? 'late' : winters; // "Winter 2026/27"
      return { width: terms.length * 3, months: terms.flatMap((list) => (list[0] !== 12 || !turn ? on(list) : turn === 'late' ? [...on([12]), ...on([1, 2, 3], y + 1)] : [...on([12], y - 1), ...on([1, 2, 3])])) };
    }
    const quarter = QUARTER.exec(t), half = HALF.exec(t), q = quarter && +(quarter[1] ?? quarter[2]);
    const digits = /^\D*(?:(?:19|20)\d\d[-/.](\d{1,2})|(\d{1,2})[-/.](?:19|20)\d\d)\D*$/.exec(textValue), m = digits && +(digits[1] ?? digits[2]); // "2027-05", "05/2027"
    const list = q ? from(q * 3 - 2, q * 3) : half ? (half[1] === '1' || half[2] ? from(1, 6) : from(7, 12)) : m >= 1 && m <= 12 ? [m] : monthNames(t);
    return list.length ? { width: list.length, months: on(list) } : null;
  }
  /**
   * What an entry of a date list stands for: "Spring/Summer 2027", "Q3 2027",
   * "Dec 2026 – Feb 2027", "Before Fall 2027", "2028 or later". Returns
   * { part, width(month) }: how wide it is, null when the month is not in it.
   */
  function stretchOf(textValue, winters) {
    const raw = String(textValue), t = norm(raw), years = (raw.match(YEAR) ?? []).map(Number), y = years[0];
    if (!y) return null;
    const ends = raw.split(/\s*[-–—]\s*|\s+(?:to|through|until|bis)\s+/i);
    const last = ends.length === 2 ? partOf(ends[1], +(ends[1].match(YEAR)?.[0] ?? y), winters) : null;
    let first = last && partOf(ends[0], y, winters);
    if (first && Math.min(...first.months) > Math.max(...last.months)) first = partOf(ends[0], y - 1, winters); // "Dec – Feb 2027"
    const single = first ? null : partOf(raw, y, winters);
    const months = first ? from(Math.min(...first.months), Math.max(...last.months)) : single?.months ?? from(y * 12 + 1, Math.max(y, ...years) * 12 + 12);
    const low = Math.min(...months), high = Math.max(...months), part = !!(first || single);
    const upTo = /^(?:any ?time )?(?:before|prior to|earlier than)\b/.test(t) ? low - 1 : /^(?:by|until|up to)\b|\b(?:or|and) (?:earlier|before|prior)\b/.test(t) ? high : null;
    const since = /^(?:any ?time )?(?:after|later than|beyond)\b/.test(t) ? high + 1 : /\b(?:or|and) (?:later|after|beyond|onwards?)\b|\bonwards?\b/.test(t) || /\d\s*\+\s*$/.test(raw) ? low : null;
    if (upTo != null) return { part, width: (at) => (at <= upTo ? 1000 + upTo - at : null) };
    if (since != null) return { part, width: (at) => (at >= since ? 1000 + at - since : null) };
    return { part, width: (at) => (months.includes(at) ? single?.width ?? months.length : null) };
  }

  function date(d, { days } = {}) {
    const month = MONTHS[d.m - 1];
    return {
      type: 'date', date: d, text: `${month} ${d.d ? `${d.d}, ` : ''}${d.y}`,
      select: (opts) => {
        const numeric = opts.filter((o) => /^\d{1,2}$/.test(o.text.trim()));
        const years = opts.filter((o) => /(?:19|20)\d\d/.test(o.text));
        if (years.length > opts.length / 2) {
          const winters = wintersOf(opts.map((o) => o.text)), read = years.map((o) => ({ i: o.i, text: o.text, stretch: stretchOf(o.text, winters) }));
          if (!read.some((o) => o.stretch.part)) return best(years.map((o) => ({ i: o.i, score: rangeFit(numberRange(o.text), d.y) })));
          const fits = read.map((o) => ({ ...o, width: o.stretch.width(d.y * 12 + d.m) })).filter((o) => o.width != null), width = Math.min(...fits.map((o) => o.width)), tight = fits.filter((o) => o.width === width);
          if (tight.length === 1) return { i: tight[0].i, score: tight[0].stretch.part ? 95 : 85 };
          // Several days of the month: the first one that isn't too early. Two terms that both fit ("Fall", "Winter" for December): only the applicant knows.
          const dayOf = (o) => +(/(?<!\d)(\d{1,2})(?!\d)/.exec(o.text)?.[1] ?? 0);
          const day = d.d && tight.filter((o) => dayOf(o) >= d.d).sort((a, b) => dayOf(a) - dayOf(b))[0];
          return day ? { i: day.i, score: 90 } : null;
        }
        const byName = opts.find((o) => { const t = norm(o.text).replace(/^\d+ | \d+$/g, ''); return t === norm(month) || t === norm(month).slice(0, 3) || MONTHS_ABROAD[d.m - 1].includes(t); });
        if (byName) return { i: byName.i, score: 100 };
        if (numeric.length > opts.length / 2) {
          const want = numeric.length > 20 ? d.d : d.m;
          const hit = numeric.find((o) => +o.text === want);
          return hit ? { i: hit.i, score: 95 } : null;
        }
        return days == null ? null : duration(days).select(opts);
      },
    };
  }

  // ── Streets ─────────────────────────────────────────────────────────────

  const STREET_WORDS = {
    rd: 'road', st: 'street', ave: 'avenue', av: 'avenue', blvd: 'boulevard', dr: 'drive', ln: 'lane', ct: 'court', pl: 'place', pkwy: 'parkway', hwy: 'highway', sq: 'square', ter: 'terrace', cir: 'circle', trl: 'trail', xing: 'crossing',
    n: 'north', s: 'south', e: 'east', w: 'west', ne: 'northeast', nw: 'northwest', se: 'southeast', sw: 'southwest', apt: 'apartment', ste: 'suite',
  };
  const spelledOut = (s) => norm(String(s ?? '').replace(/(\p{L}{3})str\.?(?=[\s,]|$)/giu, '$1strasse')).split(' ').map((w) => STREET_WORDS[w] ?? w).join(' ');
  const UNIT = /^(?:(?:apartment|suite|unit|floor|room|number|no|building|\d+\w?|[a-z]\d*)(?: |$))+/;
  /** A street address among suggestions: the same number and street, however it is abbreviated, and the same town. Never one that only looks like it. */
  function street({ line1 = '', line2 = '', city = '', state = '', postalCode = '' }, candidates = [line1]) {
    const list = [candidates].flat().filter(Boolean), mine = spelledOut(line1.replace(/[\s,]+(?:(?:apt|apartment|unit|suite|ste)\b\.?|#)\s*\S+$/i, '')), town = norm(city), zip = norm(postalCode), unit = spelledOut(line2);
    const score = (option) => {
      const t = spelledOut(option);
      if (!mine || !`${t} `.startsWith(`${mine} `)) return 0;
      const rest = t.slice(mine.length).trim(), same = unit && hasWord(rest, unit) ? 2 : 0;
      if (zip && hasWord(rest, zip)) return 98 + same;
      if (town && hasWord(rest, town)) return 96 + same;
      return rest.replace(UNIT, '') ? 0 : 90 + same; // anything else that stands there is another town
    };
    return { type: 'street', text: list[0] ?? '', candidates: list, searches: [[line1, city, state].filter(Boolean).join(', ')], select: (opts) => best(opts.map((x) => ({ i: x.i, score: score(x.text) }))) };
  }

  // ── Where someone lives ─────────────────────────────────────────────────

  /** What a list of places is made of, 'country' | 'state' | '': "Georgia" is one of both. */
  function placesListed(opts) {
    const names = opts.map((o) => stripNotes(o.text).trim() || String(o.text)), lands = names.filter((n) => Places.country(n)).length, states = names.filter((n) => Places.state(n)).length;
    return Math.max(lands, states) < names.length * 0.6 || lands === states ? '' : lands > states ? 'country' : 'state';
  }

  /** Part of an address: 'country' | 'state' | 'city' | 'any' (whatever the list is made of). */
  function place(address, wanted = 'any', { text: typed, candidates = [] } = {}) {
    const a = Places.resolveAddress(address);
    const c = Places.byIso(a.iso2);
    const score = (o, level, kind) => {
      const t = String(o.text).replace(/\b(?:undefined|null),?\s*/g, ''); // "Austin, undefined, Texas" (Traffit)
      const plain = stripNotes(t).trim() || t;
      const lands = level !== 'city' && level !== 'state' && kind !== 'state'; // in a list of states "IN" is Indiana, not India
      const named = lands ? Places.country(t) ?? Places.country(plain) : null;
      // The page's own code counts only where the text says nothing: "Delaware" with the code DE isn't Germany.
      const coded = lands && !named && o.value && !Places.state(plain) && !Places.find(t).length ? Places.country(o.value) : null;
      if (c && (named ?? coded)?.iso2 === a.iso2) return 100;
      if (level === 'country' && named) return 0; // "Virgin Islands (U.S.)" mentions the U.S. and is another country
      if (level !== 'city' && level !== 'country' && a.state && [plain, t, o.value].some((x) => x && x.length > 1 && Places.state(x, a.iso2)?.code === a.state)) return 100;
      if (level !== 'city' && level !== 'country' && a.stateName && Places.fold(plain) === a.stateName) return 100; // Karnataka, Bayern
      if (level !== 'country' && level !== 'state' && a.city && norm(plain) === norm(a.city)) return 100;
      const n = norm(t);
      const negated = /^(not in|not located in|outside|out of|other than|non)\b/.test(n);
      const inside = Places.isWithin(address, t);
      if (negated) return inside === false ? 70 : 0;
      if (inside !== true) return 0;
      const f = Places.fold(t);
      if (a.city && hasWord(f, a.city)) return new RegExp(`^${escapeRx(norm(a.city))} county\\b`).test(n) ? 90 : 97; // "Austin County" is another place
      const state = a.state ? Places.find(t).some((p) => p.kind === 'state' && p.state === a.state) : a.stateName && hasWord(f, a.stateName);
      if (state) return 94;
      return /\b(another|other|different) (state|province|region|city)/.test(n) ? 78 : Places.find(t).some((p) => p.kind === 'country') ? 82 : 72;
    };
    return {
      type: 'place', level: wanted, text: typed ?? '', candidates,
      select: (opts) => {
        const kind = placesListed(opts);
        const hit = best(opts.map((o) => ({ i: o.i, score: score(o, wanted === 'any' && kind === 'country' ? kind : wanted, kind) })));
        if (hit) return hit;
        const other = opts.find((o) => OTHER.test(norm(o.text)) || /not listed|none of the above/.test(norm(o.text)));
        const known = opts.filter((o) => o !== other && Places.isWithin(address, o.text) === false).length;
        if (other && known >= Math.min(opts.length - 1, 1)) return { i: other.i, score: 70, review: 'Your location is not in this list' };
        return null;
      },
    };
  }

  /** Phone country code lists: "United States (+1)", "US +1", "+1", "1". */
  function dialCode(code, country) {
    const d = String(code ?? '').replace(/\D/g, '');
    const home = Places.country(country);
    const owner = !d || home?.dial === d ? home : Places.countryOfDial(d); // living in one country with a phone from another
    return {
      type: 'dial', text: d ? `+${d}` : '', candidates: [owner?.names[0], d && `+${d}`].filter(Boolean),
      select: (opts) => {
        const nameOf = (o) => Places.country(String(o.text).replace(/[+\d()–—-]+/g, ' ').trim()) ?? Places.country(String(o.value ?? '').replace(/[^A-Za-z]/g, ''));
        const named = opts.find((o) => owner && nameOf(o)?.iso2 === owner.iso2);
        if (named) return { i: named.i, score: 100 };
        const bare = opts.find((o) => d && String(o.text).replace(/\D/g, '') === d && !nameOf(o));
        return bare ? { i: bare.i, score: 95 } : null;
      },
    };
  }

  // ── Voluntary self-identification ───────────────────────────────────────

  const declineOption = (opts) => { const o = opts.find((x) => DECLINE.test(norm(x.text))); return o ? { i: o.i, score: 100 } : null; };
  const isDecline = (value) => DECLINE.test(norm(value));
  const decline = (value) => ({ type: 'decline', text: /self identify/.test(norm(value)) ? 'Prefer not to say' : String(value), select: declineOption });

  /** 'none' never served · 'not-protected' (unspecified) · 'unprotected' veteran · 'protected' veteran */
  function veteranClass(value) {
    const t = norm(value);
    if (!t) return null;
    if (/\b(not|never|no|non)\b.*protected/.test(t) && !/\b(am|identify as) a (?:non protected )?veteran\b|but not/.test(t)) return 'not-protected';
    if (/veteran.*\bnot\b.*protected|non protected/.test(t)) return 'unprotected';
    if (/^no\b|\b(not|never|non)\b/.test(t)) return 'none';
    if (/protected|veteran|yes/.test(t)) return 'protected';
    return null;
  }
  /** What one option of a veteran list says. */
  function veteranOption(textValue) {
    const t = norm(textValue);
    if (DECLINE.test(t)) return 'decline';
    if (SELF_DESCRIBE.test(t)) return 'other';
    const about = /\b(veteran|served|serve|military|service|armed|reserves?|classification|protected)\b/;
    const head = t.slice(0, (about.exec(t)?.index ?? t.length));
    const negated = /\b(not|never|no|non|none|dont|do not|havent|neither)\b/.test(head) || /^no\b/.test(t);
    if (negated && about.test(t)) return /^(?:no )?(?:i )?(?:am|im|identify)?.{0,12}\b(?:not|non)\b.{0,16}\bprotected\b/.test(t) && !/\bas a non protected\b/.test(t) ? 'not-protected' : 'none';
    if (/\bnon protected\b|(?:not|other than|without)(?: \w+){0,6} (?:protected|classification)/.test(t)) return 'unprotected';
    if (/protected|classification/.test(t)) return 'protected';
    if (polarity(textValue) === 'no') return 'no';
    if (NONE_OF_THESE.test(t)) return 'na';
    if (polarity(textValue) === 'yes') return 'yes';
    return about.test(t) || /army|navy|air force|marine|coast guard|space force|national guard|active duty|retired|separated|campaign|medal/.test(t) ? 'served' : 'other';
  }
  /** "Yes, I am a Canadian Armed Forces veteran", "the spouse of a veteran": not what the profile says. */
  const notTheirService = (textValue, home) => {
    const t = norm(textValue), lands = t.replace(/\bnon \w+/g, ' ').split(' ').map((w) => Places.nationality(w)?.iso2 ?? (w.length > 3 ? Places.country(w)?.iso2 : null)).filter(Boolean);
    return (lands.length > 0 && !lands.includes(home)) || (/\b(?:spouse|partner|dependent|widow\w*|family)\b/.test(t) && !/\bveteran or\b/.test(t));
  };
  function veteran(value, { asksProtected = false, home = 'US' } = {}) {
    if (isDecline(value)) return decline(value);
    const cls = veteranClass(value);
    if (!cls) return null;
    const isYes = cls === 'protected' || (cls === 'unprotected' && !asksProtected);
    const order = {
      none: ['none', 'no', 'not-protected', 'na'],
      'not-protected': ['not-protected', 'none', 'no', 'na'],
      unprotected: ['unprotected', 'not-protected', ...(isYes ? ['yes'] : ['no']), 'served'],
      protected: ['protected', 'yes', 'served'],
    }[cls];
    return {
      type: 'veteran', value: cls, text: isYes ? 'Yes' : 'No',
      select: (opts) => {
        const says = opts.map((o) => ({ i: o.i, cls: veteranOption(o.text), text: o.text })).filter((s) => !['protected', 'unprotected', 'yes', 'served'].includes(s.cls) || !notTheirService(s.text, home));
        // "Non-Veteran" beside "Non-Protected Veteran": the second is a veteran after all.
        if (says.some((s) => s.cls === 'none')) for (const s of says) if (/^(?:a )?non protected veterans?$|\bi (?:have |had )?served in the military\b/.test(norm(s.text))) s.cls = 'unprotected';
        for (const c of order) {
          // "Vietnam era", "Recently separated", "Disabled veteran": which one, only they know. A single "I am a veteran" is clear.
          const hit = c === 'served' ? only(says.filter((s) => s.cls === c)) : says.find((s) => s.cls === c);
          // The list tells veterans who aren't "protected" apart, the profile doesn't: worth a look.
          if (hit) return { i: hit.i, score: 95, review: cls === 'not-protected' && c === 'none' && says.some((s) => s.cls === 'unprotected') ? 'Your profile only says “not a protected veteran”' : '' };
        }
        return null;
      },
    };
  }

  function disability(value) {
    if (isDecline(value)) return decline(value);
    const v = norm(value);
    if (!v) return null;
    const yes = !/^no\b|\b(not|dont|do not)\b/.test(v);
    return {
      type: 'disability', value: yes, text: yes ? 'Yes' : 'No',
      select: (opts) => {
        const cls = (o) => {
          const t = norm(o.text);
          if (DECLINE.test(t)) return 'decline';
          if (SELF_DESCRIBE.test(t) || /unsure|not sure|dont know/.test(t)) return 'other';
          if (polarity(o.text) === 'no' || NONE_OF_THESE.test(t) || /\b(not|dont|do not|no|non|never|without)\b.{0,40}\b(disab\w*|condition|impair\w*|identify)/.test(t)) return 'no';
          if (polarity(o.text) === 'yes' || /\b(i have|identify as|i am|has|have) .{0,24}disab/.test(t)) return 'yes';
          return 'specific';
        };
        const hit = opts.find((o) => cls(o) === (yes ? 'yes' : 'no'));
        return hit ? { i: hit.i, score: 95 } : null;
      },
    };
  }

  /** is: the applicant's own word · same: other words for it · cis: narrower, never for someone who is transgender · near: something else, but the closest a short list may have */
  const GENDERS = [
    { is: /^(?:male|man|m)$/, same: ['male', 'man', 'm', 'mannlich', 'mand', 'mann', 'mies', 'mezczyzna', 'homme', 'masculin', 'hombre', 'masculino', 'homem', 'uomo', 'maschio', 'herr', 'mr', 'monsieur'], cis: ['cis man', 'cis male', 'cisgender man', 'cisgender male'] },
    { is: /^(?:female|woman|f)$/, same: ['female', 'woman', 'f', 'w', 'weiblich', 'kvinna', 'kvinne', 'kvinde', 'nainen', 'kobieta', 'vrouw', 'femme', 'feminin', 'mujer', 'femenino', 'mulher', 'feminino', 'donna', 'femmina', 'frau', 'ms', 'mrs', 'madame'], cis: ['cis woman', 'cis female', 'cisgender woman', 'cisgender female'] },
    { is: /^non ?binary/, same: ['non binary', 'nonbinary', 'divers', 'x', 'mx'], near: ['genderqueer', 'gender queer', 'gender non conforming', 'gender nonconforming'] },
    { is: /^gender ?queer/, same: ['genderqueer', 'gender queer'], near: ['non binary', 'nonbinary', 'divers', 'x', 'mx'] },
    { is: /^gender ?fluid/, same: ['genderfluid', 'gender fluid'], near: ['non binary', 'nonbinary', 'genderqueer', 'divers', 'x', 'mx'] },
  ];
  function gender(value, { trans = false } = {}) {
    if (isDecline(value)) return decline(value);
    const own = norm(value), { same = [own], cis = [], near = [] } = GENDERS.find((g) => g.is.test(own)) ?? {};
    const within = (t, list) => list.some((w) => w.length > 2 && hasWord(t, w));
    return {
      type: 'gender', value, text: value,
      select: (opts) => best(opts.map((o) => {
        const t = norm(stripNotes(o.text)) || norm(o.text), v = norm(o.value);
        const score = /\btrans/.test(t) && !/\bnot\b/.test(t) && !trans ? 0 : t === own ? 100 : same.includes(t) ? 98 : cis.includes(t) ? (trans ? 0 : 95) : v && same.includes(v) && !near.includes(t) ? 90
          : /\bcis/.test(t) && trans ? 0 : within(t, same) ? 80 : within(t, near) ? 60 : 0;
        return { i: o.i, score, review: score === 60 ? CLOSEST : '' };
      })),
    };
  }

  const ORIENTATIONS = [
    [/hetero|straight/, ['heterosexual', 'straight', 'heterosexual straight', 'straight heterosexual']], [/^gay|homosexual/, ['gay', 'gay or lesbian', 'gay lesbian', 'homosexual']],
    [/lesbian/, ['lesbian', 'gay or lesbian', 'gay lesbian', 'homosexual']], [/bi ?sexual/, ['bisexual', 'bi']], [/asexual/, ['asexual']], [/queer/, ['queer']], [/pan ?sexual/, ['pansexual']],
  ];
  function orientation(value) {
    if (isDecline(value)) return decline(value);
    const named = text([value, ...(ORIENTATIONS.find(([rx]) => rx.test(norm(value)))?.[1] ?? [])]);
    const straight = /hetero|straight/.test(norm(value));
    // Short lists: "LGBTQIA+" / "Straight or Heterosexual".
    return { ...named, type: 'orientation', select: (opts) => named.select(opts) ?? (straight ? null : best(opts.map((o) => ({ i: o.i, score: /lgbt/.test(norm(o.text)) && !NEGATION.test(norm(o.text)) ? 85 : 0 })))) };
  }

  const RACES = {
    asian: /\basian?\b|\basia\b/, white: /\bwhite\b|\bcaucasian\b|\beuropean\b/, black: /\bblack\b|\bafrican american\b|\bafrican\b/, hispanic: /hispanic|\blatin\w*/,
    native: /american indian|native american|alaskan?\b|indigenous|first nations/, pacific: /pacific island|hawaiian/, mena: /middle eastern|north african|\barab\b/,
    multiple: /two or more|multi ?racial|multi ?ethnic|\bmixed\b|more than one|biracial|multiple/,
  };
  /** Directions and nations that narrow a group down: "East Asian", "White – Irish", "Black: Caribbean". */
  const SUBGROUP = /\b(east|south|southeast|south east|central|west|northern|chinese|indian|pakistani|bangladeshi|filipino|japanese|korean|vietnamese|irish|british|english|scottish|welsh|gypsy|traveller|caribbean|other|any other)\b/;
  function race(value, { detail = '', hispanic = null } = {}) {
    if (isDecline(value)) return decline(value);
    const v = norm(value);
    const families = Object.entries(RACES).filter(([, rx]) => rx.test(v)).map(([k]) => k);
    const family = v.includes('two or more') ? 'multiple' : families[0];
    if (!family) return v ? { ...text(value), type: 'race' } : null;
    return {
      type: 'race', value, text: detail || value,
      select: (opts) => {
        if (hispanic && family !== 'hispanic') {
          const h = opts.find((o) => RACES.hispanic.test(norm(o.text)) && !/\b(not|non)\b.{0,20}(hispanic|latin)/.test(norm(stripNotes(o.text))) && !RACES[family].test(norm(stripNotes(o.text))));
          if (h) return { i: h.i, score: 92 };
        }
        if (detail) {
          const exact = text(detail).select(opts);
          if (exact && exact.score >= 72) return exact;
        }
        const main = (o) => norm(stripNotes(o.text).replace(/\b(?:including|incl\.?|such as|e\.?g\.?)\b.*$/i, ' ').replace(/(?:\s*[-–—:,.]\s*|\s+)(?:an? |any |all )?(?:persons?|people|individuals?)\b(?:\s+(?:having|who|with|of|whose|from)\b.*)?$/i, ' ').replace(/(?:\s*[-–—:,.;]\s*|\s+)(?:(?:having|with|of) )?origins? (?:in|from)\b.*$/i, ' ')) || norm(o.text);
        // "Asian and White" is a mix of two groups, "Asian or Pacific Islander" one group with two names.
        const mixed = (t) => RACES.multiple.test(t) || /\b(?:white|black) and (?!african american)\w|\w and (?:white|black)\b/.test(t);
        const mine = opts.filter((o) => { const t = main(o); return RACES[family].test(t) && (family === 'multiple' || !mixed(t)); });
        const plain = mine.filter((o) => !SUBGROUP.test(main(o).replace(/american indian|(?:or )?(?:asian|black) british|asian american|asian or indian|asian indian alaska/g, '')));
        // "Asian" itself. When the list only has East / South / Southeast Asian, guessing would be wrong two times out of three.
        const pick = plain.sort((a, b) => a.text.length - b.text.length)[0];
        return pick ? { i: pick.i, score: norm(stripNotes(pick.text)) === v ? 100 : 90 } : null;
      },
    };
  }

  // ── Education, language, job source ─────────────────────────────────────

  /** Degrees by level: 1 school · 1.5 vocational or unfinished college · 2 associate · 3 bachelor · 3.5 postgraduate diploma · 4 master · 5 professional doctorate · 6 PhD. "Master" alone needs its "of", "in" or "degree": a master electrician and a scrum master have none. */
  const DEGREES = [
    [0.5, /\b(?:less than|below|some|no|without|not completed|(?:did|have|has) not (?:complete|finish|graduate)\w*)(?: \w+){0,2} (?:high ?school|secondary)\b/],
    [6, /\b(?:phd|dphil|edd|dba|dnp|psyd|scd|drph|doctorate|doctoral|dr (?:rer|phil|ing)|doctors?(?= degree| of|$)|doktorsexamen|doktorgrad)\b|^promotion$/],
    [5, /\b(?:jd|juris doctor(?:ate)?|md|medical doctor|pharmd|dds|dmd|dvm|doctor of (?:medicine|laws?|dental|dentistry|pharmacy|veterinary|osteopath\w*)|professional degree)\b/],
    [4, /\b(?:masters|master(?= (?:of|in|en|degree|level|abschluss|studium|studiengang|program\w*)\b)|(?<!\b(?:scrum|web|yard|quarter|station|post|head|toast) )master$|mba|msc|ms|ma|mtech|meng|mphil|med|mcom|mca|llm|mfa|mph|msw|msn|mpa|mpp|mres|mha|m arch|post ?graduate|graduate (?:degree|level)|advanced degree|maestria|maitrise|mestrado|magister|diplom|staatsexamen|laurea magistrale|masterexamen|magisterexamen|mastergrad|kandidatgrad)\b/],
    [3.5, /\b(?:pgce|pg ?dip\w*|pgdm|(?:post ?)?graduate (?:diploma|certificate))\b/],
    [3, /\b(?:bachelors?|bsc|bs|ba|btech|beng|bba|bcom|bca|bed|bfa|bsn|bsw|b arch|bpharm|mbbs|bds|llb|under ?graduate|(?:some|attended|incomplete) (?:post ?)?graduate|(?:college|university) (?:degree|graduate)|(?:4|four) year (?:degree|college)|licence|licenciatura|baccalaureate degree|laurea|kandidatexamen|bachelorgrad)\b/],
    [2, /\b(?:associates?|aas|(?:2|two) year (?:degree|college)|foundation degree|hnd|higher national diploma)\b/],
    [1.5, /\b(?:(?:some|attended|incomplete)(?: \w+)? (?:college|university)|(?:coding )?bootcamp|vocational|trade|technical (?:school|certificate|diploma)|apprenticeship|certificat\w*|diploma (?:in|of)|(?:berufs)?ausbildung|\w*meister\w*)\b/],
    [1, /\b(?:high ?school|secondary|ged|hssc|a levels?|matric\w*|intermediate|\w*abitur|\w*hochschulreife|international baccalaureate|baccalaureat|gcses?|realschul\w*|hauptschul\w*|diploma)\b/],
  ];
  /** Two letters that are words as well, so only in capitals and at the start: "B.E. (Mechanical)", "A.S. in Nursing". */
  const SHORT_DEGREES = [[3, /^\s*B\.? ?E\b/], [4, /^\s*M\.? ?E\b/], [2, /^\s*A\.? ?[AS]\b/]];
  const oneDegree = (value) => {
    const t = norm(value).replace(/\bpost high school\b/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b(b|m) (s|a|sc|tech|eng|com|ba|phil|ed|fa|ph)\b/g, '$1$2').replace(/\b(ph|ed|psy|pharm|sc|dr ph) d\b/g, (_, w) => `${w.replace(' ', '')}d`).replace(/\bll (b|m)\b/g, 'll$1').replace(/\bd (phil|ba|np)\b/g, 'd$1');
    if (!t) return null;
    if (/^(?:none|no (?:formal|schooling|qualification|degree).*|not applicable)$/.test(t)) return 0;
    // The word that stands first decides, the longer one when two begin together: "Postgraduate diploma", "High school graduate".
    const found = DEGREES.map(([level, rx]) => { const m = rx.exec(t); return m && { level, at: m.index, size: m[0].length }; }).filter(Boolean).sort((a, b) => a.at - b.at || b.size - a.size)[0];
    return found?.level ?? SHORT_DEGREES.find(([, rx]) => rx.test(String(value)))?.[0] ?? null;
  };
  /** The level of a degree as people write it; notes in brackets don't count, and of two joined degrees ("BS/MS") the higher one. null: unknown. */
  function degreeLevel(value) {
    const plain = stripNotes(value).trim() || String(value ?? '');
    const joined = plain.split(/[/&+]/).map(oneDegree).filter((l) => l != null);
    return joined.length > 1 ? Math.max(...joined) : oneDegree(plain);
  }

  /** Every level an option covers: "Postgraduate degree e.g. Masters, PhD" → 4 and 6. */
  const degreeLevels = (value) => [...new Set([degreeLevel(value), ...String(value ?? '').split(/[,/;()]|\bor\b|\band\b|\be\.?g\.?/i).map(degreeLevel)].filter((l) => l != null))];

  const DEGREE_KINDS = [['business', /\b(?:mba|bba)\b|\bbusiness administration\b/], ['fine arts', /\b[bm]fa\b|\bfine arts\b/], ['science', /\b(?:bsc|bs|bsn|msc|ms|msn|mres)\b|\bof (?:\w+ )?science\b/], ['arts', /\b(?:ba|ma)\b|\bof (?:\w+ )?arts\b/],
    ['engineering', /\b(?:beng|meng|btech|mtech|be|me)\b|\bof (?:engineering|technology)\b/], ['education', /\b(?:bed|med)\b|\bof education\b/], ['law', /\bll[bm]\b|\bof laws?\b/], ['commerce', /\b[bm]com\b|\bof commerce\b/], ['social work', /\b[bm]sw\b|\bsocial work\b/], ['health', /\bmph\b|\bpublic health\b/]];
  /** "Master of Science (MS)" → ['science'], "Master's Degree" → [] */
  function degreeKinds(value) {
    const t = norm(value).replace(/\b(b|m) (s|a|sc|e|tech|eng|com|ba|fa|ed|sw|ph)\b/g, '$1$2').replace(/\bfine arts\b/g, 'mfa');
    return DEGREE_KINDS.filter(([, rx]) => rx.test(t)).map(([k]) => k);
  }

  /** What a degree without its name most likely is, from the field of study. Fields taught both ways (economics, psychology) stay out. */
  const FIELD_KINDS = [['', /\b(?:political|social|economics?|psychology)\b/], ['business', /\b(?:business|marketing|management|finance|accounting|commerce)\b/], ['fine arts', /\b(?:fine arts?|painting|sculpture|theat(?:re|er)|music|dance|film)\b/], ['law', /\blaws?\b/],
    ['science', /science\b|\bengineer|\bcomput|\bsoftware|\binformati|\btechnolog|\bmath|\bstatist|\bphysic|\bchemi|\bbio|\bgeolog|\bnurs|\bhealth|\bmedic|\bpharma|\belectr|\bmechanic|\bvlsi|\brobotic|\bdata\b/],
    ['arts', /\b(?:history|english|literature|philosophy|languages?|linguistics|sociology|anthropology|journalism|humanities|classics|theology|religio\w+|international relations|arts?)\b/]];
  /** Kinds a list may lack, and what they are called there. */
  const COUNTS_AS = { engineering: ['science'], health: ['science'], commerce: ['business'] };

  /** A degree by name or level: "Master of Science" fits "Master of Science (MS)", "Master's Degree", "Postgraduate". `field` tells a plain "Bachelor's" of Science from one of Arts. */
  function degree(value, { field = '' } = {}) {
    const level = degreeLevel(value);
    const mine = degreeKinds(value);
    const likely = mine.length ? mine.flatMap((k) => COUNTS_AS[k] ?? []) : [FIELD_KINDS.find(([, rx]) => rx.test(norm(field)))?.[0]].filter(Boolean);
    return {
      type: 'degree', value, level, text: value, searches: [{ 1: 'High School', 2: 'Associate', 3: 'Bachelor', 4: 'Master', 6: 'Doctor' }[level]].filter(Boolean),
      select: (opts) => {
        const named = text(value).select(opts);
        if (named && named.score >= 85) return named;
        if (level == null) return named;
        const levels = opts.map((o) => ({ i: o.i, l: degreeLevel(o.text), all: degreeLevels(o.text), t: norm(o.text), kinds: degreeKinds(o.text) })).map((o) => ({ ...o, l: o.l ?? (o.all.length ? Math.max(...o.all) : null) })).filter((o) => o.l != null);
        // My kind of degree, else any degree of that level ("Masters/MBA" is one), else the kind my field is taught as. Never "Master of Arts" for a Master of Science.
        const rank = (o) => (o.kinds.some((k) => mine.includes(k)) ? 3 : !o.kinds.length || /\b(?:masters?|bachelors?)\b(?! of\b)/.test(o.t) ? 2 : o.kinds.some((k) => likely.includes(k)) ? 1 : 0) + (o.l === level ? 0.5 : 0);
        const same = levels.filter((o) => o.l === level || o.all.includes(level)).map((o) => ({ ...o, rank: rank(o) })).sort((a, b) => b.rank - a.rank || a.i - b.i);
        if (same[0]?.rank >= 1) return { i: same[0].i, score: 88, review: same[0].rank < 2 ? 'Chosen from your field of study' : '' };
        if (same.length) return same.length === 1 ? { i: same[0].i, score: 72, review: 'Closest degree in this list' } : null;
        // "High school or less" / "College": the second stands for every degree above school.
        const college = level >= 2 && opts.length <= 4 && opts.find((o) => /^(?:college|university|college university|higher education)$/.test(norm(o.text)));
        if (college) return { i: college.i, score: 85 };
        const below = levels.filter((o) => o.l < level && o.l > 0).sort((a, b) => b.l - a.l)[0];
        return below && levels.length > 2 ? { i: below.i, score: 65, review: 'Closest level in this list' } : null;
      },
    };
  }

  const LANGUAGE_LEVELS = [
    [0, /^(?:none|no|not at all|keine|aucune?|ninguno|geen|nessuna?)\b/],
    [5, /native|mother tongue|bilingual|muttersprach|\bc2\b|maternelle|materna|madrelingua|moedertaal|nativ[oa]\b/], [3, /upper intermediate/], [2, /limited|conversational|intermedi|\bb1\b/], [4, /fluent|proficient|full professional|verhandlungssicher|\bc1\b|excellent|very good|expert|fliessend|\bcourant|couramment|\bfluid[oa]\b|vloeiend/], [3, /professional|advanced|business|\bb2\b|good|working/],
    [2, /moderate|fair/], [1, /basic|beginner|elementary|\ba[12]\b|novice|some|grundkenntnis|anfanger|notions|debutant|scolaire|\bbasis|nozioni|scolastic/], [0, /none|no (?:knowledge|proficiency)|not at all|do not speak|dont speak/],
  ];
  const languageLevel = (value) => { const t = norm(value); return LANGUAGE_LEVELS.find(([, rx]) => rx.test(t))?.[0] ?? null; };
  /** How well someone speaks a language, matched to whatever scale the form uses. */
  function fluency(level, label) {
    return {
      type: 'fluency', value: level, text: label,
      select: (opts) => {
        const rated = opts.map((o) => ({ i: o.i, l: languageLevel(o.text) })).filter((o) => o.l != null);
        const exact = rated.find((o) => o.l === level);
        if (exact) return { i: exact.i, score: 95 };
        if (!level) return null;
        const below = rated.filter((o) => o.l < level).sort((a, b) => b.l - a.l)[0];
        const above = rated.filter((o) => o.l > level).sort((a, b) => a.l - b.l)[0];
        const pick = below && (!above || level - below.l <= above.l - level) ? below : above;
        return pick && Math.abs(pick.l - level) <= 1 ? { i: pick.i, score: 85 } : null;
      },
    };
  }

  const JOB_BOARDS = /linked ?in|indeed|glass ?door|zip ?recruiter|monster|dice|handshake|wellfound|angel ?list|built ?in|google jobs|simply ?hired|naukri|stepstone|xing|otta|hiring ?cafe|career ?builder|job ?board/;
  /** Somebody else's referral: "Alumni", "Faculty referral", "Former employee", "Recruiter". */
  const OTHER_REFERRERS = /\b(?:former|alumn\w*|faculty|advisor|professor|recruit\w*|agency|client|customer|partner)\b/;
  /** "Other", "Other (please specify)", "Other source": whatever the list leaves out. */
  const ANY_OTHER = /^(?:others?|another|something else|somewhere else|elsewhere|sonstige\w*|andere[rsn]?|anders|autres?|otr[oa]s?|outr[oa]s?|altr[oi])(?: (?:sources?|ways?|methods?|channels?|means|reasons?|options?|medi(?:um|a)|quellen?|bron|fuente|fonte))?(?: (?:please|pls|specify|explain|describe|enter|if|tell|not|below|list|state|provide|bitte|preciser|veuillez|especificar|especifique|namelijk)\b.*)?$/;
  /** "How did you hear about us": the named site first, then the category it belongs to. */
  function source(value) {
    const v = norm(value);
    const isBoard = JOB_BOARDS.test(v), isLinkedIn = /linked ?in/.test(v);
    const isSite = /company|career|website/.test(v);
    // A friend is not an employee: "Referred by a current employee" would be a claim about somebody at the company.
    const byFriend = /friend|family|relative|word of mouth|acquaintance/.test(v) && !/employee/.test(v), isReferral = !byFriend && /refer|colleague|employee/.test(v);
    const compact = v.replace(/ /g, '');
    const score = (o) => {
      const t = norm(o.text), t2 = norm(stripNotes(o.text)) || t;
      if (t === v || t.replace(/ /g, '') === compact) return 100;
      if (byFriend) {
        if (/\b(?:friends?|family|word of mouth|acquaintances?|someone (?:i|you) know|people (?:i|you) know)\b/.test(t) && !/\bemployees?\b/.test(t.replace(/\b(?:non|not an?) employees?\b/g, ' '))) return 90;
        return /\brefer/.test(t2) && !/\bemployees?\b|\bstaff\b|\bteam member/.test(t) && !OTHER_REFERRERS.test(t) ? 78 : 0;
      }
      if (t.replace(/ /g, '').includes(compact)) {
        if (/not a job|post or content|content|article|message|in ?mail|reached out|recruiter|contacted|group|company page|influencer/.test(t)) return 76;
        if (/job|search|listing|platform|career/.test(t)) return 94;
        return /\bad\b|\bads\b|advert|sponsored/.test(t) ? 84 : 90;
      }
      if (isBoard && /job (?:board|boards|site|sites|search|portal|posting|listing)|jobs? website|online (?:job|posting|board)|career (?:platform|portal)|third party (?:site|website|board)/.test(t) && !/our|company/.test(t)) return 82;
      if (isLinkedIn && /social (?:media|network|networking)/.test(t)) return 74;
      if (isBoard && /^(?:online|internet|web|website|web search|internet search|online search)$/.test(t)) return 70;
      if (isSite && !isBoard && /(?:company|our|corporate).*(?:site|website|page)|career (?:site|page)s?|careers page|website/.test(t)) return 80;
      if (isReferral && !OTHER_REFERRERS.test(t)) return /employee/.test(v) && /employee/.test(t) ? 88 : /refer|colleague|word of mouth|employee/.test(t) ? 80 : /friend/.test(t) ? 74 : 0;
      return 0;
    };
    return {
      type: 'source', text: value,
      select: (opts) => {
        const hit = best(opts.map((o) => ({ i: o.i, score: score(o) })));
        if (hit) return hit;
        const named = byFriend || isReferral ? null : text(value).select(opts);
        if (named) return named;
        const other = opts.find((o) => ANY_OTHER.test(norm(stripNotes(o.text)) || norm(o.text))); // never "Other – Event" or "Other job board"
        return other ? { i: other.i, score: 60, review: `“${value}” is not in this list` } : null;
      },
    };
  }

  // ── Choosing ────────────────────────────────────────────────────────────

  /**
   * options: [{ text, value }] in the order shown. Returns
   *   { picks: [index…], score, review }   or null when nothing fits
   */
  const noneOf = (list, why) => { const o = why && list.find((x) => NONE_OF_THESE.test(norm(x.text))); return o ? { i: o.i, score: 75, review: why } : null; };
  function choose(options, answer, { multi = false } = {}) {
    const list = options.map((o, i) => ({ i, text: String(o.text ?? ''), value: String(o.value ?? '') })).filter((o) => !isPlaceholder(o));
    if (!list.length || !answer?.select) return null;
    if (multi && answer.items) {
      const hits = answer.items.map((a) => a.select(list)).filter((h) => h && h.score >= 72);
      const picks = [...new Set(hits.map((h) => h.i))].sort((a, b) => a - b);
      if (picks.length) return { picks, score: Math.min(...hits.map((h) => h.score)), review: hits.find((h) => h.review)?.review ?? '' };
    }
    const hit = (multi && answer.items ? null : answer.select(list)) ?? noneOf(list, answer.orNone);
    return hit && hit.score >= MIN ? { picks: [hit.i], score: hit.score, review: hit.review ?? '' } : null;
  }

  /** How a list of months or years says "I still work there": "To Present", "pres", "Current", "Until now". */
  const PRESENT = /^(?:(?:to|until|til|till|bis|jusqu a) )?(?:pres|present|presente|current|currently(?: (?:working|employed|here|enrolled|attending))?|now|today|to ?date|ongoing|heute|aktuell|actuel(?:lement)?|actual(?:idad|mente)?|heden|still (?:working|employed|enrolled)(?: here)?|i (?:currently|still) work here)$/;

  globalThis.HasanifyOptions = Object.freeze({
    norm, escapeRx, isSlow, stripNotes, isPlaceholder, polarity, textScore, digits, numberRange, rangeFit, durationRange, durationUnit, degreeLevel, languageLevel, isDecline, veteranClass, choose, MONTHS, MONTHS_ABROAD, pad,
    DECLINE, NONE_OF_THESE, OTHER, NEGATION, PRESENT,
    make: Object.freeze({ text, bool, statements, number, duration, date, place, street, dialCode, decline, veteran, disability, gender, orientation, race, degree, fluency, source }),
  });
})();
