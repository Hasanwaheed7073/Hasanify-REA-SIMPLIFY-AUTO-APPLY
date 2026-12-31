/**
 * Hasanify — Profile schema (shared)
 * ---------------------------------------------------------------------------
 * Loaded in BOTH contexts:
 *   • background.js via importScripts()  (classic service worker)
 *   • content scripts via manifest "js" array (runs before content.js)
 *
 * It exposes a single global: `globalThis.HasanifySchema`.
 *
 * Contents:
 *   1. PROFILE_JSON_SCHEMA  – a JSON-Schema (draft 2020-12) description of the profile.
 *   2. DEFAULT_PROFILE      – an empty profile that satisfies the schema.
 *   3. DEFAULT_SETTINGS     – extension behaviour toggles.
 *   4. mergeWithDefaults()  – deep-merge used for migrations / partial saves.
 *      mergeChanges()       – two places changed the profile at the same time.
 *   5. validateProfile()    – tiny dependency-free validator for the subset of
 *                             JSON-Schema keywords used here.
 *
 * Conventions:
 *   • Dates are "YYYY-MM" (month precision is what ATS forms ask for). The one
 *     exception is preferences.earliestStartDate which may be "YYYY-MM-DD".
 *   • Booleans that can be "unanswered" are typed boolean|null. null = skip.
 *   • Diversity answers are free strings, matched fuzzily against whatever
 *     option labels the form offers. "Decline to self-identify" is understood
 *     by the matcher as any of the common decline variants.
 */
