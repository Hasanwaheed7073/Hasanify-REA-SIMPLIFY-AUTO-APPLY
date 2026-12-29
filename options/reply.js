/**
 * Hasanify — what an AI's reply says about the applicant
 * ---------------------------------------------------------------------------
 * The format an AI is asked for, and the way back from its message to the
 * profile. AIs take liberties with a format: skills in groups, "Present" as the
 * end of a job, "N/A" for what they don't know. What they mean is read. What
 * can't be read with certainty stays empty. Everything that was left out is
 * named, and so is what the reply says nothing about: that stays as it was.
 *
 *   read(text, profile) → { merged, from, ai, notes, questions, kept }
 *     merged     the profile after the import, `from` the one before it
 *     ai         what the reply says, in the shape of the profile
 *     notes      for the applicant: { open, changed, unused, general, none, fixed }, each a list of words
 *     questions  the questions that get a new saved answer
 *     kept       { experience, education }: entries of `merged` the reply doesn't mention
 *   Without a profile in the text it throws an error in the applicant's words.
 *
 * Pure logic: no page, no storage.
 */
(() => {
  'use strict';
  const { PROFILE_JSON_SCHEMA, DEFAULT_PROFILE, mergeWithDefaults, fullYear, isNamed } = globalThis.HasanifySchema;
  const { norm, degreeLevel } = globalThis.HasanifyOptions;
  const Q = globalThis.HasanifyQuestions;
  const { questionKey } = globalThis.HasanifyRecall;

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isText = (v) => typeof v === 'string' || typeof v === 'number';
  const low = (s) => String(s ?? '').trim().toLowerCase();
  /** Does it say anything at all? */
  const hasWords = (v) => (isText(v) ? String(v).trim() !== '' : typeof v === 'boolean' ? v : v != null && Object.values(v).some(hasWords));

  // ═════════════════════════════════════════════════════════════════════════
  // 1. The format
  // ═════════════════════════════════════════════════════════════════════════

  /** How the prompt begins and ends: pasted instead of the reply, it is recognized. */
  const OPENING = 'You are helping me build my job-application profile for Hasanify';
  const CLOSING = 'ask me to upload my resume and any questionnaires or intake forms.';

  /** The format, written as JSON whose values DESCRIBE each field. */
  const FORMAT = `{
  "schemaVersion": 1,
  "personal": {
    "firstName": "", "middleName": "", "lastName": "", "preferredName": "",
    "pronouns": "e.g. He/him, She/her, They/them, or empty",
    "email": "",
    "phone": "digits only, no country code, e.g. 4155550123",
    "phoneCountryCode": "e.g. +1",
    "address": { "line1": "street", "line2": "apt/suite", "city": "", "state": "state/province (abbreviation ok, e.g. TX)", "postalCode": "", "country": "full name, e.g. United States" }
  },
  "links": {
    "linkedin": "full URL", "github": "full URL", "portfolio": "full URL", "website": "full URL", "twitter": "full URL",
    "other": [ { "label": "", "url": "" } ]
  },
  "experience": [
    {
      "company": "", "title": "", "location": "City, State",
      "employmentType": "one of: Full-time, Part-time, Internship, Contract, Freelance",
      "startDate": "YYYY-MM", "endDate": "YYYY-MM, or empty if current", "current": false,
      "description": "2-5 achievement lines separated by \\n"
    }
  ],
  "education": [
    {
      "school": "",
      "degree": "one of: High School, Associate's, Bachelor's, Master's, MBA, PhD, Other",
      "fieldOfStudy": "", "minor": "", "gpa": "e.g. 3.8 or empty", "location": "City, State",
      "startDate": "YYYY-MM", "endDate": "YYYY-MM (expected date if still studying)", "current": false
    }
  ],
  "skills": {
    "technical": ["individual skills and tools, most relevant first, max 30"],
    "certifications": ["full certification names"],
    "spokenLanguages": [ { "language": "", "proficiency": "one of: Native, Fluent, Professional, Conversational, Basic" } ]
  },
  "workAuthorization": {
    "authorizedToWork": "true / false / null — legally authorized to work in the country I live in",
    "requiresSponsorship": "true / false / null — will need visa sponsorship now or in the future",
    "visaStatus": "e.g. US Citizen, Green Card, H-1B, F-1 OPT, Not applicable",
    "citizenship": "country name(s)",
    "countries": ["other countries where I may work without sponsorship"],
    "securityClearance": "e.g. None, Secret, Top Secret"
  },
  "preferences": {
    "desiredSalary": "number only, e.g. 120000, or empty",
    "currentSalary": "number only, or empty",
    "salaryCurrency": "e.g. USD",
    "salaryPeriod": "the salaries are per: year, month, week, day or hour",
    "employmentType": "one of: Full-time, Part-time, Contract, Temporary, Internship, or empty",
    "noticePeriod": "e.g. 2 weeks, Immediately",
    "earliestStartDate": "YYYY-MM-DD or empty",
    "willingToRelocate": "true / false / null",
    "over18": "true / false / null",
    "howDidYouHear": "default answer, e.g. LinkedIn"
  },
  "screening": {
    "onsite": "true / false / null — can work in an office or on hybrid days", "onsiteDays": "at most how many days a week: 1, 2, 3 or 4; empty for any number",
    "remote": "true / false / null — can work from home",
    "travel": "true / false / null — can travel for work", "travelShare": "at most, e.g. 25%, or empty",
    "weekends": "true / false / null — weekends and holidays", "nights": "true / false / null — evenings, nights, changing shifts", "onCall": "true / false / null — on call or overtime",
    "driversLicense": "true / false / null", "ownVehicle": "true / false / null",
    "contactEmployer": "true / false / null — employers may contact my current one", "backgroundCheck": "true / false / null — I agree to background and reference checks", "drugTest": "true / false / null — I agree to one",
    "essentialFunctions": "true / null — I can do the essential duties of the jobs I apply for",
    "nonCompete": "false / null — bound by a non-compete or similar agreement", "relatives": "false / null — relatives at the companies I apply to",
    "governmentOfficial": "false / null — I or a close relative", "outsideBusiness": "false / null — side business or conflict of interest",
    "convicted": "false / null", "dismissed": "false / null — fired or asked to resign", "accommodation": "false / null — need adjustments for applying or interviews"
  },
  "diversity": {
    "gender": "Male, Female, Non-binary, or Decline to self-identify",
    "hispanicOrLatino": "Yes, No, or Decline to self-identify",
    "race": "e.g. Asian, White, Black or African American, Two or More Races, or Decline to self-identify",
    "raceDetail": "e.g. Vietnamese, or empty",
    "veteranStatus": "I am a protected veteran; I am a veteran, but not a protected veteran; I have never served in the military; I am not a protected veteran; or Decline to self-identify",
    "disabilityStatus": "Yes, I have a disability, No, I do not have a disability, or Decline to self-identify",
    "sexualOrientation": "or Decline to self-identify",
    "transgender": "Yes, No, or Decline to self-identify"
  },
  "documents": { "resume": null, "coverLetterText": "" },
  "customAnswers": [
    { "question": "the phrase that is typical of this one question, at least three words, e.g. why do you want to work", "answer": "" }
  ]
}`;

  /** The words that describe a field in the format. Some AIs return them where they have nothing to say. */
  const DESCRIBES = new Set();
  JSON.parse(FORMAT, (_, v) => { if (typeof v === 'string' && v) DESCRIBES.add(v); return v; });

  // ═════════════════════════════════════════════════════════════════════════
  // 2. Finding the profile in the message
  // ═════════════════════════════════════════════════════════════════════════

  const QUOTED = String.raw`"[^"\\]*(?:\\[^][^"\\]*)*"`;
  /** `s` with everything `rx` finds replaced, except inside its texts. */
  const between = (s, rx, put) => s.replace(new RegExp(`${QUOTED}|${rx}`, 'g'), (m) => (m[0] === '"' ? m : put));
  /** What JSON doesn't allow and messages have all the same: a line break inside a text, comments, hard blanks, a comma before the end. */
  function tidy(s) {
    const lines = s.replace(new RegExp(QUOTED, 'g'), (m) => m.replace(/\r?\n/g, '\\n').replace(/\t/g, '\\t'));
    return between(between(between(lines, String.raw`//.*|/\*[^]*?\*/`, ' '), String.raw`[\u00a0\u200b\ufeff]`, ' '), String.raw`,(?=\s*[}\]])`, '');
  }
  function parse(s) {
    for (const text of [s, s.replace(/[“”„‟]/g, '"')]) try { return JSON.parse(tidy(text)); } catch { /* once more, with straight quotation marks */ }
    return null;
  }

  /** The outermost {…} of a text, one after the other; `open` is one that never ends. */
  function objectsIn(text) {
    const found = [];
    let from = 0, depth = 0, quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) { if (c === '\\') i++; else quoted = c !== '"'; } else if (c === '"') quoted = depth > 0;
      else if (c === '{') { if (!depth) from = i; depth++; } else if (c === '}' && depth) { depth--; if (!depth) found.push(text.slice(from, i + 1)); }
    }
    return { found, open: depth ? text.slice(from) : '' };
  }

  const isProfile = (o) => isObj(o) && ['personal', 'experience', 'education'].some((k) => o[k]);
  const looksLikeOne = (s) => /["“”](?:personal|experience|education)["“”]\s*:/.test(s);

  /** The profile in a message: the last one, when a draft was corrected. */
  function profileIn(text) {
    const end = text.lastIndexOf(CLOSING), asked = end >= 0 || text.includes(OPENING);
    const said = !asked ? text : end < 0 ? '' : text.slice(end + CLOSING.length); // the whole conversation was copied: what comes after the prompt counts
    const parts = said.split(/`{3,}|~{3,}/).map(objectsIn), all = parts.flatMap((p) => p.found);
    for (const s of [...all].reverse()) {
      const o = parse(s), it = isProfile(o) ? o : isObj(o) && Object.values(o).find(isProfile); // { "profile": { … } } is one, too
      if (it) return it;
    }
    if (parts.some((p) => looksLikeOne(p.open))) throw new Error('The reply ends in the middle. Ask the AI: “Give me the complete profile again, in one code block.” Then paste that.');
    if (all.some(looksLikeOne)) throw new Error('There is a mistake in the profile the AI wrote, so it can’t be read. Ask the AI: “Give me the final profile again, as one valid JSON code block.”');
    if (asked) throw new Error('This is the prompt, not the reply. Paste it into ChatGPT, Claude or Gemini with your documents, and bring back what the AI answers at the end.');
    throw new Error('There is no profile in this text yet. Answer the AI’s questions until it writes “Here is your Hasanify profile”, then copy that whole message.');
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 3. Reading what it says
  // ═════════════════════════════════════════════════════════════════════════

  // A place in the profile is { key, of }: the start date "of job 2 at Contoso".
  const NAMED = { gpa: 'GPA', linkedin: 'LinkedIn', github: 'GitHub', twitter: 'X / Twitter', over18: 'over 18', line1: 'street', line2: 'apartment', other: 'other links' };
  const ONE = { experience: (n, name) => `job ${n}${name && ` at ${name}`}`, education: (n, name) => `school ${n}${name && `, ${name}`}` };
  const inWords = ({ key, of }) => [NAMED[key] ?? key.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`), of].filter(Boolean).join(key && of ? ' of ' : '');
  const quote = (v) => { const s = String(v).replace(/\s+/g, ' ').trim(); return `“${s.length > 80 ? `${s.slice(0, 77)}…` : s}”`; };

  const NOTHING = /^(?:n ?[/.]? ?a\.?|null|nil|undefined|none given|(?:not|none) (?:provided|given|specified|stated|known|available|mentioned|found|listed|disclosed)|unknown|unspecified|unclear|tb[acd]|to be (?:determined|decided|confirmed|added)|missing|empty|blank|[-–—?.…_]+|\[[^\]]*\]|<[^>]*>)$/i;
  /** Where "None" and "Not applicable" are answers. */
  const NONE_COUNTS = new Set(['securityClearance', 'visaStatus', 'answer']);
  /** "Null" and "Na" are surnames. */
  const NO_NAME = /^(?:n\/a|\[[^\]]*\]|<[^>]*>)$/i;
  const saysNothing = (s, key) => (key === 'firstName' || key === 'lastName' ? NO_NAME.test(s) : NOTHING.test(s) || (/^(?:none|not applicable)$/i.test(s) && !NONE_COUNTS.has(key))) || DESCRIBES.has(s);

  const LINKS = new Set(['linkedin', 'github', 'portfolio', 'website', 'twitter', 'url']);
  /** "[Profile](https://…)", "<https://…>", "kim@example.com, kim@work.example": the link, the first address. */
  function plain(text, key) {
    const s = text.trim(), link = /^\[([^\]]*)\]\((?:mailto:|tel:)?([^()\s]+)\)$/.exec(s);
    if (key === 'email') return /[^\s<>()[\],;:]+@[^\s<>()[\],;:]+\.[^\s<>()[\],;:]{2,}/.exec(s)?.[0] ?? s;
    return link ? link[LINKS.has(key) ? 2 : 1] : s.replace(/^<((?:https?:|www\.)[^<>\s]+)>$/i, '$1');
  }

  const NAMES = ['name', 'title', 'value', 'label', 'text', 'skill', 'certification', 'language', 'amount', 'url', 'link'];
  const nameIn = (o) => NAMES.map((k) => o[k]).find(isText);
  /** The words in a value of any shape; null when it has none that fit. */
  function wordsIn(v, key) {
    if (v == null) return '';
    if (isText(v)) return plain(String(v), key);
    if (typeof v === 'boolean') return ['hispanicOrLatino', 'transgender'].includes(key) ? (v ? 'Yes' : 'No') : null;
    if (Array.isArray(v)) { const all = v.map((x) => wordsIn(x, key)); return all.includes(null) ? null : all.filter(Boolean).join(['description', 'answer', 'coverLetterText'].includes(key) ? '\n' : ', '); }
    if (key === 'location') return [v.city, v.state ?? v.region, v.country].filter(isText).join(', ') || (nameIn(v) ?? null);
    const range = [v.min ?? v.from, v.max ?? v.to];
    return range.every(isText) ? range.join(' - ') : nameIn(v) == null ? null : String(nameIn(v)).trim();
  }

  function textOf(value, at, say) {
    const s = wordsIn(value, at.key);
    if (s === null) { if (hasWords(value)) say('unused', at); return ''; }
    if (s && saysNothing(s, at.key)) { if (!DESCRIBES.has(s)) say('none', at, s); return ''; }
    if (isText(value) && s !== String(value).trim()) say('fixed', at, value, s);
    return s;
  }

  // ── Dates ──

  const PRESENT = /^(?:present|current(?:ly)?|now|ongoing|today|in progress|(?:to|till|until|up to) (?:date|now|today|(?:the )?present)|still (?:here|there|working|employed|studying|enrolled)|(?:bis )?heute|aktuell|aujourd.?hui|actual(?:idad|mente)?|presente|atual(?:mente)?|oggi|heden|obecnie)$/i;
  let months; // the names of the months in the languages resumes are written in
  function monthNamed(word) {
    months ??= new Map(['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl'].flatMap((lang) => ['short', 'long'].flatMap((month) => {
      const f = new Intl.DateTimeFormat(lang, { month, timeZone: 'UTC' });
      return Array.from({ length: 12 }, (_, i) => [norm(f.format(Date.UTC(2023, i, 15))), i + 1]);
    })).concat([['sept', 9]]));
    return months.get(norm(word)) ?? 0;
  }

  const two = (n) => String(n).padStart(2, '0');
  /** { y, m, d } of a date in numbers or words, or { why } it isn't clear. */
  function dateIn(text) {
    const s = text.replace(/\([^)]*\)/g, ' ').replace(/\b(?:expected|anticipated|approx\w*|circa|about|since)\b:?/gi, ' ').replace(/\s+/g, ' ').trim(), n = (x) => (x === undefined ? undefined : +x);
    let m;
    if ((m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2})(?:[T ]\d{2}:.*)?)?$/.exec(s))) return { y: +m[1], m: +m[2], d: n(m[3]) };
    if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s))) {
      const [a, b, y] = m.slice(1).map(Number); // 15/06 and 06/15 can be told apart, 01/06 can't
      return a !== b && a <= 12 && b <= 12 ? { why: `is ${m[1]} the day or the month?` } : a > 12 ? { y, m: b, d: a } : { y, m: a, d: b };
    }
    if ((m = /^(\d{1,2})[-/.](\d{4})$/.exec(s))) return { y: +m[2], m: +m[1] };
    if ((m = /^(\d{1,2})[-/.](\d{2})$/.exec(s)) && +m[2] > 12) return { y: +m[2], m: +m[1] };
    const words = s.split(/[\s,./-]+/).filter(Boolean), month = words.map(monthNamed).find(Boolean), rest = words.filter((w) => !monthNamed(w));
    const year = rest.find((w) => /^(?:\d{4}|['’]\d{2})$/.test(w)), day = rest.find((w) => w !== year);
    if (month && year && (!day || (rest.length === 2 && /^\d{1,2}(?:st|nd|rd|th)?$/i.test(day)))) return { y: +year.replace(/\D/g, ''), m: month, d: day && parseInt(day, 10) };
    return { why: year && !month && !/\d/.test(day ?? '') ? 'the month is missing' : 'can’t be read' };
  }

  function dateOf(value, at, say, withDay) {
    const s = textOf(value, at, say);
    if (!s) return '';
    const { m, d, ...is } = dateIn(s), y = is.y === undefined ? null : fullYear(is.y);
    const real = y && m >= 1 && m <= 12 && (d === undefined || new Date(y, m - 1, d).getDate() === d);
    if (!real) { say('open', at, s, is.why ?? 'can’t be read'); return ''; }
    const date = `${y}-${two(m)}${withDay ? `-${two(d ?? 1)}` : ''}`;
    if (date !== s && !s.startsWith(`${date}-`)) say('fixed', at, s, date);
    return date;
  }

  // ── Yes and no ──

  const CONDITION = /\b(?:but|if|unless|only|except|depend\w*|maybe|perhaps|or|sometimes|prefer\w*)\b/i;
  /** "Yes, U.S. citizen" is a yes. "Yes, but only with sponsorship" is for the applicant to answer. */
  function yesNoOf(value, at, say) {
    if (typeof value === 'boolean' || value == null) return value ?? null;
    const s = wordsIn(value, at.key) ?? '';
    if (!s || saysNothing(s, '')) return null;
    const side = /^(?:(?:true|y|1)$|yes\s*(?:$|[,.;:(–—-]))/i.test(s) ? true : /^(?:(?:false|n|0)$|no\s*(?:$|[,.;:(–—-]))/i.test(s) || (at.key === 'requiresSponsorship' && /^(?:no|not|none)\b.*\b(?:needed|required|necessary)$/i.test(s)) ? false : null;
    if (side === null || CONDITION.test(s)) { say('open', at, s); return null; }
    if (!/^(?:true|false|yes|no)$/i.test(s)) say('fixed', at, s, side ? 'Yes' : 'No');
    return side;
  }

  // ── Lists ──

  /** "SQL, Excel (pivot tables, macros)" → two */
  const apart = (s) => s.split(/\s*(?:[;\n\t•|]|,(?![^()]*\)))\s*/).map((x) => x.trim()).filter(Boolean);
  const GRADED = /^(?:expert|advanced|proficient|intermediate|beginner|basic|native|fluent|good|strong|high|medium|low|\d+\+?)\b/i;

  /** Skills, certifications, countries: plain, in one text, in groups, with a level beside them. */
  function textsOf(value, at) {
    const wholes = at.key === 'certifications'; // "Solutions Architect, Associate" is one
    const read = (v) => {
      if (isText(v)) {
        const s = plain(String(v)), group = !wholes && /^[^,():]{2,40}:\s*(.+)$/.exec(s); // "Languages: SQL, Python"
        return saysNothing(s, at.key) ? [] : wholes && Array.isArray(value) ? [s] : apart(group ? group[1] : s);
      }
      if (Array.isArray(v)) return v.flatMap(read);
      if (!isObj(v)) return [];
      const lists = Object.values(v).filter((x) => Array.isArray(x) && x.length), rows = Object.entries(v), called = nameIn(v);
      if (lists.length && (!wholes || called == null)) return lists.flatMap(read); // { name: "Tools", keywords: [ … ] }
      if (called != null) return [String(called).trim()];
      return rows.every(([, x]) => !isText(x) || GRADED.test(x)) ? rows.map(([k]) => k) : rows.flatMap(([, x]) => (isText(x) ? read(x) : [])); // { SQL: "expert" } or { languages: "SQL, Python" }
    };
    const seen = new Set();
    return read(value).filter((s) => s && !saysNothing(s, at.key) && !seen.has(low(s)) && seen.add(low(s)));
  }

  /** "English (Native)", "Spanish - conversational", { name, level }, { English: "Native" } */
  function languagesOf(value) {
    const read = (v) => {
      if (isText(v)) return apart(String(v)).map((s) => { const [, language, level, more] = /^(.+?)\s*(?:\(([^)]*)\)|(?::|\s[-–—])\s*(.+))$/.exec(s) ?? [0, s]; return { language: language.trim(), proficiency: (level ?? more ?? '').trim() }; });
      if (Array.isArray(v)) return v.flatMap(read);
      if (!isObj(v)) return [];
      const language = v.language ?? v.name;
      if (isText(language)) return [{ language: String(language).trim(), proficiency: wordsIn(v.proficiency ?? v.level ?? v.fluency) ?? '' }];
      return Object.entries(v).map(([k, level]) => ({ language: k, proficiency: wordsIn(level) ?? '' }));
    };
    return read(value).filter((l) => l.language && !saysNothing(l.language)).map((l) => (saysNothing(l.proficiency) ? { ...l, proficiency: '' } : l));
  }

  function linksOf(value) {
    const list = Array.isArray(value) ? value : isObj(value) && isText(value.url ?? value.link) ? [value] : isObj(value) ? Object.entries(value).map(([label, url]) => ({ label, url })) : [value];
    return list.map((o) => (isObj(o) ? { label: wordsIn(o.label ?? o.name ?? o.title) ?? '', url: wordsIn(o.url ?? o.link, 'url') ?? '' } : { label: '', url: wordsIn(o, 'url') ?? '' })).filter((o) => o.url && !saysNothing(o.url, 'url')).map((o) => (saysNothing(o.label) ? { ...o, label: '' } : o));
  }

  function answersOf(value) {
    const list = Array.isArray(value) ? value : isObj(value) && !('question' in value) ? Object.entries(value).map(([question, answer]) => ({ question, answer })) : [value];
    return list.filter(isObj).map((o) => ({ question: wordsIn(o.question) ?? '', answer: wordsIn(o.answer, 'answer') ?? '' })).filter((o) => o.question && o.answer && !saysNothing(o.question) && !saysNothing(o.answer, 'answer'));
  }

  /** Jobs and schools. One that is only a sentence, or that has no name, can't become an entry. */
  function entriesOf(schema, value, at, say) {
    const fields = schema.items.properties, name = 'company' in fields ? 'company' : 'school';
    const list = Array.isArray(value) ? value : isObj(value) && !Object.keys(value).some((k) => k in fields) ? Object.values(value).flat() : [value]; // { Contoso: { … } }
    return list.flatMap((raw, i) => {
      const here = { key: '', of: ONE[at.key](i + 1, isText(raw?.[name]) ? String(raw[name]).trim() : '') };
      if (!isObj(raw)) { if (hasWords(raw) && !(isText(raw) && saysNothing(String(raw).trim()))) say('unused', here, isText(raw) ? raw : undefined); return []; }
      const goesOn = typeof raw.endDate === 'string' && PRESENT.test(raw.endDate.replace(/\([^)]*\)/g, '').trim());
      const e = objectOf(schema.items, { ...raw, current: undefined, ...(goesOn && { endDate: '' }) }, here, say);
      if (!e[name] && !e.title && !e.degree) { if (hasWords(raw)) say('unused', here); return []; }
      e.current = goesOn || yesNoOf(raw.current, here, () => {});
      if (name === 'company' && e.current && e.endDate) { say('open', { ...here, key: 'endDate' }, raw.endDate, 'but it says that this job goes on'); e.endDate = ''; }
      // "current: false" is what the format shows. Without an end it says nothing, and a student has a date to finish by.
      const today = new Date(), month = `${today.getFullYear()}-${two(today.getMonth() + 1)}`;
      if (!e.current) e.current = !e.endDate ? undefined : name === 'school' && e.current == null && e.endDate > month;
      return [{ entry: e, at: here }];
    });
  }

  function objectOf(schema, value, at, say) {
    const o = Array.isArray(value) && value.length === 1 ? value[0] : value, out = {};
    if (!isObj(o)) { if (hasWords(o) && !(isText(o) && saysNothing(String(o).trim()))) say('unused', at, isText(o) ? o : undefined); return out; }
    for (const [key, v] of Object.entries(o)) {
      const is = Object.hasOwn(schema.properties, key) && schema.properties[key], here = { key, of: at.of };
      if (v === undefined || (is && 'const' in is)) continue;
      if (!is) { if (hasWords(v)) say('unused', here, isText(v) ? v : undefined); continue; }
      const types = [].concat(is.type);
      if (types.includes('array')) out[key] = listOf(is, v, here, say);
      else if (types.includes('object')) out[key] = objectOf(is, key === 'skills' && !isObj(v) ? { technical: v } : key === 'preferences' ? unpacked(v) : v, here, say);
      else if (types.includes('boolean')) out[key] = yesNoOf(v, here, say);
      else if (/date$/i.test(key)) out[key] = dateOf(v, here, say, key === 'earliestStartDate');
      else out[key] = key === 'salaryPeriod' ? Q.payOf(textOf(v, here, say)).period ?? '' : textOf(v, here, say);
    }
    return out;
  }
  function listOf(schema, value, at, say) {
    if (ONE[at.key]) return entriesOf(schema, value, at, say);
    const list = ({ spokenLanguages: languagesOf, other: linksOf, customAnswers: answersOf }[at.key] ?? textsOf)(value, at);
    if (!list.length && hasWords(value) && !(isText(value) && saysNothing(String(value).trim()))) say('unused', at);
    return list;
  }
  /** { min, max, currency, period } as a salary: the last two have fields of their own. */
  function unpacked(preferences) {
    const pay = [preferences?.desiredSalary, preferences?.currentSalary].find(isObj);
    return pay ? { ...preferences, salaryCurrency: preferences.salaryCurrency || pay.currency, salaryPeriod: preferences.salaryPeriod || (pay.period ?? pay.per) } : preferences;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 4. Bringing it together with what is there
  // ═════════════════════════════════════════════════════════════════════════

  /** What the reply says wins. What it leaves empty stays as it was. */
  function fill(have, said) {
    if (said == null || said === '') return have ?? said;
    if (!isObj(said) || !isObj(have)) return said;
    const out = { ...have };
    for (const [k, v] of Object.entries(said)) if (v !== undefined) out[k] = fill(have[k], v);
    return out;
  }

  const answerIn = (v) => (typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v));
  /** What was known and becomes something else. `blank` is what stands there before anybody says anything. */
  function compare(blank, was, is, of, say) {
    for (const [key, before] of Object.entries(was)) {
      const after = is[key];
      if (isObj(before)) compare(blank[key] ?? {}, before, after ?? {}, of, say);
      else if (key === 'current' || Array.isArray(before) || before == null || before === '' || before === blank[key] || before === after) continue;
      else if (['description', 'coverLetterText'].includes(key)) say('changed', { key, of });
      else say('changed', { key, of }, answerIn(before), after === '' ? 'present' : answerIn(after)); // only a job that goes on loses something: its end
    }
  }

  /** Both lists, each thing once, spelled as it was. */
  const union = (said, have) => {
    const there = new Map(have.map((x) => [low(x), x])), first = said.map((x) => there.get(low(x)) ?? x), taken = new Set(first.map(low));
    return [...first, ...have.filter((x) => !taken.has(low(x)))];
  };
  /** Known rows are updated in their place, new ones follow. */
  function rowsOf(have, said, keyOf, keep) {
    const out = [...have];
    for (const row of said) {
      const i = out.findIndex((x) => keyOf(x) === keyOf(row));
      if (i < 0) out.push(row); else out[i] = { ...fill(out[i], row), [keep]: out[i][keep] };
    }
    return out;
  }

  const SMALL = /\b(?:inc|incorporated|llc|llp|ltd|limited|gmbh|corp|corporation|co|company|plc|ag|the|of|at|and|for|in)\b/g;
  const nameKey = (s) => { const n = norm(low(s)), short = n.replace(SMALL, ' ').replace(/\s+/g, ' ').trim(); return short || n; };
  const KINDS = {
    experience: { name: 'company', blank: { company: '', title: '', location: '', employmentType: '', startDate: '', endDate: '', current: false, description: '' }, alike: (a, b) => low(a.title) === low(b.title) },
    education: { name: 'school', blank: { school: '', degree: '', fieldOfStudy: '', minor: '', gpa: '', location: '', startDate: '', endDate: '', current: false }, alike: (a, b) => low(a.degree) === low(b.degree) || (!!degreeLevel(a.degree) && degreeLevel(a.degree) === degreeLevel(b.degree)) },
  };
  /**
   * Jobs or schools. The same name and the same start is the same entry. So is the same name and title: the start was
   * corrected. And so is "Northwind" for "Northwind Analytics", when start and title are the same.
   * → the entries, and which of the profile's own the reply doesn't mention
   */
  function mergeEntries(kind, have, said, say) {
    const { name, blank, alike } = KINDS[kind], left = [...have], known = new Map();
    const pair = (fits) => {
      for (const { entry } of said) {
        const it = !known.has(entry) && left.find((x) => fits(x, entry));
        if (it) { known.set(entry, it); left.splice(left.indexOf(it), 1); }
      }
    };
    const called = (a, b) => nameKey(a[name]) === nameKey(b[name]), began = (a, b) => !!a.startDate && a.startDate === b.startDate;
    const near = (a, b) => nameKey(a[name]).split(' ').some((w) => nameKey(b[name]).split(' ').includes(w));
    const only = (e, list) => list.filter((x) => called(x, e)).length === 1;
    pair((a, b) => called(a, b) && began(a, b) && alike(a, b));
    pair((a, b) => called(a, b) && began(a, b));
    pair((a, b) => called(a, b) && alike(a, b));
    pair((a, b) => near(a, b) && began(a, b) && alike(a, b));
    pair((a, b) => called(a, b) && (!a.startDate || !b.startDate) && only(b, left) && only(b, said.map((s) => s.entry)));
    const updated = new Map(), added = [];
    for (const { entry, at } of said) {
      const e = fill(known.get(entry) ?? blank, entry);
      if (kind === 'experience' && e.current) e.endDate = '';
      if (!e.startDate && kind === 'experience') say('open', { ...at, key: 'startDate' }, undefined, 'missing');
      if (!e.endDate && !e.current) say('open', { ...at, key: 'endDate' }, undefined, 'missing');
      if (e.endDate && e.endDate < e.startDate) say('open', { ...at, key: 'endDate' }, e.endDate, 'before the start');
      if (known.has(entry)) { updated.set(known.get(entry), e); compare(blank, known.get(entry), e, at.of, say); } else added.push(e);
    }
    const list = have.map((h) => updated.get(h) ?? h), unnamed = list.filter((e) => !isNamed(e) && hasWords(e));
    return { list: added.length ? [...Q.newestFirst([...added, ...list]), ...unnamed] : list, kept: left.filter(hasWords) };
  }

  /** How a question is understood on a form (shared/questions.js), with this profile. */
  const asked = (question, profile) => Q.plan({ label: question, kind: 'text', type: 'text' }, { profile, company: '', now: new Date(), job: {}, index: () => 0 });

  /** Words that are in many questions. A saved answer for them would turn up in boxes it wasn't written for. */
  const COMMON = new Set('a an and any are at by can company current date day days degree department description details do does education email employer employment end experience field first for from have history how i in info information is job language languages last level location me my name no notes number of on or other our phone position present previous reason reference references relevant role salary school skills start state status street summary the this time title to type us visa we what when where which who why with work worked working year years yes you your address availability available additional city comments country general interest please'.split(' '));
  function tooGeneral(question) {
    const words = norm(question).split(' ');
    return words.every((w) => COMMON.has(w)) && !(words.length > 1 && words[0] === 'why'); // "why us" asks for one thing
  }

  /** Saved answers are added or changed one by one. The ones an AI doesn't mention, or was never shown, stay. */
  function mergeAnswers(have, said, profile, say) {
    const list = have.map((c) => ({ ...c })), questions = [], byKey = new Map();
    const note = (c) => { const key = questionKey(c.question); byKey.set(key, [...(byKey.get(key) ?? []), c]); };
    list.forEach(note);
    for (const { question, answer } of said) {
      const known = byKey.get(questionKey(question)) ?? [];
      if (known.some((c) => c.answer === answer)) continue;
      const one = known.find((c) => c.source !== 'learned') ?? [...known].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0];
      if (!one && (tooGeneral(question) || asked(question, profile).status === 'answer')) { say('general', { key: '' }, question); continue; }
      if (one) one.answer = answer; else { list.push({ question, answer, isRegex: false }); note(list.at(-1)); }
      questions.push(question);
    }
    return { list, questions };
  }

  function read(text, profile) {
    const notes = { open: [], changed: [], unused: [], general: [], none: [], fixed: [] };
    const say = (kind, at, value, why) => {
      const place = inWords(at), about = [value === undefined ? '' : quote(value), why].filter(Boolean).join(kind === 'fixed' || kind === 'changed' ? ' → ' : ': ');
      if (why === 'missing' && notes.open.some((n) => n.startsWith(place))) return; // named already, with what the reply says
      notes[kind].push(!place ? about : about ? `${place} (${about})` : place);
    };
    const said = objectOf(PROFILE_JSON_SCHEMA, profileIn(text), { key: '' }, say);
    if (!hasWords(said)) throw new Error('There is nothing in this reply that Hasanify can use. Ask the AI: “Give me the final profile again, with everything you know about me.”');
    const from = mergeWithDefaults(DEFAULT_PROFILE, profile);
    const { experience = [], education = [], customAnswers = [], skills = {}, links = {}, workAuthorization = {}, documents = {}, ...rest } = said;
    const merged = mergeWithDefaults(DEFAULT_PROFILE, fill(from, {
      ...rest, links: { ...links, other: null }, workAuthorization: { ...workAuthorization, countries: null },
      documents: { coverLetterText: documents.coverLetterText }, // files are kept apart
    }));
    merged.schemaVersion = DEFAULT_PROFILE.schemaVersion;
    if (merged.preferences.salaryPeriod === 'year') merged.preferences.salaryPeriod = ''; // the same, and what the dashboard offers
    const { documents: { coverLetterText }, ...simple } = from;
    compare(DEFAULT_PROFILE, { ...simple, documents: { coverLetterText } }, merged, '', say);
    merged.links.other = rowsOf(merged.links.other, links.other ?? [], (o) => low(o.url).replace(/\/+$/, ''), 'url');
    merged.workAuthorization.countries = union(workAuthorization.countries ?? [], merged.workAuthorization.countries);
    for (const key of ['technical', 'certifications']) merged.skills[key] = union(skills[key] ?? [], merged.skills[key]);
    merged.skills.spokenLanguages = rowsOf(merged.skills.spokenLanguages, skills.spokenLanguages ?? [], (l) => low(l.language), 'language');
    const kept = {};
    for (const [kind, list] of [['experience', experience], ['education', education]]) {
      const both = mergeEntries(kind, merged[kind], list, say);
      merged[kind] = both.list;
      kept[kind] = list.length ? both.kept : [];
    }
    const answers = mergeAnswers(from.customAnswers, customAnswers, merged, say);
    merged.customAnswers = answers.list;
    return { merged, from, ai: { ...said, experience: experience.map((x) => x.entry), education: education.map((x) => x.entry) }, notes, questions: answers.questions, kept };
  }

  globalThis.HasanifyReply = Object.freeze({ OPENING, CLOSING, FORMAT, read, asked, tooGeneral });
})();