(() => {
  'use strict';
  const SCHEMA_VERSION = 1;
  const DECLINE = 'Decline to self-identify';

  // ---- Reusable schema fragments ------------------------------------------
  const str = { type: 'string' };
  const nullableBool = { type: ['boolean', 'null'] };
  const yearMonth = {
    type: 'string',
    pattern: '^(\\d{4}-(0[1-9]|1[0-2]))?$',
    description: 'YYYY-MM, or empty string when unknown',
  };
  const stringList = { type: 'array', items: str };

  // ---- 1. JSON Schema -----------------------------------------------------
  const PROFILE_JSON_SCHEMA = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://hasanify.local/profile.schema.json',
    title: 'Hasanify Profile',
    type: 'object',
    required: ['schemaVersion', 'personal'],
    properties: {
      schemaVersion: { type: 'integer', const: SCHEMA_VERSION },

      personal: {
        type: 'object',
        required: ['firstName', 'lastName', 'email'],
        properties: {
          firstName: str,
          middleName: str,
          lastName: str,
          preferredName: str,
          pronouns: str,
          email: { type: 'string', format: 'email' },
          phone: str,               // national format, e.g. "4155550123"
          phoneCountryCode: str,    // e.g. "+1"
          address: {
            type: 'object',
            properties: {
              line1: str, line2: str, city: str, state: str, postalCode: str, country: str,
            },
          },
        },
      },

      links: {
        type: 'object',
        properties: {
          linkedin: str, github: str, portfolio: str, website: str, twitter: str,
          other: {
            type: 'array',
            items: { type: 'object', required: ['url'], properties: { label: str, url: str } },
          },
        },
      },

      // Ordered most-recent first. Index 0 is used for "current/most recent" questions.
      education: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            school: str, degree: str, fieldOfStudy: str, minor: str, gpa: str, location: str,
            startDate: yearMonth, endDate: yearMonth, current: { type: 'boolean' },
          },
        },
      },

      // Ordered most-recent first. Index 0 doubles as "current company/title".
      experience: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            company: str, title: str, location: str, employmentType: str,
            startDate: yearMonth, endDate: yearMonth, current: { type: 'boolean' },
            description: str,
          },
        },
      },

      skills: {
        type: 'object',
        properties: {
          technical: stringList,
          certifications: stringList,
          spokenLanguages: {
            type: 'array',
            items: { type: 'object', properties: { language: str, proficiency: str } },
          },
        },
      },

      workAuthorization: {
        type: 'object',
        properties: {
          authorizedToWork: nullableBool,     // "Are you legally authorized to work in …?"
          requiresSponsorship: nullableBool,  // "Will you now or in the future require sponsorship?"
          visaStatus: str,                    // e.g. "F-1 OPT", "H-1B", "Green Card", "Citizen"
          citizenship: str,
          countries: stringList,              // other countries where they may work without sponsorship
          securityClearance: str,
        },
      },

      preferences: {
        type: 'object',
        properties: {
          desiredSalary: str,
          currentSalary: str,
          salaryCurrency: str,
          salaryPeriod: str,        // 'year' (also when empty) | 'month' | 'week' | 'day' | 'hour'
          employmentType: str,      // "Full-time", "Part-time", "Contract", …
          noticePeriod: str,
          earliestStartDate: { type: 'string', pattern: '^(\\d{4}-\\d{2}(-\\d{2})?)?$' },
          willingToRelocate: nullableBool,
          over18: nullableBool,
          howDidYouHear: str,
        },
      },

      // What nearly every employer asks, answered once. null: "ask me each time".
      screening: {
        type: 'object',
        properties: {
          onsite: nullableBool, onsiteDays: str,    // at most '1'–'4' days a week; '' any number
          remote: nullableBool,
          travel: nullableBool, travelShare: str,   // at most, e.g. '25%'
          weekends: nullableBool, nights: nullableBool, onCall: nullableBool,
          driversLicense: nullableBool, ownVehicle: nullableBool,
          contactEmployer: nullableBool, backgroundCheck: nullableBool, drugTest: nullableBool,
          essentialFunctions: nullableBool,         // only true is ever used
          // Only false is ever used: a "yes" would have to be explained, so it means "ask me", too.
          nonCompete: nullableBool, relatives: nullableBool, governmentOfficial: nullableBool, outsideBusiness: nullableBool,
          convicted: nullableBool, dismissed: nullableBool, accommodation: nullableBool,
        },
      },

      // Voluntary self-identification (EEO). Strings so "decline" is representable.
      diversity: {
        type: 'object',
        properties: {
          gender: str, transgender: str, sexualOrientation: str, race: str, raceDetail: str,
          hispanicOrLatino: str, veteranStatus: str, disabilityStatus: str,
        },
      },

      documents: {
        type: 'object',
        properties: {
          // Only named here; the bytes are kept apart (shared/store.js). `dataUrl` occurs in backups and in what older versions stored.
          resume: { type: ['object', 'null'], properties: { fileName: str, mimeType: str, size: { type: 'number' }, at: { type: 'number' }, dataUrl: str } },
          coverLetter: { type: ['object', 'null'], properties: { fileName: str, mimeType: str, size: { type: 'number' }, at: { type: 'number' }, dataUrl: str } },
          coverLetterText: str,
        },
      },

      // User-defined Q&A for anything the heuristics don't know about.
      // `question` is a phrase matched case-insensitively against the field's
      // label (or a regex source when isRegex is true).
      customAnswers: {
        type: 'array',
        items: {
          type: 'object',
          required: ['question', 'answer'],
          properties: {
            question: str, answer: str, isRegex: { type: 'boolean' },
            // Learned answers (captured from the user's own edits on applications)
            source: { type: 'string', enum: ['', 'manual', 'ai', 'learned'] },
            key: str,          // normalized question with the employer replaced by {company}
            kind: str,         // 'text' | 'choice'
            learnedFrom: str,  // hostname it was learned on
            updatedAt: { type: 'number' },
            // Job context the answer was given in (variants per context are kept):
            ctx: { type: 'object', properties: { site: str, employer: str, seniority: str, remote: str, country: str } },
            under: { type: 'object', properties: { question: str, answer: str } }, // the question above "If yes, please explain"
          },
        },
      },
    },
  };

  // ---- 2. Default (empty) profile ----------------------------------------
  const DEFAULT_PROFILE = Object.freeze({
    schemaVersion: SCHEMA_VERSION,
    personal: {
      firstName: '', middleName: '', lastName: '', preferredName: '', pronouns: '',
      email: '', phone: '', phoneCountryCode: '',
      address: { line1: '', line2: '', city: '', state: '', postalCode: '', country: '' },
    },
    links: { linkedin: '', github: '', portfolio: '', website: '', twitter: '', other: [] },
    education: [],
    experience: [],
    skills: { technical: [], certifications: [], spokenLanguages: [] },
    workAuthorization: {
      authorizedToWork: null, requiresSponsorship: null,
      visaStatus: '', citizenship: '', countries: [], securityClearance: '',
    },
    preferences: {
      desiredSalary: '', currentSalary: '', salaryCurrency: 'USD', salaryPeriod: '', employmentType: '', noticePeriod: '', earliestStartDate: '',
      willingToRelocate: null, over18: null, howDidYouHear: 'LinkedIn',
    },
    screening: {
      onsite: null, onsiteDays: '', remote: null, travel: null, travelShare: '', weekends: null, nights: null, onCall: null,
      driversLicense: null, ownVehicle: null, contactEmployer: null, backgroundCheck: null, drugTest: null, essentialFunctions: null,
      nonCompete: null, relatives: null, governmentOfficial: null, outsideBusiness: null, convicted: null, dismissed: null, accommodation: null,
    },
    diversity: {
      gender: DECLINE, transgender: DECLINE, sexualOrientation: DECLINE, race: DECLINE, raceDetail: '',
      hispanicOrLatino: DECLINE, veteranStatus: DECLINE, disabilityStatus: DECLINE,
    },
    documents: { resume: null, coverLetter: null, coverLetterText: '' },
    customAnswers: [],
  });

  // ---- 3. Default settings ------------------------------------------------
  const DEFAULT_SETTINGS = Object.freeze({
    autoFillOnKnownATS: true,  // arm the MutationObserver automatically on ATS hosts
    overwriteExisting: false,  // never clobber values the user already typed
    highlightFields: true,     // outline fields Hasanify touched
    showWidget: true,          // floating in-page assistant on application pages
    resumeMode: 'auto',        // 'auto' attach saved | 'ask' choose per application | 'manual' never touch
    coverLetterMode: 'auto',   // 'auto' fill text boxes with saved letter | 'manual' leave to the user
    dailyGoal: 10,             // applications/day target shown in the side panel
    followUpDays: 7,           // tracker: suggest a follow-up this many days after applying
    learningMode: 'ask',       // 'ask' offer to save answers you type | 'auto' save silently | 'off'
    aiAssist: false,           // AI fallback for questions/options the rules can't resolve (needs an API key)
    chatReadsPage: false,      // side panel: the chat may read the words of a job page
    preSubmitCheck: true,      // check required/uncertain fields and wrong company names before you submit
    knownAtsHosts: [
      'greenhouse.io', 'lever.co', 'myworkdayjobs.com', 'myworkdaysite.com', 'workday.com',
      'ashbyhq.com', 'smartrecruiters.com', 'icims.com', 'jobvite.com', 'bamboohr.com',
      'taleo.net', 'successfactors.com', 'workable.com', 'recruitee.com', 'breezy.hr',
      'applytojob.com', 'rippling.com', 'dover.com', 'teamtailor.com', 'personio.de',
    ],
  });

  // ---- 4. Deep merge -------------------------------------------------------
  const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  /**
   * Returns a new object = defaults overlaid with `input`.
   *  • Objects merge recursively (so new schema keys get defaults on migration).
   *  • Arrays and primitives from `input` replace defaults wholesale.
   *  • Keys present in input but unknown to defaults are preserved.
   */
  function mergeWithDefaults(defaults, input) {
    if (!isPlainObject(input)) return structuredClone(defaults);
    const out = structuredClone(defaults);
    for (const [k, v] of Object.entries(input)) {
      out[k] = isPlainObject(v) && isPlainObject(out[k]) ? mergeWithDefaults(out[k], v) : structuredClone(v);
    }
    return out;
  }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isWords = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
  /** Two places change the profile at the same time: what `mine` changed compared with `base`, applied to `now`. */
  function mergeChanges(base, mine, now, path = '') {
    if (same(mine, base)) return now;
    if (same(now, base)) return mine;
    if (path === 'customAnswers') return mergeAnswers(base ?? [], mine ?? [], now ?? []);
    if ([base, mine, now].every(isWords)) return [...mine.filter((x) => now.includes(x) || !base.includes(x)), ...now.filter((x) => !base.includes(x) && !mine.includes(x))];
    if ([base, mine, now].every(Array.isArray)) return mergeEntries(base, mine, now);
    if (!isPlainObject(mine) || !isPlainObject(now)) return mine;
    const out = {};
    for (const key of new Set([...Object.keys(now), ...Object.keys(mine)])) {
      const value = mergeChanges(base?.[key], mine[key], now[key], path ? `${path}.${key}` : key);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }
  /** Jobs, schools and languages have no number. Which one of `before` is each entry now? The same one, or else the one that is most like it. -1: a new one. */
  function whichOf(before, list) {
    const free = new Set(before.keys()), found = list.map((e) => { const k = [...free].find((i) => same(before[i], e)) ?? -1; free.delete(k); return k; });
    const alike = (b, e) => Object.keys(b ?? {}).filter((key) => typeof b[key] === 'string' && b[key] && b[key] === e?.[key]).length;
    list.forEach((e, i) => {
      if (found[i] >= 0) return;
      const [k] = [...free].filter((n) => alike(before[n], e)).sort((a, b) => alike(before[b], e) - alike(before[a], e) || Math.abs(a - i) - Math.abs(b - i));
      if (k !== undefined) { found[i] = k; free.delete(k); }
    });
    return found;
  }
  /** What was written stays, wherever that was; an entry that was removed in one place and not touched in the other is gone. */
  function mergeEntries(base, mine, now) {
    const m = whichOf(base, mine), n = whichOf(base, now);
    const moved = (which) => { const known = which.filter((k) => k >= 0); return known.some((k, i) => i > 0 && k < known[i - 1]); };
    const theirs = moved(n) && !moved(m); // the order comes from where it was changed
    const [list, which, other, others] = theirs ? [now, n, mine, m] : [mine, m, now, n], out = [];
    list.forEach((e, i) => {
      const k = which[i], j = k < 0 ? -1 : others.indexOf(k);
      if (j >= 0) out.push({ e: theirs ? mergeChanges(base[k], other[j], e) : mergeChanges(base[k], e, other[j]), j });
      else if (k < 0 || !same(e, base[k])) out.push({ e });
    });
    other.forEach((e, j) => { // only there: behind the entry it stands behind
      const k = others[j];
      if (k < 0 ? list.some((x, i) => which[i] < 0 && same(x, e)) : which.includes(k) || same(e, base[k])) return;
      const before = out.filter((x) => x.j < j).sort((a, b) => b.j - a.j)[0];
      out.splice(out.indexOf(before) + 1, 0, { e, j });
    });
    return out.map((x) => x.e);
  }
  function mergeAnswers(base, mine, now) {
    const id = JSON.stringify, was = new Set(base.map((c) => id(c))), there = new Set(now.map((c) => id(c)));
    const about = (c) => id([c.question, ...['site', 'employer', 'seniority', 'remote', 'country'].map((k) => c.ctx?.[k] ?? ''), c.under?.question ?? '', c.under?.answer ?? '']);
    const kept = mine.filter((c) => !was.has(id(c)) || there.has(id(c))); // unchanged here and gone there: gone
    const byMe = new Set(mine.filter((c) => !was.has(id(c))).map(about)), have = new Set(kept.map((c) => id(c)));
    return [...kept, ...now.filter((c) => !was.has(id(c)) && !have.has(id(c)) && !byMe.has(about(c)))];
  }

  // ---- 5. Minimal validator -----------------------------------------------
  const typeOf = (v) =>
    v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;

  function validate(schema, value, path, errors) {
    if (schema.type) {
      const allowed = [].concat(schema.type);
      const actual = typeOf(value);
      const ok = allowed.includes(actual) || (actual === 'integer' && allowed.includes('number'));
      if (!ok) {
        errors.push(`${path || '(root)'}: expected ${allowed.join('|')}, got ${actual}`);
        return;
      }
    }
    if ('const' in schema && value !== schema.const) errors.push(`${path}: must equal ${schema.const}`);
    if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: must be one of ${schema.enum.join(', ')}`);
    if (typeof value === 'string') {
      if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: "${value}" does not match ${schema.pattern}`);
    }
    if (isPlainObject(value)) {
      for (const req of schema.required ?? []) {
        if (!(req in value)) errors.push(`${path}.${req}: is required`);
      }
      for (const [k, sub] of Object.entries(schema.properties ?? {})) {
        if (k in value) validate(sub, value[k], path ? `${path}.${k}` : k, errors);
      }
    }
    if (Array.isArray(value) && schema.items) {
      value.forEach((item, i) => validate(schema.items, item, `${path}[${i}]`, errors));
    }
  }

  function validateProfile(profile) {
    const errors = [];
    validate(PROFILE_JSON_SCHEMA, profile, '', errors);
    return { valid: errors.length === 0, errors };
  }

  /** The year somebody means: 21 → 2021, 87 → 1987. null for what can't be the year of a job, a degree or a first day of work. */
  function fullYear(year) {
    const y = year >= 100 ? year : year + (year <= (new Date().getFullYear() % 100) + 10 ? 2000 : 1900);
    return y >= 1940 && y <= 2060 ? y : null;
  }

  /** A job or a school that says which one it is. A card that was added and left empty is none. */
  const isNamed = (e) => [e?.company, e?.title, e?.school, e?.degree].some((v) => typeof v === 'string' && v.trim());

  /** Is there a file? The profile names it, with its size; only backups and older versions have the bytes in it. */
  const hasFile = (doc) => !!(doc?.size || doc?.dataUrl);

  // ---- 6. Completeness (drives the progress ring in popup/dashboard/widget) --
  const COMPLETENESS_CHECKS = [
    ['First name', (p) => p.personal?.firstName],
    ['Last name', (p) => p.personal?.lastName],
    ['Email', (p) => p.personal?.email],
    ['Phone', (p) => p.personal?.phone],
    ['City', (p) => p.personal?.address?.city],
    ['Country', (p) => p.personal?.address?.country],
    ['LinkedIn', (p) => p.links?.linkedin],
    ['Education', (p) => p.education?.some(isNamed)],
    ['Experience', (p) => p.experience?.some(isNamed)],
    ['Skills', (p) => p.skills?.technical?.length],
    ['Work authorization', (p) => p.workAuthorization?.authorizedToWork != null],
    ['Sponsorship', (p) => p.workAuthorization?.requiresSponsorship != null],
    ['Common questions', (p) => Object.values(p.screening ?? {}).some((v) => typeof v === 'boolean')],
    ['Resume', (p) => hasFile(p.documents?.resume)],
  ];

  function computeCompleteness(profile) {
    const missing = COMPLETENESS_CHECKS.filter(([, test]) => !test(profile ?? {})).map(([label]) => label);
    const percent = Math.round(((COMPLETENESS_CHECKS.length - missing.length) / COMPLETENESS_CHECKS.length) * 100);
    return { percent, missing };
  }

  // ---- 7. Days of the tracker (worker, dashboard, side panel) ----------------
  /** The same time of day some days later. Not hours: a day has 23 or 25 of them when the clocks change. */
  function daysLater(at, days) {
    const d = new Date(at);
    d.setDate(d.getDate() + days);
    return d.getTime();
  }
  /** A follow-up is due all day long on its day, in the applicant's own calendar, and until it is done. */
  const followUpDue = (app, now = Date.now()) => app.status === 'applied' && !!app.followUpAt && !app.followedUpAt && app.followUpAt <= new Date(now).setHours(23, 59, 59, 999);

  /**
   * Where something of a client is stored: "profile", "applications", "missed", "file.resume" … Who only applies for
   * themselves is the first client, and has the plain names.
   */
  const keyOf = (what, client = 'first') => `hasanify.${what}${client === 'first' ? '' : `@${client}`}`;

  globalThis.HasanifySchema = Object.freeze({
    SCHEMA_VERSION,
    DECLINE,
    PROFILE_JSON_SCHEMA,
    DEFAULT_PROFILE,
    DEFAULT_SETTINGS,
    mergeWithDefaults,
    mergeChanges,
    daysLater,
    followUpDue,
    validateProfile,
    computeCompleteness,
    hasFile,
    isNamed,
    fullYear,
    keyOf,
  });
})();
