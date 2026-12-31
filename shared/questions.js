/**
 * Hasanify — Questions (shared)
 * ---------------------------------------------------------------------------
 * Reads what a form asks and works out what the applicant would answer.
 *
 *   plan(field, ctx) → { status: 'answer', key, answer, why, review }
 *                    | { status: 'no-value', key }     understood, but the profile is silent
 *                    | { status: 'leave', reason }     must be left to the applicant
 *                    | { status: 'unknown' }           not understood
 *
 * The rules, in order of importance:
 *   1. Never guess. A wrong answer can cost the job, a blank costs seconds.
 *   2. Work from the sentence, not from words in it: "How did you hear about
 *      this position?" is not about a position, and "Why this company?" is not
 *      asking for a company name. Questions are reduced to what they ask for;
 *      loose keyword matching is reserved for short labels.
 *   3. Consents, signatures, essays, legal questions, secrets and follow-up
 *      boxes ("If yes, …") belong to the applicant.
 *
 * Pure functions: no DOM, no extension APIs. Exposes globalThis.HasanifyQuestions.
 */
(() => {
  'use strict';
  const { hasFile, isNamed } = globalThis.HasanifySchema;
  const O = globalThis.HasanifyOptions;
  const Places = globalThis.HasanifyPlaces;
  const { norm, make } = O;

  const words = (t) => (t ? t.split(' ').length : 0);
  const NOT = /\b(not|unable|unwilling|unavailable|ineligible|unauthori[sz]ed|never|no longer|dont|doesnt|didnt|havent|hasnt|arent|isnt|wasnt|werent|wouldnt|cannot|cant|wont|neither|without)\b/;

  // ═════════════════════════════════════════════════════════════════════════
  // 1. Reading: text → what is being asked
  // ═════════════════════════════════════════════════════════════════════════

  const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]/gu;
  const STARTS_SENTENCE = /^\s+["'(]?(?:will|do|does|are|is|have|has|please|if|this|what|which|how|we|you|i|the|note|would|can|could)\b/i;

  /** What form builders add to a label for screen readers: "Single line text.", "Required to answer.", "Limit answer to 50 characters". */
  const FORM_NOISE = /(?:\s*\brequired to answer\b\.?)?(?:\s*\b(?:single|multi|multiple)[ -]?(?:line text|choice)\b\.?)+\s*$|\b(?:please )?(?:limit (?:your )?(?:answer|response) to|maximum(?: of)?|max\.?) \d[\d,]* (?:characters?|chars)\b\.?/gi;

  /** Same words, without decoration: emoji, stars, numbering, dotted abbreviations. */
  const clean = (raw) => String(raw ?? '')
    .replace(EMOJI, ' ').replace(/[\s\u00a0\u200b]+/g, ' ')
    .replace(/[“”„«»]/g, '"').replace(/[‘’`´]/g, "'").replace(/([,.;:])(["'])(?=\s|$)/g, '$2$1')
    .replace(/\s(?:P\.? ?S\.?|N\.? ?B\.?)(?::|\s)\s*(?=[A-Z])/g, '. ')
    .replace(/\b(e\.g|i\.e)\.?,?/gi, (m) => m.replace(/[.,]/g, ''))
    .replace(/(?<![A-Za-z.])(?:[A-Za-z]\.){2,}/g, (m, at, all) => m.replace(/\./g, '') + (STARTS_SENTENCE.test(all.slice(at + m.length)) ? '.' : ''))
    .replace(/\b(etc|vs|approx|inc|ltd|corp|dept|st|dr|mr|mrs|ms|jr|sr)\.(?=[\s,)])/gi, '$1')
    .replace(/[*✱∗]+/g, ' ')
    .replace(/^\s*(?:question\s*)?(?:\(?\d{1,2}[.):]|\(?[a-h][.)])\s+/i, '').replace(/^\s*\d{1,2}[.)](?=\p{Lu})/u, '')
    .replace(/^\s*[[(]?(?:optional|required)[\])]?\s*[:.–—-]?\s+(?=\S)/i, '')
    .replace(FORM_NOISE, ' ').replace(/(?<=[?.:)]\s*)date\.\s*$/i, '').replace(/\s*[.:–—-]\s*(?:required|optional)\.?\s*$/i, '')
    .replace(/\s+/g, ' ').trim();

  const AUX = 'are|is|am|was|were|do|does|did|have|has|had|will|would|can|could|should|may|might';
  const SUBJECT = "you|your|there|this|that|the|any|we|i|someone|anyone|it|a|an";
  const WH = "(?:(?:in|at|on|from|for|to|of|with|by|until|since) )?(?:what|which|who|whom|whose|where|when|how|why)(?:'?s)?";
  /** "This is a hybrid role, are you located in …": where the asking starts inside a longer sentence. */
  const INNER_ASK = new RegExp(`(?:[,;:]["']?|\\s[-–—]|^if\\b.+?(?=\\s(?:please|kindly)\\b))\\s*(?:and |then |so |also,? )?(?=(?:please |kindly )?(?:(?:${AUX}) (?:${SUBJECT})\\b|${WH}\\b|(?:please|kindly) \\w+|tell us|describe|list|share|(?:i|we|you) (?:\\w+ly |(?:want|need|would like|'d like|wish) to )?(?:confirm|acknowledge|certify|agree|understand|consent|authori[sz]e)))`, 'i');
  const STARTS_ASK = new RegExp(`^(?:please |kindly )?(?:(?:${AUX})\\b|${WH}\\b|please\\b|kindly\\b|i\\b|i'|my\\b)`, 'i');

  /** The condition of a follow-up box: it depends on what was answered elsewhere on the page. */
  const FOLLOW_UP = /^(?:if|in case)\s+(?:(?:yes|no|so|not|other|others|none|any|applicable|above|the above|\(?[a-z]\)?|an?) *(?:$|[,:;.]|please|other)|(?:the |your )?(?:answer|response)|yes\b|you(?:'ve| have|)\s*(?:previously )?(?:answered|selected|select|chose|chosen|choose|responded|respond|indicated|checked|picked|said|marked|entered|were referred|are being referred|heard|know someone|do require|require|need|hold|have (?:a|an|any)|currently work|have worked|have previously)|referred|different|you (?:are|were) (?:currently )?(?:an? )?(?:employee|former|referred)|there (?:is|are)|not (?:listed|applicable|currently authori[sz]ed))/i;
  /** "If so", "If you answered “No” to the previous question": what the answer above must be. Not "if not listed", not "… to question 3". */
  const IF_SAID = /^(?:if|in case)\s+(?!.*\bquestions? \W?\d)(?:(?:the |your )?(?:answer|response)(?: \w+){0,6}? (?:is|was)\s+|you(?:'ve| have|)\s*(?:previously )?(?:answered|selected|chose|checked|picked|said|marked|responded|indicated)\s+)?\W*(yes|so|no|not)\b(?=\W*$|\W*[,:;.]|\W+(?:to|on|in|for|above|please)\b)/i;
  const followsUp = (label) => FOLLOW_UP.test(String(label ?? '').trim());
  /** Conditions that change nothing: "if applicable", "if hired", "if this role requires it". */
  const HARMLESS_IF = new RegExp('^(?:if|in case|when|once|assuming|should you be|upon)(?: (?:(?:you|we|i|it|your application|an offer|a candidate) )?(?:are|is|were|was|be|get|been|being|to be))?(?: (?:an?|the|this))? ' +
    '(?:applicable|any|relevant|available|known|possible|needed|required|necessary|selected|hired|offered|chosen|successful|accepted|appointed|employed|extended|made|considered|invited|asked)\\b|^if you have (?:one|any)$|^if (?:you )?(?:would like|d like|youd like|like|wish|want|choose|prefer|desired|comfortable|are comfortable|feel comfortable)\\b|^if youd (?:like|prefer|rather)\\b|^(?:if|when|in case|for) (?:the|this|our|your) (?:role|position|job|opportunity)\\b|^if we (?:decide|offer|extend|hire|move|choose|select)\\b|^if you (?:join|were to (?:join|get|receive|be)|(?:get|receive) (?:an?|the) (?:job|offer|role|position))\\b');
  /** "… if hired", "… if employed by us": hypothetical, whatever the question is about. */
  const IF_HIRED = /[,\s]+(?:if|when|once|should you be|upon being) (?:you (?:are|were|get) )?(?:selected|hired|offered|chosen|successful|accepted|employed|appointed)\b(?: (?:by|at|with|for|to|as|this|the|a|an|us|our|role|position|job|company|[A-Z][\w&.-]*)\b)*/;

  /**
   * One question, taken apart:
   *   all       every word, normalized (notes included)
   *   asks      the sentences that ask for something, each { form, raw, t, cond }
   *   context   sentences that only explain ("This is a hybrid role in Berlin.")
   *   notes     what stood in parentheses
   */
  const readCache = new Map();
  /** "Our working model is hybrid": tells about the job, asks nothing. */
  const TELLS = /^(?:our|we|this|all|most|these) .*\b(?:is|are|requires?|works?|operates?|offers?)\b/i;
  function read(raw) {
    const key = String(raw ?? '');
    const hit = readCache.get(key);
    if (hit) return hit;
    const s = clean(key).replace(/[[(]\s*(?:please )?(?:(?:optional|required)|(?:select|choose|mark|check|tick)\b[^\])]{0,60})\s*[\])]/gi, ' ').replace(/\s+/g, ' ').trim();
    const notes = [];
    const main = s.replace(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)|\[([^\]]*)\]/g, (_, a, b) => { notes.push((a ?? b ?? '').trim()); return ' '; }).replace(/\s+([?.,:;!])/g, '$1').replace(/\s+/g, ' ').trim();
    // "Are you authorized to work in the country where the job is? (Qatar)"
    const placeNote = notes.find((n) => n && words(norm(n)) <= 4 && Places.country(n));
    const parts = main.split(/(?<=[?!])["')\]]*\s*|(?<=\.)["')\]]*\s+(?=["'(]*[\p{Lu}\d])/u).map((x) => x.trim()).filter(Boolean);
    const asks = [], context = [];
    let pending = '';
    for (const part of parts) {
      const a = readSentence(part, parts.length);
      if (a.cond === part && parts.length > 1) { pending = part; continue; } // "If you selected Other. Please list …"
      if (pending) { a.cond ||= pending; pending = ''; }
      if (a.form === 'info') context.push(part); else asks.push(a);
      if (a.before) context.push(a.before);
    }
    // Next to a real question, a plain statement only explains: "We are a distributed company. What are your …?"
    if (asks.some((a) => ['yesno', 'wh', 'request', 'essay'].includes(a.form) || (a.form === 'consent' && EASY.test(a.t)))) {
      for (const a of asks.filter((x) => ['label', 'sentence'].includes(x.form) && (/[.!:]["')]*$|^\W*(?:we|they)'\w+ /i.test(x.raw) || TELLS.test(x.raw)))) { asks.splice(asks.indexOf(a), 1); context.push(a.raw); }
    }
    // "What are your salary expectations? Please tell us."
    for (const a of asks.slice(1).filter((x) => /^(?:please |kindly )?(?:tell us|let us know|share|indicate|specify|answer|list|provide)(?: (?:it|them|this|these))?(?: (?:below|here))?$/.test(x.t))) asks.splice(asks.indexOf(a), 1);
    if (placeNote && asks[0]) { asks[0].raw += ` in ${placeNote}`; asks[0].t += ` in ${norm(placeNote)}`; }
    const q = { raw: s, main, notes, all: norm(s), t: norm(main), asks, context: context.join(' . ') };
    if (readCache.size > 800) readCache.clear();
    readCache.set(key, q);
    return q;
  }

  const FILLER = /^(?:please |kindly |also |and |so |now |to (?:the best of )?your knowledge |as of today |at this time |for this (?:role|position|job) |us candidates only |for us (?:candidates|applicants)(?: only)? )+/;
  const LANGUAGE_NAMES = ('english spanish french german italian portuguese dutch flemish arabic mandarin chinese cantonese japanese korean hindi urdu bengali punjabi gujarati marathi tamil telugu russian polish ukrainian czech slovak ' +
    'hungarian romanian bulgarian croatian serbian slovenian greek turkish hebrew farsi persian swedish norwegian danish finnish icelandic estonian latvian lithuanian catalan vietnamese thai indonesian malay tagalog filipino swahili afrikaans').split(' ');
  /** "Are you comfortable working in English?": about the language, not about agreeing to something. "… with German clients" isn't. */
  const AT_WORK_IN = new RegExp(`\\b(?:comfortable|confident|ok|okay|fine)\\b.{0,50}\\b(?:in|with|using|speaking|of) (?:(?:${LANGUAGE_NAMES.join('|')})(?: (?:and|or) )?)+(?: (?:as|language|every|daily|on|at|environment|only|speaking|fluently|all)\\b|$)`);
  const CONSENT = /^(?:i|we|you)(?: (?:hereby|also|do|fully|have|and|\w+ly)){0,6} (?:understand|agree|acknowledge|certify|consent|authori[sz]e|attest|declare|accept|affirm|grant|give|opt|read|warrant|permit|allow|represent)\b|^by (?:submitting|clicking|checking|ticking|signing|applying|providing|continuing|entering|completing)|\bdo you (?:agree|consent|acknowledge|accept|understand|certify|attest|opt|grant|give|authori[sz]e)\b|^are you (?:aware|ok|okay|comfortable|fine)\b|^acknowledge\b|^consent\b|^(?:please )?(?:allow|permit) (?:us|the|our|[a-z]+ to)\b|\b(?:receive|get|be sent) (?:\w+ ){0,4}(?:updates?|messages?|texts?|alerts?|notifications?)\b|\bmessage and data rates\b|^(?:please )?(?:notify|e ?mail|text|alert|send|remind|inform) me\b|\b(?:privacy (?:policy|notice|statement)|terms (?:and conditions|of (?:use|service))|data (?:protection|processing|privacy)|electronic(?:ally)? sign\w*|e ?signature|signature|text messages?|\bsms\b|newsletter|marketing (?:emails?|communications?)|talent (?:community|pool|network)|job alerts?|stay (?:in the loop|in touch|connected|informed)|keep (?:me|in) (?:posted|updated|informed|touch)|gdpr|opt in|data retention|note ?taker|be recorded|recording (?:of )?(?:the |my |your )?interviews?|ai to take notes)\b|\b(?:contact(?:ed)?|consider(?:ed)?|inform(?:ed)?|keep|email|reach) .{0,40}\b(?:future|other|new) (?:\w+ )?(?:job|role|position|opportunit|opening|career|vacanc)/;
  const CONSENT_ABROAD = /\b(?:datenschutz\w*|einwillig\w*|einverstanden|zustimm\w*|akzeptiere|stimme .{0,60}\bzu|politique de (?:confidentialite|protection)|donnees (?:personnelles|a caractere personnel)|j ?accepte|consentement|politica de (?:privacidad|privacidade|cookies)|proteccion de datos|protecao de dados|(?:acepto|autorizo|aceito|accetto|acconsento) (?:l[aeo]s?|os|as|el|il|que|al|di)|privacybeleid|privacyverklaring|akkoord|toestemming|informativa (?:sulla )?privacy|polityk\w* prywatnosci|wyrazam zgode|samtykke\w*|integritetspolicy|personoppgift\w*|personvern\w*)\b/;
  /** "Is all the information true and complete?", "Can we text you?": a declaration or a permission. */
  const DECLARES = /\bis (?:all )?(?:of )?the (?:above )?information\b.{0,60}\b(?:true|accurate|correct|complete)\b|\bare (?:all )?(?:of )?(?:the|your) (?:\w+ ){0,3}(?:answers?|statements?|responses?)\b.{0,40}\b(?:true|accurate|correct|complete)\b|^(?:can|may) (?:we|i) (?:text|call|e ?mail|sms|whatsapp|message)\b/;
  /** A list of nothing but "I agree / I do not agree", "Opt in / Opt out". */
  const AGREES = /^(?:(?:yes|no) )?(?:(?:i|we) )?(?:(?:hereby|do|dont|not|would like to|choose to|want to|have|cannot) )*(?:agree|disagree|accept|consent|understand|understood|acknowledge|opt(?:ed)? ?(?:in|out))\b/;
  const SIGNATURE = /^signed by$|^e ?sign(?:ed)?$|^(?!.*\bmiddle\b)(?:\w+ ){0,3}initials?(?: here| below)?$|^(?:\w+ ){0,4}signature(?: \w+){0,4}$|\b(?:e ?signature|electronic(?:ally)? sign\w*|(?:type|enter|print) your (?:full |legal )*name (?:\w+ ){0,3}(?:to|as) (?:sign|acknowledge|confirm|a signature|certify)|(?:type|print) your (?:(?:full|legal|first|last|and) )*names? (?:here|below|above))\b/;
  const ESSAY = /^(?:please )?(?:describe|explain|elaborate|outline|summari[sz]e|discuss|walk us|convince|tell (?:us|me)|share (?:with us |an? (?!link|url|copy)|one|your (?:thoughts|experience|rationale|story|motivation|approach|view))|give (?:us )?(?:an?|one|some)|provide (?:an? |some |more |further |additional |any )?(?:summary|example|detail|explanation|description|brief|overview|information|context|link)|why|in your own words|highlight|pick one)\b/;
  const REQUEST = /^(?:please |kindly )?(?:select|choose|pick|provide|enter|input|indicate|state|list|share|specify|identify|give|confirm|add|include|type|write|fill in|insert|submit|paste|let us know|tell us|advise|upload|attach|check|tick)\s+(?:us\s+)?(?:with\s+)?/;
  /** "State you will be working from" is about a state, "State your salary" is an order. */
  const NOUN_STATE = /^state (?!your|the|whether|if|which|what|any|how|why)/;
  const INSTRUCTION = /^(?:please )?(?:note (?:that|this|the following|we|our|if|all|any)|be aware|select (?:all|one|the (?:option|box|answer))|choose (?:all|one)|check (?:all|one)|mark (?:all|one)|tick (?:all|one)|do not|refer to|see|read|if none|answer|use|make sure|ensure|remember|feel free|write (?:yes|no|na))\b/;

  function readSentence(sentence, count) {
    let raw = sentence.replace(/^(?:also|and|additionally|in addition|finally|lastly|next|so|then|similarly|however|furthermore),?\s+/i, ''), cond = '', before = '';
    if (!STARTS_ASK.test(raw)) {
      const m = INNER_ASK.exec(raw);
      const bareIf = /^(?:if|in case) (?:yes|no|so|not|other|applicable|any)\b[,:;]?\s*/i.exec(raw);
      if (m) {
        const head = raw.slice(0, m.index + (/^\^/.test(m[0]) ? 0 : 0)).trim() || raw.slice(0, m.index + m[0].length).replace(/[,;:\s–—-]+$/, '');
        const rest = raw.slice(m.index + m[0].length).trim();
        if (/^(?:if|in case|should you|when|unless|after|assuming)\b/i.test(head)) cond = head;
        else before = head.replace(/[,;:\s–—-]+$/, '');
        raw = rest;
      } else if (bareIf) { cond = bareIf[0].trim(); raw = raw.slice(bareIf[0].length); }
      else if (/^(?:if|in case)\b/i.test(raw)) { cond = raw; }
    }
    const behind = /^(?:are|do|does|will|would|can|could|have|did|what|which|when|how)\b.*?[^,]\s+(if (?:you(?:'re| are| do| have|r)?|not|we|your)\b.+?)[?.!]*$/i.exec(raw);
    if (!cond && behind && !IF_HIRED.test(raw) && !/\b(?:confirm|indicate|let us know|tell us|state|specify|check|know|advise|unsure|see|ask|wonder|mind|appreciate)\s*$/i.test(raw.slice(0, raw.lastIndexOf(behind[1])).trim())) { cond = behind[1]; raw = raw.slice(0, raw.lastIndexOf(behind[1])).trim(); }
    raw = raw.replace(IF_HIRED, '').replace(/[,\s]+if (?:not|so|yes|no|needed)([?.!]*)$/i, '$1');
    if (cond === raw && /,["']? (?:you|we|they|this|that|the|it|there|your|our|an?|please note|no)\b/i.test(raw)) return { form: 'info', raw, t: norm(raw), cond: '', before: '', polite: '' };
    // "…, if applicable" adds nothing; "Legal name, if different" depends on another field.
    const tail = /[,\s]+(if (?!you)(?:applicable|any|relevant|available|known|possible|needed|different.*|not (?:the )?same.*|other than.*))[.?!]*$/i.exec(raw);
    if (tail) { if (!HARMLESS_IF.test(tail[1])) cond ||= tail[1]; raw = raw.slice(0, tail.index); }
    let t = norm(raw).replace(FILLER, '');
    const isQuestion = /\?/.test(raw);
    let form, polite = '';
    // "Could you please share your LinkedIn profile?" asks for the link, not for a yes.
    const asked = /^(?:can|could|would|will) you (?:(?:also|please|kindly|be able to|be so kind as to|like to|mind|tell us and) )*(?:select|choose|pick|share|sharing|provide|providing|include|add|tell us|indicate|give us|give|list|enter|specify|state|send|let us know|attach|describe|explain|elaborate|summari[sz]e|write|link)\b/.exec(t);
    if (asked) polite = t.replace(/^(?:can|could|would|will) you (?:(?:also|please|kindly|be able to|be so kind as to|like to|mind|tell us and) )*/, '').replace(/^sharing/, 'share').replace(/^providing/, 'provide');
    // "Please confirm whether you …", "I confirm that I …", "By selecting Yes, you confirm that you …": a yes/no question in disguise.
    const wrapped = /^(?:(?:i|you|we) )?(?:can you |could you |do you |(?:want|need|would like|wish) to )?(?:confirm|indicate|state|specify|let us know|tell us|advise|acknowledge)(?: (?:to us|below|here))? (?:whether or not|whether|that|if|you(?=\b(?! (?:r|current|legal)))|i(?= ))\s*(.+)$/.exec(t);
    // … but only when it is about the applicant: "acknowledge that this is a hybrid role" is a consent.
    if (wrapped && !NOUN_STATE.test(t) && !(/acknowledge/.test(t.slice(0, 24)) && !/^(?:you|i|that you|that i) (?:currently |presently )?(?:live|reside|am|are) (?:located|based|in|within|near|at)?/.test(wrapped[1])) && !/^(?:this|the) (?:role|position|job|is)\b/.test(wrapped[1])) { t = t.slice(t.length - wrapped[1].length); form = CONSENT.test(t) ? 'consent' : 'yesno'; }
    else if ((CONSENT.test(t) && !AT_WORK_IN.test(t)) || CONSENT_ABROAD.test(t) || DECLARES.test(t)) form = 'consent';
    else if (INSTRUCTION.test(t) && !isQuestion) form = 'info';
    else if (new RegExp(`^(?:${AUX}) `).test(t) && !/^\W*(?:we|you|they)'(?:re|ll|d|ve)\b/i.test(raw)) form = 'yesno';
    else if (ESSAY.test(t)) form = 'essay';
    else if (new RegExp(`^${WH.replace("(?:'?s)?", 's?')}\\b`).test(t)) form = 'wh';
    else if (REQUEST.test(t) && !NOUN_STATE.test(t) && /^\S+(?: \S+)? (?:the|your|which|whether|any|all|an?|one|how|what|who|where|when|below|here|link|url|full|legal|current|at|up|each|country|state|specific)\b/.test(t)) { form = 'request'; t = t.replace(REQUEST, ''); }
    else if (/^(?:i|im|ive|id|my) /.test(t)) form = 'statement';
    else if (count > 1 && words(t) > 7 && !isQuestion && !/^[^:]{3,40}:\s/.test(raw)) form = 'info';
    else form = words(t) <= 9 ? 'label' : 'sentence';
    // "Desired Compensation Range: In line with the EU Pay Transparency Directive …": the label is in front of the colon.
    const titled = ['label', 'sentence'].includes(form) && /^([^:]{3,40}):\s+\S/.exec(raw);
    if (titled && words(t) > 7) { before ||= raw.slice(titled[0].length - 1); raw = titled[1]; t = norm(raw); form = 'label'; }
    return { form, raw, t, cond, before, polite };
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 2. Facts: what the profile says, and what follows from it
  // ═════════════════════════════════════════════════════════════════════════

  const toMonth = (d) => { const m = /^(\d{4})-(\d{2})/.exec(d ?? ''); return m ? +m[1] * 12 + (+m[2] - 1) : null; };

  /** The newest entry first, in whatever order they were typed in: what goes on today, then by end, then by start. Entries without dates stay where the applicant put them; a card that was left empty is none. */
  function newestFirst(entries) {
    const list = (entries ?? []).filter(isNamed), until = (e) => (e.current ? Infinity : toMonth(e.endDate) ?? toMonth(e.startDate));
    const dated = list.filter((e) => until(e) != null).sort((a, b) => (until(b) - until(a) || 0) || (toMonth(b.startDate) ?? 0) - (toMonth(a.startDate) ?? 0));
    return list.map((e) => (until(e) == null ? e : dated.shift()));
  }

  /** Months of work, overlapping jobs counted once; null without dated jobs. An old job without an end date says nothing about its length. */
  function monthsWorked(jobs, now = new Date()) {
    const today = now.getFullYear() * 12 + now.getMonth();
    const last = Math.max(...(jobs ?? []).map((e) => toMonth(e.startDate) ?? 0));
    const end = (e) => (e.current ? today : toMonth(e.endDate) ?? (toMonth(e.startDate) === last ? today : null));
    const spans = (jobs ?? []).map((e) => [toMonth(e.startDate), end(e)]).filter(([a, b]) => a != null && b != null && b >= a).sort((x, y) => x[0] - y[0]);
    if (!spans.length) return null;
    let months = 0, [from, to] = spans[0];
    for (const [a, b] of spans.slice(1)) { if (a <= to) to = Math.max(to, b); else { months += to - from; [from, to] = [a, b]; } }
    return months + to - from;
  }
  /** Whole years of work. */
  function totalYears(jobs, now = new Date()) {
    const months = monthsWorked(jobs, now);
    return months == null ? null : Math.floor(months / 12);
  }

  /** Not true yet, or not any more: "green card pending", "applied for permanent residency", "not a citizen". */
  const NOT_NOW = /\b(?:pending|appl(?:ied|ying|ications?)|waiting|awaiting|in (?:process|progress)|expir\w*|former\w*|previous\w*|filed|expect\w*|no|not|never|none|without|non)\b/;
  const STATUS_KINDS = [
    ['student', /\b(?:opt|cpt|stem)\b|\bf ?1\b|\bstudent/], ['permit', /\bead\b|\bemployment authori|\bwork (?:permit|authori)|\bdependent|\bl ?2\b|\bh ?4\b|\bdaca\b|\btps\b|\bpre settled/],
    ['visa', /\bh ?1 ?b\b|\btn\b|\bo ?1\b|\bl ?1\b|\be ?[23]\b|\bj ?1\b|\bskilled worker|\bblue card|\btier [25]\b/], ['citizen', /\b(?:citizens?|national|naturali[sz]ed|american)\b/],
    ['resident', /\bgreen card|\bpermanent residen|\blpr\b|\bgc\b|\bpr\b|\bindefinite leave|\bilr\b|\bsettled\b/], ['refugee', /\brefugee|\basyl/], ['visa', /\bvisa\b/]];
  const SETTLED = new Set(['citizen', 'resident']);

  /** What a visa status written in the applicant's own words says about the country they live in: "Indian national on H-1B" → visa. null: nothing clear. */
  function visaClass(status, citizenOf, home) {
    const parts = String(status ?? '').split(/[,;()+/]|\s[-–—]\s|(?<![A-Z])\.\s+|\b(?:and|but|with)\b/i).filter((x) => /\w/.test(x) && !NOT_NOW.test(norm(x)));
    const kindOf = (part) => STATUS_KINDS.find(([, rx]) => rx.test(norm(part)))?.[0];
    const kinds = parts.map(kindOf);
    for (const [kind] of STATUS_KINDS) {
      if (!kinds.includes(kind)) continue;
      if (!SETTLED.has(kind)) return kind;
      // "Citizen of India", "permanent resident of Canada": that country only. "US/Canada dual citizen" names one of them in front.
      const lands = parts.flatMap((part, i) => (kinds[i] === kind || !kinds[i] ? countriesIn(part) : []));
      if (!lands.length || !home || lands.includes(home)) return kind;
    }
    return home && citizenOf.includes(home) ? 'citizen' : null;
  }

  const factCache = new WeakMap();
  function factsOf(ctx) {
    const cached = factCache.get(ctx.profile);
    if (cached && cached.day === ctx.now?.toDateString?.()) return cached;
    const p = ctx.profile;
    const now = ctx.now ?? new Date();
    const address = p.personal?.address ?? {};
    const home = Places.resolveAddress(address).iso2;
    const w = p.workAuthorization ?? {};
    const citizenOf = countriesIn(w.citizenship);
    const jobs = newestFirst(p.experience), schools = newestFirst(p.education), months = monthsWorked(jobs, now);
    const finished = (e) => !e.current && (!e.endDate || toMonth(e.endDate) <= now.getFullYear() * 12 + now.getMonth());
    const facts = {
      p, now, day: now.toDateString(), address, home, jobs, schools, citizenOf, free: freeIn(citizenOf),
      authorized: w.authorizedToWork ?? null, sponsorship: w.requiresSponsorship ?? null,
      visa: visaClass(w.visaStatus, citizenOf, home),
      /** Countries the authorization answers of the profile speak for. */
      workCountries: new Set([home, ...(w.countries ?? []).map((c) => Places.country(c)?.iso2)].filter(Boolean)),
      months, years: totalYears(jobs, now), finished,
      level: Math.max(-1, ...schools.filter(finished).map((e) => O.degreeLevel(e.degree) ?? -1)),
      studying: schools.some((e) => e.current || toMonth(e.endDate) > now.getFullYear() * 12 + now.getMonth()),
      languages: new Map((p.skills?.spokenLanguages ?? []).filter((l) => l?.language).map((l) => [norm(l.language), { name: l.language, label: l.proficiency, level: l.proficiency ? O.languageLevel(l.proficiency) : null }])),
      skills: (p.skills?.technical ?? []).map((s) => norm(s)).filter(Boolean),
      relocate: p.preferences?.willingToRelocate ?? null,
      placeName: [address.city, address.state].filter(Boolean).join(', ') || address.country || '',
    };
    factCache.set(p, facts);
    return facts;
  }

  /** ISO codes of every country a text names, by name or nationality ("American", "Dual US/Canada"). */
  function countriesIn(textValue) {
    if (!textValue) return [];
    const named = Places.find(textValue).filter((x) => x.kind === 'country').map((x) => x.country);
    const t = Places.fold(textValue);
    const direct = Places.country(textValue)?.iso2 ?? Places.nationality(textValue)?.iso2;
    return [...new Set([direct, ...named, ...t.split(/\band\b|\s\s+/).map((x) => Places.nationality(x)?.iso2)].filter(Boolean))];
  }
  /** "British passport", "Dutch citizens" → ISO codes. */
  const nationalitiesIn = (t) => t.split(' ').flatMap((w, i, all) => [w, `${w} ${all[i + 1] ?? ''}`]).map((w) => (w.length > 3 ? Places.nationality(w)?.iso2 : null)).filter(Boolean);
  const countryName = (iso2) => Places.byIso(iso2)?.names[0] ?? '';
  /** "Dallas, TX" as an address: { city, state, country }. */
  function placeOf(textValue, home) {
    const named = Places.find(textValue), at = (kind) => named.find((x) => x.kind === kind);
    // A code that is a U.S. state and the applicant's own country, after a town nobody else knows.
    const own = /^([^,]+),\s*([A-Z]{2})\s*$/.exec(String(textValue ?? '').trim());
    if (own && home && own[2] === home && !['US', 'CA'].includes(home) && !at('city')) return { city: own[1].trim(), state: '', country: countryName(home) };
    const iso2 = (at('country') ?? at('city') ?? at('state'))?.country ?? '';
    const code = at('state')?.state ?? at('city')?.state;
    const parts = String(textValue ?? '').split(/[,(]/).map((x) => x.trim()).filter(Boolean);
    const alone = parts.length === 1 && at('city') && (Places.fold(parts[0]) === at('city').key ? parts[0] : at('city').metro);
    const city = alone || (parts.slice(0, -1).find((x) => !Places.country(x) && !/^(?:remote|hybrid)\b/i.test(x)) ?? '');
    return { city, state: (code && Places.state(code, iso2)?.name) || '', country: countryName(iso2) };
  }

  /** Where a citizenship gives the right to work without any permit: the EU/EEA and Switzerland for each other, the UK and Ireland. */
  const EU_EEA = new Set([...Places.find('EU')[0].members, 'IS', 'LI', 'NO', 'CH']);
  const freeIn = (citizenOf) => new Set([...citizenOf, ...(citizenOf.some((c) => EU_EEA.has(c)) ? EU_EEA : []), ...(citizenOf.includes('GB') ? ['IE'] : []), ...(citizenOf.includes('IE') ? ['GB'] : [])]);

  /** The choices of a list "Current / Prior": [1] is set when it is the job of today. */
  const NOW_OR_THEN = /^(?:(current|present)|past|prior|previous|former)(?: (?:job|employer|employment|position|role|employee|company))?$/;
  const COMPANY_NOISE = /\b(?:inc|llc|ltd|limited|gmbh|corp|corporation|company|co|plc|group|holdings|the|ag|sa|bv|pty|pvt|private)\b/g;
  const companyKey = (s) => norm(s).replace(COMPANY_NOISE, ' ').replace(/\s+/g, ' ').trim();
  const sameCompany = (a, b) => { const x = companyKey(a), y = companyKey(b); return !!x && !!y && (x === y || (x.length > 3 && y.startsWith(`${x} `)) || (y.length > 3 && x.startsWith(`${y} `))); };

  // ═════════════════════════════════════════════════════════════════════════
  // 3. Is this statement true of the applicant?
  // ═════════════════════════════════════════════════════════════════════════
  //
  // Works on questions ("Are you based in Berlin?") and on options written as
  // sentences ("I am not willing to relocate"). A verdict is
  //   { v: true|false, key, why, review }  known
  //   { topic }                            understood, only the applicant can say
  //   null                                 not understood

  const yes = (v, key, why = '', review = '') => ({ v, key, why, review });
  const ask = (topic, reason = '') => ({ v: null, topic, reason });

  const SPONSOR = /\bspons?or\w*\b|\b(?:support|assistance|help) (?:\w+ ){0,6}(?:to|in|with|for) (?:\w+ ){0,3}(?:authori[sz]ation|work permit|visa|immigration)\b|immigration (?:related )?(?:support|assistance|case|petition|filing|process)|visa (?:support|transfer|assistance|petition)/;
  const PERMIT = /\b(?:work|working|employment) (?:permit|visa|authori[sz]ation)|\bvisa\b/;
  const NEEDS = /\b(?:require|requires|required|requiring|need|needs|needing|request|necessitate|want|dependent on|commence)\b/;
  const AUTH_WORD = /\b(?:(?:un)?authori[sz]ed|authori[sz]ation|(?:in)?eligible|eligibility|entitled|permitted|legally|lawfully|legal right|rights? to work|work(?:ing)? rights|permission to work|work(?:ing)? permit|unrestricted|unlimited right|present ability to work)\b/;
  const WORK_WORD = /\b(?:work|working|employment|employed|employer|employ)\b/;
  const OTHER_PERMISSION = /\bboard (?:certified|eligible|certification)\b|\blicen[cs]\w*|\bcertif\w*|\bclearance\b|\bbonus\b|\bbenefits?\b|\bdrive\b/;
  const WITHOUT = /\bwithout\b.{0,60}\b(?:spons?or\w*|visa|support|restrictions?|permit|assistance|limitations?|time limits?)\b|\bno (?:\w+ )?(?:restrictions?|limitations?|time limits?)\b|\bnot? (?:\w+ )?(?:require|need)\w*.{0,50}\bspons?or/;
  const ANY_EMPLOYER = /\b(?:any|all) (?:\w+ )?employers?\b/;
  /** A right that has no end: "on an indefinite basis", "the permanent right to work". Not "work permanently on-site". */
  const NO_END = /\bindefinite(?:ly)?\b|\bunrestricted\b|\bunlimited\b|\bpermanent (?:right|basis|work|authori[sz]ation|permission|eligib\w+)\b|\bpermanent$|\bpermanently\b(?! (?:on ?site|in (?:the |our )?office|remote\w*|from home|hybrid|based|located|at our))/;

  /** A right with an end or limits: "temporary", "does it expire?", "restrictions on your right to work". Not "without restrictions", a temporary job, or a job limited to citizens. */
  const JOB_FOR = '(?! to (?:us |american )?(?:citizens?|persons?|nationals?|permanent|candidates?|applicants?|those|individuals?|people)\\b)';
  const LIMITED = new RegExp(`\\b(?:expir\\w*|pending|end date|ends?$|ends? (?:in|on|within|before)|time limit\\w*|limitations?|subject to|(?:restrict(?:ed|ions?)|limited)\\b${JOB_FOR}|(?<!permanent or )temporary\\b(?! (?:or|and|positions?|roles?|jobs?|assignments?|workers?|employe\\w+|contracts?)\\b))`);
  const UNLIMITED = /\b(?:without|no|free (?:of|from)|not subject to) (?:(?:any|an?|other|legal|time|further) )*(?:restrictions?|limitations?|conditions?|limits?|expir\w*(?: date)?|end date)\b(?: (?:or|and|nor) (?:restrictions?|limitations?|conditions?|limits?))?/g;
  /** What once happened to a visa, a permit or a clearance: only the applicant knows. */
  const TAKEN = /\b(?:denied|refused|revoked|rejected|cancell?ed|withdrawn|suspended|deported|overstay\w*)\b/;

  /** Visa types by name, however they are written: "F-1 OPT", "F1 visa (OPT/CPT)", "H1B". */
  const VISAS = [/\bh ?1 ?b\b/, /\bh ?4\b/, /\bl ?1\b/, /\bf ?1\b/, /\bopt\b(?! ?(?:in|out)\b)/, /\bcpt\b/, /\bj ?1\b/, /\bo ?1\b/, /\btn\b/, /\be ?3\b/, /\bead\b|employment authori[sz]ation document/, /\bdaca\b|\bdeferred action\b/, /\btps\b|\btemporary protected\b/, /\bblue card\b/, /\btier [25]\b|skilled worker/];
  const visasIn = (t) => VISAS.flatMap((rx, i) => (rx.test(t) ? [i] : []));
  /** "F-1 visa (OPT/CPT)", "Other work visa" as an option: is that the applicant's status? */
  function visaNamed(t, F) {
    const program = /\b(?:daca|tps|deferred action|temporary protected)\b/.test(t); // a permission of its own, however long the sentence around it
    if ((words(t) > 9 && !program) || /^(?:are|do|does|have|did|will|is|can) you\b/.test(t) || SPONSOR.test(t)) return null;
    const named = visasIn(t), mine = visasIn(norm(F.p.workAuthorization?.visaStatus));
    if (!named.length || !F.visa) return null;
    return yes(SETTLED.has(F.visa) ? false : mine.some((x) => named.includes(x)), 'workAuth.visaStatus');
  }
  /** "Yes, without restriction", "Yes, with a visa": what comes after the yes. */
  function rightsQualifier(t, F) {
    if (/^(?:yes )?(?:without (?:any )?(?:restrictions?|limitations?)|no restrictions?|unrestricted|indefinite\w*|permanent\w*|i am a citizen)\b/.test(t)) return F.visa ? ['citizen', 'resident'].includes(F.visa) : F.authorized && F.sponsorship === false ? true : null;
    if (/^(?:yes )?(?:but |i )?(?:(?:with|on|have) (?:an? )?(?:\w+ )?(?:visa|permit|restrictions?|limitations?)|for a limited|time limited|temporar\w*|limited|with (?:time )?(?:limits?|limitations?))\b/.test(t)) return F.visa ? !['citizen', 'resident'].includes(F.visa) : null;
    return null;
  }

  /**
   * Which country a work-rights question is about, compared with the ones the profile speaks for:
   * ok: the profile has the answer · citizen: free to work there by citizenship · home: where the applicant lives · silent: nothing says which country · unsure: worth a second look
   */
  const LIVES_THERE = /\b(?:country|location|place|state|region)\b(?: (?:that|where|in|with|which|of|the))* (?:you|i) (?:(?:are|am|re) )?(?:currently |presently |now )?(?:live|living|reside|residing|based|located)\b|\b(?:your|my) (?:current|present|home) (?:country|location)\b|\bcountry of (?:your |my )?(?:current |present )?residence\b/;
  function jurisdiction(said, F, env) {
    const placesIn = (text) => Places.find(/puerto/i.test(text) ? text : text.replace(/\bPR\b/g, ' ')).filter((x) => x.kind !== 'region' || x.members); // "PR": permanent resident
    // "No visa requirements", chosen for "… to work in the U.S.?", is said about the U.S.
    const raw = env.asked && !placesIn(said).length && !nationalitiesIn(norm(said)).length ? env.asked : said;
    const named = placesIn(raw);
    const isos = new Set([...named.flatMap((x) => (x.kind === 'region' ? [...x.members] : [x.country])), ...nationalitiesIn(norm(raw))]);
    if (!isos.size) {
      const job = env.jobCountry;
      if (F.home && LIVES_THERE.test(norm(raw))) return { ok: true, home: true };
      if (!job || !F.workCountries.size || F.workCountries.has(job)) return { ok: true, home: job === F.home, silent: !job, unsure: !job && !!F.home && F.home !== 'US' };
      if (F.free.has(job)) return { ok: true, citizen: true };
      return { ok: false, reason: `This job is in ${countryName(job)}; your profile covers ${[...F.workCountries].map(countryName).join(', ')}` };
    }
    if (!F.workCountries.size && !F.citizenOf.length) return { ok: true, unsure: true };
    // "In the EU" means in all of it; "in the U.S. or Canada" means in one of them.
    const places = [...named.map((x) => (x.kind === 'region' ? [...x.members] : [x.country])), ...nationalitiesIn(norm(raw)).map((c) => [c])];
    if (places.some((members) => members.filter((c) => F.free.has(c)).length > members.length / 2)) return { ok: true, citizen: true };
    const covered = places.filter((members) => members.length === 1 && F.workCountries.has(members[0]));
    if (covered.length) return { ok: true, home: covered.some(([c]) => c === F.home) };
    if (places.some((members) => members.some((c) => F.workCountries.has(c)))) return { ok: true, unsure: true }; // a permit for one country isn't one for the whole region
    return { ok: false, reason: `Your profile covers ${[...F.workCountries].map(countryName).join(', ') || 'another country'}, not ${countryName([...isos][0]) || 'this one'}` };
  }

  /** Settled at home and still in need of a sponsor: the jobs they look for are abroad. */
  const looksAbroad = (F) => SETTLED.has(F.visa) && F.sponsorship === true;
  /**
   * What the applicant may do where the job is. At home a citizen or permanent
   * resident may work and needs no sponsor, whatever they answered with another
   * country in mind. Where nothing says which country it is, their answers count.
   */
  function standing(where, F) {
    const settled = !!where.citizen || (SETTLED.has(F.visa) && (!!where.home || (!!where.silent && F.sponsorship !== true && F.authorized !== false)));
    return settled ? { settled, authorized: true, sponsorship: false } : { settled, authorized: F.authorized, sponsorship: F.sponsorship };
  }

  /** "No visa requirements", "No sponsorship needed" */
  const NO_NEED = /^(?:no|none|without) (?:(?:visa|work|permit|sponsorship|immigration|employer|additional|further|authori[sz]ation|support|or|and) ?)+(?:requirements?|requests?|needs?|needed|required|necessary)?$/;
  function workRights(raw, t, F, env) {
    if (NO_NEED.test(t)) t = 'i do not require visa sponsorship';
    const byName = visaNamed(t, F);
    if (byName) return byName;
    const sponsor = SPONSOR.test(t), auth = AUTH_WORD.test(t) && WORK_WORD.test(t) && !(OTHER_PERMISSION.test(t) && !/authori[sz]ed to work|right to work|work authori/.test(t));
    const needsPermit = NEEDS.test(t) && PERMIT.test(t), lasting = NO_END.test(t) || ANY_EMPLOYER.test(t);
    // "Are you on OPT?", "Have you held an H-1B?": a citizen or permanent resident isn't, a visa holder must say.
    if (/\b(?:OPT|CPT|H-?1B|F-?1|J-?1|EAD|STEM extension)\b/.test(raw) && /^(?:are|do|have|did|will|is|after|currently)\b/.test(t) && !sponsor && !auth) {
      return SETTLED.has(F.visa) && F.home === 'US' ? yes(false, 'workAuth.visaStatus', 'From your visa status') : ask('workAuth.visaStatus');
    }
    const barred = /\blegal (?:restrictions?|limitations?|barriers?|impediments?)\b.{0,40}\b(?:work\w*|employ\w*) in\b/.test(t);
    if (!sponsor && !auth && !needsPermit && !barred && !(lasting && /\b(?:can|able|may|ability to|allowed to) work\b/.test(t))) return null;
    if (TAKEN.test(t) || (sponsor && /\byour (?:school|university|institution|college)\b/.test(t))) return ask('workAuth.visaStatus'); // whether they would sponsor it, only the applicant can find out
    const where = jurisdiction(raw, F, env);
    if (!where.ok) return ask('work.elsewhere', where.reason);
    const { settled, authorized, sponsorship } = standing(where, F), onVisa = !settled && ['visa', 'student'].includes(F.visa);
    const review = where.unsure ? 'Check the country this question is about' : '';
    if (F.visa === 'citizen' && /\b(?:aliens?|foreign (?:citizens?|nationals?)|non ?(?:us )?citizens?)\b/.test(t) && !/ or /.test(t)) return yes(NOT.test(t), 'workAuth.citizenship', 'From your citizenship and visa status'); // "an alien authorized to work"
    // "Is your right to work temporary?", "Are there restrictions on it?": not for a citizen or permanent resident. A visa ends some day; what else it allows, only its holder knows.
    const bounds = t.replace(UNLIMITED, ' ');
    if (/\bpermanent or temporary\b|\btemporary or permanent\b/.test(t)) return ask('workAuth.visaStatus');
    if (!sponsor && !needsPermit && LIMITED.test(bounds) && !/^(?:are you|i am|am i|im) (?:\w+ ){0,3}(?:authori[sz]ed|eligible|entitled|permitted|allowed|able)\b/.test(t)) {
      const ends = /\b(?:expires?|expiration|expiry|end|ends|time limit\w*|temporary)\b/.test(bounds) && !/\b(?:within|next|before|during|prior|than|least|until|through)\b/.test(bounds);
      return settled || (ends && (onVisa || F.visa === 'permit')) ? yes(settled === NOT.test(bounds), 'workAuth.visaStatus', 'From your visa status', review) : ask('workAuth.visaStatus');
    }
    // On which basis: "… due to my citizenship", "I have a visa which gives me …"
    const basis = /\b(?:due to|because of|based on|through|with an?|on an?|have an?|hold an?|valid|temporary)\b/.test(t) || /^(?:\w+ )?visa\b(?! spons)/.test(t);
    // "I am authorized to work based on a valid work permit, which …": somebody looking for work abroad says so themselves.
    if (where.silent && looksAbroad(F) && /^(?:yes )?i (?:am|have) .{0,60}\b(?:visa|permit|nationality|citizen\w*|residen\w*)\b/.test(t) && !NOT.test(t.slice(0, 24))) return ask('workAuth.visaStatus');
    if (basis && !needsPermit && !NOT.test(t.replace(/\bwithout\b/g, ' '))) {
      if (where.silent && looksAbroad(F)) return ask('workAuth.visaStatus');
      if (/\b(?:citizen\w*|nationality|national|passport|birth)\b/.test(t)) return F.visa ? yes(!!where.citizen || F.visa === 'citizen' || (F.visa === 'resident' && /permanent residen/.test(t)), 'workAuth.visaStatus', '', review) : ask('workAuth.visaStatus');
      if (/permanent residen|green card/.test(t)) return F.visa ? yes(F.visa === 'resident', 'workAuth.visaStatus', '', review) : ask('workAuth.visaStatus');
      if (/\b(?:visa|permit|ead|opt(?! ?(?:in|out)\b)|cpt)\b/.test(t)) {
        if (/\b(?:do|have|are) you\b/.test(t) || !F.visa || (lasting && F.visa === 'permit')) return ask('workAuth.visaStatus');
        return yes(!settled && !lasting && ['visa', 'permit', 'student'].includes(F.visa), 'workAuth.visaStatus', '', review);
      }
    }
    if (/\bcurrent employer\b/.test(t) && !/\bany\b/.test(t)) return authorized == null || sponsorship == null ? ask('workAuth.authorized') : yes(authorized && sponsorship, 'workAuth.authorized');
    // "I am authorised to work here (citizen, permanent resident etc)": the brackets say what is meant.
    const meant = /\(([^)]*\b(?:citizens?|permanent residents?)\b[^)]*)\)/i.exec(raw)?.[1];
    if (meant && where.silent && looksAbroad(F)) return ask('workAuth.visaStatus');
    if (meant && auth && !sponsor && !/\b(?:visa|permit|authori[sz]\w*|ead|refugee|asylee)\b/i.test(meant) && !settled) return F.visa ? yes(NOT.test(t), 'workAuth.visaStatus', '', review) : ask('workAuth.visaStatus');
    if ((WITHOUT.test(t) && (auth || /\b(?:able|can|could)\b/.test(t))) || (lasting && !sponsor && !needsPermit)) {
      const denied = /\b(?:not|dont|cannot|no)\b(?: \w+){0,3} (?:unrestricted|unlimited|permanent|indefinite|right)\b/.test(bounds);
      if (authorized === false || sponsorship === true || (lasting && onVisa)) return yes(denied, 'workAuth.authorized', '', review);
      return authorized && sponsorship === false && !(lasting && !settled && F.visa === 'permit') ? yes(!denied, 'workAuth.authorized', 'Authorized to work, no sponsorship needed', review) : ask('workAuth.authorized');
    }
    if (sponsor || needsPermit) {
      if (!NEEDS.test(t) && !/\bspons?or\w* (?:me|you|your|my)\b|will you .*spons?or|^(?:visa |work |immigration )?spons?orship(?: \w+)?$|would you .*support/.test(t)) return ask('workAuth.sponsorship');
      if (sponsorship == null) return ask('workAuth.sponsorship');
      const negated = /\b(?:not|dont|wont|never|without)\b(?: \w+){0,4} (?:require|need|spons?or)/.test(t);
      return yes(sponsorship !== negated, 'workAuth.sponsorship', '', review);
    }
    if (authorized == null) return ask('workAuth.authorized');
    return yes(authorized !== NOT.test(t), 'workAuth.authorized', '', review);
  }

  function citizenship(raw, t, F, env) {
    // "I am a citizen of Cuba … AND I am NOT a U.S. person": true only when both halves are.
    const halves = raw.split(/\s+and\s+(?=(?:i\s+)?(?:am|['’]m)\b)/i).map((half) => (half === raw ? null : citizenship(half, norm(half), F, env)));
    if (halves.length > 1 && halves.every(Boolean)) {
      const v = halves.some((h) => h.v === false) ? false : halves.every((h) => h.v) || null;
      return v == null ? ask('workAuth.citizenship') : yes(v, 'workAuth.citizenship', 'From your citizenship and visa status');
    }
    if (/\bnon ?citizen nationals?\b/.test(t)) return F.visa ? yes(NOT.test(t), 'workAuth.citizenship', 'From your citizenship and visa status') : ask('workAuth.citizenship'); // born in American Samoa
    // "A foreign national", "a non-U.S. citizen", "a foreign person": the other way round.
    const alien = /\b(?:foreign|alien|non(?: (?:us|united states|american))?) ?(citizen|national|person)s?\b(?! national)/.exec(t)?.[1];
    if (alien) {
      const own = clean(raw).replace(/\b(?:foreign|alien|non[- ]?(?:US|United States|American)?)[- ]?(?=(?:citizen|national|person)s?\b)/i, alien === 'person' ? 'US ' : /\bnon[- ]?(?:US|United States|American)\b/i.test(clean(raw)) ? 'US ' : '').replace(/\bnational(?=s?\b)/i, 'citizen');
      const v = citizenship(own, norm(own), F, env)?.v;
      return v == null || (alien === 'national' && F.visa === 'resident') ? ask('workAuth.citizenship') : yes(!v, 'workAuth.citizenship', 'From your citizenship and visa status');
    }
    const usPerson = /\bus persons?\b/.test(t);
    const citizen = /\b(?:citizens?|citizenship|nationality|passport)\b|\bnationals?(?= of\b| or\b|$)/.test(t);
    const resident = /\b(?:permanent residents?|permanent residency|permanent resident status|green card|lawfully admitted)\b/.test(t);
    const refugee = /\b(?:refugee|asylee|asylum|admitted into the)\b/.test(t);
    const livesIn = /\b(?:residents?|residing|ordinarily resident|reside) (?:of|in)\b/.test(t.replace(/permanent residents? (?:of|in)/g, ''));
    if (!usPerson && !citizen && !resident && !refugee) return null;
    if (/\b(?:other than|another|second|dual|additional|foreign)\b/.test(t)) return ask('workAuth.citizenship');
    if (usPerson) {
      const us = F.citizenOf.includes('US') || (F.home === 'US' && ['citizen', 'resident', 'refugee'].includes(F.visa));
      // Living in the U.S. without a clear status: a green card may be the thing they left out.
      return us || F.visa || (F.citizenOf.length && F.home !== 'US') ? yes(us !== NOT.test(t), 'workAuth.citizenship', 'From your citizenship and visa status') : ask('workAuth.citizenship');
    }
    const landsIn = (text) => [...Places.find(text).filter((x) => x.kind === 'country' || x.kind === 'region').flatMap((x) => (x.kind === 'region' ? [...x.members] : [x.country])), ...nationalitiesIn(norm(text)), ...(/\bgreen card\b|\blpr\b/.test(norm(text)) ? ['US'] : [])];
    const own = landsIn(raw), named = new Set(own.length || !env.asked ? own : landsIn(env.asked)); // "I am a citizen", chosen for "… status in the U.S.?"
    // "Permanent residency in Seattle or Texas" is about living there, not about immigration.
    if (!named.size && resident && !citizen && Places.isWithin(F.address, raw) != null) return null;
    if (!named.size && !env.jobCountry && looksAbroad(F)) return ask('workAuth.citizenship');
    // Without a country it is the one the job is in.
    const lands = named.size ? named : new Set([env.jobCountry || F.home].filter(Boolean)), atHome = !lands.size || lands.has(F.home), isCitizen = F.citizenOf.some((c) => lands.has(c)) || (atHome && F.visa === 'citizen');
    const review = !named.size && !env.jobCountry && F.home && F.home !== 'US' ? 'Check the country this question is about' : '';
    const verdicts = [];
    // "Do you hold a valid passport?": citizens may not have one. As a choice, "British passport holder" is a kind of right.
    const passport = /\bpassports?\b/.test(t) && !/\b(?:citizen\w*|nationals?|nationality)\b/.test(t) && !PERMIT.test(t) && /^(?:do|have|is|are) (?:you|your)\b/.test(t);
    const booklet = passport && (!named.size || /\b(?:valid|current|unexpired|travel\w*)\b/.test(t));
    if (citizen) verdicts.push(booklet && (isCitizen || !named.size) ? null : isCitizen || (F.citizenOf.length || F.visa ? false : null));
    if (resident) verdicts.push(!atHome ? (named.size ? false : null) : F.visa ? F.visa === 'resident' : null);
    if (refugee) verdicts.push(F.visa ? F.visa === 'refugee' : null);
    if (livesIn && named.size) verdicts.push(F.home ? named.has(F.home) : null);
    if (PERMIT.test(t)) verdicts.push(null); // "an EU passport or a German work visa": only half of it is known
    const v = verdicts.includes(true) ? true : verdicts.includes(null) ? null : false;
    return v == null ? ask('workAuth.citizenship') : yes(v !== NOT.test(t), 'workAuth.citizenship', 'From your citizenship and visa status', passport && isCitizen ? 'Check that you have the passport itself' : review);
  }

  const LOCATE = /(?<!permanent )\bresidents? (?:of|in)\b|\bbased(?! (?:up)?on\b(?! the (?:east|west)))|\b(?:located|living|live|lives|reside|resides|residing|residency|residence|situated|local to|within (?:\w+ ){0,5}?(?:miles?|kms?|kilomet\w*|minutes?|hours?|commut\w*)|commut\w+ (?:distance|proximity)|proximity|home address)\b/;
  const RELOCATE = /\brelocat\w*|\bmove to\b|\bmoving to\b|\bmove for (?:this|the|a|our|your|work)\b/;
  /** "I want to stay in my current location" */
  const STAYS = /\b(?:stay|staying|remain|remaining)\b.{0,12}\b(?:my (?:current|present) (?:location|city|area|place|home|state|country|address)|where i (?:currently )?(?:am|live))\b/;
  /** "I'm not currently in the Bay Area": being in a known place, without a word like "located". */
  const inPlace = (t, places) => places.some((p) => new RegExp(`\\b(?:am|im|are you|is|not|currently|presently|already|now|physically|here) in (?:the )?(?:greater )?${O.escapeRx(p.key.replace(/^the /, ''))}\\b`).test(t));
  /** "Yes, I can make the commute", as a choice: true for somebody who lives there. */
  const CAN_COMMUTE = /^(?:yes )?(?:i )?(?:can|am able to|will be able to|would be able to) (?:reliably |easily |comfortably )?(?:make the (?:daily )?commute|commute)\b(?: daily| reliably| easily)?$/;
  const WILL_BE = /\b(?:(?:will|would|can|could) (?:you|i)|i (?:will|would|can|could)|ill|id) be\b/;
  const ON_SITE = /\b(?:on ?site|offices?|in ?office|hq|headquarters|in person|hybrid|commut\w+)\b/;
  /** "Do you meet these requirements?": the question is in the sentence before. */
  const POINTS_BACK = /^(?:do|does|can|will|is|are) (?:you|this|that)\b.{0,16}\b(?:meet|fulfill?|satisfy|apply to you|work for you)\b/;
  /** "Can you do that?", "Is this something you are comfortable with?": the same, when that sentence is about a place of work. */
  const AGREES_TO_IT = new RegExp(`^(?:can|could|will|would|are|do)(?: you)?\\b.{0,24}\\b(?:do|accommodate|commit to|comply with|agree to|open to|(?:comfortable|happy|okay|ok|fine) with) (?:this|that|these)(?: \\w+){0,3}$`
    + `|^(?:is|would) (?:this|that|it)\\b.{0,20}\\bsomething you\\b.{0,16}\\b(?:comfortable|happy|okay|ok|fine|open|commit|do|accommodate)\\b`);
  const DEMANDS = /\btravel\w*\b|\bremote(?:ly)?\b|\bfrom home\b|\b(?:shifts?|weekends?|evenings?|nights?|overnight|holidays?|overtime|on ?call)\b/;
  /** Does the applicant fit, or would they do it? "Do you meet this?" · "Are you comfortable with this?" */
  const nods = (t) => (POINTS_BACK.test(t) ? 'does' : 'would');
  const pointsBack = (t, context) => !!context && (POINTS_BACK.test(t) || (AGREES_TO_IT.test(t) && [ON_SITE, DEMANDS, RELOCATE].some((rx) => rx.test(norm(context)))));

  /** "Do you live in X", "would you move to X", and every combination of the two. */
  function whereabouts(raw, t, F, env) {
    if (STAYS.test(t)) return F.relocate == null ? ask('prefs.relocate') : yes(F.relocate === NOT.test(t), 'prefs.relocate', `You said you ${F.relocate ? 'would' : 'would not'} relocate`);
    const spots = Places.find(raw), placed = (part) => LOCATE.test(part) || inPlace(part, spots);
    t = t.replace(/\bwhere i (?:(?:currently|presently|now) )?(?:live|reside|am (?:based|located))\b.*$/, ' ').replace(/\bwithout (?:the |any )?(?:need|having|requirement)?(?: (?:for|to|of))? ?relocat\w*(?: during this period)?/g, ' ').replace(/\s+/g, ' ').trim();
    const locates = placed(t);
    let moves = RELOCATE.test(t) || /^willing to relocate/.test(t);
    if (!locates && !moves) return CAN_COMMUTE.test(t) && Places.isWithin(F.address, env.place || raw) ? yes(true, 'personal.location', `You live in ${F.placeName}`) : null;
    if (/\b(?:move|moving|relocat\w*) (?:out|away|from)\b/.test(t)) return ask('prefs.relocate', 'Only you know your plans');
    if (/relocation (?:assistance|support|package|expenses|cost)|assistance with relocat|different (?:country|location)|than your current/.test(t) && !/confirm|currently reside|currently live/.test(t)) return ask('screen.relocationHelp');
    const near = /\b(?:hubs?|offices?|locations|sites?|headquarters|hq|miles?|kms?|kilomet\w*|minutes?|hours?|commut\w*|distance|proximity)\b/.test(t);
    const within = (x) => { const v = x ? Places.isWithin(F.address, x) : null; return v && near && Places.find(x).every((p) => p.kind === 'country' || p.kind === 'region') ? null : v; };
    const named = within(raw), there = named ?? within(env.place), inside = there === false && tooWide(t, F, named == null ? env.place : raw) ? null : there;
    const elsewhere = inside === false && F.relocate === false, settled = /\bwithout (?:the |any )?(?:need|having|requirement)?(?: (?:for|to|of))? ?relocat/.test(norm(raw));
    const apart = FAR.test(t), outside = !apart && /\boutside\b|(?<!\b(?:based|working|work|live|living|operating) )\bout of\b/.test(t);
    if (ONLY_REMOTE.test(t)) { // "… only, or I am not willing to relocate": either will do, but who lives there needs no relocation
      const v = onlyRemote(F, inside);
      if (elsewhere && (v || (moves && / or /.test(t)))) return yes(true, 'personal.location', `You live in ${F.placeName} and said you would not relocate`);
      if (v) return yes(true, 'screening.remote', FROM_CARD);
      if (v === false || !moves || / or /.test(t)) return v == null ? ask('screening.remote') : yes(false, 'screening.remote', FROM_CARD);
    }
    if (locates && /\b(?:would|will|do) you (?:require|need) (?:a )?relocat/.test(t)) return ask('prefs.relocate', 'Either answer could mean yes'); // "based in NYC, or would you require relocation?"
    const parts = t.split(/ (?:but|however|although|though) | and (?=i |am |im |not |willing|open|able|would|will|do |dont|cannot|can |that you|you |are you|prepared)| (?=(?:i am|im) (?:open|willing|prepared|happy) to\b)/);
    let later = false;
    const verdicts = parts.filter((part) => env.near || !/^(?:yes|no)$/.test(part)).map((part) => {
      const loc = placed(part), mov = RELOCATE.test(part), neg = NOT.test(part);
      const here = inside == null || (apart && !inside) ? null : inside !== (outside || apart);
      if (/^(?:yes|no)$/.test(part)) return here == null ? null : here === (part === 'yes');
      if (/\b(?:need|have|has|require\w*) to (?:relocate|move)|require relocation/.test(part)) return inside == null ? null : !inside;
      if (loc && mov) {
        if (here === true || F.relocate === true) return !neg;
        return here === false && F.relocate === false ? neg : null;
      }
      if (loc && here === false && (WILL_BE.test(part) || env.agrees === 'would') && !settled && F.relocate !== false) { later = true; return F.relocate ? !neg : null; } // "Will you be based in New York by then?"
      if (loc) return here == null ? null : here !== neg;
      if (mov && here === true && !neg && (named != null || F.relocate == null)) return true; // "to Austin": they live there. "For this position": what they said about moving
      if (mov) return F.relocate == null ? null : F.relocate !== neg;
      return card(part, part, F, env)?.v ?? null; // "… and willing to go into our office"
    });
    const v = verdicts.includes(false) ? false : verdicts.includes(null) ? null : true;
    moves ||= later;
    if (v == null) return ask(moves && !locates ? 'prefs.relocate' : 'personal.location', inside == null ? 'The question doesn’t say which place' : '');
    const lives = F.placeName ? `You live in ${F.placeName}` : 'From your address';
    return yes(v, moves ? 'prefs.relocate' : 'personal.location', moves ? `${lives}${F.relocate == null ? '' : `; you said ${F.relocate ? 'you would' : 'you would not'} relocate`}` : lives,
      moves && (!v || later) ? 'Based on your relocation preference' : '');
  }

  /** "more than 50 miles from", "over an hour away": far from there. How far another town is, nobody here knows. */
  /** "Within 120 miles of Dallas" may well be true in Austin: only another time zone or country is surely farther than that. */
  function tooWide(t, F, text) {
    const reach = Math.max(0, ...[...t.matchAll(/\b(\d{1,4}) (miles?|kms?|kilomet|minutes?|hours?)/g)].map(([, n, unit]) => n * ({ k: 0.6, h: 60 }[unit[0]] ?? 1)));
    const zone = (state, country) => Places.timeZone({ state, country })?.[0];
    return reach > 60 && Places.find(text).some((p) => p.country === F.home && zone(p.state, p.country) === zone(F.address.state, F.address.country));
  }
  const FAR = /(?<!\b(?:no|not) )\b(?:(?:more|farther|further|greater|longer) than|over|beyond|outside(?: of)?)(?: an?| the| your)? (?:(?:\d+|\w+) )?(?:miles?|kms?|kilomet\w*|minutes?|hours?)\b|(?<!\b(?:within|than|under|to|most|maximum|of|an?|the) )\b\d+ (?:or more |plus )?(?:miles?|kms?|kilomet\w*|minutes?|hours?) (?:or more )?(?:away )?from\b/;

  /** The employer a sentence asks about: the page's own company, "us", or a name written with a capital. */
  function employerIn(raw, env) {
    const s = clean(raw);
    const all = norm(s);
    const own = norm(env.company);
    // "Are you a current sweetgreen employee?", "Have you ever provided services to Acme or its affiliates?"
    if (own && ` ${all} `.includes(` ${own} `) && /\b(?:current|currently|former|formerly|past|previous|previously|existing|ever|present|presently|before)\b/.test(all)
      && /\b(?:employees?|contractors?|associates?|team members?|staff|interns?|interned|workers?|employed|engaged|worked|working|services)\b/.test(all)
      && !/\b(?:able|willing|available|comfortable|why|interested|excited|refer\w*|relat\w*|interview\w*|appl(?:y|ied)|familiar|experience|product|customer)\b/.test(all)) return env.company;
    const current = /\b(?:current(?:ly)?|existing)\s+(?:an?\s+)?((?:[A-Z][\w.&'-]*\s*){1,4}?)\s+(?:employee|contractor|associate|team member|staff|intern)\b/.exec(s);
    if (current) return current[1].trim();
    if (!/\b(?:work(?:ed|ing)?|employ\w*|consult\w*|contract(?:ed|or)|intern(?:ed)?|engaged|hired)\b/i.test(s)) return null;
    for (const m of s.matchAll(/\b(for|at|by|with|of)\s+(?=(\S.*))/g)) {
      if (m[1] === 'with' && !/\b(?:employed|consulted|engaged|interned|contracted|or for)\s*$/i.test(s.slice(0, m.index))) continue;
      const rest = m[2].replace(/^(?:any|an?|the|one|another) (?:\w+ )?(?:company|entity|affiliate|subsidiary|member|brand|division|part)s? (?:within|of|in|under|owned by) (?:the )?/i, '').split(/[?,.;(]|\s(?:before|in the past|previously|as|in any|or (?:any|one|an?|its|our)|within|during|prior|and|including|currently|or its)\b/i)[0].trim();
      if (/^(?:us|here|our (?:company|organi[sz]ation|firm|team)|(?:this|the) (?:company|organi[sz]ation|firm|employer))$/i.test(rest)) return env.company || 'this company';
      if (/^\S+(?: \S+){0,3}?(?:'s|s') [a-z]/.test(rest)) continue; // "Acme's external auditors" are somebody else
      if (env.company && `${norm(rest)} `.startsWith(`${norm(env.company)} `)) return env.company;
      if (/^[A-Z]/.test(rest) && words(rest) <= 5 && !/^(?:US|USA|UK|EU|American?|Federal|Government|State|B2B|SaaS)\b/.test(rest)) return rest;
    }
    return null;
  }

  function workHistory(raw, t, F, env) {
    if (/^(?:are you )?(?:currently|presently) (?:employed|working)$|^(?:do you have a job|are you employed)$|^current(?:ly)? (?:employed|working)\b(?! (?:for|at|by|in|with|on))/.test(t)) return F.jobs.length ? yes(F.jobs.some((j) => j.current), 'experience.employed') : ask('experience.employed');
    if (/\b(?:members?|relatives?|anyone|spouse|partner)\b.{0,30}\b(?:family|household|yours?|relat\w+)\b|\b(?:family|household) members?\b|\brelatives?\b/.test(t)) return null; // about somebody else
    const employer = employerIn(raw, env);
    if (!employer || !F.jobs.length) return null;
    if (/\bstill\b/.test(t)) return ask('experience.employed'); // about an employer named in another field
    if (/\b(?:interview|appl(?:y|ied|ication)|refer)/.test(t)) return ask('screen.appliedBefore');
    if (/\b(?:able|willing|open|eligible|like|want|wish) to (?:\w+ )?(?:work|be employed)/.test(t)) return null; // "Are you able to work for us?"
    const mine = F.jobs.filter((j) => sameCompany(j.company, employer));
    const past = /\b(?:ever|previously|before|past|former|formerly|prior|worked|have you|did you|were you|been)\b/.test(t);
    const v = past ? mine.length > 0 : mine.some((j) => j.current);
    return yes(v !== /\b(?:not|never)\b/.test(t), 'experience.workedHere', v ? `${employer} is in your work history` : `${employer} is not in your work history`, past ? 'Based on your work history' : '');
  }

  /** "Can you work from our New York office three days a week?": not from another city, for someone who won't move. */
  function tooFar(raw, t, F, env = {}) {
    if (!(ON_SITE.test(t) || COMMUTES.test(t)) || NOT.test(t) || F.relocate !== false || /\btravel\w*(?!.*\bdays? (?:a|per|each|every) week\b)|\bvisit\w*|\boccasional\w*|\bquarter\w*|\ba (?:month|year)\b|\binterviews?\b|\bevents?\b|\battend(?:ing)?\b.{0,60}\b(?:chat|session|meeting|fair|conference|workshop|assessment|training|orientation|open house)s?\b/.test(t)) return null; // one day there is no move
    const office = Places.find(raw).length ? raw : env.told && Places.isWithin(F.address, env.jobPlace || '') !== true ? env.told : '';
    return office && Places.isWithin(F.address, office) === false ? yes(false, 'personal.location', `You live in ${F.placeName} and said you would not relocate`, 'Based on your address and relocation preference') : null;
  }

  /** "Are you looking for a full-time position?" */
  function wantsType(t, F) {
    const own = norm(F.p.preferences?.employmentType), m = /\b(?:looking for|seeking|interested in|open to|available for|able to work|want)\b.{0,12}\b(full ?time|part ?time|temporary|contract|permanent)(?: (?:positions?|roles?|jobs?|work|employment|opportunit\w*|basis|hours))?$/.exec(t);
    return !m || !own ? null : own.replace(' ', '') === m[1].replace(' ', '') ? yes(!NOT.test(t), 'prefs.employmentType', 'From your preferences') : ask('prefs.employmentType');
  }

  /** "Were you referred by an employee?" follows from how the applicant hears about jobs. */
  function referred(t, F) {
    if (!/\b(?:were|are|was|have) you\b.{0,12}\breferred\b/.test(t)) return null;
    if (/\b(?:clients?|customers?|vendors?|suppliers?|business partners?|officials?|politic\w*|senior|executives?|director)\b/.test(t)) return ask('screening.referred');
    const how = F.p.preferences?.howDidYouHear;
    if (/\b(?:friend|family|relative|word of mouth)\b/.test(norm(how)) && /\b(?:employees?|staff|team members?|colleagues?|works?|working)\b(?! for you)/.test(t)) return ask('screening.referred', 'Whether your friend works there, only you know');
    return how ? yes(/refer|friend|colleague|employee/.test(norm(how)), 'prefs.source', `You hear about jobs through ${how}`, 'Based on how you hear about jobs') : ask('screening.referred');
  }

  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, 'twenty one': 21, twenty: 20 };
  const NUMBERS = new RegExp(`\\b(?:${Object.keys(NUM).join('|')})\\b`, 'g');
  /** "sixteen (16) years" → "16 years" */
  const inDigits = (t) => t.replace(NUMBERS, (w) => NUM[w]).replace(/\b(\d+) \1\b/g, '$1');

  /**
   * How a number, or a degree, in a question is to be compared, from the words in front of it and behind it:
   * '<' "fewer than 5" · '<=' "no more than 5", "5 or less", "only 5" · '>' "over 5" · '>=' "at least 5", "5 or more" · '..' "up to 5" · '' just the number
   */
  const LESS = 'less|fewer|under|below|younger|lower|shorter', MORE = 'more|over|above|older|greater|longer|higher|up|beyond';
  const LIMITS = [
    ['<=', `\\b(?:no|not) (?:${MORE}) than$|\\b(?:at (?:the )?most|maximum|max|not exceeding|only|just)$`], ['>=', `\\b(?:no|not) (?:${LESS}) than$|\\b(?:at (?:the |a )?least|least|minimum|min)$`],
    ['<', `\\b(?:less|fewer|younger|lower|shorter) than$|\\b(?:under|below)$`], ['>', `\\b(?:more|older|greater|longer|higher) than$|\\b(?:over|above)$`], ['..', '\\bup to$'],
  ].map(([how, rx]) => [how, new RegExp(rx)]);
  const OR_LESS = new RegExp(`^(?:\\w+ ){0,6}?(?:or|and) (?:${LESS})\\b(?! than)|^(?:\\w+ ){0,3}?(?:maximum|at most|only)$`), OR_MORE = new RegExp(`^(?:\\w+ ){0,6}?(?:or|and) (?:${MORE})\\b(?! than)|^(?:\\w+ ){0,3}?(?:minimum|at least)$`);
  function compared(before, after) {
    const front = before.replace(/(?: ?\b(?:an?|the|ages?|of|your|my|with|completed|is|having|(?<=\b(?:under|below) (?:the )?)(?:minimum|legal)))* *$/, ''), behind = after.trim();
    return LIMITS.find(([, rx]) => rx.test(front))?.[0] ?? (OR_LESS.test(behind) ? '<=' : OR_MORE.test(behind) ? '>=' : '');
  }
  /** A "not" that belongs to the sentence, and not to a limit like "not less than". */
  const denies = (t) => NOT.test(t.replace(new RegExp(`\\bnot (?:${LESS}|${MORE}|exceeding) than\\b|\\bnot exceeding\\b`, 'g'), ' '));

  const GENERIC_YEARS = /^(?:of )?(?:(?:full time|relevant|related|professional|industry|overall|total|prior|paid|work|working|job|career|general|post graduate|practical|combined|post college|postgraduate) )*(?:experience|work|employment)(?: (?:in the (?:workforce|industry|field)|overall|in total|so far|to date))?$/;
  /** Years of work: at least so many, fewer than so many, between two numbers. */
  function yearsAsked(t, F) {
    t = inDigits(t);
    const m = /\b(\d{1,2}) (?:(?:(?:to|and|or) )?(\d{1,2}) )?(?:(?:or|and) (?:more|over|above|less|fewer|under) |plus |full )?(?:years?|yrs?)\b ?(.*)$/.exec(t);
    if (!m || /\b(?:of age|years? old|old)\b/.test(t)) return null;
    const n = +m[1], before = t.slice(0, m.index), what = m[3].replace(/ ?\b(?:(?:or|and) (?:more|over|above|less|fewer|under|below)|minimum|maximum|at least|at most)\b/, '').trim();
    if (n === 1 && !GENERIC_YEARS.test(what)) return null;
    if (!GENERIC_YEARS.test(what)) return ask('years.specific');
    if (F.months == null) return ask('experience.totalYears');
    if (n === 1 && /\b(?:within|after|per|every|each|last|past|first|next) $/.test(before)) return null; // "within one year of employment"
    const how = compared(before, t.slice(m.index + m[1].length)), span = m[2] && /\bbetween $/.test(before) ? [n, +m[2]] : how === '..' ? [0, n] : null, mine = F.months / 12;
    // "Between 3 and 5 years": with more than that, is it a yes?
    const has = span ? (mine < span[0] ? false : mine <= span[1] ? true : null) : { '<': mine < n, '<=': mine <= n, '>': mine > n }[how] ?? mine >= n;
    if (has == null) return ask('experience.totalYears');
    if (mine >= n && /relevant|related/.test(what)) return ask('years.specific'); // relevant to what?
    return yes(has !== denies(t), 'experience.totalYears', `${F.years ? `${F.years} year${F.years > 1 ? 's' : ''}` : `${F.months} months`} in your work history`, 'Counted from your work history');
  }

  /** A number that is an age: "over 18", "between the ages of 14 and 17", "16 or 17 years old", "18 or older". Not "at least 20 hours". */
  const AGE = /\b(?:(?<said>over|above|under|below|older than|younger than|less than|least|yet|minimum(?: of)?|reached|ages?(?: requirement)?(?: of)?|between|aged) (?:the )?(?:minimum )?(?:ages? )?(?:of )?)?(?<n>\d\d)(?: (?:(?:to|and|or|through) )?(?<to>\d\d))?\b(?<unit> (?:years? (?:old|of age|or|and)|yrs?|(?:or|and) (?:older|over|above|younger|under|below))\b)?(?! ?(?:hours?|hrs?|days?|weeks?|months?|minutes?|miles?|kms?|kilomet\w*|pounds?|lbs?|kgs?|percent|people|employees|points|words|times|years?)\b)/g;
  /** An age as the ages it stands for, compared with being 18 or not: "14 to 17", "under 18", "at least 16", "a minor". */
  function age(t, F) {
    if (/experience/.test(t)) return null;
    t = inDigits(t);
    const named = [...t.matchAll(AGE)].filter(({ groups: g, index }) => g.said || g.unit || /^(?:are you|i am|im) $/.test(t.slice(0, index)));
    const legal = !named.length && /\b(?:legal(?:ly)? (?:working |adult )?age|of legal age|age of majority)\b/.test(t);
    const minor = !named.length && /\b(?:an?|are you|am) minor\b(?! (?:in|inj|traffic|off|viol|part|role|change))/.test(t);
    if (!named.length && !minor && !legal) return null;
    const over18 = F.p.preferences?.over18 ?? null;
    if (over18 == null || (legal && (!over18 || /\b(?:alcohol\w*|liquor|drink\w*|tobacco|cannabis|firearms?)\b/.test(t)))) return ask('prefs.over18'); // the age at which one may work, or sell alcohol, isn't 18 everywhere
    let from = legal ? 18 : 0, to = minor ? 17 : Infinity;
    for (const { groups: g, index, 0: all } of named) {
      const at = index + all.indexOf(g.n), n = +g.n, how = /\bnot yet (?:(?:reached|the|age|of) )*$/.test(t.slice(0, at)) ? '<' : compared(t.slice(0, at), t.slice(at + 2));
      // "over 18" is said of somebody who is 18
      const [a, b] = g.to ? [n, +g.to] : { '<': [0, n - 1], '<=': [0, n], '..': [0, n], '>': [n === 18 ? n : n + 1, Infinity] }[how] ?? [n, Infinity];
      [from, to] = [Math.max(from, a), Math.min(to, b)]; // "over 18 but under 21"
    }
    const [youngest, oldest] = over18 ? [18, Infinity] : [0, 17], all = youngest >= from && oldest <= to;
    return all || oldest < from || youngest > to ? yes(all !== denies(t.replace(/\bnot yet\b/g, ' ')), 'prefs.over18') : ask('prefs.over18');
  }

  /** Is that the field of a finished degree of this level or a higher one? "Mathematics and economics" asks for both. */
  function studied(F, field, level = 0) {
    const own = F.schools.filter((e) => F.finished(e) && e.fieldOfStudy && (O.degreeLevel(e.degree) ?? 0) >= level).map((e) => norm(e.fieldOfStudy));
    return own.some((mine) => mine.includes(field)) || field.split(' and ').every((part) => own.some((mine) => part.includes(mine) || mine.includes(part)));
  }

  const DEGREE_WORD = /\b(?:bachelors?|masters?|mba|ph ?d|doctorate|doctoral|associates? degree|high school|\bged\b|juris doctor|\bjd\b|\bmd\b|college degree|university degree|undergraduate degree|graduate degree|degree|diploma)\b/;
  function studies(t, F) {
    if (/\b(?:plan|plans|planning|intend|intending|considering|after graduation|will you)\b/.test(t) && /\b(?:pursu\w*|obtain\w*|enrol\w*|complet\w*|return\w*|attend\w*|earn\w*)\b/.test(t)) return null; // about the future
    if (/\b(?:enrolled|student|currently (?:attending|pursuing|studying)|pursuing (?:an?|your))\b/.test(t) && !/student (?:loan|debt|visa)|internal|\b(?:trib(?:e|al)|indian|native american)\b|\b(?:plan|planning|intend|consider\w*|after graduation|will you)\b/.test(t)) return F.schools.length ? yes(F.studying !== NOT.test(t), 'education.current', F.studying ? 'Your education list has a course in progress' : 'All courses in your education list are finished') : ask('education.current');
    const course = /^(?:do you have|i have) (?:an? )?(?:(?:major|relevant|completed) )*(?:course ?work|courses|major|concentration) in (.+)$/.exec(t);
    if (course) return studied(F, course[1]) ? yes(true, 'education.degree', 'From your education list') : ask('education.degree');
    const degree = /\b(?:bachelors?|masters?|ph ?d|doctorate|associates?|high school|ged)\b/.exec(t) ?? DEGREE_WORD.exec(t);
    if (!degree || !/\b(?:have|has|hold|completed?|obtained|earned|received|possess|graduated|finished|do you|degree or|highest)\b/.test(t)) return null;
    if (!F.schools.length) return ask('education.degree');
    const m = /\b(?:degree|bachelors?|masters?|mba|ph ?d|doctorate|diploma) (?:degree )?in (.+)$/.exec(t);
    const done = F.schools.filter(F.finished);
    const wanted = /\bjuris doctor|\bjd\b/.test(t) ? /\bjd\b|juris/ : /\bmd\b/.test(t) ? /\bmd\b|doctor of medicine/ : /\bmba\b/.test(t) && !/\bmasters?\b/.test(t) ? /\bmba\b|business administration/ : null;
    if (wanted) return yes(done.some((e) => wanted.test(norm(e.degree))) !== NOT.test(t), 'education.degree', 'From your education list');
    const level = /high school|\bged\b/.test(t) && !/bachelor|college degree/.test(t) ? 1 : /associate/.test(t) && !/bachelor/.test(t) ? 2 : /bachelor|undergraduate|college degree|university degree/.test(t) ? 3 : /master|(?<!under)graduate degree/.test(t) ? 4 : /ph ?d|doctor/.test(t) ? 6 : 3;
    if (m) { // "a degree in Computer Science or a related field"
      const field = m[1].replace(/\b(?:or|and) (?:an? )?(?:(?:closely )?related|similar|equivalent).*$/, '').trim();
      const has = studied(F, field, level) || (/bachelor|master|ph ?d|doctor/.test(degree[0]) && !/\bexperience\b/.test(t) && F.level >= 0 && F.level < level ? false : null); // no such degree, in whatever field
      return has == null ? ask('education.degree') : yes(has, 'education.degree', 'From your education list');
    }
    // Nothing finished yet: whoever is still at school has no diploma from it, and nothing above it.
    const underway = F.level < 0 && !done.length ? Math.min(...F.schools.map((e) => O.degreeLevel(e.degree) ?? Infinity)) : Infinity, early = level >= underway;
    if (F.level < 0 && !early) return ask('education.degree');
    // "less than high school", "a diploma or less", "is a master's your highest degree?"
    if (/\bsome (?:college|university|high school)\b/.test(t)) return F.level > 2 ? yes(NOT.test(t), 'education.degree', 'From your education list') : ask('education.degree');
    const mine = early ? level - 1 : F.level, how = compared(t.slice(0, degree.index), t.slice(degree.index + degree[0].length)) || (/\bhighest\b/.test(t) ? '=' : '');
    const has = { '<': mine < level, '<=': mine <= level, '=': mine === level, '>': mine > level }[how] ?? mine >= level;
    return yes(has !== (denies(t) || /\bno (?:\w+ )?(?:degree|diploma)\b/.test(t)), 'education.degree', early ? 'Not finished yet, by the dates in your education list' : 'From your education list');
  }

  function speaks(t, F) {
    const asked = LANGUAGE_NAMES.filter((l) => new RegExp(`\\b${l}\\b`).test(t));
    if (!asked.length || !/\b(?:fluen\w*|proficien\w*|speak\w*|spoken|written|native|bilingual|communicate|conversational|business|command|read|write|level|knowledge|professional)\b/.test(t) && !AT_WORK_IN.test(t) || /visa|passport|citizen|permit/.test(t)) return null;
    if (!F.languages.size) return ask('skills.languages');
    if (BUT.test(t)) { const v = !!languageList(F, /fluen|proficien/.test(t) ? 3 : 0, t); return yes(v !== NOT.test(t), 'skills.languages', v ? 'From your languages' : 'Not in your languages', v ? '' : 'Based on the languages in your profile'); }
    const need = /\bnative\b/.test(t) && !/near native|or fluent|native or/.test(t) ? 5 : /fluen|proficien|professional|business|near native|bilingual|written|advanced/.test(t) ? 3 : 2;
    // Listed without a level: they speak it, how well only they know. English is the language of most profiles, so a missing one is no "No".
    const plainly = need === 2 && !/\b(?:conversational|level|knowledge|command|business|working)\b/.test(t);
    const all = asked.map((l) => { const mine = F.languages.get(l); return mine ? (mine.level == null ? (plainly ? true : null) : mine.level >= need) : l === 'english' ? null : false; });
    const either = / or /.test(t.replace(/native or near native/g, '')) && asked.length > 1;
    const v = all.includes(either) ? either : all.includes(null) ? null : !either;
    if (v == null) return ask('skills.languages');
    const listed = asked.every((l) => F.languages.has(l));
    return yes(v !== NOT.test(t), 'skills.languages', v ? 'From your languages' : listed ? 'Your listed level is lower' : 'Not in your languages', v ? '' : 'Based on the languages in your profile');
  }

  /** "Are you in a European time zone?", "… in the Central time zone?" */
  const ZONES = [['EST', /\b(?:eastern|est|edt|et)\b/], ['CST', /\b(?:central(?! europ)|cst|cdt|ct)\b/], ['MST', /\b(?:mountain|mst|mdt|mt)\b/], ['PST', /\b(?:pacific|pst|pdt|pt)\b/]];
  function inZone(raw, t, F) {
    if (!/\btime ?zones?\b/.test(t) || !/^(?:are you|do you (?:live|reside)|is your)\b/.test(t) || /\b(?:able|willing|comfortable|open|overlap|hours|work|working|commit)\b/.test(t)) return null;
    const mine = Places.timeZone(F.address)?.[0];
    const named = ZONES.filter(([, rx]) => rx.test(t)).map(([z]) => z);
    if (mine && named.length) return yes(named.includes(mine), 'personal.timeZone', `You are in ${mine}`);
    const here = Places.isWithin(F.address, raw.replace(/\bEuropean\b/i, 'Europe').replace(/\bAsian\b/i, 'Asia').replace(/\bAfrican\b/i, 'Africa'));
    return here == null ? null : yes(here, 'personal.timeZone', F.placeName && `You live in ${F.placeName}`);
  }

  const CLEARANCE_LEVELS = [[4, /\bsci\b|\bts sci\b|polygraph/], [3, /top secret|\bts\b|\bq\b/], [2, /secret/], [1, /confidential|public trust/]];
  const clearanceLevel = (t) => CLEARANCE_LEVELS.find(([, rx]) => rx.test(t))?.[0] ?? 0;
  function clearance(t, F) {
    if (!/\bclearances?\b/.test(t) || TAKEN.test(t) || /customs|medical|elig\w*|obtain|able to|willing|undergo|maintain/.test(t)) return null;
    const mine = norm(F.p.workAuthorization?.securityClearance);
    if (!mine) return ask('workAuth.clearance');
    const none = /^(?:no|none|n a|na|never)\b/.test(mine);
    const v = !none && (clearanceLevel(mine) || 1) >= (clearanceLevel(t) || 1);
    return yes(v !== NOT.test(t), 'workAuth.clearance');
  }

  function knowsSkill(t, F) {
    const m = /\b(?:experience|experienced|proficien\w*|familiar\w*|knowledge|skilled|worked|used|comfortable|expertise)\b(?: \w+){0,2}? (?:with|in|using|of) (.+)$/.exec(t);
    if (!m || !F.skills.length || /\byears?\b/.test(t)) return null;
    const list = m[1].replace(/\b(?:or (?:similar|equivalent|comparable)|at work|professionally|programming|the)\b.*$/, '').trim();
    const items = list.split(/ (?:and|or) /).map((x) => x.trim()).filter(Boolean);
    const known = items.map((x) => F.skills.includes(x));
    if (!items.length || !known.some(Boolean)) return null;
    const v = / or /.test(` ${list} `) ? true : known.every(Boolean);
    return v ? yes(true, 'skills.technical', 'In your skills', 'Based on the skills in your profile') : null;
  }

  function canStart(raw, t, F) {
    if (!/\b(?:available|able|can|ready|could|start|begin)\b/.test(t) || !/\b(?:start|starting|begin|beginning|join|commence)\b/.test(t)) return null;
    const mine = parseDate(F.p.preferences?.earliestStartDate);
    if (!mine) return null;
    const day = (d) => new Date(d.y, d.m - 1, d.d || 1).getTime() / 864e5;
    const m = new RegExp(`\\b(?:before|by|on|from|in|starting) (?:the )?(?:(\\d{1,2})(?:st|nd|rd|th)? )?(${O.MONTHS.map((x) => x.toLowerCase()).join('|')})(?: (\\d{1,2})(?:st|nd|rd|th)?)?,? ?(20\\d\\d)`).exec(t);
    const wanted = m ? { y: +m[4], m: O.MONTHS.findIndex((x) => x.toLowerCase() === m[2]) + 1, d: +(m[1] ?? m[3] ?? 28) } : null;
    if (wanted) return yes(day(mine) <= day(wanted), 'prefs.earliestStart', `Your earliest start is ${dateText(mine)}`, 'Compared with your earliest start date');
    if (/\b(?:immediately|right away|asap|straight away)\b/.test(t)) return yes(day(mine) - F.now.getTime() / 864e5 <= 7, 'prefs.earliestStart', `Your earliest start is ${dateText(mine)}`, 'Compared with your earliest start date');
    return null;
  }

  // ── The "Common questions" card of the profile ────────────────────────────

  /** Questions only the applicant can answer, by topic. What these catch is never guessed; CARD says which of them the card answers. */
  const SCREENING = [
    ['nonCompete', /non ?compet\w*|non ?solicit\w*|restrictive covenant|post employment|(?:agreements?|obligations?|contracts?|restrictions?)\b.{0,80}\b(?:restrict\w*|prevent\w*|prohibit\w*|limit\w*|preclude\w*|impact\w*|conflict\w*|ability to work)|restrictions? on your ability|bound by any|employment agreements?/],
    ['relatives', /\b(?:relatives?|family members?|related to|know (?:any|some|someone|anyone)\b.{0,60}\b(?:employees?|works?|working|employed)|family relationship|spouse|domestic partner|personal relationships?|familial|family ties)\b/],
    ['governmentOfficial', /government (?:officials?|employees?|entity|agency|position|contractor)|federal government|public officials?|politically exposed|\bpep\b/],
    ['outsideBusiness', /conflicts? of interest|outside (?:business|work|employment|activit\w*)|side business\w*|board positions?|nonprofit roles?|other obligations|financial interest|board (?:member|roles?)/],
    ['convicted', /\bconvict\w*|\bfelon\w*|misdemeanou?r|\bcriminal\b(?! (?:record |history |background )?(?:checks?|screen))|pled guilty/],
    ['dismissed', /\b(?:terminated|fired|dismissed|discharged|let go|asked to resign)\b/],
    ['drugTest', /\b(?:drugs?|alcohol|substances?)\b.{0,24}\b(?:test\w*|screen\w*)\b/],
    ['backgroundCheck', /background (?:check|screen\w*|investigation)|criminal (?:record |history |background )?(?:checks?|screen\w*)|credit check|reference checks?|professional references/],
    ['contactEmployer', /contact (?:your|my|this) (?:current |present |previous |former |most recent )?(?:employers?|manager|supervisor|references?)/],
    ['essentialFunctions', /essential (?:job )?(?:functions?|duties|requirements?)|physical (?:requirements?|demands?)/],
    ['accommodation', /\baccommodations?\b|\badjustments?\b/],
    ['appliedBefore', /\b(?:applied|interviewed|applying|submitted an application)\b/],
    ['driversLicense', /\bdriv(?:ers?|ing) licen[cs]e\b/],
    ['ownVehicle', /\b(?:own|access to|have|possess)(?: an?| your own| your)? (?:car|vehicle)\b|\breliable (?:(?:means|form|source|mode) of )?transport\w*/],
    ['travel', /\btravel\w*\b|\b(?:business|international|domestic|overnight) trips?\b/],
    ['onCall', /\bon ?call\b|\bovertime\b|\b(?:after|out of) hours\b/],
    ['weekends', /\b(?:weekends?|holidays?|saturdays?|sundays?)\b/],
    ['nights', /\b(?:shifts?|evenings?|nights?|overnight)\b/],
    ['onsite', ON_SITE],
    ['remote', /\bremote(?:ly)? (?:work|environment|position|role|setting|basis)|\bwork(?:ing)? (?:fully |100 )?remote(?:ly)?\b|\bwork(?:ing)? from home\b|\bhome office\b/],
  ];
  const FIRST = SCREENING.slice(0, 5);
  const FROM_CARD = 'From “Common questions” in your profile';

  /** Asks whether one can or would … */
  const READY = /\b(?:able|available|ready|willing\w*|open|comfortable|happy|ok|okay|fine|can|could|would|will|commit\w*|agree\w*|confirm\w*|meet|accept\w*|accommodate|excited|works? for you|requires?|required|requirements?|expected|must|prepared|participate|possible)\b/;
  /** … and not what was, what one would like, or what one knows. */
  const PAST_OR_WISH = /\b(?:have you|did you|has your|were you|experienced?|ever|previous\w*|prefer\w*|want|like|plan|planning|intend|aware|proficien\w*|familiar\w*|knowledge|interview\w*|attend|visit|problem|issues?|concerns?|objections?)\b/;
  /** A demand the card says nothing about, in the same question. */
  const MORE_THAN_THAT = /\b(?:lift\w*|carry\w*|pounds?|lbs|kgs?|standing|climb\w*|kneel\w*|speak\w*|fluent|(?<!first |second )degree|certifi\w*|licensed|sponsor\w*|visa|authori[sz]ed|relocat\w*|salary|wages?|rate|compensation|pay|uniform|vaccin\w*|smok\w*|pets?|dogs?|heights|freezer|heat|outdoors?|confined|years? of|(?<!after |out of )hours|miles|start(?:ing)?|immediately|need (?:some |more )?flexib\w*)\b/;
  /** "I am not …", "I have never …", "There are no …": the statement itself is a no. Not "… other than traffic offences that were not …". */
  const DENIES = /^(?:(?:i|im|ive|we|you|there|no|yes|while|currently|presently) )*(?:(?:am|are|is|have|has|had|do|does|did|will|would|can|could|was|were) )?(?:(?:i|you|there|currently|ever|also) )*(?:not|never|no|unable|unwilling|unavailable|cannot|cant|dont|doesnt|didnt|havent|hasnt|arent|isnt|wont|wouldnt|neither|without)\b/;
  const ONLY_REMOTE = /\b(?:only|exclusively|solely)\b(?:(?! and | but |\boffice|\bon ?site|\bhybrid|\bin person).){0,45}\bremote(?:ly)?\b|\bremote(?:ly)?\b.{0,16}\bonly\b/;
  /** "I am only looking for remote work": they said so, or a job in that place leaves nothing else to somebody who won't move there. */
  const onlyRemote = (F, inside = null) => {
    const { onsite, remote } = F.p.screening ?? {};
    if (remote !== false && inside === false && F.relocate === false) return true;
    return onsite === true ? false : onsite === false && remote !== false ? true : null;
  };
  /** "Travel to London three days a week" is a commute. */
  const COMMUTES = /\b(?:travel\w*|come|commut\w*|get) (?:in ?)?to\b.{0,40}\bdays? (?:a|per|each|every) week\b/;

  const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri'], DAY = '(mon|tue|wed|thu|fri)(?:s|r|rs|nes|sday|nesday|rsday|day)?s?';
  /** The most days a week a sentence asks for: "3x/week", "2-3 days", "Monday to Friday", "Tuesdays and Thursdays", "25% of the time", "full-time". null: it doesn't say. */
  function daysAWeek(raw) {
    const s = clean(raw).toLowerCase().replace(/\b(one|two|three|four|five)\b/g, (w) => NUM[w]);
    const span = [...s.matchAll(new RegExp(`\\b${DAY}\\s*(?:-|–|—|to|through|thru|till)\\s*${DAY}\\b`, 'g'))].map((m) => WEEK.indexOf(m[2]) - WEEK.indexOf(m[1]) + 1);
    const counted = [...s.matchAll(/(?<!\d)(\d)\s*\+?\s*(?:(?:-|–|to|or)\s*(\d)\s*)?\+?\s*(?:x|times|days?)(?![a-z])/g)].map((m) => +(m[2] ?? m[1]));
    const share = [...s.matchAll(/(?<!\d)(\d{1,3})\s?(?:%|percent)/g)].map((m) => Math.ceil(m[1] / 20));
    const named = new Set([...s.matchAll(new RegExp(`\\b${DAY}\\b`, 'g'))].map((m) => m[1])).size;
    const most = Math.max(0, ...span, ...counted, ...share, named, /\b(?:full[ -]?time|fully|every ?day|daily)\b/.test(s) ? 5 : 0);
    return most ? Math.min(most, 5) : null;
  }
  const percentIn = (raw) => { const all = [...String(raw ?? '').matchAll(/(\d{1,3})\s*(?:%|percent)/gi)].map((m) => +m[1]); return all.length ? Math.max(...all) : null; };

  /** Whose office? "Our Den Bosch office", "the Presidio-based office", "the office in Den Bosch": the name of a place, without the employer's own. */
  const OFFICE_NAME = /\b(?:our|the|your|an?|from|in|at|of|to|into)\s+((?:[\p{Lu}][\p{L}\d'’.&]*[\s/-]*){1,4}?)\s*(?:-?\s?based\s+)?(?:offices?|HQ|hq|headquarters|campus|site|hub|studio|location|facility|warehouse|store|branch)\b|\b(?:offices?|HQ|hq|headquarters|campus|hub|studio|facility|warehouse|store|branch) (?:in|at) (?:the )?((?:[\p{Lu}][\p{L}\d'’.&]*[\s/-]*){1,4})/gu;
  function unknownOffice(raw, env) {
    if (/\bX{2,}\b/.test(env.whole ?? '')) return true; // "[XXX] office": the page forgot to fill it in
    return [...clean(`${raw} . ${env.context ?? ''}`).matchAll(OFFICE_NAME)].map((m) => (m[1] ?? m[2]).trim()).some((name) => {
      const own = companyKey(env.company), rest = companyKey(name).split(' ').filter((w) => !own.split(' ').includes(w)).join(' ');
      return rest && !/^(?:hq|global|main|corporate|local|regional|head|home|central|(?:mon|tues|wednes|thurs|fri)days?)$/.test(rest) && !Places.find(name).length;
    });
  }

  /** "Can you be in the office three days a week?": yes only for an office they can get to. */
  function onSite({ raw, t, F, env, own, mine, ready }) {
    if (!ready || /\b(?:microsoft|ms|law|back|front|post|medical|dental|doctors?) offices?\b|\boffice (?:365|suite|suppl\w*|manag\w*|equipment|software|app\w*|products?|tools)\b|\bhybrid (?:cloud|teams?|app\w*|vehicles?|mobile|infrastructure|search|events?|meetings?)\b|\bon ?site (?:construction|support|visits?|training|installations?)\b/.test(t)) return undefined;
    const covers = COMMUTES.test(t) ? ['travel', 'remote'] : ['remote'];
    if (mine !== true) return { v: mine, covers };
    const said = Places.find(raw).length ? raw : env.told ?? '', city = Places.find(said).some((p) => p.kind === 'city' || p.kind === 'state');
    const within = (text) => (text ? Places.isWithin(F.address, text) : null);
    const there = within(said), job = there == null || (there && !city) ? within(env.jobPlace) : null, odd = unknownOffice(raw, env);
    const near = there === false ? false : there && city ? true : job;
    const asked = daysAWeek(`${raw} . ${env.context ?? ''}`), most = +(/[1-5]/.exec(own.onsiteDays)?.[0] ?? 5);
    if (most < 5 && asked > most) return { v: null, covers, why: `They ask for ${asked} days a week, you said at most ${most}` };
    if (near === false) return F.relocate === true ? { v: true, covers, moves: true, review: `You live in ${F.placeName} and said you would relocate` } : { v: null, covers, why: there === false ? '' : `This job is in ${env.jobPlace}` };
    const town = there == null && city && !Places.nextDoor(F.address, said); // "Addison, TX" for somebody in Austin
    if (town || (odd && !near)) return { v: null, covers, why: 'Whether you can get to this office, only you know' };
    return { v: true, covers, review: near !== true || odd ? 'Check where this office is' : most < 5 && asked == null && !/\bhybrid\b/.test(t) ? 'They don’t say how many days a week' : '' };
  }

  /** As one of the choices, "I am only interested if I can work remotely" also depends on where the job is. */
  function onlyWay(F, env) {
    const said = onlyRemote(F), v = said ?? null, inside = env.asked == null ? null : Places.isWithin(F.address, env.place ?? '');
    return onlyRemote(F, inside) === v ? { v } : { v: true, review: `You live in ${F.placeName} and said you would not relocate` };
  }

  const no = (mine, more) => ({ v: mine === false ? false : null, ...more }); // the opposite is a matter of details
  const CARD = {
    onsite: onSite,
    remote: ({ t, F, env, mine, ready }) => (ONLY_REMOTE.test(t) ? onlyWay(F, env) : ready && !/\bremote (?:teams?|employees|colleagues|clients|support)\b/.test(t) ? { v: mine } : undefined),
    travel({ raw, t, env, own, mine, ready }) {
      if (COMMUTES.test(t)) return undefined;
      if (!ready || /\btravel (?:industry|agenc\w*|agents?|nurs\w*|expenses?|time|insurance|software|bookings?|arrangements|itinerar\w*|sector|compan\w*)\b|\b(?:van|truck|passport)\b/.test(t)) return undefined;
      if (mine !== true) return { v: mine };
      const asked = percentIn(/\btravel/i.test(env.context ?? '') ? `${raw} ${env.context}` : raw), most = percentIn(own.travelShare) ?? (own.travelShare ? +own.travelShare : null);
      const check = 'Check how much travel they ask for';
      if (asked != null && most == null) return asked <= 25 ? { v: true, review: check } : { v: null, why: `They ask for ${asked}% travel` };
      if (asked != null) return asked <= most ? { v: true } : { v: null, why: `They ask for ${asked}% travel, you said up to ${most}%` };
      return { v: true, review: /\d|\b(?:extensive\w*|frequent\w*|heav\w*|weekly|constant\w*)\b/.test(t) ? check : '' };
    },
    onCall: hours, weekends: hours, nights: hours,
    driversLicense({ raw, t, F, mine }) {
      if (/\b(?:commercial|cdl|class|hgv|lgv|suspended|revoked|expire\w*|expir\w*|number|endorsements?|clean|motorcycle|points|ever|international|years?|forklift)\b/.test(t) || !/\b(?:have|hold|possess|own|got|valid|current)\b/.test(t)) return undefined;
      return { v: Places.find(raw).length && Places.isWithin(F.address, raw) !== true ? null : mine };
    },
    ownVehicle: ({ t, mine }) => (/\b(?:company|commercial|type of|kind of|insured?|insurance)\b/.test(t) ? undefined : /\breliable\b/.test(t) ? { v: mine === true ? true : null } : { v: mine }),
    contactEmployer: ({ t, env, mine }) => (/\breferences?\b/.test(t) || PAST_OR_WISH.test(t.replace(/\bprevious\b/g, ' ')) ? undefined : { v: mine === false && (env.pastJob || /\b(?:previous|former|past|prior)\b/.test(t)) ? null : mine }),
    // They agreed to be checked. Whether they would pass is another matter.
    drugTest: ({ t, mine, ready }) => (ready && !/\bpass\w*\b/.test(t) ? { v: mine } : undefined),
    backgroundCheck: ({ t, mine, ready }) => (ready && !/\bcredit\b|\bpass\w*\b/.test(t) ? { v: mine } : undefined),
    essentialFunctions: ({ t, mine }) => (/\b(?:perform|fulfil\w*|carry out|meet)\b/.test(t) && !/\bphysical\b/.test(t) ? { v: mine === true ? true : null, covers: ['accommodation'] } : undefined),
    accommodation: ({ t, mine }) => (/\b(?:need|needs|require|requires|request|requesting)\b.{0,60}\b(?:accommodations?|adjustments?)\b/.test(t) && !/\b(?:housing|hotel|lodging|payroll|price)\b/.test(t) ? no(mine) : undefined),
    nonCompete: ({ t, mine }) => (/\b(?:subject to|bound by|party to|restricted by|under an?|do you (?:currently )?have|i (?:currently )?have|have you (?:agreed|signed|entered)|employer have|there are)\b/.test(t) && !/\b(?:to|comfortable|ok|okay|fine) sign(?:ing)?\b|\bexperience\b|\benforc|\bnegotiat|\bdraft|\breview/.test(t) ? no(mine) : undefined),
    relatives: ({ t, mine }) => (/\b(?:employ\w*|works?|working|staff|shareholders?|here|at)\b/.test(t) && !/\b(?:know|emergency|depend\w*|veteran|contact|government\w*|federal|military|agency|refer\w*|projects?|degree (?:related|in)|field|investments?|patents?|intellectual)\b/.test(t) ? no(mine, { review: 'Check that this is true for this employer' }) : undefined),
    governmentOfficial: ({ t, mine }) => (/\b(?:government|public) (?:officials?|employee|entity)\b|\bpolitically exposed\b|\bpep\b/.test(t) && /\b(?:are|were|do|have|been|am|not) (?:you|i|a|an|related|been|involved)\b|^(?:a )?(?:current|former|close relative|relative)\b/.test(t)
      && !/\b(?:experience|contractors?|work(?:ed|ing)? (?:with|for)|employed by|partners)\b/.test(t) ? no(mine, { covers: ['relatives'] }) : undefined),
    outsideBusiness: ({ t, mine }) => (/^(?:do|does|are|is|have|will|i|there) (?:you|there|i|have|am|are|do)\b/.test(t) && !/\b(?:read|policy|experience|investments?|patents?|intellectual|calculat\w*|shares)\b/.test(t) ? no(mine) : undefined),
    convicted: ({ t, mine }) => (/\b(?:have|do|are|were|has|been) (?:you|i|been|never|not|ever)\b/.test(t) && /\bconvict\w*|\bcriminal (?:record|history)\b/.test(t) && !/\b(?:arrest\w*|charged?|charges|pending|probation|parole|investigat\w*|indict\w*|experience)\b/.test(t) ? no(mine) : undefined),
    dismissed: ({ t, mine }) => (/\b(?:been|were you) (?:\w+ ){0,2}(?:terminated|fired|dismissed|discharged|let go|asked to resign)\b/.test(t) && !/\blaid off\b|\bmilitary\b|\bhonou?rabl/.test(t) ? no(mine) : undefined),
  };
  /** Nights, weekends, on call: every kind that is asked for has to be fine. */
  function hours({ t, own, ready }) {
    if (!ready || /\bshifts? (?:and|to|from|in|your|the|our|plan\w*|manag\w*|lead\w*|supervis\w*)\b|\bfor an? (?:\w+ )?(?:call|chat|meeting)\b|\bbooked\b|\bholiday (?:season|party|break)\b/.test(t)) return undefined;
    const kinds = Object.entries({ onCall: /\bon ?call\b|\bovertime\b|\b(?:after|out of) hours\b/, weekends: /\b(?:weekends?|holidays?|saturdays?|sundays?)\b/, nights: /\b(?:evenings?|nights?|overnight|(?:late|second|third|2nd|3rd|swing|graveyard|rotating|split|early) shifts?)\b/ }).filter(([, rx]) => rx.test(t)).map(([k]) => k);
    const said = (kinds.length ? kinds : ['nights']).map((k) => own[k] ?? null);
    return { v: said.every((v) => v === said[0]) ? said[0] : null, covers: ['onCall', 'weekends', 'nights'] };
  }

  /** The answer the card holds for a question, only when it asks for nothing else and all of it is known. */
  function card(raw, t, F, env) {
    t = t.replace(/\b(?:(?:position|role|job) )?(?:(?:for|to) which )?you are (?:currently )?applying(?: (?:for|to))?\b/g, ' ').replace(/\s+/g, ' ').trim();
    const topics = SCREENING.filter(([, rx]) => rx.test(t)).map(([topic]) => topic);
    if (!topics.length) return COMMUTES.test(t) ? card(raw, `${t} office`, F, env) : null;
    if (!DENIES.test(t) && /\b(?:you|i) (?:\w+ ){0,2}(?:not|unable|cannot|cant|wont|unwilling|unavailable)\b/.test(t)) return ask(`screening.${topics[0]}`); // "Are there any shifts you are not able to work?"
    const own = F.p.screening ?? {}, ready = (READY.test(t) || !!env.agrees) && !PAST_OR_WISH.test(t);
    const read = topics.map((topic) => [topic, CARD[topic]?.({ raw, t, F, env, own, mine: own[topic] ?? null, ready })]).filter(([, x]) => x);
    const covered = new Set(read.flatMap(([topic, x]) => [topic, ...(x.covers ?? [])]));
    const open = topics.find((topic) => !covered.has(topic)) ?? (MORE_THAN_THAT.test(t) ? topics[0] : null);
    if (open) return ask(`screening.${open}`);
    const said = read.filter(([topic]) => !read.some(([other, x]) => other !== topic && x.covers?.includes(topic) && !read.find(([mine]) => mine === topic)[1].covers?.includes(other)));
    const [topic, first] = said.find(([, x]) => x.v == null) ?? said[0];
    if (first.v == null || said.some(([, x]) => x.v !== first.v)) return ask(`screening.${topic}`, first.why);
    return { ...yes(first.v !== DENIES.test(t), `screening.${topic}`, FROM_CARD, said.map(([, x]) => x.review).find(Boolean) ?? ''), moves: said.some(([, x]) => x.moves) };
  }

  // ── Questions whose Yes says that something does not work ─────────────────
  //
  // "Is there anything that prevents you from working in the U.S.?", "Would
  // relocation be a problem?", "Do you lack a driver's license?": the plain
  // question is answered ("Are you able to work …?") and its answer turned round.

  /** What may stand in front of "problem with", "objection to", "opposed to". */
  const LEAD = "(?<lead>(?:(?:are|is|am|do|does|would|will|could|can|might|may|be|you|i|there|it|have|foresee|see|anticipate|expect|any|an?|some|no|not|don't|wouldn't|currently|presently|at all|major|serious|significant|real|big|strong|personal|legal|legally|potential|problems?|issues?|concerns?|objections?|or|and) )*)";
  const HINDER = '(?:(?:prevent|prohibit|preclud|stopp?|hinder|block|forbid|exclud|restrain|restrict|keep|limit|hamper|imped|impair|affect|impact|disqualif|barr?)(?:e|es|s|y|ies|ying|ing)?|interfer(?:e|es|ing) with)(?: (?:or|and) \\w+)?';
  const TURNS = [
    ['able', "^(?<lead>(?:are|is|am|i'm) (?:(?:you|i|not|currently|presently|in any way|[a-z]+ly) )*)(?:prevented|prohibited|precluded|barred|stopped|hindered|blocked|forbidden|disqualified|disallowed|excluded|restrained|restricted|kept|banned|debarred) (?:(?!from )[\\w-]+ ){0,6}?from (?<rest>.+)$"],
    ['able', `^(?<lead>.*?)\\b${HINDER} (?:you|me) (?:from )?(?<rest>.+)$`],
    ['able', `^(?<lead>.*?)\\b${HINDER} (?:your|my) (?:[a-z]+ )?(?<noun>ability|capacity|availability|freedom|(?:legal )?right|eligibility|authori[sz]ation|permission) to (?<rest>.+)$`],
    // any reason why you cannot
    ['able', "^(?<lead>.*?)\\b(?:reasons?|circumstances?|factors?|grounds|anything)(?: (?:why|that|which|for which|as to why|because of which|due to which|whatsoever|at all))* (?:you|i) (?:(?:would|could|might|may|will|are|am|can|do|be|should|currently|presently|legally|lawfully) )*(?:not|cannot|can't|couldn't|wouldn't|won't|aren't|don't|unable|unwilling|ineligible|unavailable)(?: (?:be|to|able|willing|allowed|permitted|eligible|available))* (?<rest>.+)$"],
    // an impediment to, a barrier to
    ['able', "^(?<lead>.*?)\\b(?:impediments?|barriers?|obstacles?|hindrances?|bar) to (?:you|your|me|my) (?<rest>\\w+ing\\b.+)$"],
    // would … be a problem
    ['open', "^(?:would|will|could|might|is|are|does|do) (?!(?:you|i|we|there|it|anything|anyone|someone) )(?<rest>.+?)(?: (?:be|pose|present|cause|create|become))?(?: (?:an?|any|too much of an?))?(?: (?:major|serious|real|big|significant|potential))? (?:problems?|issues?|concerns?|obstacles?|deal ?-?breakers?|impossible|unacceptable|out of the question)(?: (?:for|to|with) (?:you|me))?$"],
    ['open', `^${LEAD}(?:problems?|issues?|objections?|reservations?|concerns?|hesitations?|qualms?)(?: for (?:you|me))?(?: (?:with|to|in|about|if|regarding|concerning|over|for))* (?<rest>.+)$`],
    ['able', `^${LEAD}(?:difficult(?:y|ies)|trouble|hardships?|obstacles?|barriers?)(?: for (?:you|me))?(?: (?:with|to|in|about|if|when))* (?<rest>.+)$`],
    ['open', `^${LEAD}(?:mind|object|oppose|refuse|opposed|against|averse|reluctant|hesitant|uncomfortable)(?: (?:to|with|about|at|in|if))* (?<rest>.+)$`],
    ['have', '^(?:do|are) you (?:(?:currently|presently) )?(?:lack|lacking|without) (?<rest>.+)$'],
    ['un', '^(?:are|would|will) you (?:(?:currently|presently|be|otherwise|legally|at all) )*(?:un(?=able|authori[sz]ed|available|willing)|in(?=eligible|capable))(?<rest>.+)$'],
  ].map(([how, rx]) => [how, new RegExp(rx, 'i')]);
  /** One of those words in a sentence built in another way: what a Yes would say is not certain. */
  const TURNING = /\b(?:prevent|prohibit|preclud|barred\b|disqualif|hinder|forbid|problems?\b|issues?\b|object(?:s|ions?)?\b|oppos|reluctan|refus|declin|turn down|withdraw|difficult|trouble|obstacle|hardship|constraint|lack|reasons?\b)/i;
  const BECAUSE = /,? ?\b(?:because|due to|owing to|on account of|as a result of|by reason of|based on)\b.*$/i;
  const BY_LAW = /\b(?:laws?|legal|legally|lawful|lawfully|visas?|immigration|citizenship)\b/i;
  /** Health, belief, family and a record: a cause only the applicant can name. */
  const OWN_CAUSE = /\b(?:medical\w*|disab\w*|physical\w*|mental\w*|health|illness\w*|injur\w*|religio\w*|moral\w*|ethical|belie\w*|convict\w*|criminal|record|pregnan\w*|child ?care|famil\w*)\b/i;

  /** The plain question in such a one: { raw, flips, able }. {} when it can't be told, null when nothing is turned round. */
  function turned(raw) {
    const whole = clean(raw).replace(/ ?\([^()]*\)/g, '').replace(/[?.!,;: ]+$/, ''), s = whole.replace(/ without (?:any |a )?(?:problems?|issues?|objections?|difficult\w+|hesitation|reservations?)\b/i, '');
    if (s !== whole) return { raw: s, flips: false };
    for (const [how, rx] of TURNS) {
      const m = rx.exec(s)?.groups;
      if (!m) continue;
      const { lead = '', noun = '' } = m, cause = BECAUSE.exec(m.rest)?.[0] ?? '', rest = m.rest.slice(0, m.rest.length - cause.length), around = s.replace(m.rest, '') + cause;
      if (OWN_CAUSE.test(around) || (how === 'open' && /\b(?:problems?|issues?|concerns?)\b/i.test(around) && /\b(?:checks?|screen\w*|tests?|investigation)\b/i.test(rest))) return {};
      const land = /\b(?:this|the|that|your) country\b/i.test(rest) || Places.find(rest).some((p) => p.kind === 'country' || p.kind === 'region');
      const works = /^(?:[a-z]+ly )?(?:be(?:ing|coming|come)? )?(?:work\w*|employ\w*|(?:taking up|accept\w*|obtain\w*) employment)\b/i.test(rest);
      // "… from working for Acme": an agreement may be meant as well as the law.
      if (works && /\b(?:for|with) (?!any\b)/i.test(rest) && !land) return {};
      const start = how === 'un' ? 'Are you ' : how === 'have' ? 'Do you have ' : how === 'open' ? 'Are you open to '
        : /right|elig|auth|perm/i.test(noun) ? `Do you have the ${noun} to ` : works && (land || BY_LAW.test(around)) ? 'Are you legally able to ' : 'Are you able to ';
      const no = (lead.match(/\b(?:no|not|nothing|never|don't|doesn't|wouldn't|won't|isn't|aren't|without)\b/gi) ?? []).length;
      return { raw: start + rest, flips: no % 2 === 0, able: how === 'able', back: /^(?:this|that|it|these|those)$/i.test(rest) };
    }
    return TURNING.test(s) && /^(?:are|is|do|does|did|have|has|would|will|could|can|may|might) /i.test(s) ? {} : null;
  }

  // ── Questions with several conditions ────────────────────────────────────
  //
  // "Do you have a PhD and at least 5 years of experience?" is Yes only when all
  // of it is true, and No as soon as one part isn't.

  /** What a condition is about. Neighbours of one kind are one condition ("SQL and Python"), which the rules below read as a whole. */
  const KINDS = [
    ['age', (t) => [...inDigits(t).matchAll(AGE)].some(({ groups: g }) => g.unit || (g.said && +g.n < 30)) && !/experience/.test(t)],
    ['years', /\b\d+ (?:(?:plus|or more|to \d+|full) )*(?:years?|yrs?)\b/],
    ['rights', (t) => SPONSOR.test(t) || PERMIT.test(t) || (AUTH_WORD.test(t) && WORK_WORD.test(t) && !OTHER_PERMISSION.test(t)) || /\b(?:citizens?|citizenship|permanent residents?|green card)\b/.test(t)],
    ['clearance', /\bclearances?\b/],
    ['study', /\b(?:enrolled|student)\b/],
    ['degree', (t) => DEGREE_WORD.test(t)],
    ['course', /\bgpa\b|\bcourse ?work\b|\bcourses\b|\b(?:credit|semester|quarter) hours\b|\bcredits\b|\bhonou?rs\b|\bmajor(?:ing)? in\b/],
    ['place', (t) => LOCATE.test(t) || RELOCATE.test(t) || SCREENING.some(([, rx]) => rx.test(t))],
    ['language', (t) => /\b(?:fluent|bilingual|spoken|written|conversation\w*|topik|jlpt|hsk|ielts|toefl|toeic|delf|dalf|dele|goethe|cefr)\b/.test(t) || LANGUAGE_NAMES.some((l) => new RegExp(`\\b${l}\\b`).test(t))],
    ['licence', /\blicen[cs]e[ds]?\b|\blicensure\b|\bcertifi(?:ed|cations?|cates?)\b/],
    ['skill', /\bexperienced?\b|\bknowledge\b|\bproficien\w*|\bfamiliar\w*/],
  ];
  const QUALIFIES = /^(?:years|clearance|study|degree|course|licence|language|skill)$/;
  const ASKS_YOU = /^(?:(?:are|do|does|did|have|has|will|would|can|could|is|am|was|were|may|must) (?:you|i)\b|i\b|i['’]m\b|i['’]ve\b|my\b|your\b)/i;
  /** A new claim, whatever it is about: "… and comfortable with public speaking". Not "… and able to provide proof of it". */
  const CLAIMS = /^(?:(?:currently|also|be|legally|physically) )*(?:able|willing|comfortable|available|ready|prepared|capable|interested|have|hold|possess|own|speak|know)\b(?! (?:and|or)\b)(?: [\w'’-]+){2}/i;
  /** … because it only goes on about the same: "and comfortable using it at work", "and able to prove it". */
  const SAME_CLAIM = /\b(?:provide|present|show|submit|supply|furnish|verify|verification|proof|evidence|documents?|documentation|it|them|this|these|those)\b/i;
  const kindOf = (text, first) => KINDS.find(([, rx]) => (rx.test ? rx.test(norm(text)) : rx(norm(text))))?.[0] ?? ((first ? ASKS_YOU.test(text) && words(text) > 4 : ASKS_YOU.test(text) || CLAIMS.test(text)) && !SAME_CLAIM.test(text) ? 'else' : '');
  const JOINED = /\s*[,;]\s+(?:(and|or|plus|but|as well as|along with)\s+)?|\s+(and|or|plus|with|as well as|along with)\s+/gi;
  /** "a degree with honours", "with 5 years of experience": more than the degree. Not "comfortable with public speaking". */
  const WITH_MORE = /^(?:(?:an?|at least|over|more than|\d+)\b|(?:\w+ )?(?:course ?work|honou?rs|experience)\b)/i;
  /** "or more", "or a related field" */
  const SAME_THING = /^(?:more|less|older|younger|over|under|above|below|greater|higher|better|fewer|later|earlier|not|both|(?:(?:an?|its|the|their|any|other) )?(?:\w+ )?(?:equivalent|similar|related|comparable))\b/i;

  /** Words that begin something new, and don't share what follows them with the piece before ("our Austin and Denver offices"). */
  const BEGINS = (text) => ASKS_YOU.test(text) || CLAIMS.test(text) || /^(?:an?|at least|over|\d+)\b/i.test(text);
  /** Does this piece ask for something else than the one before it? */
  function another({ text, kind, word }, last) {
    if (kind !== last.kind) return BEGINS(text) || (!!word && ![kind, last.kind].includes('else'));
    // "a bachelor's in mathematics and a master's in statistics", "living in Austin and willing to move to Denver"
    return kind === 'degree' ? /^an? /i.test(text) : kind === 'place' && RELOCATE.test(norm(text)) && [text, last.text].every((x) => Places.find(x).length);
  }

  /** The conditions of a sentence: [{ text, kind, how }], `how` it hangs on the one before. `mixed`: "A or B and C" can be read in two ways. */
  function conditions(raw) {
    const s = clean(raw).replace(/[?.!;: ]+$/, ''), parts = [];
    const cuts = [...s.matchAll(JOINED)].map((m) => ({ at: m.index, to: m.index + m[0].length, word: (m[1] ?? m[2] ?? '').toLowerCase() }))
      .filter(({ at, to, word }) => !SAME_THING.test(s.slice(to)) && !(/\d$/.test(s.slice(0, at)) && /^\d/.test(s.slice(to))) && (word !== 'with' || WITH_MORE.test(s.slice(to))));
    let mixed = false;
    [{ to: 0 }, ...cuts].forEach(({ to, word }, i) => {
      const end = cuts[i]?.at ?? s.length, text = s.slice(to, end), kind = kindOf(text, !i), last = parts.at(-1);
      const how = i ? word || cuts.slice(i).find((c) => c.word)?.word || 'and' : ''; // "a, b or c"
      if (kind && how === 'or') mixed = true;
      if (!last || (kind && last.kind && another({ text, kind, word }, last) && (!/^(?:or|with)$/.test(how) || (QUALIFIES.test(kind) && QUALIFIES.test(last.kind))))) parts.push({ text, kind, how, to });
      else Object.assign(last, { text: s.slice(last.to, end), kind: last.kind || kind });
    });
    return { parts, mixed: mixed && parts.some((p) => p.how && p.how !== 'or'), either: parts.length > 1 && parts.slice(1).every((p) => p.how === 'or') };
  }

  /** A condition as a sentence of its own: "willing to relocate" → "Are you willing to relocate". */
  function onItsOwn({ text, kind }, whole) {
    if (ASKS_YOU.test(text) || STARTS_ASK.test(text)) return text;
    const i = /^(?:yes,? )?i\b/i.test(whole), can = /^(?:can|could|will|would) (?:you|i)\b/i.exec(whole)?.[0];
    if (kind === 'age' || /^(?:(?:currently|also|legally|be|being|physically|fully|a|an|us|u\.s\.) )*(?:un)?(?:authori[sz]ed|eligible|entitled|permitted|allowed|willing|able|available|comfortable|open|ready|prepared|capable|interested|fluent|proficient|experienced|licen[cs]ed|certified|enrolled|based|located|living|residing|citizen|national|student|permanent resident|resident)\b/i.test(text)) return `${i ? 'I am' : 'Are you'} ${text.replace(/^be(?:ing)? /i, '')}`;
    if (/^(?:(?:currently|also) )?(?:have|hold|possess|speak|live|reside|need|require|own|know|understand)\b/i.test(text)) return `${i ? 'I' : 'Do you'} ${text}`;
    return can && /^(?:work|travel|relocate|commute|lift|pass|start|drive|provide|perform|attend)\b/i.test(text) ? `${can} ${text}` : `${i ? 'I have' : 'Do you have'} ${text}`;
  }

  function several(raw, F, env) {
    const { parts, mixed, either } = conditions(raw);
    if (parts.length < 2) return null;
    const near = Places.find(raw).length ? { ...env, asked: raw } : env; // "based in the UK and do not need a visa" there
    const all = parts.map((part, i) => (NOT.test(norm(parts[0].text)) && i && !ASKS_YOU.test(part.text) ? null : judge(onItsOwn(part, raw), F, near)));
    const against = all.find((x) => x?.v === either); // the one that settles it
    if (against && !mixed) return against;
    const open = all.find((x) => x?.v == null);
    if (open || !all.every(Boolean) || (mixed && !all.every((x) => x.v))) return { ...ask(open?.topic ?? '', open?.reason), several: !all.every(Boolean) || !open };
    const said = (what) => [...new Set(all.map((x) => x[what]).filter(Boolean))].join('; ');
    return { ...all[0], v: !either, why: said('why'), review: said('review') };
  }

  /** What the applicant would answer to a question or a statement, whichever way round it is put. */
  function judge(raw, F, env = {}) {
    const all = several(raw, F, env);
    if (all) return all;
    const turn = turned(raw);
    if (!turn || FIRST.some(([, rx]) => rx.test(norm(raw)))) return plainly(raw, F, env);
    const plain = turn.back ? (env.context ? plainly(env.context, F, { ...env, agrees: 'would', context: '' }) : null) : plainly(turn.raw ?? raw, F, env);
    if (plain?.v == null) return plain;
    // Whether something keeps them from it doesn't follow from what they would rather not do; and on a visa nothing is certain.
    const open = !turn.raw || (turn.able && !plain.v && /^(?:prefs|screening)\./.test(plain.key)) || (plain.key === 'workAuth.authorized' && standing(jurisdiction(turn.raw, F, env), F).sponsorship === true);
    return open ? ask(plain.key) : { ...plain, v: plain.v !== turn.flips };
  }

  function plainly(raw, F, env) {
    const t = norm(clean(raw).replace(/\((?:eg|ie|for example|such as|including)[^)]*\)/gi, ' ')).replace(FILLER, '').replace(/^(?:yes|no) (?=i |im |ive |we |my )/, '')
      .replace(/\b(?:including )?but not limited to\b/g, 'including').replace(/\b(whether|if|is it|are they) or not\b/g, '$1'); // no negation
    if (!t) return null;
    if (/\blgbt/.test(t) || /2slgbt/.test(t)) { const v = lgbtq(F); return typeof v === 'boolean' ? yes(v !== NOT.test(t), 'diversity.lgbtq') : null; }
    const rights = workRights(raw, t, F, env);
    if (rights) return rights;
    if (/\btax resident\b/.test(t)) return F.home ? yes(Places.isWithin(F.address, raw) === true, 'address.country', F.placeName && `You live in ${F.placeName}`, 'Based on your address') : null;
    return citizenship(raw, t, F, env) ?? clearance(t, F) ?? age(t, F) ?? speaks(t, F) ?? (FIRST.some(([, rx]) => rx.test(t)) ? card(raw, t, F, env) : null)
      ?? inZone(raw, t, F) ?? referred(t, F) ?? workHistory(raw, t, F, env) ?? whereabouts(raw, t, F, env) ?? yearsAsked(t, F) ?? studies(t, F) ?? knowsSkill(t, F) ?? canStart(raw, t, F) ?? wantsType(t, F) ?? tooFar(raw, t, F, env) ?? card(raw, t, F, env);
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 4. Answers for each kind of information
  // ═════════════════════════════════════════════════════════════════════════

  const parseDate = (raw) => { const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(raw ?? '').trim()); return m ? { y: +m[1], m: +m[2], d: m[3] ? +m[3] : 0 } : null; };
  const dateText = (d) => `${O.MONTHS[d.m - 1]} ${d.d ? `${d.d}, ` : ''}${d.y}`;
  const join = (...parts) => parts.filter(Boolean).join(' ');
  const daysUntil = (d, now) => Math.max(0, Math.round((new Date(d.y, d.m - 1, d.d || 1) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5));

  function lgbtq(F) {
    const d = F.p.diversity ?? {};
    const o = norm(d.sexualOrientation), trans = norm(d.transgender);
    if (/^(?:gay|lesbian|bisexual|asexual|queer|pansexual)/.test(o) || trans === 'yes') return true;
    if (/hetero|straight/.test(o) && trans === 'no') return false;
    return O.isDecline(o) || O.isDecline(trans) ? 'decline' : null;
  }

  const namesAbroad = (iso2) => ['de', 'fr', 'es', 'nl', 'it', 'pt'].map((lang) => norm(new Intl.DisplayNames([lang], { type: 'region' }).of(iso2)));
  /** A country in any spelling a list may use: "United States", "USA", "US", "+1 United States", "American", "Vereinigte Staaten". */
  function countryAnswer(iso2, textValue, address = {}) {
    const c = Places.byIso(iso2);
    if (!c) return textValue ? make.text(textValue) : null;
    const place = make.place({ ...address, country: c.names[0] }, 'country', { text: textValue || c.names[0] });
    return { ...place, candidates: [c.names[0], ...c.names.slice(1), c.iso2], select: (opts) => {
      const nationality = opts.find((o) => Places.isNational(o.text, iso2));
      if (nationality) return { i: nationality.i, score: 100 };
      const hit = place.select(opts), native = hit ? null : opts.find((o) => namesAbroad(iso2).includes(norm(o.text)));
      return native ? { i: native.i, score: 95 } : hit;
    } };
  }

  /** The entry with the highest degree among those that are finished ("attained or pursuing" counts all). */
  const highest = (F, t) => F.schools.filter((e) => F.finished(e) || DONE_OR_NOT.test(t)).sort((x, y) => (O.degreeLevel(y.degree) ?? -1) - (O.degreeLevel(x.degree) ?? -1))[0];

  /**
   * The value of one profile key as an answer object, or null when the profile
   * doesn't have it. `at` = { index, raw, field } for repeated sections and units.
   */
  function valueOf(key, F, at = {}) {
    const p = F.p, a = F.address, d = p.diversity ?? {}, w = p.workAuthorization ?? {}, pr = p.preferences ?? {};
    const edu = F.schools[at.index ?? 0] ?? {}, job = F.jobs[at.index ?? 0] ?? {};
    const text = (v, ...more) => (v ? make.text([v, ...more]) : null);
    const date = (raw) => { const x = parseDate(raw); return x ? make.date(x, { days: daysUntil(x, F.now) }) : null; };
    const yn = (v) => (typeof v === 'boolean' ? make.bool(v) : null);
    /** The job you still have ends "To Present", where the list offers it. */
    const untilNow = (f) => { const t = f?.present || f?.options?.find((x) => O.PRESENT.test(norm(x))); return t ? { ...make.text(t), now: true } : null; };
    /** "03/2021 - Present" */
    const span = (e) => { const day = (d) => (/\byears?\b/i.test(at.raw ?? '') ? /^\d{4}/.exec(d ?? '')?.[0] : null) ?? /^(\d{4})-(\d\d)/.exec(d ?? '')?.slice(1).reverse().join('/') ?? d, from = day(e?.startDate), to = e?.current ? 'Present' : day(e?.endDate); return from && to ? `${from} - ${to}` : ''; };
    switch (key) {
      case 'personal.firstName': return text(p.personal.firstName);
      case 'personal.middleName': { const all = p.personal.middleName, first = all?.trim()[0]?.toUpperCase(); return /\binitials?\b/.test(norm(at.raw)) ? text(first) : text(all, first); }
      case 'personal.lastName': return text(p.personal.lastName);
      case 'personal.fullName': return text(wholeName(p.personal, norm(at.raw)));
      case 'personal.preferredName': return text(p.personal.preferredName || p.personal.firstName);
      case 'personal.preferredFullName': return text(p.personal.lastName && join(p.personal.preferredName || p.personal.firstName, p.personal.lastName));
      case 'personal.pronouns': return O.isDecline(p.personal.pronouns) ? make.decline(p.personal.pronouns) : text(p.personal.pronouns, p.personal.pronouns?.replace(/\//g, ' '), p.personal.pronouns?.split('/')[0]);
      case 'personal.salutation': return salutation(p);
      case 'personal.email': return text(p.personal.email);
      case 'personal.phone': return text(p.personal.phone);
      case 'personal.phoneAreaCode': { const n = phoneOf(p.personal).digits; return n.length === 10 && ['US', 'CA', 'PR'].includes(F.home) ? text(n.slice(0, 3)) : null; }
      case 'personal.phoneType': return text('Mobile', 'cell', 'cell phone', 'mobile phone', 'cellular', 'cellular phone', 'personal');
      case 'personal.phoneCountryCode': return p.personal.phoneCountryCode || a.country ? make.dialCode(phoneOf(p.personal).code || p.personal.phoneCountryCode, a.country) : null;
      case 'personal.phoneExtension': return text(phoneOf(p.personal).extension);
      case 'address.cityState': return a.city && a.state ? { ...make.place(a, 'any', { text: `${a.city}, ${a.state}` }), candidates: [`${a.city}, ${a.state}`, `${a.city}, ${Places.state(a.state, F.home)?.code ?? a.state}`, a.city], suggest: true } : null;
      case 'address.cityStateZip': return a.city && a.postalCode ? text(join([a.city, a.state].filter(Boolean).join(', '), a.postalCode)) : null;
      case 'address.houseNumber': return text(/^\d+(?: ?[a-z])?(?=[ ,])/i.exec(a.line1 ?? '')?.[0] ?? /(?<=[ .])\d+(?: ?[a-z])?$/i.exec(a.line1 ?? '')?.[0]);
      case 'address.zipCity': return a.city && a.postalCode ? text(`${a.postalCode} ${a.city}`) : null;
      case 'address.cityZip': return a.city && a.postalCode ? text(`${a.city} ${a.postalCode}`) : null;
      case 'address.full': return a.line1 && a.city ? make.street(a, [a.line1, a.line2, a.city, join(a.state, a.postalCode), F.home !== 'US' && a.country].filter(Boolean).join(', ')) : null;
      case 'address.line1': return a.line1 ? make.street(a) : null;
      case 'address.line2': return text(a.line2);
      case 'address.city': { const state = Places.resolveAddress(a).stateName; return a.city ? { ...make.place(a, 'any', { text: a.city }), candidates: [a.city], ...(state && { searches: [`${a.city} ${Places.state(state, F.home)?.name ?? a.state}`] }) } : null; }
      case 'address.state': { const s = Places.state(a.state, F.home); return a.state ? { ...make.place(a, 'any', { text: a.state }), candidates: [a.state, s?.name, s?.code].filter(Boolean) } : null; }
      case 'address.postalCode': return text(a.postalCode, /^\d{5}(?=-?\d{4}$)/.exec(a.postalCode)?.[0]);
      case 'address.country': return a.country ? countryAnswer(F.home, a.country, a) : null;
      case 'personal.location': {
        const list = [[a.city, a.state, a.country], [a.city, a.state], [a.city]].map((x) => x.filter(Boolean).join(', ')).filter(Boolean);
        return list.length ? { ...make.place(a, 'any', { text: list[0] }), candidates: list, suggest: true } : null;
      }
      case 'personal.timeZone': { const z = Places.timeZone(a); return z ? make.text([z[1], `${z[1]} Time`, z[0], z[0].replace('ST', 'DT'), z[0].replace('ST', 'T')]) : null; }
      case 'links.linkedin': return text(p.links?.linkedin);
      case 'links.github': return text(p.links?.github);
      case 'links.twitter': return text(p.links?.twitter);
      case 'links.portfolio': return text(p.links?.portfolio || p.links?.website);
      // A second box for a website gets the next address, not the same one again.
      case 'links.website': return text([...new Set([p.links?.website, p.links?.portfolio, p.links?.github, ...(p.links?.other ?? []).map((o) => o?.url ?? o)].filter(Boolean))][at.index ?? 0]);
      case 'experience.company': return job.company ? companyAnswer(job.company) : null;
      case 'experience.title': case 'experience.function': return text(job.title);
      case 'experience.location': return entryLocation(job.location, F.home);
      case 'experience.companyPlace': return job.company ? text([job.company, job.location].filter(Boolean).join(', ')) : null;
      case 'experience.city': case 'experience.state': case 'experience.country': return entryPlace(job.location, key, F.home);
      case 'experience.description': return text(job.description);
      case 'experience.current': return F.jobs[at.index ?? 0] ? make.bool(!!job.current, { truth: (x) => { const m = NOW_OR_THEN.exec(norm(x)); return m ? !!m[1] === !!job.current : null; } }) : null;
      case 'experience.latest': return job.company ? make.bool((at.index ?? 0) === 0) : null;
      case 'experience.dates': return text(span(job));
      case 'education.dates': return text(span(edu));
      case 'experience.startDate': return date(job.startDate);
      case 'experience.endDate': return job.current ? untilNow(at.field) : date(job.endDate);
      case 'experience.totalYears': if (F.months != null && !at.field?.options && /\bmonths\b/.test(norm(at.raw)) && !/\byears?\b/.test(norm(at.raw).replace(/\byears of\b/g, ''))) return { ...make.number(F.months), review: 'Counted from your work history' };
        return F.years == null ? null : { ...make.number(F.years, { exact: F.months / 12 }), review: at.field?.options || at.field?.kind !== 'text' ? 'Picked from your work history — check the range' : 'Counted from your work history' };
      case 'education.school': return edu.school ? schoolAnswer(edu.school) : null;
      case 'education.degree': return edu.degree ? make.degree(edu.degree, { field: edu.fieldOfStudy }) : null;
      case 'education.highestDegree': { const top = highest(F, norm(at.raw)), unranked = F.schools.find((e) => e !== top && e.degree && O.degreeLevel(e.degree) == null && F.finished(e));
        return top?.degree ? { ...make.degree(top.degree, { field: top.fieldOfStudy }), ...(unranked && { review: `“${unranked.fieldOfStudy || unranked.degree}” in your education may count higher` }) } : null; }
      case 'education.fieldOfStudy': return text(edu.fieldOfStudy);
      case 'education.minor': return text(edu.minor);
      case 'education.gpa': return edu.gpa ? gradeAnswer(edu.gpa, at) : null;
      case 'education.location': return entryLocation(edu.location, F.home);
      case 'education.schoolPlace': return edu.school ? text([edu.school, edu.location].filter(Boolean).join(', ')) : null;
      case 'education.city': case 'education.state': case 'education.country': return entryPlace(edu.location, key, F.home);
      case 'education.schoolType': { const l = O.degreeLevel(edu.degree); return l == null ? null : l >= 4 ? text('Graduate School', 'College/University', 'University', 'College') : l >= 2 ? text('College/University', 'University', 'College', 'Undergraduate') : l === 1 ? text('High School', 'Secondary School') : null; }
      case 'education.completed': return edu.school ? make.bool(F.finished(edu)) : null;
      case 'education.status': { if (!edu.school) return null; const over = F.finished(edu); return { type: 'status', text: over ? 'Completed' : 'Still attending', select: (opts) => { const hit = opts.find((o) => (over ? SCHOOL_OVER : SCHOOL_ON).test(norm(o.text))); return hit ? { i: hit.i, score: 95 } : null; } }; }
      case 'education.current': return F.schools[at.index ?? 0] ? make.bool(!!edu.current) : null;
      case 'education.now': { const now = F.schools.find((e) => !F.finished(e)); return now?.school ? schoolAnswer(now.school) : null; }
      case 'education.startDate': return date(edu.startDate);
      case 'education.endDate': case 'education.graduation': return date(edu.endDate) ?? (edu.current ? untilNow(at.field) : null);
      case 'skills.technical': return text(p.skills?.technical?.join(', '));
      case 'skills.certifications': return text(p.skills?.certifications?.join(', '));
      case 'skills.languages': return languageList(F, 0, norm(at.raw));
      case 'certification.name': return text(p.skills?.certifications?.[at.index ?? 0]);
      case 'language.name': return text([...F.languages.values()][at.index ?? 0]?.name);
      case 'language.level': { const l = [...F.languages.values()][at.index ?? 0]; return !l?.label ? null : l.level == null ? make.text(l.label) : make.fluency(l.level, l.label); }
      case 'language.native': { const l = [...F.languages.values()][at.index ?? 0]; return l?.level == null ? null : make.bool(l.level >= 4); }
      case 'workAuth.sponsorship': return yn(w.requiresSponsorship);
      case 'workAuth.authorized': return yn(w.authorizedToWork);
      case 'workAuth.countries': {
        // A visa is a right for a time and for one employer.
        const lasting = NO_END.test(norm(at.raw)) || ANY_EMPLOYER.test(norm(at.raw)), here = SETTLED.has(F.visa) || (F.authorized && !lasting) ? F.workCountries : [];
        const own = [...new Set([...here, ...F.citizenOf])];
        return own.length ? { type: 'countries', text: own.map(countryName).join(', '), items: own.map((c) => countryAnswer(c)), select: countryAnswer(own[0]).select } : null;
      }
      case 'workAuth.visaStatus': return w.visaStatus ? { ...make.text(w.visaStatus), select: (opts) => { const s = make.statements((x) => judge(x, F)?.v ?? null).select(opts); const same = make.text(w.visaStatus).select(opts); return same?.score >= 85 ? same : s ?? same; } } : null;
      case 'workAuth.citizenship': return F.citizenOf.length ? countryAnswer(F.citizenOf[0], w.citizenship) : text(w.citizenship);
      case 'workAuth.clearance': {
        if (!w.securityClearance) return null;
        const none = /^(?:no|none|n\/?a|never)\b/i.test(w.securityClearance);
        const same = make.text(w.securityClearance);
        return { ...same, select: (opts) => { const hit = none ? opts.find((o) => /\bno (?:active |current |security )*clearance|never held/.test(norm(o.text))) ?? opts.find((o) => /^(?:none(?! (?:specified|selected))|no\b|never|not applicable|n a)/.test(norm(o.text))) : null; return hit ? { i: hit.i, score: 95 } : none ? null : same.select(opts); } };
      }
      case 'prefs.over18': return yn(pr.over18);
      case 'prefs.relocate': return yn(pr.willingToRelocate);
      case 'prefs.salary': return salaryAnswer(F, at);
      case 'prefs.currentSalary': return salaryAnswer(F, at, pr.currentSalary);
      case 'prefs.employmentType': return pr.employmentType ? text(pr.employmentType, ...(EMPLOYMENT.find(([rx]) => rx.test(norm(pr.employmentType)))?.[1] ?? [])) : null;
      case 'screening.travel': case 'screening.travelShare': return travelAnswer(p.screening, at.field);
      case 'screening.workplace': return workplaceAnswer(p.screening, at.field);
      case 'prefs.salaryPeriod': return !pr.desiredSalary ? null : text(...{ year: ['Yearly', 'Annual', 'Annually', 'per year', 'Year', 'per annum', 'Salary', 'Salaried', 'Yr'], month: ['Monthly', 'per month', 'Month', 'Mo'], week: ['Weekly', 'per week', 'Week', 'Wk'], day: ['Daily', 'per day', 'Day', 'Da'], hour: ['Hourly', 'per hour', 'Hour', 'Hr'] }[pr.salaryPeriod || 'year']);
      case 'prefs.noticeUnit': { const unit = /\b(day|week|month)/.exec(norm(pr.noticePeriod))?.[1]; return unit ? text(`${unit}s`, unit, `${unit} s`) : null; }
      case 'prefs.salaryCurrency': return pr.salaryCurrency ? make.text([pr.salaryCurrency, ...({ USD: ['US Dollar', 'United States Dollar', '$'], EUR: ['Euro', '€'], GBP: ['British Pound', '£'] }[pr.salaryCurrency] ?? [])]) : null;
      case 'prefs.notice': {
        const r = O.durationRange(pr.noticePeriod);
        if (!pr.noticePeriod || r) return r ? make.duration(r.lo, { text: pr.noticePeriod }) : null;
        // "15": days or weeks? In a text box the reader sees what the applicant wrote.
        return !/^\s*\d+\s*$/.test(pr.noticePeriod) || (at.field?.type !== 'number' && !at.field?.options && !O.durationUnit(at.raw)) ? make.text(pr.noticePeriod) : null;
      }
      case 'prefs.earliestStart': { // "2 weeks", "1 month" in the list: how long they are bound counts when the date itself isn't there
        const day = date(pr.earliestStartDate), bound = O.durationRange(pr.noticePeriod);
        return !bound || !day?.select ? day : { ...day, select: (opts) => day.select(opts) ?? (opts.filter((o) => O.durationRange(o.text)).length >= opts.length / 2 ? make.duration(bound.lo, { text: pr.noticePeriod }).select(opts) : null) };
      }
      case 'prefs.source': return pr.howDidYouHear ? make.source(pr.howDidYouHear) : null;
      case 'diversity.gender': return d.gender ? make.gender(d.gender, { trans: norm(d.transgender) === 'yes' }) : null;
      case 'diversity.race': return d.race ? make.race(d.race, { detail: d.raceDetail, hispanic: norm(d.hispanicOrLatino) === 'yes' }) : null;
      case 'diversity.hispanic': return !d.hispanicOrLatino ? null : O.isDecline(d.hispanicOrLatino) ? make.decline(d.hispanicOrLatino) : make.bool(/^yes/i.test(d.hispanicOrLatino));
      case 'diversity.transgender': return transgenderAnswer(d.transgender);
      case 'diversity.orientation': return d.sexualOrientation ? make.orientation(d.sexualOrientation) : null;
      case 'diversity.veteran': return d.veteranStatus ? make.veteran(d.veteranStatus, { ...at, home: F.home || undefined }) : null;
      case 'diversity.disability': return d.disabilityStatus ? make.disability(d.disabilityStatus) : null;
      case 'documents.resume': return hasFile(p.documents?.resume) ? { type: 'file', file: p.documents.resume, text: '' } : null;
      case 'documents.coverLetterText': return text(p.documents?.coverLetterText);
      case 'today': return make.date({ y: F.now.getFullYear(), m: F.now.getMonth() + 1, d: F.now.getDate() });
      default: return null;
    }
  }

  /** "Last Name, First Name, Middle Initial": the parts of a name a label asks for, in its order; [] when it says anything else as well. */
  const ONLY_NAME = /^(?:(?:your|full|legal|complete|candidates?|applicants?|names?|first|given|forenames?|middle|initials?|m ?i|last|family|surnames?|and|or) ?)+$/;
  const namedParts = (t) => (ONLY_NAME.test(t) ? [...new Set([...t.matchAll(/\b(?:(first|given|forenames?)|(middle|initials?|m ?i)|last|family|surnames?)\b/g)].map((m) => (m[1] ? 'first' : m[2] ? 'middle' : 'last')))] : []);
  function wholeName({ firstName, middleName, lastName }, t) {
    const parts = namedParts(t), middle = parts.length > 1 && middleName && /\binitials?\b|\bm ?i\b/.test(t) ? `${middleName[0]}.` : middleName;
    if (parts.length < 2 || parts.join(' ') === 'first last') return join(firstName, middleName, lastName);
    const front = join(parts.includes('first') && firstName, parts.includes('middle') && middle);
    return parts[0] === 'last' && lastName ? [lastName, front].filter(Boolean).join(', ') : join(front, parts.includes('last') && lastName);
  }

  /** "Mr." or "Ms.", from the pronouns first. Never Mrs. or Miss, and nothing for "they": whether that means Mx. only the applicant knows. */
  const TITLES = { mr: /^(?:mr|mister|herr|m|monsieur|sr|senor|dhr|sig)$/, ms: /^(?:ms|frau|mme|madame|sra|senora|mevr|mevrouw|mw|sig ra|(?:mrs|ms)(?: or)? (?:mrs|ms)|(?:miss|mrs|ms) (?:miss|mrs|ms) (?:miss|mrs|ms))$/ };
  function salutation(p) {
    const g = norm(p.diversity?.gender), n = norm(p.personal.pronouns);
    const who = /^he\b/.test(n) ? 'mr' : /^she\b/.test(n) ? 'ms' : n ? null : /^(?:male|man)$/.test(g) ? 'mr' : /^(?:female|woman)$/.test(g) ? 'ms' : null;
    return who && { type: 'salutation', text: { mr: 'Mr.', ms: 'Ms.' }[who], select: (opts) => { const o = opts.find((x) => TITLES[who].test(norm(x.text))); return o ? { i: o.i, score: 100 } : null; } };
  }

  /** The longest number dialled inside a country, where it isn't ten digits: longer ones begin with the country code. */
  const LONGEST = Object.fromEntries(Object.entries({ 8: '45 47 65 216 356 357 370 371 372 386 852 853 961 965 973 974', 9: '27 31 32 33 34 40 41 46 48 51 56 61 66 93 94 212 213 233 254 255 256 351 353 355 359 380 381 385 420 421 886 962 966 971 972 994 995 998', 11: '39 49 54 55 86', 12: '62', 13: '43' })
    .flatMap(([digits, codes]) => codes.split(' ').map((code) => [code, +digits])));
  /** Countries that dial the leading zero after their code as well. */
  const KEEPS_ZERO = new Set(['39', '225', '242', '378']);

  const EXTENSION = /[\s,;]*(?:(?<![a-z])(?:ext(?:ension)?|x|durchwahl)|#)[\s.:]*(\d{1,6})\s*$/i;
  /** { code, digits, local, extension } of a phone number however it was typed: "+44 (0)7700 900123", "0044 …", "512.555.0143 ext. 12", "919876543210". `digits` are what follows the country code, `local` what is dialled at home ("07700900123"). */
  function phoneOf({ phone, phoneCountryCode } = {}) {
    const said = String(phone ?? ''), extension = EXTENSION.exec(said)?.[1] ?? '', typed = said.replace(EXTENSION, '').replace(/\(\s*0\s*\)/g, ' ');
    let code = String(phoneCountryCode ?? '').replace(/\D/g, '').replace(/^00/, ''), digits = typed.replace(/\D/g, '');
    if (/^\s*(?:\+|00)/.test(typed)) {
      digits = digits.replace(/^00/, '');
      const own = code && digits.startsWith(code) ? code : [3, 2, 1].map((n) => digits.slice(0, n)).find((x) => Places.countryOfDial(x));
      if (own) { code = own; digits = digits.slice(own.length); }
    } else if (code && digits.startsWith(code) && digits.length > (LONGEST[code] ?? 10) && digits.length - code.length > 5) digits = digits.slice(code.length);
    const local = digits;
    if (code === '7' && digits.length === 11) digits = digits.replace(/^8/, '');
    if (code === '36') digits = digits.replace(/^06/, '');
    return { code, digits: code && code !== '1' && !KEEPS_ZERO.has(code) ? digits.replace(/^0/, '') : digits, local, extension };
  }
  /** The digits of a phone number without its country code. */
  const national = (phone, phoneCountryCode) => phoneOf({ phone, phoneCountryCode }).digits;

  /** { n, scale } of a grade: "3.6/4.0", "8.4 out of 10", "3,8". Without its scale only a plausible U.S. grade has one (1.3 is a very good one in Germany). null: not a number. */
  function gradeOf(grade) {
    const m = /^\s*(\d{1,3}(?:[.,]\d+)?)\s*(?:(?:\/|out of|von|of)\s*(\d{1,3}(?:[.,]\d+)?))?\s*(?:c?gpa)?\s*$/i.exec(String(grade ?? ''));
    const num = (x) => +x.replace(',', '.');
    return m && { n: num(m[1]), scale: m[2] ? num(m[2]) : num(m[1]) >= 2 && num(m[1]) <= 4 ? 4 : null };
  }
  /** A grade in the applicant's words; as a number only on the scale the page asks for, which is 4 unless it names another. */
  function gradeAnswer(grade, at) {
    const words = make.text(grade), mine = gradeOf(grade), asks = [at.raw, at.said, at.field?.placeholder, at.field?.hint].filter(Boolean).join(' ');
    const m = /(?:\/|out of|scale of|on an?|von)\s*(\d{1,3}(?:\.\d+)?)\b|(\d{1,3}(?:\.\d+)?)[\s-]*(?:points? )?scale/i.exec(asks), asked = m ? +(m[1] ?? m[2]) : 4;
    const n = mine && (mine.scale ?? (asked > 4 && mine.n <= asked ? asked : null)) === asked ? mine.n : null;
    const list = at.field?.options;
    if (n != null) return make.number(n, { text: at.field?.type === 'number' ? String(n) : grade, candidates: [grade] });
    if (at.field?.type === 'number') return null;
    return list ? { ...words, select: (opts) => { const named = opts.filter((o) => (/[a-z]{3}/i.test(grade) ? true : o.text.includes(String(grade).trim()))); return named.length ? words.select(named) : null; } } : words;
  }

  /** City, state or country of a job or school entry, from its one-line location. */
  function entryPlace(location, key, home) {
    const at = placeOf(location, home), part = key.split('.')[1];
    if (!at[part]) return null;
    if (part === 'country') return countryAnswer(Places.country(at.country)?.iso2, at.country);
    return { ...make.place(at, part, { text: at[part] }), candidates: [at[part]] };
  }

  function entryLocation(location, home) {
    const at = placeOf(location, home), said = String(location ?? '').trim();
    return !said ? null : at.city ? { ...make.place(at, 'any', { text: said }), candidates: [said] } : make.text(said);
  }

  /** An employer in a list of suggestions: only the very same one, "Contoso Retail Group" is another company than "Contoso Retail". */
  function companyAnswer(company) {
    const same = (s) => norm(s).replace(/ (?:inc|incorporated|llc|ltd|limited|corp|corporation|co|company|gmbh|plc)$/, ''), mine = same(company);
    return { ...make.text(company), select: (opts) => {
      const hit = opts.find((o) => norm(o.text) === norm(company)) ?? opts.find((o) => same(o.text) === mine) ?? opts.find((o) => /^(?:add|use|create)\b/i.test(o.text) && norm(o.text).endsWith(` ${norm(company)}`));
      return hit ? { i: hit.i, score: 100 } : null;
    } };
  }

  function schoolAnswer(school) {
    const same = make.text(school);
    const key = (s) => norm(s).replace(/\b(?:the|at|of|in)\b/g, ' ').replace(/\s+/g, ' ').trim();
    return { ...same, select: (opts) => {
      const exact = opts.find((o) => key(o.text) === key(school));
      if (exact) return { i: exact.i, score: 100 };
      const mine = key(school).split(' ');
      const close = opts.filter((o) => { const t = key(o.text).split(' '); return t.length >= mine.length && mine.every((x) => t.includes(x)); });
      if (close.length === 1) return { i: close[0].i, score: 85 };
      const other = opts.find((o) => /not listed|^other\b|cannot find|cant find/.test(norm(o.text)));
      return other ? { i: other.i, score: 72, review: 'Your school is not in this list' } : null;
    } };
  }

  const CURRENCIES = { USD: /\busd\b|\bus ?\$|\bu\.?s\.? dollars?|\bus dollars?/, EUR: /€|\beuros?\b|\beur\b/, GBP: /£|\bgbp\b|pounds? sterling/, INR: /₹|\binr\b|\bla(?:kh|c)s?\b|\blpa\b|rupees?|\bcrores?\b/, KRW: /₩|\bkrw\b/, JPY: /¥|\bjpy\b|\byen\b/, PLN: /\bpln\b|zł/, CHF: /\bchf\b/, CAD: /\bcad\b|\bca?\$|canadian dollars?/, AUD: /\baud\b|\bau?\$|australian dollars?/,
    SGD: /\bsgd\b|s\$/, AED: /\baed\b|dirhams?/, BRL: /\bbrl\b|r\$/, SEK: /\bsek\b/, NOK: /\bnok\b/, DKK: /\bdkk\b/, CZK: /\bczk\b/, HUF: /\bhuf\b/, RON: /\bron\b/, RSD: /\brsd\b/, TRY: /₺/, MXN: /\bmxn\b/, ZAR: /\bzar\b/, PKR: /\bpkr\b/, PHP: /\bphp\b/, MYR: /\bmyr\b/, ILS: /₪|\bils\b/, NZD: /\bnzd\b/, HKD: /\bhkd\b/, CNY: /\bcny\b|\brmb\b/, UAH: /\buah\b/, COP: /\bcop\b/, ARS: /\bars\b/ };
  const DOLLARS = new Set(['USD', 'CAD', 'AUD', 'NZD', 'SGD', 'HKD', 'TWD', 'MXN', 'ARS', 'CLP', 'COP']);
  /** What people are paid in, by country (the euro countries are the rest of the EU). */
  const PAID_IN = { US: 'USD', PR: 'USD', EC: 'USD', SV: 'USD', PA: 'USD', CA: 'CAD', GB: 'GBP', CH: 'CHF', LI: 'CHF', PL: 'PLN', SE: 'SEK', NO: 'NOK', DK: 'DKK', CZ: 'CZK', HU: 'HUF', RO: 'RON', RS: 'RSD', TR: 'TRY', IL: 'ILS', AE: 'AED', SA: 'SAR', QA: 'QAR', IN: 'INR', PK: 'PKR', BD: 'BDT', LK: 'LKR', SG: 'SGD', MY: 'MYR', TH: 'THB', ID: 'IDR', PH: 'PHP', VN: 'VND',
    HK: 'HKD', CN: 'CNY', TW: 'TWD', KR: 'KRW', JP: 'JPY', AU: 'AUD', NZ: 'NZD', BR: 'BRL', MX: 'MXN', CO: 'COP', AR: 'ARS', CL: 'CLP', PE: 'PEN', ZA: 'ZAR', NG: 'NGN', KE: 'KES', EG: 'EGP', MA: 'MAD', UA: 'UAH' };
  const currencyOf = (iso2) => PAID_IN[iso2] ?? (Places.find('EU')[0].members.has(iso2) ? 'EUR' : '');
  /** Is the salary of the profile in the money this question means? 'same' | 'other' | 'abroad' (that country has another money) | 'unknown', and which currency. */
  function currencyAsked(raw, F, field) {
    const own = `${F.p.preferences?.salaryCurrency ?? ''}`.trim(), inWords = (s) => Object.keys(CURRENCIES).find((c) => CURRENCIES[c].test(s.toLowerCase()));
    const local$ = DOLLARS.has(currencyOf(F.home)) ? currencyOf(F.home) : 'USD';
    // What stands next to the amount counts first: "€62.000", "5,000 USD monthly".
    const mine = inWords(`${F.p.preferences?.desiredSalary ?? ''}`) ?? (/^[a-z]{3}$/i.test(own) ? own.toUpperCase() : inWords(own)) ?? (own.includes('$') ? local$ : 'USD');
    const t = ` ${[raw, field?.foreign ?? '', field?.beside ?? '', ...(field?.options ?? [])].join(' ').toLowerCase()} `;
    const named = Object.keys(CURRENCIES).filter((c) => CURRENCIES[c].test(t));
    if (named.length) return { mine, is: named.includes(mine) ? 'same' : 'other', other: named[0] };
    const local = currencyOf(field?.jobCountry);
    if (/\$|\bdollars?\b/.test(t)) return { mine, is: DOLLARS.has(mine) && (!local || local === mine) ? 'same' : DOLLARS.has(mine) && DOLLARS.has(local) ? 'other' : DOLLARS.has(mine) ? 'same' : 'other', other: local || 'dollars' };
    return { mine, is: !local ? (mine === 'USD' ? 'same' : 'unknown') : local === mine ? 'same' : 'abroad', other: local };
  }

  const PER_YEAR = { year: 1, month: 12, week: 52, day: 260, hour: 2080 };
  const PERIODS = [['month', /\b(?:month|monthly|monatlich\w*|monats?\w*|mensuel\w*|mensual\w*|mensal\w*|mensil\w*|maand\w*|miesieczn\w*|mois|mes)\b/], ['hour', /\b(?:hour|hourly|hrs?|stundenlohn|stundensatz|taux horaire)\b/], ['week', /\bweekly\b|\bper week\b/], ['day', /\bday rate\b|\bdaily\b|\bper day\b/], ['year', /\b(?:annual\w*|year|yearly|per annum|p a|jahr\w*|jaar\w*|annuel\w*|anual\w*|ano)\b/]];
  /** How the applicant writes a period: "$45/hr", "3200 €/Monat", "55k p.a.", "40 LPA". */
  const PAID_PER = [['hour', /\b(?:h|hrs?|hour\w*|std|stunde\w*)\b/], ['day', /\b(?:days?|daily|tag\w*)\b/], ['week', /\b(?:wk|week\w*|woche\w*)\b/], ['month', /\b(?:mo|mth|month\w*|p ?m|monat\w*|mois|mes)\b/], ['year', /\b(?:yr|year\w*|annual\w*|annum|p ?a|lpa|lakhs?|crores?|jahr\w*)\b/]];
  /** "Expected CTC in Lacs": the box takes 35, not 3500000. */
  const COUNTED_IN = [[1e3, /\bthousands\b/], [1e7, /\bcrores?\b/], [1e5, /\bla(?:kh|c)s?\b|\blpa\b/]];
  /** { amount, period } of a salary in the applicant's words: the lower end of a range; amount null for "Negotiable". */
  function payOf(words) {
    const amount = /\d+(?:\.\d+)?/.exec(O.digits(String(words ?? '').replace(/\b\d{1,3}(?: \d{3})+\b(?! ?%)/g, (n) => n.replace(/ /g, ''))))?.[0], t = norm(words).replace(/(\d)(?=[a-z])/g, '$1 ');
    return { amount: amount == null ? null : +amount, period: PAID_PER.find(([, rx]) => rx.test(t))?.[0] ?? null };
  }
  function salaryAnswer(F, at, pay = F.p.preferences?.desiredSalary) {
    const pr = F.p.preferences ?? {};
    if (!pay) return null;
    const words = String(pay).trim(), { amount, period } = payOf(words);
    const numeric = at.field?.type === 'number' || !!at.field?.options;
    if (amount == null) return at.field?.type === 'number' ? null : make.text(words);
    const money = currencyAsked(at.said ?? at.raw ?? '', F, at.field);
    const asks = norm(`${at.raw ?? ''} ${at.said ?? ''} ${at.field?.foreign ?? ''}`), asked = PERIODS.find(([, rx]) => rx.test(asks))?.[0];
    // Without a period a large amount is a year's pay. "45" is an hourly rate, and "5000" could be anything.
    const mine = period || pr.salaryPeriod || (amount >= 10000 ? 'year' : asked === 'hour' && amount < 1000 ? 'hour' : null);
    if (!mine && (numeric || asked)) return null;
    // An hourly rate in a list that goes up to 150,000: a year's pay is meant.
    const wanted = asked ?? (mine === 'hour' && at.field?.options?.some((o) => +(/\d+$/.exec(O.digits(o).replace(/\D+$/, ''))?.[0] ?? 0) > 5000) ? 'year' : mine);
    const convert = !!mine && mine !== wanted;
    const small = at.field?.options?.length && Math.max(...at.field.options.map((o) => +(/\d+$/.exec(O.digits(o).replace(/\D+$/, ''))?.[0] ?? 0))) < 1000; // "30-40" in a list of lakhs
    const unit = at.field?.options && !small ? 1 : COUNTED_IN.find(([, rx]) => rx.test(`${asks} ${norm(at.field?.beside)}`))?.[0] ?? 1;
    const whole = convert ? Math.round((amount * PER_YEAR[mine]) / PER_YEAR[wanted]) : amount, value = unit > 1 ? +(whole / unit).toFixed(2) : whole;
    // "PKR 250000 per month" can't be mistaken for dollars a year.
    const foreign = money.is === 'unknown' || (!at.field?.options && /\b(?:includ\w*|state|specify|with|and) (?:the )?currency\b/.test(asks));
    const text = numeric || convert || unit > 1 ? String(value) : [foreign && !CURRENCIES[money.mine]?.test(words.toLowerCase()) ? money.mine : '', words, !asked && !period && mine && mine !== 'year' ? `per ${mine}` : ''].filter(Boolean).join(' ');
    return { ...make.number(value, { text }), review: convert ? `Converted from your ${mine}ly salary`.replace('dayly', 'daily') : foreign ? `Your salary is in ${money.mine}` : '' };
  }

  const EMPLOYMENT = [[/\bfull ?time\b|\bpermanent\b/, ['Full time', 'Permanent', 'Regular', 'Regular Full-Time', 'Employee']], [/\bpart ?time\b/, ['Part time', 'Regular Part-Time']], [/\bcontract\w*\b|\bfreelanc/, ['Contract', 'Contractor', 'Freelance', 'Fixed-term']], [/\bintern/, ['Internship', 'Intern']], [/\btemp/, ['Temporary', 'Temp', 'Seasonal']]];

  /** "How much are you willing to travel?": the choice that goes up to what they said, never beyond it. */
  function travelAnswer({ travel, travelShare } = {}, field = {}) {
    if (typeof travel !== 'boolean') return null;
    const most = travel ? percentIn(travelShare) ?? (travelShare ? +travelShare : null) : 0, yn = make.bool(travel);
    const upTo = (o) => { const n = [...o.text.matchAll(/\d{1,3}/g)].map((m) => +m[0]); return n.length ? { i: o.i, lo: n.length > 1 ? n[0] : /\b(?:up|less|under|below|max\w*)\b/i.test(o.text) ? 0 : n[0], hi: n.at(-1) } : null; };
    const text = most == null ? '' : field?.type === 'number' ? String(most) : `${most}%`;
    return { type: 'share', text, select: (opts) => {
      const ranges = opts.map(upTo).filter(Boolean).filter((r) => r.hi <= 100);
      if (!ranges.length) return yn.select(opts) ?? (travel ? null : make.text('None', 'No travel', 'Not willing to travel').select(opts));
      if (most == null) return null;
      const none = !most && opts.find((o) => /^(?:0 ?%?|none|no\b.*|never|not willing.*)$/i.test(o.text.trim()));
      if (none) return { i: none.i, score: 95 };
      const fits = ranges.filter((r) => r.hi <= most && (r.hi || !most)).sort((a, b) => b.hi - a.hi)[0];
      return fits ? { i: fits.i, score: 90 } : null;
    } };
  }

  /** "Preferred work arrangement": what they said yes to, office and remote. */
  const WORKPLACES = { onsite: /^(?:(?:fully )?on ?site|(?:fully )?in ?office|office(?: based)?|(?:fully )?in person|at the office)\b/, hybrid: /^(?:hybrid|partly remote|partially remote)\b/, remote: /^(?:(?:fully |100 |full )?remote(?:ly)?|work(?:ing)? from home|home(?: office| based)?|wfh|virtual)\b/ };
  const ANY_PLACE = /^(?:any|no preference|flexible|open to (?:all|any|anything)|all of the above|either|both|no strong preference|doesnt matter|i m flexible)\b/;
  function workplaceAnswer({ onsite = null, remote = null } = {}, field = {}) {
    if (onsite == null || remote == null || (!onsite && !remote)) return null;
    const mine = { onsite, hybrid: onsite, remote }, kindOf = (t) => Object.keys(WORKPLACES).find((k) => WORKPLACES[k].test(norm(t)));
    const list = field?.options ?? [], wanted = list.filter((o) => mine[kindOf(o)]);
    if (!wanted.length) return null;
    const one = (opts) => { // several fit: only "no preference" says so
      const any = onsite && remote && opts.find((o) => ANY_PLACE.test(norm(o.text))), fits = opts.filter((o) => wanted.includes(o.text));
      return any ? { i: any.i, score: 95 } : fits.length === 1 ? { i: fits[0].i, score: 95 } : null;
    };
    return { type: 'workplaces', text: wanted.join(', '), items: wanted.map((w) => make.text(w)), select: one };
  }

  function transgenderAnswer(value) {
    if (!value) return null;
    if (O.isDecline(value)) return make.decline(value);
    const isTrans = /^yes/i.test(value);
    const yn = make.bool(isTrans);
    return { ...yn, select: (opts) => {
      const cis = opts.find((o) => /^(?:cis\w*|not transgender|i am not transgender)/.test(norm(o.text))), trans = opts.find((o) => /^trans(?:gender)?\b/.test(norm(o.text)));
      const named = isTrans ? trans : cis;
      return named ? { i: named.i, score: 95 } : yn.select(opts);
    } };
  }

  /** "Languages other than English", "Foreign languages": which of theirs are not asked for. */
  const BUT = new RegExp(`\\b(?:other than|besides|apart from|aside from|except(?: for)?|in addition to|excluding) ((?:(?:${LANGUAGE_NAMES.join('|')}|and|or) ?)+)`);
  const NOT_NATIVE = /\bforeign languages?\b|\b(?:other than|besides) (?:your )?(?:native|mother|first)\b/;
  function languageList(F, minLevel, asked = '') {
    const but = BUT.exec(asked)?.[1] ?? (/\b(?:other|additional) languages?\b/.test(asked) ? 'english' : '');
    const mine = [...F.languages.values()].filter((l) => l.level >= minLevel && !but.split(' ').includes(norm(l.name)) && !(l.level === 5 && NOT_NATIVE.test(asked)));
    if (!mine.length && !(but && F.languages.size)) return null;
    return { type: 'languages', orNone: 'None of your languages is in this list', text: mine.map((l) => (l.label ? `${l.name} (${l.label})` : l.name)).join(', '), items: mine.map((l) => make.text(l.name)), select: mine.length ? make.text(mine[0].name).select : () => null };
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 5. Short labels: "First name", "Veteran status", "Zip"
  // ═════════════════════════════════════════════════════════════════════════
  //
  // Each definition scores a field from its label, aria text, placeholder and
  // attributes. ORDER MATTERS: on equal scores the earlier one wins.
  //   exclude   words that rule the definition out
  //   only      the label may hold no other words than these: "External Auditor Job
  //             Title" is not the applicant's job title
  //   section   only inside an Education / Experience block; notSection the opposite
  //   yesno     only over a Yes / No choice or a single check box

  const TEXTISH = ['text', 'textarea', 'combobox', 'select', 'listbox'];
  const CHOICE = ['select', 'radio', 'combobox', 'listbox', 'checkbox', 'checkbox-group', 'text', 'textarea'];
  const YES_NO = ['checkbox', 'select', 'radio', 'combobox', 'listbox'];
  const STARTS = /\bstart(?:ed)?\b|^from\b|\b(?:date|month|year|dates|worked|employed|attended) from\b|\bemployment from$|\bfrom (?:date|month|year|mm)\b|\bbeg[iau]n|\bdate of joining\b|\bjoining date\b/;
  const ENDS = /\bend(?:ed)?\b|^to(?: (?:date|month|year|present|mm)\b|$)|\b(?:date|month|year|worked|employed|attended|job|school|work) to\b|\bemployment to$|\bto (?:date|month|year|mm)\b|\buntil\b|\bfinish/;
  const onlyWords = (list) => new RegExp(`^(?:(?:${('current currently most more recent recently latest last present previous prior past former first second third fourth fifth next 1st 2nd 3rd 4th 5th to no nr number your my the a an and or of at in for with if any is was name official legal ' + list).split(' ').join('|')}|\\d+)(?: |$))*$`);
  const onlyThese = (list) => new RegExp(`^(?:(?:${list.split(' ').join('|')})(?: |$))*$`);
  /** "I am currently working in this role", "To present": any other word makes it another question ("May we contact your current employer?"). */
  const GOES_ON = 'i am im is are this that it my your you the a an at in for with by to of on or and as if do does did check tick select box here where there currently current presently present still ongoing until till now date title work working employed employment employer job role position company organisation organization';
  const ONLY_TITLE = onlyWords('job title titles position positions role designation occupation professional employment employed work working business functional held hold company employer internal external what applicable');
  const ONLY_COMPANY = onlyWords('company companys employer employers organisation organization org organizations firm business employment job work working where place agency experience history school district');
  const ONLY_SCHOOL = onlyWords('high school schools university universities universitys college colleges institution institutions institute institutes academy educational education academic training attended attending graduated from where degree graduate undergraduate study establishment postgraduate undergrad grad candidate applicant');
  /** "Name and Location of School", "Employer name and address" in one box. */
  const nameAndPlace = (who) => new RegExp(`^(?:the )?names? (?:and )?(?:location|address|city(?: and)?(?: state)?) of (?:the |your )?(?:last )?(?:${who})|^(?:${who}) names? (?:and )?(?:location|address|city(?: and)?(?: state)?)$`);
  /** One box for both ends: "Dates of employment", "Years attended". */
  const BOTH_DATES = /^(?:the )?(?:(?:employment|attendance|work|job) )?(?:dates?|years?|period|time ?frame)(?: (?:of (?:employment|attendance|service|work|study)|employed|worked|attended|from (?:and )?to|there))?$|^(?:employment|attendance|study) (?:dates|period|years)$|^from (?:and )?to$|^start (?:and|to) end (?:dates?|year)$/;
  const DEFS = [
    { key: 'documents.coverLetterFile', kinds: ['file'], match: /cover(?:ing)? ?letter|motivation letter/ },
    { key: 'documents.resume', kinds: ['file'], match: /resume|\bcv\b|curriculum|lebenslauf/, exclude: /cover/ },
    { key: 'documents.coverLetterText', kinds: ['textarea'], match: /cover(?:ing)? ?letter|^letter of (?:interest|motivation|intent)$/ },

    { key: 'experience.current', section: 'experience', kinds: YES_NO, yesno: true, match: /\b(?:current|currently|present|presently|ongoing|still|(?:until|till|to) (?:now|date|present)|work(?:ing)? here)\b/, only: onlyThese(GOES_ON) },
    { key: 'experience.latest', section: 'experience', kinds: YES_NO, yesno: true, match: /^this is my (?:current or )?most recent (?:work experience|job|position|employer|employment|role)$/ },
    { key: 'experience.dates', section: 'experience', kinds: ['text'], match: BOTH_DATES, whole: true },
    { key: 'experience.startDate', section: 'experience', date: true, kinds: TEXTISH, match: STARTS },
    { key: 'experience.endDate', section: 'experience', date: true, kinds: TEXTISH, match: ENDS },
    { key: 'experience.companyPlace', section: 'experience', kinds: TEXTISH, match: nameAndPlace('company|employer|organi[sz]ation|business') },
    { key: 'experience.location', section: 'experience', kinds: TEXTISH, match: /location/ },
    { key: 'experience.city', section: 'experience', kinds: TEXTISH, match: /\bcity\b/ },
    { key: 'experience.description', section: 'experience', kinds: ['textarea', 'text'], match: /description|responsibilit|achievement|duties|summary|role details/ },
    { key: 'education.current', section: 'education', kinds: YES_NO, yesno: true, match: /\bcurrently (?:attend\w*|enrolled|studying|pursuing)\b|\bi (?:currently )?attend\b|\bpresent(?:ly)?\b|\bongoing\b|\bstill (?:attend\w*|enrolled|studying)\b/ },
    { key: 'education.completed', section: 'education', kinds: YES_NO, yesno: true, exclude: /honou?rs|laude|distinction|\brank/, match: /^(?:did you |have you |i )?graduated?\b|^(?:education|degree|studies|course|program(?:me)?)(?: \w+)? (?:not )?(?:completed|conferred|awarded|received|earned|obtained)\b|^(?:did you |have you )(?:complete|receive|earn|obtain|finish)/ },
    { key: 'education.dates', section: 'education', kinds: ['text'], match: BOTH_DATES, whole: true },
    { key: 'education.startDate', section: 'education', date: true, kinds: TEXTISH, match: STARTS },
    { key: 'education.endDate', section: 'education', date: true, kinds: TEXTISH, match: new RegExp(`${ENDS.source}|\\bgraduat(?:ion|ed|ing)\\b|completion|date (?:earned|received|conferred|awarded)`), exclude: /honou?rs|laude|distinction|\brank/ },
    { key: 'education.schoolPlace', section: 'education', kinds: TEXTISH, match: nameAndPlace('school|college|university|institution') },
    { key: 'education.location', section: 'education', kinds: TEXTISH, match: /location/ },
    { key: 'education.city', section: 'education', kinds: TEXTISH, match: /\bcity\b/ },
    { key: 'education.fieldOfStudy', section: 'education', kinds: TEXTISH, match: /^(?:program(?:me)?|course|subject|field|area)s?(?: name| title| of study| studied)?$/ },
    { key: 'education.gpa', section: 'education', kinds: TEXTISH, match: /^(?:overall |final |average |cumulative )*(?:grade|result|score|marks?)(?: average| achieved| obtained)?$/ },
    { key: 'education.degree', section: 'education', kinds: TEXTISH.concat('radio'), match: /^(?:education(?:al)?|academic|qualification) level(?: attained| obtained)?$|^level of education$/ },
    { key: 'education.schoolType', kinds: TEXTISH.concat('radio'), match: /\b(?:school|institution|institute|college) (?:type|level)\b|\btype of (?:school|institution|college)\b/ },

    // One line of a list of certificates or languages
    { key: 'certification.name', section: 'certification', kinds: TEXTISH, match: /^(?:(?:licen[cs]e|licensure|certificate|certification|credential) ?(?:and |or )?)+(?:name|title)?$|^name$/ },
    { key: 'certification.other', section: 'certification', kinds: TEXTISH, match: /\bissu(?:er|ing|ed by)\b/ }, // not in the profile
    { key: 'language.name', section: 'language', kinds: TEXTISH, match: /^(?:language(?: name)?|name)$/ },
    { key: 'language.native', section: 'language', kinds: YES_NO, yesno: true, match: /\b(?:native|fluent|mother tongue)\b/ },
    { key: 'language.level', section: 'language', kinds: TEXTISH.concat('radio'), match: /^(?:(?:overall|language|spoken|written|speaking|writing|reading|listening|verbal|oral|comprehension|proficiency|fluency|skill|ability|competenc[ey]|level|understanding)(?: (?:and|or))?(?: |$))+$/ },

    { key: 'personal.preferredName', kinds: TEXTISH, match: /preferred (?:first )?name|nick ?name|goes by|known as|chosen name/ },
    // Things a profile doesn't hold. Naming them keeps the look-alikes below from claiming the box.
    { key: 'personal.previousName', kinds: TEXTISH, match: /\b(?:maiden|previous|former|birth|other)\b(?: \w+){0,2} names?\b|\bnames? (?:previously|formerly) used\b/, exclude: /company|employer|\bschools? names?\b|file/ },
    { key: 'personal.suffix', kinds: TEXTISH, autocomplete: ['honorific-suffix'], match: /\bsuffix\b/ },
    // The school of today is not the one that is over. And who gave a degree, and when, is not the degree.
    { key: 'education.now', kinds: TEXTISH, match: /^(?:(?:name of )?(?:your|my) )?(?:current|present) (?:academic |educational )?(?:school|university|college|institut(?:ion|e))(?: name)?$/ },
    { key: 'education.school', kinds: TEXTISH, match: /^(?:name of (?:the )?)?(?:degree )?(?:receiving|awarding|granting|conferring) (?:school|university|college|institution)$/ },
    { key: 'education.graduation', kinds: TEXTISH, date: true, match: /\bdegree (?:(?:award(?:ed)?|conferral|conferred|received|earned|obtained|granted|completion|completed) )?(?:date|year)$|^(?:date|year) (?:of )?(?:(?:your|the) )?degree(?: (?:was )?(?:awarded|conferred|received|earned|obtained|granted|completed))?$/ },
    { key: 'address.county', kinds: TEXTISH, match: /\bcounty\b/ },

    { key: 'personal.fullName', kinds: TEXTISH, match: { test: (t) => namedParts(t).length > 1 } },
    { key: 'personal.firstName', kinds: TEXTISH, autocomplete: ['given-name'], match: /\bfirst name\b|\bgiven names?\b|\bfname\b|\bforenames?\b|\bfirst\b$/, exclude: /preferred|nick|last|middle|company|school|\bcounty\b/ },
    { key: 'personal.middleName', kinds: TEXTISH, autocomplete: ['additional-name'], match: /middle (?:name|initial)|^middle$|^m ?i$/ },
    { key: 'personal.lastName', kinds: TEXTISH, autocomplete: ['family-name'], match: /\blast names?\b|\bsurname\b|family name|\blname\b|\blast\b$/, exclude: /maiden|previous|former|\bother\b|\bsecond\b/ },
    { key: 'personal.fullName', kinds: TEXTISH, autocomplete: ['name'], match: /\bfull name\b|\blegal name\b|\byour name\b|^name$|candidate name|applicant name|^name (?:first and last|first last)/, exclude: /\bfirst\b|\blast\b|middle|company|school|employer|user ?name|signature|pronoun|nick|preferred/ },
    { key: 'personal.pronouns', kinds: CHOICE, match: /pronoun/ },
    { key: 'personal.salutation', kinds: ['select', 'radio', 'combobox', 'listbox', 'text'], notSection: ['education', 'experience'], match: /^salutation$|^honorific$|^name prefix$|^prefix$|^(?:your )?title$|\b(?:form|mode|style) of address$/ },

    { key: 'personal.email', kinds: TEXTISH, autocomplete: ['email'], types: ['email'], match: /\be ?mail\b/, exclude: /\bsubject\b|subscribe|newsletter|preference|universit|school|college|student|secondary|alternat|second\b/ },
    { key: 'personal.phoneAreaCode', kinds: TEXTISH, autocomplete: ['tel-area-code'], match: /\barea code\b/, exclude: /country/ },
    { key: 'personal.phoneExtension', kinds: TEXTISH, autocomplete: ['tel-extension'], match: /\b(?:tele)?phone (?:number )?ext(?:ension)?\b|^ext(?:ension)?(?: number)?\b/, exclude: /option|file|date|deadline/ },
    { key: 'personal.phoneCountryCode', kinds: TEXTISH, autocomplete: ['tel-country-code'], match: /country (?:phone |area )?code|dial(?:ing)? code|phone (?:country|prefix)|calling code|country region code/ },
    { key: 'personal.phoneType', kinds: ['select', 'listbox', 'combobox', 'radio'], match: /phone (?:device |number )?type|type of phone/ },
    { key: 'personal.phone', kinds: TEXTISH, autocomplete: ['tel', 'tel-national'], types: ['tel'], match: /\bphone|mobile|\bcell\b|telephone|contact number|^(?:e ?g |ex |example )?(?:1 )?\d{3} \d{3} \d{4}$/, exclude: /secondary|alternat|additional|second\b|code|extension|\bext\b|\btype\b|device|consent|text message|sms|preference/ },

    { key: 'address.line2', kinds: TEXTISH, autocomplete: ['address-line2'], match: /(?:address|street) ?(?:address )?(?:line )?(?:2|two)\b|\baddress cont\w*|\badditional address (?:line|info\w*|details?)\b|apartment|\bapt\b|suite|\bunit\b/, exclude: /duration|notice|period|salary|business|measure/ },
    { key: 'address.line1', kinds: TEXTISH, autocomplete: ['address-line1', 'street-address'], match: /address (?:line )?1|street|^address$|mailing address|home address|residential address|\baddress\b/, exclude: /e ?mail|ip address|web|url|line (?:[23]|two|three)\b|(?:address|street) ?[23]\b|\baddress cont\w*|\badditional address\b|\bcity\b|\bstate\b|\bzip\b|postal|country|\bcep\b|\bpin ?code\b|\beircode\b|\b(?:form|mode|style) of address\b|\btype\b|\b(?:years?|months?|long|length|time|since|distance|miles|moved?|dates?)\b/ },
    { key: 'address.houseNumber', kinds: TEXTISH, match: /^(?:house|street) (?:number|no|nr)$/ },
    { key: 'address.zipCity', kinds: TEXTISH, notSection: ['education', 'experience'], match: /^(?:zip|postal|post)(?: ?code)? (?:and |or )?(?:city|town)$/ },
    { key: 'address.cityZip', kinds: TEXTISH, notSection: ['education', 'experience'], match: /^(?:city|town) (?:and |or )?(?:zip|postal|post)(?: ?code)?$/ },
    { key: 'address.cityStateZip', kinds: TEXTISH, match: /\bcity (?:and |or )?(?:state|province)(?: (?:or )?province)? (?:and |or )?(?:zip|postal)/ },
    { key: 'address.cityState', kinds: TEXTISH, notSection: ['education', 'experience'], match: /^(?:(?:current|home|your|residence|enter) )*city (?:and |or )?(?:state|province)(?: (?:or |and )?(?:province|region|country))?$/ },
    { key: 'address.city', kinds: TEXTISH, autocomplete: ['address-level2'], match: /^location city$|\bcity\b|\btown\b|locality/, exclude: /\bhome ?town\b|ethnic|citizen|school|office|interview|\bcounty\b|\b(?:years?|months?|long|length|time|since|distance|moved?)\b/ },
    { key: 'address.state', kinds: TEXTISH, autocomplete: ['address-level1'], match: /\bstate\b|province|\bregion\b|prefecture/, exclude: /status|statement|licen|country region/ },
    { key: 'address.postalCode', kinds: TEXTISH, autocomplete: ['postal-code'], match: /\bzip\b|postal|post ?code|zip ?code|\bcep\b|\bpin ?code\b|\beircode\b/ },
    { key: 'address.country', kinds: TEXTISH, autocomplete: ['country', 'country-name'], match: /\bcountry\b|^location country$/, exclude: /code|phone|dial|citizen|authori|visa|sponsor|other than|outside|birth|passport/ },
    { key: 'personal.location', kinds: TEXTISH, notSection: ['education', 'experience'], match: /\blocation\b|city (?:and|,)? ?state/, exclude: /^location (?:country|city)$|preferred|desired|willing|relocat|office|job location|which location|tier|cost|interview/ },

    { key: 'links.linkedin', kinds: TEXTISH, match: /linked ?in|^professional profiles?$/ },
    { key: 'links.github', kinds: TEXTISH, match: /git ?hub/ },
    { key: 'links.twitter', kinds: TEXTISH, match: /twitter|^x$|\bx (?:profile|handle|url|com|account)\b/ },
    { key: 'links.portfolio', kinds: TEXTISH, match: /portfolio|dribbble|behance/ },
    { key: 'links.website', kinds: TEXTISH, types: ['url'], match: /website|personal (?:site|url|page)|\bblog\b|home ?page|^url$|other (?:link|url|website)|^links?$|\blinks?\b$/, exclude: /linked ?in|git ?hub|company|employer|naukri|scholar|publication|exchange|video|sample|example|exercise|article|\b(?:position|job|posting|vacancy|opening) (?:web ?site|url|link|home ?page)|\b(?:web ?site|url|link) (?:of|for|to) (?:the |this |your )?(?:position|job|posting|vacancy|opening)\b/ },

    { key: 'experience.company', kinds: TEXTISH, notSection: ['education'], match: /\bcompanys?\b|employer|organi[sz]ation|\borg\b/, only: ONLY_COMPANY, exclude: /website|url|size|why|hear about|related to|anyone|address|phone|contact|industry|\b(?:type|kind) of/ },
    { key: 'experience.title', kinds: ['text'], notSection: ['education', 'experience'], match: /^(?:professional |profile )?headline$/ },
    { key: 'experience.function', section: 'experience', kinds: ['text', 'combobox'], match: /^(?:job |your |main |position )?function$|^(?:functie|funktion|fonction|funcion)$/ },
    { key: 'experience.title', kinds: TEXTISH, notSection: ['education'], match: /job title|\btitle\b|position|\brole\b|designation|^occupation$/, only: ONLY_TITLE, exclude: /desired|applying|applied|preferred|which|interested|prefix|this (?:role|position)/ },
    { key: 'education.school', kinds: TEXTISH, match: /\bschools?\b|universit|college|institut(?:ion|e)s?\b|academy/, only: ONLY_SCHOOL, exclude: /\bdegree$|performance|\b(?:year|grade|type|level|kind) of|email/ },
    { key: 'education.fieldOfStudy', kinds: TEXTISH, match: /\bmajor\b|field of study|^(?:graduate|undergraduate|degree|academic) program(?:me)?$|discipline|concentration|area of study|specialization|degree field|course of study/, exclude: /second|(?<!^major (?:and |or )?)minor|double|other|additional/ },
    { key: 'education.highestDegree', kinds: TEXTISH.concat('radio'), match: /highest (?:\w+ ){0,4}(?:education|degree|qualification)|level of education|education level|educational? (?:attainment|qualification)/ },
    { key: 'education.degree', kinds: TEXTISH.concat('radio'), match: /\bdegree\b|qualification/, exclude: /field|discipline|major/ },
    { key: 'education.minor', kinds: TEXTISH, match: /\bminor\b/ },
    { key: 'education.gpa', kinds: TEXTISH, match: /\bgpa\b|grade point|\bcgpa\b|\bgrade ?average\b/ },
    { key: 'education.graduation', kinds: TEXTISH, date: true, match: /graduation|grad(?:uation)? year|year of graduation/, exclude: /high school/ },

    { key: 'skills.languages', kinds: [...TEXTISH, 'checkbox-group'], match: /^(?:foreign )?languages?$|languages? (?:do )?you speak|spoken languages?|language proficienc|languages? (?:spoken )?other than|language skills?|languages? (?:do you know|you are fluent)/ },
    { key: 'skills.technical', kinds: ['text', 'textarea', 'combobox'], match: /\bskills?\b|tech stack|programming languages/, exclude: /years|rate|how many|level|\bsoft\b/ },
    { key: 'skills.certifications', kinds: ['text', 'textarea'], match: /certifications?\b|certificates?\b/, exclude: /number|date|birth/ },
    { key: 'experience.totalYears', kinds: CHOICE, match: /^(?:total |overall )?(?:number of )?years (?:of )?(?:professional |relevant |industry |work |working |full.?time |total )*experience$|^total (?:work |professional )?experience$|^years of (?:work|professional) experience$|^experience (?:level|in years)$|^(?=.*\b(?:years?|total)\b)(?:(?:total|overall|your|relevant|professional|work|working|industry) )*experience(?: (?:in )?(?:total |number of )?years?)?$/ },

    { key: 'workAuth.sponsorship', kinds: CHOICE, match: /^(?:visa |work |immigration |requires? |need )*spons?orship(?: required| needed| status)?$/ },
    { key: 'workAuth.visaStatus', kinds: CHOICE, match: /visa (?:status|type)|immigration status|current visa|residency status|work(?:ing)? authori[sz]ation status/, exclude: /sponsor/ },
    { key: 'workAuth.authorized', kinds: CHOICE, match: /^(?:legally )?authori[sz]ed to work|^right to work|^eligible to work|^work authori[sz]ation$|^work eligibility$|^employment eligibility$|^legal right to work/, exclude: /sponsor/ },
    { key: 'workAuth.citizenship', kinds: CHOICE, match: /citizenship|nationality|citizen of/, exclude: /sponsor|authori|other|dual|second/ },
    { key: 'workAuth.clearance', kinds: CHOICE, match: /security clearance|clearance (?:level|status)|active clearance/, exclude: /elig|obtain/ },
    { key: 'prefs.over18', kinds: CHOICE, match: /\b(?:18|eighteen) (?:years|or older)|at least 18|of legal age/ },

    { key: 'prefs.salaryCurrency', kinds: TEXTISH, match: /salary currency|^currency$/ },
    { key: 'prefs.salaryPeriod', kinds: TEXTISH.concat('radio'), match: /\b(?:salary|pay|compensation|wages?|rate)\b(?: \w+)? (?:type|period|frequency|unit|basis|interval|schedule|time ?frame)\b|^payment (?:period|frequency)$/ },
    { key: 'prefs.salary', kinds: TEXTISH, match: /salary|compensation|financial expectations?|pay (?:expectation|range|requirement)|expected (?:pay|ctc)|desired pay|rate expectation/, exclude: /current|present|previous|last|past|equity|bonus|commission|history|currency|^(?!.*\b(?:desired?|expect\w*|target|minimum|required?|requested|preferred)\b).*\b(?:starting|beginning|ending|final|leaving|highest|earned|drawn|paid)\b/ },
    { key: 'prefs.noticeUnit', kinds: TEXTISH.concat('radio'), match: /^(?:duration|notice(?: period)?) (?:unit|type|period type)s?$/ },
    { key: 'prefs.notice', kinds: TEXTISH, match: /notice period|^notice (?:is )?(?:required|needed)\b/, exclude: /comment|compete/ },
    { key: 'prefs.earliestStart', kinds: TEXTISH, date: true, notSection: ['education', 'experience'], match: /earliest start|available to start|availability date|\bstart date\b|date available|available from/, exclude: /employment start|contract|project|\b(?:current|present|previous|former|prior) (?:job|role|position|employer|company)\b/ },
    { key: 'prefs.relocate', kinds: CHOICE, match: /^(?:willing(?:ness)? to |open to |able to )?relocat(?:e|ion|ing)(?: preference)?$/ },
    { key: 'screening.travelShare', kinds: CHOICE, match: /^(?:(?:percentage|percent|amount|frequency) of )?(?:willing(?:ness)? to |ability to |able to )?travel(?:l?ing)?(?: (?:percentage|percent|preference|availability|amount|frequency|willingness))?$/ },
    { key: 'screening.workplace', kinds: ['select', 'radio', 'combobox', 'listbox', 'checkbox-group'], notSection: ['education', 'experience'], match: /^(?:(?:preferred|desired|ideal|your|my) )*(?:(?:work(?:ing|place)?|job|office|remote) )(?:arrangement|setting|environment|location type|style|model|mode|type|preference|location preference)s?$/ },
    { key: 'prefs.employmentType', kinds: ['select', 'radio', 'combobox', 'listbox', 'checkbox-group', 'text'], notSection: ['education', 'experience'], match: /^(?:(?:preferred|desired|requested|your) )*(?:employment|job|work|position|contract) (?:type|status|basis)(?: (?:desired|preferred|sought|requested|wanted))?$|^type of (?:employment|work|position|contract)(?: (?:desired|preferred|sought|requested|wanted))?$/, exclude: /current|visa|authori/ },
    { key: 'prefs.source', kinds: CHOICE, match: /referral source|source of (?:application|referral)|^how did you hear|^(?:application |candidate |job )?source(?: type)?$|heard about (?:us|this)/ },
    { key: 'personal.timeZone', kinds: CHOICE, match: /^(?:your |current |home )?time ?zone$/ },
    { key: 'today', kinds: TEXTISH, date: true, match: /^(?:todays? date|current date|date signed|date of (?:application|signature)|todays date of application)$/ },
  ];
  const DEF_BY_KEY = new Map(DEFS.map((d) => [d.key, d]));
  const WEIGHTS = { label: 5, aria: 4, placeholder: 3, attrs: 3, context: 2 };

  /** The person or thing a label is about is not the applicant, or the value is a secret. */
  /** Someone else's facts, however the question is worded. */
  const FAMILY = /\b(?:parents?|guardians?|mothers?(?! tongue)|fathers?|spouses?|emergency contact|next of kin)\b/;
  const TECHNICAL = /\b(?:uid|uuid|guid|utm\w*|gclid|fbclid|tracking|session id|campaign id|token)\b|^search$|^(?:job )?(?:search|keywords?)(?: (?:by|for|jobs?|our|all|roles?|openings?|positions?|vacanc\w+|keywords?|location|title|terms?)\b.*)?$|^(?:select|choose|change|switch) (?:your |the |site |page )*language\b|^(?:find|filter|browse) (?:an? |your )?(?:next )?(?:jobs?|roles?|careers?|by)\b/;
  const NOT_ME = /\b(?:emergency|references?|referees?|referr\w*|supervisors?|managers?|recruiter|recommenders?|recipients?|spouse|parents?|guardian|dependents?|beneficiar\w*|next of kin|agency|hiring|interviewer)\b|\bshare with\b(?! us)|\b(?:send|share|forward|e ?mail) (?:this|the) (?:job|position|page|opening|posting|link|vacancy)\b/;
  /** Roles that are jobs as well: somebody else only beside a name, a number or an address. */
  const PEOPLE = 'friends?|doctors?|physicians?|dentists?|lawyers?|attorneys?|landlords?|neighbou?rs?|colleagues?|co ?workers?|boss|wife|husband|partners?|brothers?|sisters?|sons?|daughters?|roommates?|supervisors?|managers?|references?|referees?|recommenders?|recipients?|writers?|evaluators?|advis[eo]rs?|principals?|superintendents?|deans?|chair(?:s|person|man|woman)?|professors?|teachers?|instructors?|trainers?|mentors?|coach(?:es)?|counsell?ors?|representatives?|witness(?:es)?|contact persons?|hr|human resources';
  const THEIR_DATA = new RegExp(`\\b(?:${PEOPLE})\\b.{0,12}\\b(?:phone|mobile|e ?mail|names?|address|number|contact|title)\\b|\\b(?:phone|mobile|e ?mail|names?|address|number)\\b (?:of|for your) (?:(?:your|the|a|an|my) )?(?:\\w+ )?(?:${PEOPLE})\\b`);
  /** "The plumber's phone number", in the words of the page. */
  const THEIR_OWN = /\b(?!(?:applicant|candidate|employee|student|intern|participant|volunteer|user|member|person|individual|respondent|seeker|driver|employer|company|organi[sz]ation|school|university|college|institution|institute|firm|business|job|position|role|what|who|how|where|that|here|there|let)s?')[a-z]{3,}(?:'s|s') (?:[\w-]+ )?(?:e-?mail|phone|telephone|mobile|contact|name|address|title)\b/i;
  /** "Employer address", "Phone number of your school": theirs. */
  const THEIRS = /\b(?:employers?|company|organi[sz]ation|school|university|college|institution|firm)\b(?: \w+){0,2} (?:address|street|phone|telephone|fax|e ?mail|zip|postal|postcode|city|town|state|province|country|county|location|web ?site|url|home ?page)\b|\b(?:address|phone|telephone|fax|e ?mail|zip|postal code|city|town|state|province|country|county|location|web ?site|url|home ?page)\b(?: \w+){0,2} (?:of|at|where) (?:your |the |my )?(?:\w+ ){0,2}(?:employers?|company|school|university|college|institution|organi[sz]ation|firm)\b/;
  const aboutOthers = (a) => THEIR_DATA.test(a.t) || THEIR_OWN.test(a.raw);
  /** The heading right above a box with a bare label: "Supervisor" in the block of a job, "Recommender 1", "Add new contact". */
  const THEIR_BLOCK = /^(?:(?:add|new|another) )+contact$|^(?:your |the )?(?:recommenders?|referees?|references?|recipients?|evaluators?|immediate supervisors?|emergency contacts?)(?: (?:information|details|\d))*$/;
  const THEIR_LINES = new RegExp(`^(?:(?:your|name of|immediate|direct|current|last|former) )*(?:${PEOPLE})(?: (?:information|details|contact|\\d))*$`);
  function underOthers(field, q) {
    const head = norm(String(field.intro ?? '').split('\n').find((l) => norm(l) && norm(l) !== q.all));
    return words(q.all) <= 3 && (THEIR_BLOCK.test(head) || (!!ENTRY[field.section] && THEIR_LINES.test(head)));
  }

  const anyOf = (...parts) => new RegExp(parts.join('|'));
  /** Papers, money, birth and ways to sign in: never typed, never remembered, never sent anywhere. */
  const SECRET = anyOf(
    // signing in
    '^pin$|\\bpin (?:number|code)\\b|\\b(?:password|passcode|captcha|otp|fingerprint|latitude|longitude)\\b|\\b(?:security|verification|confirmation|access|authentication|activation|log ?in|sign ?in|one time|e ?mail|sms|text|digit) codes?\\b|\\bcode (?:(?:that |which )?we |you (?:got|received)|from your)\\b|\\b(?:ip|mac) address\\b|\\bpets? (?:\\w+ )?name\\b|\\bname of your (?:first )?pet\\b',
    // a code they were just sent
    '\\b(?:one time|single use|e ?mail|sms|text(?: message)?|authentication|confirmation|log ?in|sign in) code\\b|\\botp\\b|\\benter (?:the |your )?(?:\\d digit )?code\\b|\\bcode (?:\\w+ ){0,3}(?:sent|texted|e ?mailed|received)\\b|\\bcode from (?:the |your )?(?:text|sms|e ?mail|message|authenticator|app)\\b|\\b(?:sent|texted|e ?mailed) (?:\\w+ ){0,3}code\\b',
    '\\b(?:bestatigungs|verifizierungs|sicherheits|einmal|verificatie|beveiligings)code\\b|\\b(?:code|codigo|codice) d[ei] (?:verifica\\w*|confirma\\w*|conferma|validation|securite|seguridad|seguranca|sicurezza)\\b',
    // papers and their numbers
    '\\bssn\\b|\\bsocial (?:security|insurance)\\b|\\blast (?:4|four)(?: digits)? of (?:your |the )?social\\b|\\bnational (?:id|insurance)\\b|\\btax (?:id|number|payer|file)\\b|\\blicen[cs]e (?:number|no)\\b|\\bdriv\\w+ licen[cs]e (?:number|no|state|country|class|expir\\w*)\\b',
    '\\bpassport (?:number|no|country|city|state|place|issu\\w*|expir\\w*)\\b|\\bvisa (?:number|no)\\b|\\balien (?:registration|number|no)\\b|\\buscis\\b|\\b(?:city|state|country|place) of issue\\b|\\bissuing (?:city|state|country)\\b',
    '^(?:(?:government|national|state|personal|citizen|identity|identification|resident|residence|voter|military|your|valid) )*id(?: (?:number|no|card))?$|\\bidentification number\\b|\\bidentity (?:card|document)\\b',
    '\\b(?:aadhaa?r|cnic|nicop|emirates id|iqama|nric|bsn|burgerservicenummer|steuer ?id\\w*|steuernummer|sozialversicherungs\\w*|personalausweis\\w*|securite sociale|codice fiscale|cpf|curp|pesel|personnummer)\\b|\\bpan (?:card|number|no)\\b|\\bpersonnal? id(?:entity)? (?:number|code)\\b',
    // money
    '\\biban\\b|\\bbank (?:account|name|details|number|branch|address|city|code)\\b|\\baccount (?:number|holder)\\b|\\b(?:routing|debit card|card) number\\b|\\bsort code\\b|\\bswift code\\b|\\b(?:cvv|cvc)\\b|\\bname on (?:the |your )?card\\b|(?<!green )\\bcard ?holder\\b|\\bcredit card\\b(?! (?:industry|products?|process\\w*|portfolio|experience|sales|business|fraud|compan\\w*))|\\bwallet address\\b|\\b(?:bitcoin|crypto|btc) (?:wallet|address)\\b|\\bbilling (?:address|zip|postal|city|state|country|name|street|phone|e ?mail)\\b',
    // names
    '\\bmaiden\\b|\\bpronunciation\\b|\\bpronounced?\\b|\\bphonetic\\w*');
  /** The same as a bare label over a box to type in; over Yes / No it is only asked whether there is one. */
  const PAPERS = /^(?:(?:your|valid|current) )?(?:drivers? licen[cs]e|driving licen[cs]e|passport|pan|fin|visa|green card|residence permit)$/;
  /** Birth, except for the sex or gender given then, and "citizen by birth". */
  const ofBirth = (t) => /\b(?:births?|birth(?:day|date|place)|born|dob)\b/.test(t.replace(/\b(?:sex|gender)\b.{0,40}\bbirth\b|\bbirth ?(?:sex|gender|assigned)\b|\bassigned (?:\w+ ){0,3}at birth\b|\bby birth\b/g, ' '));
  const isSecret = (t, kind) => SECRET.test(t) || ofBirth(t) || (PAPERS.test(t) && ['text', 'textarea'].includes(kind));

  /** Health, belief, family, age and background, wherever no standing answer of the profile fits: private. */
  const PERSONAL = anyOf(
    '\\bhealth (?:condition|problem|issue|history|status)s?\\b|\\bmedical (?:condition|history|problem|issue)s?\\b|\\blong ?term (?:illness|condition)|\\ballerg\\w*|\\bpregnan\\w*|\\b(?:do|are|have) you .{0,20}\\bsmok(?:e|er|ing|ed)\\b(?! (?:test|detector|alarm))|^smoker$|\\bvaccinat\\w*|\\bimmuni[sz]ation|\\bblood (?:type|group)\\b|^(?:your )?(?:height|weight)$|\\bneuro ?di\\w+',
    '\\breligio\\w*|\\bcreed\\b|\\bpolitical (?:party|affiliation|opinion|view|belief)s?\\b|(?<!credit )\\bunion member\\w*|\\bmember of (?:an? |any )?(?:trade |labou?r )?union\\b',
    '\\b(?:marital|civil|family) status\\b|\\bare you (?:single|married|divorced)\\b|\\bdo you have (?:any )?(?:\\w+ )?(?:children|kids|dependants|dependents)\\b|\\b(?:number of|how many) (?:children|kids|dependants|dependents)\\b|^(?:children|dependants|dependents)$|\\bcaring responsibilit\\w*|\\bcare ?giver\\b|\\bcarer\\b',
    '^(?:your |current )?age(?: (?:range|group|bracket|band|category))?$|\\bhow old are you\\b|\\b(?:what is )?your (?:current )?age\\b(?! (?:group|range)s? (?:experience|taught))|\\bgeneration do you\\b|\\bfirst generation (?:college|university|student|immigrant|american)',
    '\\b(?:person|people|woman|women|man|men) of colou?r\\b|\\bvisible minorit\\w*|\\braciali[sz]ed\\b|\\bbipoc\\b|\\bindigenous\\b|\\baboriginal\\b|\\btorres strait\\b|\\bfirst nations\\b|\\binuit\\b|\\bfirst in your family\\b|\\bfree school meals\\b|\\bhousehold earner\\b|\\bsocio ?economic\\b|\\bbetween the ages of 11 and 1[0-9]\\b');
  /** The applicant's record. Their own answer may be used again; nobody else may give it. */
  const RECORD = anyOf(
    '\\barrest\\w*|\\bconvict\\w*|\\bfelon\\w*|\\bmisdemeanou?rs?\\b|\\bcriminal (?:record|histor|charge|offen|conviction|background|proceeding|matter)\\w*|\\boffen[cs]es?\\b|\\bguilty\\b|\\bno contest\\b|\\bnolo\\b|\\bparole\\b|\\bprobation\\b(?! period)|\\bincarcerat\\w*|\\bd[uw]i\\b|\\bsex(?:ual)? offen\\w*',
    '\\bdriving (?:record|history|offen\\w*|convict\\w*)|\\bmoving violations?\\b|\\btraffic (?:violation|offen)\\w*|\\blicen[cs]e (?:\\w+ ){0,3}(?:suspended|revoked)|\\b(?:suspended|revoked) (?:\\w+ ){0,3}licen[cs]e',
    '\\bdebar\\w*|\\bexcluded (?:from|by)\\b|\\b(?:subject|subjected|been) .{0,30}\\bsanction\\w*|\\bdisciplined\\b|\\bdisciplinary (?:action|proceeding|measure)s?\\b|\\bbankrupt\\w*|\\binsolven\\w*|\\bpolitically exposed\\b|\\b(?:committed|accused of|charged with|involved in) (?:\\w+ ){0,3}fraud\\b|\\bunder (?:\\w+ ){0,2}investigation\\b|\\bprevent you from working with\\b',
    '\\b(?:been|were|was|ever) (?:\\w+ ){0,3}(?:fired|dismissed|discharged|terminated|let go|laid off|asked to (?:resign|leave))\\b|\\basked to (?:resign|leave)\\b|\\binvoluntar\\w*\\b|\\bdrug (?:tests?|screen\\w*)\\b|\\billegal (?:drugs|substances)\\b|\\bcontrolled substances?\\b');

  /** Score a definition against a field's signals. 0 = not this. */
  function scoreDef(def, sig) {
    if (def.kinds && !def.kinds.includes(sig.kind)) return 0;
    if (def.whole && (sig.oneOfTwo || !/^(?:text)?$/.test(sig.type))) return 0; // one of two boxes under this name
    if (def.section && sig.section !== def.section) return 0;
    if (def.notSection?.includes(sig.section)) return 0;
    if (def.yesno && !sig.yesno) return 0;
    if (def.only && sig.label && !def.only.test(sig.label)) return 0;
    if (sig.autocomplete && def.autocomplete?.some((a) => sig.autocomplete.split(/\s+/).at(-1) === a)) return 100;
    let score = 0;
    for (const [source, weight] of Object.entries(WEIGHTS)) {
      const t = sig[source];
      if (!t) continue;
      if (def.exclude?.test(t)) { if (source === 'label' || source === 'aria') return 0; continue; }
      if (def.match.test(t)) score += weight;
    }
    // Date parts carry their meaning on the wrapper ("formField-startDate"); "Month"/"Year" confirms it.
    if (def.date && score > 0 && /\b(?:month|year|date|day|mm|yyyy)\b/.test(`${sig.label} ${sig.aria} ${sig.placeholder} ${sig.attrs}`)) score += 2;
    if (def.types?.includes(sig.type) && (score > 0 || !sig.label)) score += 3;
    return score;
  }
  function bestDef(sig, min) {
    let hit = null, top = 0;
    for (const def of DEFS) { const s = scoreDef(def, sig); if (s >= min && s > top) { hit = def; top = s; } }
    return hit && { def: hit, score: top };
  }
  /** "Type", "Per year", "Please enter": printed words that say nothing of their own. */
  const SAYS_NOTHING = onlyThese('please enter type select choose pick fill in your you the an or and of this here below above field box answer text input value entry contact details information info name number address date year month day time per hour week amount minimum maximum min max required optional option bitte eingeben wahlen auswahlen auswahl typ art nummer betrag choisir selectionner choisissez numero montant seleccionar seleccione elegir tipo selecionar selecione scegli seleziona kies selecteer soort bedrag');
  const READ_HERE = /^(?:en|de|fr|es|nl|it|pt)\b/i;
  /** May the name, the id and the autocomplete of a box tell what it wants? Only when nothing printed does: a form often has them from another one. */
  const unread = (sig) => !!sig.label && sig.explicit !== false && !SAYS_NOTHING.test(sig.label) && (!/[a-z0-9]/.test(sig.label) || !READ_HERE.test(sig.lang || 'en'));
  const mute = (sig) => sig.explicit === false || !/[a-z]/.test(sig.label) || SAYS_NOTHING.test(sig.label) || unread(sig);
  /** "Name" and "Address" head several boxes: which part a box is only its hint can tell. */
  const HEADS_PARTS = /^(?:personal\.fullName|address\.line1)$/;
  function matchDef(sig, min = 3) {
    const hit = bestDef(sig, min);
    // Sites get `autocomplete` wrong (a box labelled "Phone" marked as e-mail): a printed label that clearly names something else counts.
    if (!hit || hit.score < 100 || !sig.label || sig.explicit === false) return hit;
    const said = bestDef({ ...sig, autocomplete: '', aria: '', placeholder: '', attrs: '', context: '' }, 5);
    if (!said) return mute(sig) ? { ...hit, guessed: unread(sig) } : null;
    if (said.def.key === hit.def.key || (HEADS_PARTS.test(said.def.key) && said.def.key.split('.')[0] === hit.def.key.split('.')[0] && /^(?:(?:your|full|legal|current|home|mailing) )*(?:name|address)$/.test(sig.label))) return hit;
    return said;
  }

  /** The same label in other languages. Only whole labels are translated, never words inside a sentence. */
  const TRANSLATED = {
    'first name': '名|名字|이름|имя|الاسم الأول|שם פרטי|isim|vorname|vornamen|prenom|prenoms|nombre|nombres|primer nombre|primeiro nome|nome|voornaam|voornamen|fornavn|fornamn|etunimi|imie|jmeno|ad|adi',
    'middle name': 'mittlerer name|zweiter vorname|deuxieme prenom|second prenom|segundo nombre|tweede voornaam|secondo nome|segundo nome|nome do meio|mellomnavn|mellemnavn|mellannamn',
    'last name': '姓|姓氏|성|фамилия|اسم العائلة|الاسم الأخير|שם משפחה|nachname|familienname|zuname|nom|nom de famille|apellido|apellidos|sobrenome|apelido|cognome|achternaam|familienaam|etternavn|efternavn|efternamn|sukunimi|nazwisko|prijmeni|soyad|soyadi|primer apellido',
    'full name': '氏名|お名前|姓名|성명|фио|полное имя|الاسم الكامل|vollstandiger name|vor und nachname|vorname und nachname|vor und zuname|nom complet|nom et prenom|prenom et nom|nombre completo|nombre y apellidos|nome completo|nome e cognome|volledige naam|imie i nazwisko|ad soyad',
    'preferred name': '希望名|ニックネーム|rufname|prenom usuel|nom d usage|nombre preferido',
    email: 'メール|メールアドレス|電子メール|電子メールアドレス|eメール|邮箱|电子邮箱|电子邮件|電子郵件|電子信箱|이메일|이메일 주소|электронная почта|эл почта|البريد الإلكتروني|אימייל|דואל|adresse courriel|e mail adresse|email adresse|mail|adresse e mail|adresse email|adresse mail|adresse electronique|courriel|correo|correo electronico|direccion de correo electronico|endereco de e mail|indirizzo e mail|indirizzo email|e mailadres|emailadres|adres e mail|e posta|e post|epost|epostadresse|epostadress|e postadresse|e postadress|mailadresse|e mailadresse|email adres|email adresi|sahkoposti|sahkopostiosoite|direccion de email',
    phone: '電話|電話番号|携帯電話|携帯番号|电话|电话号码|手机|手机号|手机号码|手機|전화|전화번호|휴대폰|휴대폰 번호|연락처|телефон|номер телефона|мобильный телефон|رقم الهاتف|الهاتف|رقم الجوال|טלפון|telefon|telefonnummer|handynummer|mobilnummer|handy|rufnummer|telephone|numero de telephone|telephone portable|telefono|numero de telefono|telefono movil|movil|celular|telefone|telemovel|numero di telefono|cellulare|telefoonnummer|telefoon|mobiel nummer|mobiel|numer telefonu|puhelinnumero|puhelin|mobil|mobilnr|mobiltelefon|mobiltelefonnummer|mobilfunknummer|mobile telefoon|mobiele telefoon|gsm|gsm nummer|portable|telephone mobile|mobiltlf|matkapuhelin|matkapuhelinnumero|telefono celular|numero de celular|numero de movil|telefono cellulare|numero di cellulare|telefone celular|telefon komorkowy|numer telefonu komorkowego|telefono movil',
    'area code': 'vorwahl|ortsvorwahl|netnummer|ddd',
    'phone country code': 'landervorwahl|landesvorwahl|landervorwahlnummer|vorwahl land|landerkennzahl|landeskennzahl|internationale vorwahl|prefijo|prefijo telefonico|prefijo del pais|codigo de pais|codigo pais|indicatif|indicatif telephonique|indicatif pays|indicatif du pays|prefisso internazionale|prefisso del paese|landcode|landnummer|landekode|landkode|codigo do pais|ddi',
    address: '住所|現住所|地址|주소|адрес|العنوان|כתובת|adresse|anschrift|strasse|strasse und hausnummer|strasse hausnummer|strasse nr|direccion|calle|endereco|rua|indirizzo|via|adres|straat|straat en huisnummer|adresse postale|rue|adress',
    'address line 2': 'adresszusatz|adresszeile 2|adressezusatz|complement d adresse|complement adresse|complemento|complemento de direccion|complemento de la direccion|complemento de endereco|complemento do endereco|adresregel 2|complemento indirizzo|dati aggiuntivi indirizzo',
    'house number': 'hausnummer|haus nr|hausnr|huisnummer|huisnr|numero civico|n civico|civico|numero de casa|numero da casa',
    city: '市区町村|城市|도시|город|المدينة|עיר|stadt|ort|wohnort|ville|ciudad|cidade|localidade|citta|stad|woonplaats|plaats|by|miasto|miejscowosc|kaupunki|sehir|poblacion|municipio|commune|gemeente|comune|poststed|postort|var bor du|hvor bor du|hvor bor du henne',
    'postal code': '郵便番号|邮编|邮政编码|우편번호|индекс|почтовый индекс|الرمز البريدي|plz|postleitzahl|code postal|codigo postal|cep|cap|codice postale|kod pocztowy|postnummer|postinumero|posta kodu|postnr|cp|c p',
    'zip and city': 'postnr by|postnr og by|postnummer by|postnummer og by|postnr sted|postnr og sted|postnummer og sted|postnr ort|postnummer ort|postnummer och ort|plz ort|plz und ort|plz wohnort|plz stadt|postleitzahl ort|postleitzahl und ort|code postal ville|code postal et ville|cp ville|cp et ville|codigo postal ciudad|codigo postal y ciudad|codigo postal y poblacion|cp y poblacion|postcode plaats|postcode en plaats|postcode woonplaats|postcode en woonplaats|cap citta|cap e citta|cap localita|codigo postal cidade|codigo postal e cidade|cep cidade|cep e cidade|codigo postal e localidade',
    'city and zip code': 'ort plz|ort und plz|stadt plz|wohnort plz|ville code postal|ville et code postal|ciudad y codigo postal|citta e cap|plaats en postcode|cidade e cep',
    location: 'localisation|ubicacion|localizacion|localizacao|localizzazione',
    country: '国|国家|國家|국가|страна|البلد|الدولة|מדינה|land|pays|pays de residence|pais|pais de residencia|paese|kraj|maa|ulke|land des wohnsitzes|wohnsitzland',
    state: '都道府県|省|省份|область|регион|bundesland|bundesstaat|us bundesstaat|us staat|bundesland kanton|bundesland region|kanton|provincia|estado|provincie|region|departement|comunidad autonoma',
    resume: '履歴書|レジュメ|职务经历书|職務経歴書|简历|履歷|이력서|резюме|السيرة الذاتية|קורות חיים|lebenslauf|lebenslauf cv|cv lebenslauf|cv curriculum vitae|curriculum vitae|curriculum|curriculo|hoja de vida|zyciorys|votre cv|ihr lebenslauf',
    'cover letter': 'soknadstekst|personligt brev|personlig brev|ansogning|skriv inn soknadstekst i dette feltet|カバーレター|送付状|求职信|求職信|커버레터|сопроводительное письмо|خطاب التغطية|מכתב מקדים|anschreiben|motivationsschreiben|bewerbungsschreiben|lettre de motivation|carta de presentacion|carta de motivacion|carta de apresentacao|lettera di presentazione|lettera di motivazione|motivatiebrief|sollicitatiebrief|list motywacyjny|personligt brev|motiverad ansokan|texte de motivation',
    'desired salary': '希望年収|希望給与|期望薪资|期望薪資|희망연봉|желаемая зарплата|gehaltsvorstellung|gehaltsvorstellungen|gehaltswunsch|gehaltserwartung|wunschgehalt|jahresgehalt brutto|pretentions salariales|salaire souhaite|remuneration souhaitee|expectativa salarial|expectativas salariales|pretension salarial|pretensao salarial|aspettativa salariale|ral desiderata|salarisindicatie|salariswens|gewenst salaris|oczekiwania finansowe|loneansprak|lohnvorstellung|lohnvorstellungen|bruttojahresgehalt|gewunschtes gehalt|gewunschter lohn|gewunschtes jahresgehalt',
    'earliest start date': 'nar kan du tiltre stillingen|nar kan du tiltre|nar kan du borja|nar kan du begynne|hvornar kan du starte|hvornar kan du tiltraede|kiedy mozesz zaczac|eintrittsdatum|eintrittstermin|fruhester eintrittstermin|fruhestmoglicher eintrittstermin|fruhestmogliches eintrittsdatum|verfugbar ab|verfugbarkeit|startdatum|date de disponibilite|disponibilite|disponible a partir du|fecha de incorporacion|fecha de disponibilidad|disponibilidad|data de inicio|disponibilidade|data di inizio|disponibilita|beschikbaar vanaf|beschikbaarheid|gewenste startdatum|eintritt|eintritt ab|eintritt per|fruhester eintritt|fruhestmoglicher eintritt|moglicher eintritt|gewunschter eintritt|moglicher eintrittstermin|gewunschter eintrittstermin|mogliches eintrittsdatum|gewunschtes eintrittsdatum|fruhestes eintrittsdatum|fruhestmoglicher beginn|fruhester beginn|moglicher beginn|gewunschter beginn|fruhestmoglicher starttermin|fruhester starttermin|moglicher starttermin|gewunschter starttermin|fruhestmogliches startdatum|gewunschtes startdatum|fruhester arbeitsbeginn|date de debut souhaitee|date d entree souhaitee|date d entree possible|date de prise de poste souhaitee|date de debut possible|fecha de inicio deseada|fecha posible de incorporacion|fecha de incorporacion deseada|gewenste ingangsdatum|mogelijke startdatum|vroegste startdatum|data di inizio desiderata|data di inizio possibile|data de inicio pretendida|data de inicio desejada|data disponivel para inicio|nar ar du tillganglig|nar er du tilgjengelig|disponibilites|od kiedy mozesz rozpoczac z nami wspolprace|od kiedy mozesz rozpoczac prace|data mozliwego rozpoczecia pracy|kiedy mozesz rozpoczac prace',
    'notice period': 'oppsigelsestid|opsigelsesvarsel|opsigelse|kundigungsfrist|preavis|duree de preavis|periodo de preaviso|preaviso|aviso previo|preavviso|periodo di preavviso|opzegtermijn|okres wypowiedzenia|uppsagningstid',
    nationality: 'staatsangehorigkeit|nationalitat|nationalite|nacionalidad|nacionalidade|nazionalita|nationaliteit|staatsburgerschaft|narodowosc|nationalitaten|staatsangehorigkeiten|nationalites|nacionalidades|nationaliteiten',
    'years of work experience': 'totalt antall ar arbeidserfaring|antall ar arbeidserfaring|antall ar med arbeidserfaring|antal ars erhvervserfaring|antal ars erfaring|antal ar arbetslivserfarenhet|antal ars arbetslivserfarenhet|anos de experiencia|anos de experiencia profissional|annees d experience|jahre berufserfahrung|berufserfahrung in jahren|jaren werkervaring|aantal jaren werkervaring|anni di esperienza|niveau d experience',
    source: 'hvor sa du stillingen utlyst|var hittade du annonsen|hvor fant du annonsen|hvor fandt du annoncen|hvor fikk du vite om denne stillingen|hvor fikk du vite om stillingen|hvordan fikk du vite om stillingen|hvor har du hort om stillingen|hvor horte du om stillingen|hvordan horte du om stillingen|hvor sa du stillingen|var hittade du tjansten|hur fick du reda pa tjansten|hur hittade du tjansten|quelle|kanal|bewerbungskanal|aufmerksam geworden durch|aufmerksam geworden uber|aufmerksam durch|fuente|bron|fonte|hur fick du information om tjansten|skad o nas wiesz|skad wiesz o naszej ofercie',
    gender: 'geschlecht|genre|sexe|genero|sexo|genere|sesso|geslacht|plec|kon|kjonn|kjoenn|koen|sukupuoli|com qual genero voce se identifica|identite de genre|identidade de genero|identidad de genero|geschlechtsidentitat|konsidentitet',
    salutation: 'anrede|civilite|tratamiento|aanhef|titolo di cortesia',
    website: 'webseite|homepage|site web|sitio web|pagina web|sito web|site internet|url personal|url pessoal|url personnelle',
    linkedin: 'linkedin profil|profil linkedin|perfil de linkedin|perfil do linkedin|profilo linkedin|linkedin profiel',
    company: 'arbetsgivare|arbeidsgiver|arbejdsgiver|firma|pracodawca|nazwa firmy|tyonantaja|nom de lentreprise|nom de l entreprise|nom de la societe|societe|name des unternehmens|firmenname|nombre de la empresa|nome da empresa|nome azienda|nome dellazienda|bedrijfsnaam|naam bedrijf|unternehmen|firma|arbeitgeber|entreprise|employeur|empresa|azienda|bedrijf|werkgever|unternehmensname|nombre de empresa|nombre del empleador',
    'current employer': 'navaerende arbeidsgiver|navaerende arbejdsgiver|nuvarande arbetsgivare|aktueller arbeitgeber|derzeitiger arbeitgeber|jetziger arbeitgeber|momentaner arbeitgeber|gegenwartiger arbeitgeber|aktuelles unternehmen|derzeitiges unternehmen|aktuelle firma|employeur actuel|entreprise actuelle|societe actuelle|empleador actual|empresa actual|huidige werkgever|huidig bedrijf|datore di lavoro attuale|azienda attuale|societa attuale|empregador atual|empresa atual|nome da empresa atual',
    'job title': 'befattning|stillingstittel|stillingsbetegnelse|yrkestittel|stanowisko|berufsbezeichnung|position|stellenbezeichnung|poste|intitule du poste|puesto|cargo|ruolo|posizione|functie',
    'current job title': 'navaerende stilling|nuvarande befattning|nuvarande tjanst|aktuelle position|derzeitige position|jetzige position|aktuelle tatigkeit|derzeitige tatigkeit|aktuelle funktion|derzeitige funktion|poste actuel|fonction actuelle|intitule du poste actuel|puesto actual|cargo actual|huidige functie|ruolo attuale|posizione attuale|mansione attuale|cargo atual|funcao atual',
    school: 'skole|studiested|skole studiested|larosate|skola|uddannelsessted|laerested|hochschule|universitat|schule|ecole|universite|etablissement|universidad|escuela|universidade|universita|scuola|school naam|universiteit',
    degree: 'grad|examen|abschluss|diplome|titulo|titulacion|grau|titolo di studio|laurea|diploma',
    'highest level of education': 'vilken ar din hogsta avslutade utbildning|hogsta utbildning|hogsta avslutade utbildning|hoyeste utdanning|hoyeste fullforte utdanning|hojeste uddannelse|hvad er din hojeste uddannelse|bildungsabschluss|hochster abschluss|hochster bildungsabschluss|hochster studienabschluss|studienabschluss|hochschulabschluss|ausbildungsabschluss|bildungsgrad|bildungsniveau|bildungsstand|niveau d etudes|niveau d etude|niveau de formation|diplome le plus eleve|dernier diplome obtenu|nivel de estudios|nivel de formacion|nivel educativo|nivel academico|maximo nivel de estudios|opleidingsniveau|hoogste opleiding|hoogst genoten opleiding|livello di istruzione|livello di studi|escolaridade|nivel de escolaridade|grau de escolaridade|nivel de instrucao|habilitacoes literarias|utdanningsniva|uddannelsesniveau|utbildningsniva',
    'field of study': 'fagomrade|studieretning|inriktning|amnesomrade|fagretning|studiengang|studienfach|fachrichtung|domaine d etudes|area de estudio|curso|campo di studi|studierichting|studienrichtung|studienschwerpunkt|fachbereich|domaine d etude|filiere|specialite|area de estudios|area de estudo|especialidad|opleidingsrichting|area di studio|area de formacao',
    '': 'titel|titre|akademischer titel',
  };
  /** "nom d'usage" loses its apostrophe and becomes "nom dusage". */
  const glued = (w) => w.replace(/\b([dl]|qu|jusqu) (?=[aeiouh])/g, '$1');
  const TRANSLATION = new Map(Object.entries(TRANSLATED).flatMap(([en, list]) => list.split('|').flatMap((w) => [[norm(w), en], [glued(norm(w)), en]])));
  const translate = (t) => (TRANSLATION.has(t) ? { label: TRANSLATION.get(t), foreign: true } : { label: t, foreign: false });
  /** Words that mean one thing beside a job or a school and another in the rest of a form. */
  const PART = { start: 'debut|beginn|start|inicio|comienzo|inizio|aanvang', end: 'fin|ende|einde|eind|termino|finalizacion|fine|cierre' };
  const PIECE = { month: 'mois|monat|mes|mese|maand', year: 'annee|jahr|ano|anno|jaar', date: 'date|datum|fecha|data' };
  /** "Pågående anställning", "Actualmente trabajo aquí", "Emprego atual": the box to tick beside the job of today. */
  const GOES_ON_ABROAD = /^(?:pagaende anstallning|(?:emprego|trabalho) atual|(?:empleo|trabajo) actual|poste (?:occupe )?actuellement(?: occupe)?|poste occupe actuellement|(?:actualmente )?trabajo aqui(?: actualmente)?|(?:atualmente )?trabalho aqui(?: atualmente)?|je travaille (?:actuellement )?ici(?: actuellement)?|jeg (?:jobber|arbeider|arbejder) (?:her )?(?:fortsatt|fremdeles|stadig|na|nu)(?: her)?|jag (?:arbetar|jobbar) (?:fortfarande |nu )?har(?: fortfarande)?|ich arbeite (?:derzeit|aktuell|noch|momentan) hier|(?:aktuelle|derzeitige) (?:beschaftigung|anstellung)|lavoro attuale|(?:attualmente )?lavoro qui(?: attualmente)?|huidige baan|ik werk hier (?:nog|momenteel)|obecnie (?:tu |tutaj )?pracuje(?: tu| tutaj)?)$/;
  function translateEntry(t, section) {
    if (section === 'experience' && /^(?:titre|titel|titulo|titolo|intitule)(?: (?:du|de|del|der|van) (?:l )?(?:poste|puesto|cargo|stelle|posizione|functie|emploi|lemploi))?$/.test(t)) return 'job title';
    if (section === 'education' && /^(?:titre|titel|titulo|titolo)$/.test(t)) return 'degree';
    if (section === 'education' && /^centro(?: (?:de estudios|educativo|de formacion))?$/.test(t)) return 'school';
    if (section === 'experience' && GOES_ON_ABROAD.test(t)) return 'currently working here';
    if (/^(?:von|vom|desde|dal|vanaf|depuis|de)$/.test(t)) return 'start date';
    if (/^(?:bis|hasta|al|tot|jusqua|jusqu a|ate)$/.test(t)) return 'end date';
    for (const [side, ends] of Object.entries(PART)) for (const [piece, words] of Object.entries(PIECE)) if (new RegExp(`^(?:${words})(?: (?:de|du|des|d|di|del|der|van|do))? ?(?:${ends})$|^(?:${ends})s?(?:${words})$`).test(t)) return `${side} ${piece}`;
    return new RegExp(`^(?:(?:de|du|d|di|del|da) )?(?:${PART.start})$`).test(t) ? 'start date' : new RegExp(`^(?:(?:de|du|d|di|del|da) )?(?:${PART.end})$`).test(t) ? 'end date' : '';
  }
  const HEARD_ABROAD = /wie (?:sind|bist|haben|hast) (?:sie|du) .{0,40}(?:aufmerksam|erfahren|gefunden)|\b(?:stelle|position|stellenanzeige|unternehmen|uns) (?:\w+ )?aufmerksam (?:geworden|gemacht)\b|\bwurde (?:\w+ ){1,5}aufmerksam\b|\b(?:von|uber) (?:uns|dem unternehmen|ihrem unternehmen|(?:der|dieser|ihrer) (?:stelle|firma)) .{0,40}\berfahren\b|woher kennen|comment avez vous (?:entendu|connu|trouve|decouvert|eu connaissance)|como (?:voce )?(?:nos conocio|conocio|(?:nos )?has conocido|te enteraste|te has enterado|se entero|supiste|ficou sabendo|soube|conheceu)|come (?:hai|ha|sei|e) (?:saputo|conosciuto|trovato|venut[oa] a conoscenza)|hoe (?:heb|ben|bent|heeft) (?:je|u) .{0,30}(?:gehoord|gevonden|terecht)|skad dowiedzial/;

  /** "Wie viele Jahre Berufserfahrung bringst du insgesamt mit?": years of work, with nothing that narrows them down to one field or skill. */
  const YEARS_ABROAD = new RegExp(`^(?:${[
    '(?:combien d ?|nombre d ?|nb d ?)?annees d ?experience(?: (?:professionnelles?|de travail|totales?|pertinentes?|cumulees?|avez vous|as tu|possedez vous|justifiez vous|au total|en tout))*',
    '(?:cuantos |numero de |total de )?anos de experiencia(?: (?:laboral|profesional|profissional|de trabajo|de trabalho|relevante|total|tienes|tiene|posee|tem|voce tem|possui|voce possui|en total|no total|ao todo))*',
    'quantos anos de experiencia(?: (?:profissional|de trabalho|relevante|total|voce tem|tem|voce possui|possui|no total|ao todo))*',
    '(?:quanti |numero di )?anni di esperienza(?: (?:lavorativa|professionale|totali|rilevante|hai|ha|possiedi|in totale))*',
    '(?:wie viele |anzahl (?:der |an )?)?jahren? (?:(?:an|relevante[rn]?|einschlagige[rn]?|gesamte[rn]?) )*(?:berufserfahrung|arbeitserfahrung|berufspraxis)(?: (?:hast du|haben sie|bringst du|bringen sie|besitzt du|besitzen sie|insgesamt|gesamt|bereits|aktuell|mit))*',
    '(?:berufserfahrung|arbeitserfahrung)(?: insgesamt| gesamt)?(?: in)? jahren?',
    '(?:hoeveel |aantal )?ja(?:ar|ren) (?:relevante )?(?:werkervaring|ervaring)(?: (?:heb je|heeft u|in totaal))*',
    '(?:(?:hur|hvor) mang[ae] |antall? )?ars? (?:relevant )?(?:arbetslivserfarenhet|arbetserfarenhet|yrkeserfarenhet|erfarenhet|erhvervserfaring|arbejdserfaring|arbeidserfaring|yrkeserfaring|erfaring)(?: (?:har du|totalt|i alt))*',
    '(?:ile |liczba )?lat doswiadczenia(?: (?:zawodowego|posiadasz|masz|[lł]acznie))*',
  ].join('|')})$`);
  const PAY = '(?:\\w*gehalts?\\w*|\\w*lohn\\w*|\\w*entgelt\\w*|vergutung\\w*|\\w*salaris\\w*|salair\\w*|salari\\w*|sueldo|remunerac\\w*|remuneration|retribuzione|stipendio|ral|wynagrodzeni\\w*)';
  const WISHED = '(?:\\w*vorstellung\\w*|\\w*wunsch\\w*|\\w*erwartung\\w*|\\w*wens\\w*|gewenste?|verwacht\\w*|salarisindicatie|souhait\\w*|desir\\w*|desead\\w*|desejad\\w*|desiderat\\w*|attendue?|pretenti\\w*|pretensi\\w*|pretensa\\w*|pretensoes|pretendid\\w*|expectativ\\w*|esperad\\w*|aspirac\\w*|aspettativ\\w*|oczekiwan\\w*)';
  const PAID_NOW = '(?:huidige?|aktuell\\w*|derzeitig\\w*|momentan\\w*|gegenwartig\\w*|bisherig\\w*|letzte[sn]?|actuel\\w*|actual(?:es)?|atua(?:l|is)|attual\\w*|dernier|ultimo)';

  /** Whole questions in other languages, as the English label or question they stand for. Anything about the right to work stays with the applicant. */
  const IN_ENGLISH = [
    [/\b(?:arbeitserlaubnis|aufenthalts\w*|visum|visa|gerechtigd|werkvergunning|autorise\w*|permiso|permesso|permis de travail)\b/, null],
    [/\b(?:geburtsdatum|geburtstag|geboortedatum|date de naissance|fecha de nacimiento|data di nascita|data de nascimento|data urodzenia|fodelsedatum|fodselsdato|syntymaaika)\b/, 'date of birth'],
    [/\b(?:kundigungsfrist|opzegtermijn|preavis|preaviso|preavviso|uppsagningstid|okres wypowiedzenia)\b/, 'notice period'],
    [/\b(?:bekreft|bekrafta|bekraeft|gjenta|upprepa|gentag|\w*wiederhol\w*|bestatig\w*|confirm\w*|bevestig\w*|conferma\w*|repetir|repita|repite|repetez|herhaal)\b.*\b(?:e ?mail\w*|e ?post\w*|courriel|correo)\b|\be ?mail\w*(?: adresse)? (?:wiederholen|bestatigen|herhalen|bevestigen)\b/, 'confirm email'],
    [/\b(?:wie ?viel|combien|cuanto|quanto|hoeveel)\b(?!.*\b(?:aktuell|derzeit|momentan|zurzeit|actuellement|actualmente|ahora|atualmente|attualmente|nu|momenteel|gagnez|verdient|verdienst)\b).*\b(?:verdienen|gagner|ganar|guadagnare|ganhar)\b/, 'desired salary'],
    [new RegExp(`^(?=.*\\b${PAY}\\b)(?=.*\\b${WISHED}\\b)|^(?!.*\\b${PAID_NOW}\\b).*\\bjahresgehalt\\b`), 'desired salary'],
    [/^(?:wann|ab wann|per wanneer|wanneer|vanaf wanneer|quand|cuando|a partir de|quando|zu wann|fruhest\w*)\b.*\b(?:beginnen|anfangen|starten|verfugbar|einsteigen|eintreten|beschikbaar|commencer|disponib\w*|empezar|incorporar\w*|comecar|iniziare)\b/, 'earliest start date'],
    [/\b(?:hochste[rns]?|hoogste|plus haut|mas alto|maior|piu alto)\b.*\b(?:bildungsabschluss|abschluss|ausbildung|opleiding\w*|diploma|diplome|niveau d ?etudes|nivel (?:de estudios|academico|educativo)|titolo)\b/, 'highest level of education'],
    [/^(?:in |dans |a )?(?:welke[rns]?|welche[rns]?|que|quelle|en que|em que|in quale) (?:stad|plaats|stadt|ort|ville|ciudad|cidade|citta)\b.*\b(?:woon\w*|wohn\w*|habite\w*|vive\w*|reside\w*|mora|abit\w*|vis)\b|^(?:waar woon je|waar woont u|wo wohnst du|wo wohnen sie|ou habite\w*)/, 'city'],
  ];
  /** "Wohnst du aktuell in Deutschland?" → "Do you live in Deutschland?" */
  const LIVES_IN = /\b(?:wohnst|wohnen|wohnhaft|woon|woont|woonachtig|wonend|lebst|leben|habite[sz]?|vives?|reside[sn]?|residente|moras?|abiti|abita|mieszkasz)\b.{0,40}\b(?:in|en|au|aux|no|na|em|w)\b\s+(.{3,40}?)\s*\?*$/i;
  const YOURS = /^(?:bitte |(?:ihre?|deine?|meine?|votre|vos|ton|ta|mon|ma|su|tu|mi|(?:o |a )?(?:seu|sua|meu|minha)|uw|je|jouw|mijn|(?:il |la )?(?:tuo|tua|suo|sua|mio|mia)) )+/;
  /** What people answer with yes or no, in the languages read here: [the words, the question in English]. */
  const ASKED_ABROAD = [
    [/\bumzugsbereit(?:schaft)?\b|\bbereit\w*\b.*\b(?:umzuziehen|umzug)\b|\b(?:prete?|dispose[e]?|ouverte?)\b.*\bdemenager\b|\b(?:dispuest[oa]|disponib\w*)\b.*\b(?:cambi\w* de residencia|traslad\w*|reubica\w*|mudar\w*)\b|\bbereid\w*\b.*\bverhui\w+\b|\b(?:dispost[oa]|disponibil\w*)\b.*\btrasferi\w+\b|\b(?:dispost[oa]|disponive\w*|disponibilidade)\b.*\b(?:mudar|mudanca)\b/, 'Are you willing to relocate?'],
    [/^reisebereit(?:schaft)?$|^reisbereidheid$|\b(?:disponib\w*|dispuest[oa]|dispost[oa]|prete?|bereid|bereit) (?:\w+ )?(?:viajar|viagens|viaggiare|trasferte|voyager|deplacements|reizen|reisen)\b/, 'Are you willing to travel?'],
    [/^(?:haben sie |hast du |besteht |liegt )?(?:eine )?schwerbehinderung(?: vorhanden| vor)?$|^schwerbehindert$/, 'Do you have a severe disability?'],
    [/^(?:tienes|tiene|possui|voce possui|tem|voce tem) (?:alguna |algun tipo de |uma |alguma )?(?:discapacidad|deficiencia)$|\bsituation de handicap\b|^heb (?:je|u) een (?:arbeids)?beperking$|^hai (?:una |qualche )?disabilita$|^(?:voce )?e (?:uma )?pessoa com deficiencia$|^(?:eres|es) una persona con discapacidad$/, 'Do you have a disability?'],
    [/^(?:sind sie |bist du )?volljahrig$|^etes vous majeure?$|^eres mayor de edad$|^es (?:usted )?mayor de edad$|^sei maggiorenne$|^e maior de idade$/, 'Are you at least 18 years old?'],
    // "Aktuell Acme-Mitarbeiter?", "Avez-vous déjà travaillé chez nous ?": only about this company; any other name is another question
    [/^(?:sind sie |bist du |ich bin )?(?:aktuell|derzeit|momentan|zurzeit|bereits|schon)\b.*\b(?:mitarbeiter\w*|angestellte\w*|beschaftigt)\b/, 'Are you currently employed at this company?', true],
    [/^(?:haben sie|hast du|waren sie|warst du|war|ich habe|ich war)\b.*\b(?:schon|bereits|jemals|fruher)\b.*\b(?:gearbeitet|beschaftigt|tatig|angestellt)$|^avez vous deja travaille\b|^(?:ya )?has trabajado (?:anteriormente|antes|alguna vez|previamente)\b|^(?:heb je|heeft u) (?:ooit |al )?(?:eerder|eens|ooit)\b.*\bgewerkt$|^hai gia lavorato\b|^(?:voce )?ja trabalhou\b/, 'Have you ever worked for this company?', true],
  ];
  /** "Haben Sie das 18. Lebensjahr vollendet?", "¿Tienes más de 18 años?", "Ben je 18 jaar of ouder?" */
  const AGE_ABROAD = /\b(1[4-9]|2[01]) (?:jahre alt|jahre oder alter|ans (?:ou plus|revolus)|jaar of ouder|anni compiuti|anos o mas|anos ou mais)\b|\b(?:mas de|mayor de|al menos|mais de|maior de|piu di|almeno|plus de|au moins|minstens|ouder dan|mindestens|alter als) (1[4-9]|2[01]) (?:anos|anni|ans|jaar|jahre)$/;
  const NOT_ABROAD = /\b(?:nicht|kein\w*|nie|niemals|noch|unter|junger|zwischen|pas|jamais|moins|entre|no|nunca|menos|niet|geen|nooit|jonger|onder|tussen|non|mai|meno|nao)\b/;
  const OUR_COMPANY = /\b(?:uns|unsere[rmns]?|dem unternehmen|der firma|diesem unternehmen|nous|notre|nuestra|nosotros|ons|onze?|noi|nostra|nossa|conosco|esta empresa|questa azienda|deze organisatie)\b|^ich bin bereits mitarbeiter\w*(?: in)?$/;
  /** "Englischkenntnisse", "Niveau d'anglais", "Nivel de inglés": the languages by their names in the languages read here. */
  const SKILL_IN = /^(?:(?:gute |ihre |deine )?(?:kenntnisse|sprachkenntnisse|sprachniveau|niveau|kennis|beheersing|taalniveau|connaissances?|maitrise|nivel|conocimientos?|dominio|livello|conoscenza|conhecimentos?|jezyk|znajomosc(?: jezyka)?)(?: (?:in|in der sprache|van het|van|de l|de|d|du|del|della|dell|di|do|da|en|em))? )(\p{L}+)$|^(\p{L}+?)(?: ?sprach)? ?(?:kenntnisse|niveau|kennis)$/u;
  const SPOKEN = 'en es fr de it pt nl ar zh ja ko hi ur bn pa gu mr ta te ru pl uk cs sk hu ro bg hr sr sl el tr he fa sv no da fi is et lv lt ca vi th id ms sw af'.split(' ');
  const spokenNames = (lang) => { const names = new Intl.DisplayNames([lang], { type: 'language' }); return SPOKEN.map((code) => names.of(code)); };
  let tongues = null;
  function tongue(word) {
    tongues ??= new Map(['de', 'fr', 'es', 'nl', 'it', 'pt', 'pl'].flatMap((lang) => spokenNames(lang).map((name, i) => [norm(name), spokenNames('en')[i]])));
    return tongues.get(word) ?? tongues.get(word.replace(/^(?:dell|[dl])(?=[aeiouh])/, '')) ?? null;
  }
  /** "Wie lautet Ihre Telefonnummer?", "Quelle est votre adresse ?", "Bitte geben Sie Ihre E-Mail-Adresse ein": the thing itself is left. */
  const ASKS_FOR = /^(?:bitte |s il vous plait |por favor |per favore )?(?:wie (?:lautet|ist|heisst)|was ist|geben sie|gib|nennen sie(?: uns)?|quel(?:le)?s? (?:est|sont)|(?:veuillez )?(?:indique[rz]|saisir|saisissez|entre[rz]|renseigne[rz])|cual(?:es)? (?:es|son)|introdu(?:ce|zca|cir)|escrib[aei]r?|indi(?:ca|que|car)|ingres[ae]r?|qual e|quais sao|informe|insira|digite|escreva|wat is|vul|geef|inserisc[ia]|inserire|indic[ah]i?|scrivi) (?=.)/;
  const HAS_ONE = /^(?:haben sie|hast du|(?:avez vous|as tu)|tienes|tiene|hai|heb (?:je|u)|heeft u|voce tem|tem) (?:(?:ein\w*|une?|una|een|um|uma) )?/;
  /** Any other sentence in one of these languages: a word it shares with English proves nothing. */
  const SENTENCE_ABROAD = new RegExp('^(?:en|a|de|por|para|con) que\\b|^(?:(?:in|an|auf|fur|bei|mit|von|aus|seit|ab|dans|en|a|de|pour|sur|por|para|con|da|per|op|naar|voor|met|bij) )?(?:wo|wie|wer|wann|warum|wieso|woher|wohin|welche[mnrs]?|ou|quand|comment|pourquoi|combien|quel(?:le)?s?|donde|cuando|como|cual(?:es)?|quien|cuant[oa]s?|onde|quando|qual[ei]?|quais|quant[oaie]s?|dove|perche|waar|wanneer|hoe|welke?|waarom)\\b' +
    '|^(?:haben|hast|sind|bist|konnen|mochten|mochtest|kennen|kennst|avez|etes|souhaitez|pouvez|tienes?|eres|puedes?|hai|puoi|heb|heeft|ben je|kun|voce)\\b|\\b(?:sie|vous|usted(?:es)?|voce|uns|unsere[mnrs]?|notre|nuestr[ao]s?|nossa?)\\b');
  function inEnglish(raw, t, all, company, printed) {
    const thing = t.replace(ASKS_FOR, '').replace(YOURS, '').replace(ASKS_FOR.test(t) ? / (?:ein|an|mit|in|op)$/ : '', '');
    const known = TRANSLATION.get(t.replace(/ 1$/, '')) ?? TRANSLATION.get(thing);
    if (known != null) return known;
    const link = HAS_ONE.test(t) && TRANSLATION.get(t.replace(HAS_ONE, ''));
    if (/^(?:linkedin|website)$/.test(link)) return link;
    const ordinal = /\b(1[4-9]|2[01])\. ?lebensjahr\b/i.exec(printed); // its number is easily taken for the number of the question
    if (ordinal && /vollendet(?: habe)?$/.test(t) && !NOT_ABROAD.test(t)) return `Are you at least ${ordinal[1]} years old?`;
    const skill = SKILL_IN.exec(thing) ?? SKILL_IN.exec(t), spoken = skill && tongue(skill[1] ?? skill[2]);
    if (spoken) return `${spoken} skills`;
    if (!NOT_ABROAD.test(t)) {
      const age = AGE_ABROAD.exec(t), theirs = norm(company).split(' ').find((w) => w.length > 2);
      if (age) return `Are you at least ${age[1] ?? age[2]} years old?`;
      const yesNo = ASKED_ABROAD.find(([rx, , ours]) => rx.test(t) && (!ours || OUR_COMPANY.test(t) || (theirs && ` ${t} `.includes(` ${theirs} `))));
      if (yesNo) return yesNo[1];
    }
    if (YEARS_ABROAD.test(t) || YEARS_ABROAD.test(all)) return 'How many years of professional experience do you have?';
    const hit = IN_ENGLISH.find(([rx]) => rx.test(t));
    if (hit) return hit[1];
    const where = LIVES_IN.exec(raw);
    return where && Places.find(where[1]).length ? `Do you currently live in ${where[1]}?` : null;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 6. Questions that ask for a piece of information
  // ═════════════════════════════════════════════════════════════════════════

  const HEARD = /\b(?:how|where)\b.{0,24}\b(?:hear|heard|learn|learned|learnt|find out|found out|become aware|became aware|(?:get|got|come|came) to know (?=about|of|us))\b.{0,16}\b(?:about|of|this|our|us)\b|\b(?:how|where)\b.{0,20}\b(?:find|found|discover(?:ed)?|come across|came across|see|saw)\b.{0,16}\b(?:us|this|our|the (?:job|role|position|opening|company|posting|ad|vacancy)|job|role|position)\b|^how (?:did|were) you (?:hear|referred|get (?:here|to (?:us|this (?:page|site|job))|referred|in touch))|where was the job|\bwhere did you (?:first )?(?:locate|spot|notice)\b|^i (?:became aware|heard|learned|learnt|found out) (?:of|about) (?:this|the|your|our)\b/;
  const LIVES_WHERE = /\bwhere (?:\w+ ){0,3}?you (?:\w+ ){0,4}?(?:live|living|based|located|reside|residing|situated|work(?:ing)? (?:from|out of)|working)\b|^from where\b|\bwhere (?:is|are) your (?:\w+ ){0,4}(?:home|residence|located|location|address)\b|\b(?:what|which) (?:location|(?:metro\w* )?area|metro\w*|region) (?:\w+ ){0,4}you (?:\w+ ){0,4}(?:live|based|located|reside|residing|work(?:ing)? (?:from|out of))\b|^(?:your |my )?(?:current |present |home |primary |physical |work )?(?:work )?location(?: city)?$|^location city$/;
  const RESIDENCE = /\b(?:live|living|based|located|reside|residing|residence|resident|home|address|working|work|employment|current|currently)\b/;

  /** "Desired Salary Type", "Notice period unit": how the amount beside it is counted. */
  const UNIT_OF = /^(?:\w+ ){0,2}(?:salary|pay|compensation|wages?|rate|payment|notice|duration)(?: (?:period|expectations?|requirements?|amount|min(?:imum)?|max(?:imum)?))? (?:type|period|frequency|unit|basis|interval|time ?frame)s?$(?<!notice period)/;
  /** "State where employer is located" */
  const THEIR_PLACE = /\b(?:employer|company|organi[sz]ation|school|university|college|institution|firm)(?: (?:is|was))? (?:located|based|situated)\b/;
  /** What a "What/Which/Where…" question or a "Please provide…" request is after. Returns { key, at, answer, … } | { leave } | null. */
  function infoAsked(a, q, F, field) {
    const t = a.t, all = q.all;
    const moving = /\b(?:move|moving|relocat\w*)\b/.test(t.replace(/\b(?:career|job) moves?\b/g, ' ')); // "… out of the state you live in": not where, but whether
    if (HEARD.test(t) && /\bwhy\b|\bwhat (?:you|interests?|excites?)\b/.test(t)) return { leave: 'several questions' };
    if (HEARD.test(t) || HEARD_ABROAD.test(t) || (/\b(?:heard|hear|learned|learnt|found out) (?:about|of) (?:us|this|our|the)\b/.test(t) && !/^what\b.{0,12}\b(?:have|did|do) you\b/.test(t))) return { key: 'prefs.source' };

    // Names
    if (/\bany other names?\b|\bname you go by\b/.test(all) && !/\b(?:previous|former|maiden|legal|employ\w*|company)\b/.test(all)) return F.p.personal.preferredName ? { key: 'personal.preferredName' } : { leave: 'optional' };
    if (/\bprefer(?:red)?\b.{0,40}\bnames?\b|\bnames?\b.{0,40}\b(?:prefer|like us to|go by|be called|be referred|known as)\b|(?:should|would|can|may|do) (?:we|you|i)\b.{0,24}\b(?:call you|address you|be called|be addressed|go by)|\bnick ?name\b/.test(t)) {
      if (/\b(?:legal|different)\b/.test(a.cond) && !F.p.personal.preferredName) return { leave: 'optional' };
      if (/\b(?:last|surname|family)\b/.test(t) && !/\bfirst\b|\bfull\b/.test(t)) return /different/.test(all) ? { leave: 'optional' } : { key: 'personal.lastName' };
      return { key: /\bfull\b|first (?:and )?last|first name last name|\band last\b/.test(all) ? 'personal.preferredFullName' : 'personal.preferredName' };
    }

    // Where someone works or lives; since when, only they know
    if (/^(?:(?:the|your|total|approximate) )*(?:how (?:long|many (?:years|months))|(?:number|amount|length) of (?:years|months|time)|years|months|time (?:at|in)|since when|distance)\b(?!.*\bexperience\b)/.test(t) && /\b(?:address|city|town|state|country|location|residence|home|lived?|living|resid\w+)\b/.test(t)) return { leave: 'applicant' };
    if (/\bwhere (?:do|are|have|did) you (?:(?:most recently|currently|presently|last) )*(?:work|working|worked|employed)\b(?! (?:from|out|remote))/.test(t)) return { key: 'experience.company', index: 0 };
    if (/\b(?:best|contact|preferred|right) (?:contact )?number\b|\bnumber (?:to|where we can|we can) (?:reach|contact|call)\b/.test(t)) return { key: 'personal.phone' };
    if (/\btime ?zone\b/.test(t) && !/\b(?:hours|overlap|able|can|willing|prefer\w*)\b/.test(t)) return { key: 'personal.timeZone' };
    if (LIVES_WHERE.test(t) && !/\bapply|\bposted|\bprevious|did you|worked\b/.test(t)) return { key: 'personal.location' };
    if (/\baddress\b/.test(t) && !/e ?mail|\bweb|\bip address|\burl\b/.test(t) && (/\b(?:full|complete)\b|\bwork(?:ing)? from\b|from which you/.test(t) || /\bcity\b.*\b(?:state|zip|postal)/.test(all))) return { key: 'address.full' };
    if (moving || THEIRS.test(t) || THEIR_PLACE.test(t)) return null;
    if (/\bcity\b.{0,24}\b(?:country|state|province|region)\b|\b(?:country|state)\b.{0,12}\bcity\b/.test(t) && (RESIDENCE.test(t) || /\b(?:plan|intend|will you)\b/.test(t)) && !WISH.test(t) && !/\baddress\b|\bif (?:you|not)\b/.test(t)) return { key: 'personal.location' };
    if (/\bcountr(?:y|ies)\b/.test(t) && !/\bcit(?:y|ies) or\b/.test(t)) {
      if (/\bcitizen\w*|\bnationality|\bpassport/.test(t)) return /other than|additional|second|\ball\b|dual/.test(t) ? { leave: 'unclear' } : { key: 'workAuth.citizenship' };
      if (/\bright to work\b|authori[sz]ed to work|eligible to work/.test(t) && !/require|need|sponsor/.test(t)) return { key: 'workAuth.countries' };
      if (/\bright to work|authori[sz]ed|\bcountries\b|previously|visited|born|birth/.test(t) && !/\b(?:seeking to work|anticipate working|plan to work|intend to work)\b/.test(t)) return { leave: 'unclear' };
      if (RESIDENCE.test(t) || /seeking|anticipate|plan|intend/.test(t)) return { key: 'address.country' };
    }
    if (/\b(?:state|province)\b/.test(t) && /\b(?:live|living|based|located|reside|residing|residence|residency|home|current|currently|perform work|work from|working from|(?:will|plan to|intend to) (?:be )?work(?:ing)?)\b/.test(t) && !/licen/.test(t)) return { key: 'address.state' };
    if (/\bcit(?:y|ies)\b/.test(t) && /\b(?:live|living|based|located|reside|residing|residence|home|current)\b/.test(t)) return { key: 'address.city' };
    if (/\b(?:nationality|citizenship)\b|^(?:your )?(?:nationalities|citizenships)$/.test(t) && !/other|second|dual|additional/.test(t)) return { key: 'workAuth.citizenship' };

    // Work rights by basis: "What is your visa status?", "source of your right to work"
    if (/\b(?:visa|immigration|right to work|work authori[sz]ation|work permit|residency)\b.{0,24}\b(?:status|type|category|best describes|applies)\b|^what is your (?:current )?(?:right to work|work(?:ing)? (?:rights|authori[sz]ation|eligibility))\b|\b(?:source|basis) of your (?:right|authori[sz]ation)|\b(?:current|what|which) visa\b|status in the (?:location|country)/.test(t)) {
      const where = jurisdiction(q.raw, F, field.env ?? {});
      if (!where.ok) return { leave: 'elsewhere', key: 'workAuth.visaStatus', why: where.reason };
      if (/\bvisa (?:type|category)|\btype of visa|\bwhich visa/.test(t) && ['citizen', 'resident'].includes(F.visa)) return { notMe: true };
      return { key: 'workAuth.visaStatus', basis: true };
    }
    if (/\bclearances?\b/.test(t) && !/elig|obtain|willing|able to/.test(t)) return { key: 'workAuth.clearance' };

    // Money and dates
    if (/\btravel\b/.test(t) && /\b(?:how (?:much|often)|percent\w*|what amount)\b/.test(t) && READY.test(t)) return { key: 'screening.travelShare' };
    if (/\b(?:work(?:ing|place)?) (?:arrangements?|settings?|environments?|models?|types?|styles?)\b/.test(t) && /\b(?:prefer\w*|open to|looking for|interested in|ideal|desired?|comfortable|best suits?)\b/.test(t)) return { key: 'screening.workplace' };
    if (/\b(?:type|kind) of (?:employment|work|position|contract|role|job)\b/.test(t) && /\b(?:looking for|seeking|interested in|prefer\w*|desired?|want|open to)\b/.test(t)) return { key: 'prefs.employmentType' };
    if (/\b(?:full ?time|part ?time)\b.{0,12}\bor\b.{0,12}\b(?:full ?time|part ?time)\b/.test(t) && /\b(?:looking for|seeking|interested in|prefer\w*|want|applying)\b/.test(t)) return { key: 'prefs.employmentType' };
    if (F.p.preferences?.currentSalary && /\b(?:current|present)\b.{0,24}\b(?:salary|compensation|pay|ctc|remuneration|wages?|earnings)\b/.test(t) && !/\b(?:expect\w*|bonus\w*|variable|equity|commissions?|stock|currency|reason\w*|leaving|why|period|frequency|employer|history|benefits?)\b/.test(t)) return { key: 'prefs.currentSalary', at: { raw: all } };
    const pay = t.replace(/\b(?:including|include|incl|excluding|excl|before|plus) (?:(?:base|bonus(?:es)?|benefits|commissions?|equity|and|or|any|the|your|salary|pay|variable) ?)+/g, ' '); // "… including base and bonus"
    if (UNIT_OF.test(t)) return { key: /\bnotice|^duration/.test(t) ? 'prefs.noticeUnit' : 'prefs.salaryPeriod' };
    if (/^how much (?:money )?(?:would|do|are) you (?:like|want|hop(?:e|ing)|wish|expect(?:ing)?|looking) to (?:earn|make|be paid)\b/.test(t)) return { key: 'prefs.salary', at: { raw: all } };
    if (/\b(?:salary|compensation|pay|ctc|remuneration|wage|earnings|rate)\b/.test(pay) && /\b(?:expect\w*|desired|target\w*|required?|requirements?|preferred|ideal|looking for|seeking|range|minimum|hope|hoping|asking)\b/.test(t)
      && !/\b(?:current|present)(?:ly)?\b(?! (?:\w+ )?(?:salary |compensation |pay )?expectations?)|\b(?:past|previous|last|equity|bonus|commission|variable|stock|accept|listed|comfortable)\b/.test(pay)) return { key: 'prefs.salary', at: { raw: all } };
    if (/\bcomments?\b|\bnon ?compete/.test(t) && /\bnotice/.test(t)) return { leave: 'essay' };
    if (/\bnotice periods?\b|how much notice|\bnotice\b.{0,20}\b(?:give|required?|need)\b/.test(t)) return { key: 'prefs.notice' };
    if (/\btodays? date|current date\b/.test(t)) return { key: 'today' };
    if (/\btime ?(?:frame|line)\b.{0,24}\b(?:start(?:ing)?|join(?:ing)?|begin(?:ning)?|available)\b/.test(t)) return { key: field.options && count(field.options.map(norm), /\bnotice\b/) ? 'prefs.notice' : 'prefs.earliestStart' };
    if (/\b(?:earliest|soonest|when|preferred|desired|how soon|possible|anticipated|ideal|target)\b.{0,60}\b(?:start|starting|begin|join|joining|availab\w*|commence)\b|\bdate\b.{0,24}\b(?:start|begin|join)\b|\bavailabilit\w*\b.{0,12}\b(?:start|begin|join)\b|^(?:when|what).{0,30}\bavailab(?:le|ility)\b.{0,20}\b(?:start|date)\b|\bstart date\b|\bexpect(?:ed|ing)? to (?:begin|start)\b|^(?:(?:from|on|as of) )?what date\b.{0,24}\bavailable\b/.test(t)
      && !/\binterview|\bweekends?|\bshifts?|\bhours\b|\bdays?\b.{0,12}\bweek|\bmonday|previous|employment start|\bproject|business|\b(?:of|before|after|prior to|by|until|from) (?:your|the|my) (?:\w+ ){0,4}start date/.test(t) && !field.section) return { key: 'prefs.earliestStart' };

    // Work
    if (/\bhow (?:many|much)\b.{0,16}\byears?\b|\bnumber of years\b|\byears of\b/.test(t)) {
      const rest = /\byears?\b(?: (?:of|in))? ?(.*)$/.exec(t)?.[1].replace(/\b(?:do|have|did) you (?:have|had|got|possess|worked|been working)?\b/g, ' ').replace(/\s+/g, ' ').trim() ?? '';
      return /^(?:(?:full time|relevant|professional|industry|overall|total|paid|work|working|career|post (?:college|graduate|graduation|university)|postgraduate) )*(?:experience|work)?(?: (?:do|have) you.*| (?:in total|total|total amount|overall|post (?:academia|graduation|university|college)|since (?:graduation|graduating|university|college)|after (?:graduation|graduating|university|college)))?$/.test(rest) && !/^$/.test(rest) ? { key: 'experience.totalYears' } : { leave: 'specific' };
    }
    if (/\bwho\b.{0,24}\b(?:employer|work for|employed by)\b|\b(?:name of |what is )?your (?:current|present|most recent|latest)\b.{0,24}\b(?:employer|company|organi[sz]ation)$/.test(t)) return { key: 'experience.company', index: 0 };

    // "Highest Degree Institution", "Highest Degree Date": what stands behind the degree is asked, about the highest one
    const behind = /\b(?:highest|most advanced) degree (?:(?:receiving|awarding|granting|conferring|awarded|earned|received) )?(?:(school|university|college|institution)(?: name)?|(date|year)|(field|major|subject|discipline)|(gpa))$/.exec(t);
    if (behind) return { key: ['education.school', 'education.graduation', 'education.fieldOfStudy', 'education.gpa'][behind.slice(1).findIndex(Boolean)], index: Math.max(0, F.schools.indexOf(highest(F, t))) };

    // Education
    if (/\b(?:highest|most advanced)\b.{0,40}\b(?:education\w*|degree|qualification|schooling|level of school)\b|\blevel of (?:\w+ ){0,3}education\b|\beducation(?:al)? (?:level|attainment)\b/.test(t)) return ofHighest(t, F);
    if (/\b(?:gpa|grade point|cgpa)\b/.test(t)) return { key: 'education.gpa' };
    if (/^what (?:did|do) you (?:study|major in)\b(?! (?:for|about))/.test(t)) return { key: 'education.fieldOfStudy' };
    if (/\b(?:when|what year|year|date)\b.{0,50}\b(?:graduat\w*|conferred|awarded|degree was|(?:complet|receiv|earn|obtain|finish)\w* your (?:\w+ ){0,3}(?:degree|studies|education))\b/.test(t) && !/high school/.test(t)) return { key: 'education.graduation' };
    if (/^(?:(?:what|which|whats|name|the|is|was|are|were|of|your|school) )*(?:most recent(?:ly)?|last|latest)\b(?: \w+){0,3} (?:school|university|college|institution)\b(?! (?:years?|days?|terms?|grades?)\b)/.test(t)) return { key: 'education.school', index: 0 };

    // Skills and tools, in a list that takes several: those in the profile, for the applicant to complete
    const isSkills = /^(?:(?:select|choose|pick|up|to|at|most|top|two|three|four|five|\d+|technical|key|relevant|hard|professional|your|my|core|it|computer|software|main) )*skills?(?: and (?:tools|technologies|software))?$/.test(t);
    if ((field.kind === 'checkbox-group' || field.many) && F.skills.length && (isSkills || (/\b(?:experience\w*|used|use|proficien\w*|familiar|worked with|skilled|know|knowledge|hands on|comfortable|have|possess)\b/.test(t) && /\b(?:tools?|technolog\w*|languages?|frameworks?|software|skills?|platforms?|databases?|librar\w*|systems?|following)\b/.test(t)))
      && !/\b(?:learn|interested|interview|prefer\w*|like to|want|years|most|best|primary|speak|spoken)\b/.test(t)) {
      if (!field.options) return isSkills || /\b(?:tools?|technolog\w*|frameworks?|software|skills?|databases?|librar\w*)\b/.test(t) ? { key: 'skills.technical' } : null; // a closed list: what it offers is read once it is open
      const mine = F.p.skills.technical.map((x) => { const one = make.text(x); return { ...one, select: (opts) => { const hit = one.select(opts); return hit?.score >= 85 ? hit : null; } }; });
      if (mine.some((x) => x.select(asOptions(field.options)))) return { key: 'skills.technical', answer: { type: 'skills', text: '', items: mine, select: () => null }, review: 'Ticked from the skills in your profile — add the rest' };
    }

    // Languages
    if (/\b(?:native|first|mother) (?:language|tongue)\b/.test(t)) { const l = [...F.languages.values()].find((x) => x.level === 5); return { key: 'skills.languages', answer: l ? make.text(l.name) : null }; }
    const named = LANGUAGE_NAMES.find((l) => new RegExp(`\\b${l}\\b`).test(t));
    if (named && (/\b(?:level|proficiency|fluency|rate|how (?:well|good|fluent))\b/.test(t) || new RegExp(`^${named}(?: language)?(?: skills?| knowledge| command)?$`).test(t))) { const l = F.languages.get(named), known = l ? l.level != null : F.languages.size > 0 && named !== 'english'; return { key: 'skills.languages', answer: !known ? null : l ? make.fluency(l.level, l.label) : make.fluency(0, 'None'), review: l ? '' : 'Not in your languages' }; }
    if (/\blanguages?\b/.test(t) && !/programming|coding|combination|preference|interested|query/.test(t) && /\b(?:speak|fluent\w*|proficien\w*|know|spoken|communicate|business)\b/.test(t)) {
      return { key: 'skills.languages', answer: languageList(F, /\bfluent\w*|proficien\w*|business|professional/.test(t) ? 3 : 0, q.all) };
    }
    return null;
  }

  /** "From which university did you obtain your highest degree?", "GPA of your highest degree": what stands in front of the highest degree is asked about it. */
  const OF_DEGREE = [['education.school', /\b(?:school|university|college|institut\w+)\b/], ['education.graduation', /\b(?:year|when|date)\b/], ['education.fieldOfStudy', /\b(?:major|field|subject|discipline)\b/], ['education.gpa', /\b(?:c?gpa|grade point)\b/]];
  function ofHighest(t, F) {
    const front = t.slice(0, Math.max(0, t.search(/\b(?:highest|most advanced)\b/))), asked = OF_DEGREE.filter(([, rx]) => rx.test(front)).map(([key]) => key), index = F.schools.indexOf(highest(F, t));
    return !asked.length ? { key: 'education.highestDegree' } : asked.length > 1 ? { leave: 'several questions' } : { key: asked[0], index: Math.max(0, index) };
  }

  /** "What is your current job title at …?" → "current job title": the thing itself, without the sentence around it. */
  function subjectOf(t) {
    const whole = t.replace(/\blinked in\b/g, 'linkedin').replace(/^(?:(?:in|at|for|on|from|of|to|with) )?(?:what|which|whats|who|whos)(?: (?:is|are|was|were|would be|will be|s))? ?/, '')
      .replace(/^(?:the |a |an |your |my |you |below |here |in |us )+/, '').replace(/^(?:url|link|name) (?:to|of|for) (?:the |your |my )*(?=\w)/, '');
    const head = whole.replace(/ (?:do|does|did|are|is|was|were|have|has|had|will|would|can|could|should|may|that|which|who|if|when|where|while|because|so|to|for|with|in|at|on|by|as|from|during|since|per|after|before|via|using|including|such|like|eg|ie|you|we|please|below|here|above|and why|and how)\b.*$/, '').trim();
    return { head, tail: whole.slice(head.length).trim() };
  }
  /** What may follow the thing asked for without changing it: "… do you currently live in", "… at your current company". */
  const HARMLESS_TAIL = new RegExp(`^(?:(?:${('you your we us our the this that a an is are was were been do does did have has will would can could may and or of for to in at on with from by as if so please below here above role position job company employer organi[sz]ation ' +
    'application applying apply currently current presently now today hold held had use using work working employed live living reside residing based located attended attend obtained obtain earned received completed achieved studied study graduated graduate pursued pursuing majored ' +
    'provide provided share enter select list contact contacted reach reached best via e mail email phone call it them appears appear shown written legal documents? id government passport resume cv full first last most recent recently field text box space applicable available any one ' +
    'which who what when where mm dd yyyy yy format example eg ie etc include including area country code number like prefer preferred name team review password exactly issued identification intend plan planning perform').split(' ').join('|')})(?: |$))*$`);

  /** "attained or pursuing", "completed or in progress": any of the applicant's degrees. */
  const DONE_OR_NOT = /\b(?:attained|completed|earned|obtained|received|achieved|held|finished|conferred|awarded|graduated)(?: and)? or (?:are |is |youre |you are )?(?:currently |presently |still )?(?:be(?:ing)? )?(?:pursu\w+|in progress|working toward\w*|enrolled|attend\w*|studying|expected)\b/;
  const HIGH_SCHOOL = /\bhigh ?school\b|\bsecondary school\b/, LATER_SCHOOL = /\b(?:college|universit\w*|(?:under)?graduate|trade|vocational|technical|highest)\b/;
  /** Is this box, or the part of the form it stands in, about the high school? The last heading that names a kind of school counts. */
  function aboutHighSchool(t, intro) {
    const line = [t, ...String(intro ?? '').split('\n').slice(1).map((l) => norm(l).replace(/\bhigh ?school (?=(?:enter|leave|add|give|only)\b)/g, '')).reverse()].find((l) => HIGH_SCHOOL.test(l) || LATER_SCHOOL.test(l)) ?? '';
    return HIGH_SCHOOL.test(line) && !LATER_SCHOOL.test(line);
  }
  /** Which entry of the job or education list a wording points at; null = the first / the page decides. */
  /** Outside a list of jobs: "When did you start your current job?", "Previous employer start date", "Last day at your current employer". */
  const WHICH = '(?:current|present|last|previous|prior|former|latest|most recent)', A_JOB = '(?:job|role|position|employer|employment|company|organi[sz]ation)';
  const JOB_BEGAN = anyOf('^when did you (?:start|begin|join)(?: working)?(?: (?:there|here|it))?$', `\\bwhen did you (?:start|begin|join)\\b.{0,30}\\b${A_JOB}\\b`, `\\b(?:start(?:ing)?|hire|joining) date\\b.{0,12}\\b${WHICH}\\b.{0,12}\\b${A_JOB}\\b`, `\\b${WHICH} ${A_JOB}\\b.{0,6}\\b(?:start(?:ing)?|hire|joining) date\\b`);
  const JOB_ENDED = anyOf('^when did you (?:leave|finish|end|stop)(?: working)?(?: (?:there|here|it))?$', `\\bwhen did you leave\\b.{0,30}\\b${A_JOB}\\b`, `\\b(?:last|final) (?:day|date)\\b.{0,16}\\b(?:at|with|of|in)\\b.{0,16}\\b${A_JOB}\\b`, `\\bend(?:ing)? date\\b.{0,12}\\b${WHICH}\\b.{0,12}\\b${A_JOB}\\b`, `\\b${WHICH} ${A_JOB}\\b.{0,6}\\bend(?:ing)? date\\b`);
  const LISTED = {
    experience: { all: (F) => F.jobs, noun: '(?:employers?|employment|company|organi[sz]ation|jobs?|positions?|roles?|titles?|work|experience)' },
    education: { all: (F) => F.schools, noun: '(?:schools?|college|university|institution|education|degrees?)' },
    language: { all: (F) => (F.p.skills?.spokenLanguages ?? []).filter((l) => l?.language), noun: 'language' },
    certification: { all: (F) => F.p.skills?.certifications ?? [], noun: '(?:certificat\\w*|licen[cs]es?)' },
  };
  const NTH = { first: 1, second: 2, next: 2, third: 3, fourth: 4, fifth: 5, one: 1, two: 2, three: 3, four: 4, five: 5 }, LATEST = '(?:most recent|latest|last)';
  /** "Employer 2", "Job #2: title", "2nd employer", "Second to last position". Not "Degree (4 years)", and not "your first job". */
  const numbers = (noun) => [
    `\\b${noun}(?: (?:name|title|history|experience|information|details|no|nr|number))* (?<n>[1-9]|(?:one|two|three|four|five)$)(?= |$)(?! (?:years?|months?|people)\\b)`, `^(?<n>[1-9]) ${noun}\\b`,
    `(?<!\\b(?:your|very) )\\b(?<n>first|second|third|fourth|fifth|[1-9](?:st|nd|rd|th))(?: (?:${LATEST}|previous|prior|former|past))? ${noun}\\b`,
    `\\b(?<n>second|third|fourth|fifth|next|[2-9](?:nd|rd|th))(?: (?:to|from)(?: the)?)? (?:${LATEST}|previous)\\b`,
  ].map((rx) => new RegExp(rx));
  for (const kind of Object.values(LISTED)) kind.numbers = numbers(kind.noun);
  /** Beside numbered employers "Start date 2" says enough. */
  const BARE_NUMBER = /(?<!\bline )\b(?<n>[1-9])(?: (?:mm|dd|yyyy|yy|to))*$/;
  const LEVELS = [
    [/\b(?:doctora\w*|ph ?d)\b/, (l) => l === 6], [/\bmasters?\b/, (l) => l === 4], [/\bunder ?grad\w*|\bbachelors?\b/, (l) => l === 3],
    [/(?<!\b(?:under|you|to|will|did|not) )\b(?:post ?)?graduate\b(?! (?:from|in|at|on|by|with|year|month|date)\b)/, (l) => l >= 4], // not "When did you graduate?"
    [/\bhigh ?school\b/, (l, e) => l === 1 || /\bhigh school\b/.test(norm(e.school))],
    [/\b(?:trade|vocational|technical) (?:school|college|training|institute)\b/, (l, e) => /\b(?:trade|vocational|technical|certificate|apprentice\w*)\b/.test(norm(`${e.school} ${e.degree}`))],
  ];
  /** "College or graduate degree", "High school / College": any of them. */
  const EITHER = /\b(?:college|university|school)(?: (?:or|and))? (?:graduate|high) (?:school|degree)\b|\b(?:graduate|high) (?:school|degree)(?: (?:or|and))? (?:college|university)\b/;
  /** About all jobs or schools, not about one. And "Is this your current job?" names none. */
  const NAMES_NONE = /^(?:experience\.(?:totalYears|current)|education\.(?:highestDegree|schoolType|current|completed))$/;
  /**
   * Which job or school of the profile do the words of a question mean: "Employer 2", "Previous employer", "Graduate school"? null when they don't say, else
   *   places   where it stands in the list, the likeliest first; [] when there is no such one
   *   nth      they count · past: beside a "current" one they count from the one before it
   *   again    asked twice, it is the same one · open: "expected" also stands beside a degree that is finished
   * `loose`: the box stands among numbered ones.
   */
  function entriesNamed(t, key, F, loose = false) {
    const [kind] = key.split('.'), list = LISTED[kind], all = list?.all(F) ?? [];
    if (!all.length || NAMES_NONE.test(key)) return null;
    const where = (test) => all.flatMap((e, i) => (test(e, i) ? [i] : []));
    const n = [...list.numbers, ...(loose ? [BARE_NUMBER] : [])].map((rx) => rx.exec(t)?.groups.n).find(Boolean), nth = NTH[n] ?? parseInt(n, 10);
    if (nth) return { places: where((e, i) => i >= nth - 1), nth, past: /\b(?:previous|prior|former|past)\b/.test(t) };
    if (kind === 'experience') {
      const goesOn = (e) => !!e.current || (!e.endDate && e === all[0]);
      if (/\b(?:your|my|very) first\b/.test(t)) return { places: [] }; // long ago: it needn't be the oldest one in the list
      if (/\b(?:current|present)\b/.test(t)) return { places: [Math.max(0, all.findIndex(goesOn))], again: true };
      if (/\b(?:previous|prior|former|past)\b/.test(t)) return { places: where((e) => !goesOn(e)) };
      return new RegExp(`\\b${LATEST}\\b(?! (?:days?|dates?|months?|years?|worked|salary|pay|wages?)\\b)`).test(t) ? { places: [0], again: true } : null; // the last day at work is one of any job
    }
    if (kind === 'education') {
      const level = (e) => O.degreeLevel(e.degree);
      const least = /\buniversity\b(?: \w+)? degree\b/.test(t) ? 3 : /\bcollege degree\b/.test(t) ? 2 : 0;
      if (least) return { places: where((e) => (level(e) == null ? /\b(?:universi\w*|college|hochschule|institute of)\b/.test(norm(`${e.school} ${e.degree}`)) : level(e) >= least)), again: true };
      if (/\b(?:pursuing|working toward\w*|currently (?:attend\w*|enrolled|studying)|expected)\b/.test(t) && !DONE_OR_NOT.test(t)) return { places: where((e) => !F.finished(e)), again: true, open: true };
      const asked = LEVELS.filter(([rx]) => rx.test(t));
      if (asked.length === 1 && !EITHER.test(t)) return { places: where((e) => asked[0][1](level(e), e)), again: true };
    }
    return null;
  }
  /** "Degree (e.g. Bachelor's)" asks for no bachelor's degree. */
  const besidesExamples = (q) => (q.notes.length ? norm(q.raw.replace(/\((?:e\.? ?g\b|ex\b|i\.? ?e\b|for example|examples?\b|such as|like\b)[^()]*\)/gi, ' ')) : q.all);
  /** The place of the job or school a question is about: what the page's list says, else its own words. undefined: they don't say · null: it isn't in the profile */
  function whichEntry(q, key, f, F) {
    const named = entriesNamed(besidesExamples(q), key, F);
    return named && !named.places.length && !(named.open && f.section) ? null : f.sectionIndex ?? named?.places[0];
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 7. Voluntary self-identification
  // ═════════════════════════════════════════════════════════════════════════

  const HISPANIC = /\bhispanic|\blatin(?:o|a|x|e)\b/;
  const SELF_ID = [
    ['diversity.veteran', /\bveterans?\b|armed forces|\bmilitary (?:service|status|veteran|background)|served in the (?:\w+ )?(?:military|army|navy|marines)|branch of service|service connected|\bva (?:disability|rating)|purple heart/, /spouse|widow|dependent of|child of|family|working with|experience|support(?:ing)? veterans|government|contractor/],
    ['diversity.disability', /\bdisab\w+|chronic (?:condition|illness)|\bcc 305\b|\bhandicap/, /\bdisab\w* confident\b|\b(?:guaranteed|offer of an?) interview\b|^(?!.*\bdo you (?:consider|identify|have)\b.{0,60}\bdisab).*(?:accommodat|adjustment)|insurance|benefit|caregiv|caring|\bcare\b|discriminat|equal (?:opportunity|employment)|\bveterans?\b|\b(?:prevent|keep|limit)s? you from\b|\bperform\w* (?:\w+ ){0,4}(?:job|duties|functions|work|role)\b/],
    ['diversity.lgbtq', /\b\w*lgbt\w*/, /ally|erg/],
    ['diversity.transgender', /\btrans ?gender|\bcisgender|assigned at birth|registered at birth/, null],
    ['diversity.orientation', /sexual orientation|\borientation\b/, null],
    ['diversity.gender', /\bgender\b|\bsex\b/, /orientation|pay gap|equality/],
    ['diversity.race', /\brace\b|\bracial|\bethnic\w*/, null],
    ['diversity.hispanic', HISPANIC, null],
  ];
  /** Preference points and ratings are for those who served, whatever else the applicant has said about a disability. */
  const VETERAN_CLAIM = /\bpreference\b|\bpoints?\b|\bservice connected\b|\brating\b|\bdisabled veteran\b|\bpurple heart\b/;
  /** What a list of options is about, for headings like "Please check one of the boxes below". */
  const count = (list, rx) => list.filter((t) => rx.test(t)).length;
  function topicOfOptions(options) {
    const list = (options ?? []).map((x) => norm(x));
    if (list.length < 2) return null;
    if (count(list, /\b(?:not|non) hispanic/) && count(list, /hispanic/) >= 2 && list.length <= 5 && !count(list, /\basian\b|\bblack\b|\bwhite\b/)) return 'diversity.hispanic';
    if (count(list, /\bveteran/) >= 2 || (count(list, /\bveteran|\bdisab/) && count(list, VETERAN_CLAIM) >= 2)) return 'diversity.veteran';
    if (count(list, /disab/) >= 2) return 'diversity.disability';
    if (count(list, /^cisgender$/) && count(list, /^transgender$/)) return 'diversity.transgender';
    if (count(list, /^(?:male|man)$/) && count(list, /^(?:female|woman)$/)) return 'diversity.gender';
    if (count(list, /^hetero|^straight/) && count(list, /bisexual|gay|lesbian/)) return 'diversity.orientation';
    if (count(list, /american indian|black|\basian\b|\bwhite\b|pacific island|hispanic/) >= Math.max(3, list.length / 2)) return 'diversity.race';
    return null;
  }

  function selfId(q, F, field) {
    if (HEARD.test(q.t)) return null;
    const about = field.options ? topicOfOptions(field.options) : null;
    for (const [key, rx, not] of SELF_ID) {
      if (!rx.test(q.all) || not?.test(q.all)) continue;
      if ((/neuro ?di\w+/.test(q.t) && !/\bdisabilit/.test(q.t)) || /under ?represented|communities\b/.test(q.t)) return { leave: 'unclear' };
      // "Ethnicity" over a Hispanic / Not Hispanic list, "Race" over a list with both.
      // "Are you Hispanic or Latino (of any race)?" is answered by yes or no, a race is not.
      const yesNo = field.options ? isYesNoList(field.options) : q.asks[0]?.form === 'yesno' && HISPANIC.test(q.t);
      const real = key === 'diversity.race' && (about === 'diversity.hispanic' || (yesNo && HISPANIC.test(q.all))) ? 'diversity.hispanic' : key === 'diversity.hispanic' && about === 'diversity.race' ? about : key;
      return selfIdAnswer(real, q, F, field);
    }
    return about && !/\b(?:experience|support|serve|work with|customers?|clients?|communities)\b/.test(q.t) ? selfIdAnswer(about, q, F, field) : null;
  }

  function selfIdAnswer(key, q, F, field) {
    if (key === 'diversity.lgbtq') {
      const v = lgbtq(F);
      return { key, answer: v === 'decline' ? make.decline(F.p.diversity.sexualOrientation) : typeof v === 'boolean' ? make.bool(v, { truth: (x) => judge(x, F)?.v ?? null }) : null };
    }
    if (key === 'diversity.veteran') {
      const own = valueOf(key, F, { asksProtected: /protected|classification/.test(q.all) }), claims = VETERAN_CLAIM.test(q.all) || count((field.options ?? []).map(norm), /\bpreference\b|\bpoints?\b|\bservice connected\b/) > 0;
      // Which preference is a veteran's, only they know; and "Branch of service" or "Dates of service" in a text box ask for more than a yes or no.
      const known = !claims || /^(?:none|not-protected)$/.test(own?.value), fits = field.options || field.kind === 'checkbox' || /\b(?:veteran|military) status\b|^(?:are|have|do|did|were) you\b|^(?:protected )?veteran$/.test(q.t);
      return { key, answer: fits && (known || own?.type === 'decline') ? own : null };
    }
    // An office decides who counts as severely or officially disabled: from "I have a disability" that doesn't follow.
    if (key === 'diversity.disability' && /\b(?:severe(?:ly)?|registered|certified|recogni[sz]ed)\b.{0,20}\bdisab|\bdisab\w*\b.{0,20}\b(?:certificate|registration|card|degree|percentage|rating)\b/.test(q.all)) {
      const own = valueOf(key, F);
      return { key, answer: own?.value === true ? null : own };
    }
    if (key === 'diversity.transgender' && /\bsame\b|\bmatch/.test(q.t)) {
      const v = F.p.diversity?.transgender;
      return { key, answer: !v ? null : O.isDecline(v) ? make.decline(v) : make.bool(!/^yes/i.test(v)) };
    }
    if (key === 'diversity.orientation' && field.options?.some((o) => /lgbt/.test(norm(o))) && !valueOf(key, F)?.select(asOptions(field.options))) return selfIdAnswer('diversity.lgbtq', q, F, field);
    return { key, answer: valueOf(key, F) };
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 8. Putting it together
  // ═════════════════════════════════════════════════════════════════════════

  const TITLE = /^(?:mr|mrs|ms|miss|mx|dr|prof|professor|sir|herr|frau|mme|mlle|monsieur|madame|dhr|mevr|sr|sra)$/;
  const PHONE_KIND = /^(?:home|work|cell|cellular|mobile|business|landline|land line|personal|office|other|fax|main|telephone|pager)(?: ?(?:phone|telephone|number|cell|mobile))?$/;
  const OWN_NAME = /^(?:deutsch|francais|espanol|italiano|portugues|nederlands|polski|svenska|dansk|norsk|suomi|cestina|magyar|romana|turkce|русский|українська|日本語|中文|简体中文|繁體中文|한국어|العربية|עברית|ไทย|tieng viet)\b/;
  const CAREER = /^(?:(?:your|total|overall) )*(?:work|professional|job) experience$|^(?:berufserfahrung|arbeitserfahrung|berufspraxis|(?:votre |ton )?experience(?: professionnelle)?|experiencia (?:laboral|profesional|profissional)|werkervaring|esperienza (?:lavorativa|professionale))$/;
  const PAY_PERIOD = /^(?:(?:per|an|a|by the) )?(?:hour(?:ly)?|day|daily|week(?:ly)?|bi ?weekly|month(?:ly)?|year(?:ly)?|annual(?:ly)?|annum|salar(?:y|ied))$/;
  /** Lists that say by themselves what they are, whatever is written above them. Returns a key, 'technical', or ''. */
  /** "Completed / Graduated", "Incomplete / Still Attending": where a course stands. */
  const SCHOOL_OVER = /^(?:completed?|graduated|awarded|obtained|conferred|finished)\b/, SCHOOL_ON = /\bstill (?:attending|studying|enrolled)\b|^in progress\b|^(?:currently )?(?:attending|enrolled|pursuing|studying)\b|^ongoing\b/;
  function listOf(options, q, section) {
    const list = (options ?? []).map((x) => norm(x)).filter((x) => x && !O.isPlaceholder({ text: x, value: '' }));
    if (list.length < 2) return '';
    if (/^(?:us |current |your )*work authori[sz]ation(?: status)?$/.test(q.t) && list.some((x) => /\bcitizen\b/.test(x))) return 'workAuth.visaStatus';
    if (section === 'education' && list.some((x) => SCHOOL_ON.test(x)) && list.some((x) => SCHOOL_OVER.test(x))) return 'education.status';
    if (section === 'experience' && list.every((x) => NOW_OR_THEN.test(x)) && new Set(list.map((x) => !!NOW_OR_THEN.exec(x)[1])).size === 2) return 'experience.current';
    if (list.filter((x) => TITLE.test(x)).length >= Math.max(2, list.length / 2)) return 'personal.salutation';
    if (/\b(?:phone|telephone|number)\b/.test(q.t) && list.every((x) => PHONE_KIND.test(x))) return 'personal.phoneType';
    // "Country" beside a phone box: "United States +1", "United Kingdom (+44)"
    if (options.filter((x) => /\+\d{1,4}\b/.test(x)).length >= list.length * 0.8 && /^$|\b(?:country|code|phone|prefix|dial|prefijo|prefisso|indicatif)|vorwahl/.test(q.t)) return 'personal.phoneCountryCode';
    // "Is your desired pay per hour or per year?" over "Per hour", "Per year"
    if (/\b(?:pay|salary|wages?|rate|compensation)\b/.test(q.t) && !/\b(?:current|present|previous|last|past)\b/.test(q.t) && list.every((x) => PAY_PERIOD.test(x))) return 'prefs.salaryPeriod';
    // "Berufserfahrung": "1-2 Jahre", "3-5 Jahre": all the years of work
    if (!ENTRY[section] && CAREER.test(q.t) && list.filter((x) => /\d.*\b(?:years?|yrs|jahren?|ans|anos|jaar|anni)\b/.test(x)).length >= list.length / 2) return 'experience.totalYears';
    // The page's own language menu: "English (United States) / Français (Canada)", "Deutsch / English"
    if (/^(?:(?:select|choose|change|site|page|display|interface|preferred|your|current) )*(?:language|sprache|langue|idioma|taal|lingua)\b/.test(q.t) && list.some((x) => OWN_NAME.test(x))) return 'technical';
    return '';
  }

  /** "How old are you" over "Under 16", "16-17", "18 or older"; "Above or below 18 years old": the one choice that fits everybody of age. */
  function ageChoice(q, f, F) {
    const than = /\b(?:above or below|below or above|over or under|under or over|older or younger than|younger or older than) (\d\d)\b/.exec(q.t)?.[1];
    if (!f.options || (!than && !/^(?:how old are you|(?:what is )?(?:your )?age)$/.test(q.t))) return null;
    const fits = f.options.filter((o) => o.trim() && !O.isPlaceholder({ text: o, value: '' }) && age(norm(than ? `${o} ${than}` : o), F)?.v === true);
    return fits.length === 1 ? { status: 'answer', key: 'prefs.over18', answer: make.text(fits[0]), why: '', review: '' } : null;
  }
  /** "UG degree", "PG specialization": the bachelor's or the master's among the schools, wherever it stands. */
  const BY_LEVEL = /^(?:(ug|under ?graduate|bachelors?)|pg|post ?graduate|masters?) (?:(degree|course|qualification)|(speciali[sz]ation|major|stream|branch|discipline|field of study)|(college|university|institut(?:e|ion)|school))(?: name)?$/;
  function schoolByLevel(q, F, field) {
    const m = !field.section && !field.options && BY_LEVEL.exec(q.t);
    if (!m) return null;
    const index = F.schools.findIndex((e) => Math.floor(O.degreeLevel(e.degree) ?? 0) === (m[1] ? 3 : 4));
    return index < 0 ? LEAVE('unclear', { key: 'education.degree' }) : done(m[2] ? 'education.degree' : m[3] ? 'education.fieldOfStudy' : 'education.school', F, { index, field });
  }

  const LEAVE = (reason, extra) => ({ status: 'leave', reason, ...extra });

  /** "Other phone", "Alternate e-mail", "Previous address", "2. Staatsangehörigkeit": one more of what the applicant has given already. The second value if there is one, never the first again. */
  const ONE_MORE = '(?:other|another|second(?:ary)?|2nd|alternat(?:e|ive)|additional|back ?up|extra|zweite\\w*|weitere\\w*|alternative\\w*|deuxieme|autres?|segund[oa]|otr[oa]s?|outr[oa]s?|tweede|andere?|seconda|altr[aoi])';
  const TWICE = Object.entries({
    'personal.phone': ['(?:phones?|telephones?|telefon\\w*|telefoon\\w*|mobile|cell|contact number)', '2|'], 'personal.email': ['e ?mails?', '2|'], 'workAuth.citizenship': ['(?:nationali\\w+|citizenships?|staatsangehorigkeit\\w*|staatsburgerschaft\\w*|nacionalidad\\w*|nazionalita|cittadinanz\\w)', '2|'],
    'address.line1': ['address(?:es)?(?! (?:line|info|details?))', '', '|previous|former|prior|past|old|last'],
  }).map(([key, [thing, number, more = '']]) => [key, new RegExp(`(?<!\\b(?:or|and|home|work|cell|mobile) )\\b(?:${ONE_MORE}${more}) (?:\\w+ ){0,2}?${thing}\\b|\\b${thing}(?: number)? (?:${number}${ONE_MORE})$`)]);
  /** In German the number itself says it; "2. Nationality" may just be the second question. */
  const SECOND_PASSPORT = /(?:^|\n)\s*2\s?[.)]\s*(?:staatsang|staatsb)/i;
  function oneMore(q, F, field) {
    const second = SECOND_PASSPORT.test(`${field.label ?? ''}\n${field.above ?? ''}`) || (translate(q.t).label === 'nationality' && /(?:nation|citizen|staats)\w* ?2\b/.test(norm(field.attrs)));
    const key = second ? 'workAuth.citizenship' : TWICE.find(([, rx]) => rx.test(q.all))?.[0];
    if (!key || q.asks[0]?.form === 'yesno' || (field.options?.length && isYesNoList(field.options))) return null;
    return key === 'workAuth.citizenship' && F.citizenOf[1] ? done(key, F, { answer: countryAnswer(F.citizenOf[1]) }) : LEAVE('optional', { key, why: 'Your profile has only one' });
  }
  const NOT_APPLICABLE = /not applicable|^n a\b|^na$|(?:does|do) not apply|doesnt apply|dont apply/;
  /** The question isn't meant for this applicant: "Not applicable" if offered. */
  function notForMe(f, key = '', why = 'This question is not meant for you') {
    const na = f.options?.find((x) => NOT_APPLICABLE.test(norm(x)));
    return na ? { status: 'answer', key, answer: make.text(na), why, review: '' } : LEAVE('not applicable', { key });
  }

  /** "(Brazil only)", "For Dutch citizens:", "US candidates only": true / false for this applicant, null when it's no such restriction. */
  const RESTRICTED = /(?:^| )(?:only|applicants?|candidates?|residents?|citizens?|nationals|employees)(?: only)?$/;
  function meantFor(text, F) {
    const t = norm(text);
    if (!t || words(t) > 9) return null;
    const bare = t.replace(/^for (?:the )?/, '');
    if (!RESTRICTED.test(t) && !(bare !== t && Places.country(bare))) return null;
    if (/citizens?|nationals/.test(t)) { const c = [...nationalitiesIn(t), ...countriesIn(text)]; return c.length ? c.some((x) => F.citizenOf.includes(x)) : null; }
    return Places.isWithin(F.address, text);
  }

  /** "Select “Not in Canada” if you reside outside of Canada": follow it when the condition is true. */
  const TELL = '(?:select|choose|pick|enter|write|type|put|answer|indicate|mark|check|tick|use|state|say)';
  const TELL_IF = new RegExp(`\\b${TELL} (?:the (?:option|answer|box) )?(?:for )?["']?([^"'.;]{2,60}?)["']? (?:if|when|in case) ([^.;()]+)`, 'gi');
  const IF_TELL = new RegExp(`\\bif ([^.;()]+?),? (?:then |please |kindly |just )*${TELL} (?:the (?:option|answer) )?["']?([^"'.;()]{2,60}?)["']?(?=[.;)]|$)`, 'gi');
  function told(q, F, f, env) {
    const pairs = [...[...q.raw.matchAll(TELL_IF)].map((m) => [m[2], m[1]]), ...[...q.raw.matchAll(IF_TELL)].map((m) => [m[1], m[2]])];
    for (const [cond, name] of pairs) {
      const option = f.options ? f.options.find((x) => norm(x) === norm(name)) : /^(?:n\/?a|none|not applicable)$/i.test(name.trim()) ? name.trim() : null;
      if (option && judge(cond, F, env)?.v === true) return { status: 'answer', key: 'instruction', answer: make.text(option), why: `The question says to choose “${option}”`, review: '' };
    }
    return null;
  }

  /** Does the condition a question starts with hold? 'yes' | 'no' | 'unknown' */
  function holds(cond, F, env) {
    if (!cond || HARMLESS_IF.test(norm(cond))) return 'yes';
    const said = IF_SAID.exec(cond)?.[1].toLowerCase(), above = said && O.polarity(env.before);
    if (above) return (above === 'yes') === /^(?:yes|so)$/.test(said) ? 'yes' : 'no';
    if (HISPANIC.test(norm(cond))) { const v = valueOf('diversity.hispanic', F); if (v?.type === 'bool') return v.value === !NOT.test(norm(cond)) ? 'yes' : 'no'; }
    if (FOLLOW_UP.test(cond)) return 'unknown';
    const v = judge(cond.replace(/^(?:if|in case|when|once|assuming)\s+/i, ''), F, env)?.v;
    return v === true ? 'yes' : v === false ? 'no' : 'unknown';
  }
  const ABOUT_PLACE = /\b(?:locat\w*|live|living|resid\w*|based|local|area|commut\w*|distance|outside|nearby|relocat\w*|not (?:currently )?in)\b/;

  /**
   * Inside the block of one job or school everything is about that job or
   * school: "Phone" is the employer's, "Salary" is what it paid. The profile
   * knows neither, and the applicant's own would be wrong there.
   */
  const ENTRY = { experience: true, education: true };
  const NOT_IN_ENTRY = /^(?:prefs\.(?!over18|relocate)|personal\.(?:phone|email|timeZone)|address\.(?!city$|state$|country$)|links\.website$|workAuth\.|today$)/;
  /** … but these are about the applicant and the job they want, also below the last entry with no heading in between. */
  const OF_TODAY = /\b(?:are|do|will|would) you\b|\b(?:desired|expected|requested) (?:\w+ )?(?:salary|pay|compensation|wages?|rate)\b|\b(?:salary|pay|compensation) expectations?\b|\bhow did you (?:hear|find|learn)\b|\bnotice (?:period|required)\b/;
  /** Beside one certificate or language, "Name", "Title" or "Date" are not the applicant's. */
  const LINE = { certification: true, language: true };
  const NOT_IN_LINE = /^(?:experience|education|personal|address|links|today$|prefs\.(?:earliestStart|startDate|salary|notice))/;
  /** Who a bare "Name" belongs to inside the block of a school or an employer. */
  const NAME_IN = { education: 'education.school', experience: 'experience.company' };
  /** What a single check box can answer: a yes or no. "I have a preferred name" isn't answered by the name. */
  const FITS_BOX = new Set(['bool', 'decline', 'statement', 'veteran', 'disability']);

  /** Finish a match: find the value, or say that the profile has none. */
  /** "State (2-letter code)", "Country code (ISO)" */
  const SHORT_NAME = /\b(?:2|two) (?:letters?|characters?)\b|\biso\b|\balpha 2\b|(?<!\b(?:no|not|without) )\babbreviat/;
  function done(key, F, { answer, at = {}, why = '', review = '', index, field, score } = {}) {
    if (key === 'personal.phoneCountryCode' && SHORT_NAME.test(at.raw ?? '')) key = 'address.country';
    const place = ENTRY[field?.section] && answer === undefined && /^(?:address\.(city|state|country|cityState)|personal\.(location))$/.exec(key);
    if (key === 'education.highestDegree' && field?.section === 'education' && field.sectionIndex != null && !/\b(?:highest|completed|most advanced)\b/.test(at.raw ?? '')) { key = 'education.degree'; index = field.sectionIndex; }
    if (place) { key = `${field.section}.${(place[1] ?? place[2]).replace('cityState', 'location')}`; index = field.sectionIndex ?? index; }
    if (key === 'prefs.salary' || key === 'prefs.currentSalary') {
      const money = currencyAsked(at.said ?? at.raw ?? '', F, field);
      if (money.is === 'other' || money.is === 'abroad') return LEAVE('other currency', { key, why: `They ask for an amount in ${money.other}; yours is in ${money.mine}` });
    }
    if (field?.sectionIndex != null && key.startsWith(`${field.section}.`)) index = field.sectionIndex; // the second school's grade is not the first one's
    if (key.startsWith('education.') && key !== 'education.highestDegree' && aboutHighSchool(norm(at.raw), field?.intro)) {
      index = F.schools.findIndex((e) => O.degreeLevel(e.degree) === 1 || HIGH_SCHOOL.test(norm(e.school)));
      if (index < 0) return missingEntry(key, field ?? {});
    }
    const value = answer !== undefined ? answer : valueOf(key, F, { ...at, index, field });
    if (!value && ((key === 'experience.endDate' && F.jobs[index ?? 0]?.current) || (key === 'education.endDate' && F.schools[index ?? 0]?.current))) return LEAVE('not applicable', { key, index });
    if (!value) return { status: 'no-value', key, index };
    return { status: 'answer', key, answer: value, why, review: review || value.review || '', index, score };
  }

  const isYesNoList = (options) => { const real = options?.filter((x) => !O.DECLINE.test(norm(x))) ?? []; return real.length > 0 && real.some((x) => O.polarity(x) === 'yes') && real.some((x) => O.polarity(x) === 'no'); };

  /** Options worded as claims: "I am a U.S. citizen", "Yes, but only remote", "A citizen of the United States". */
  const SENTENCE = /^(?:i|im|ive|id|my|we|yes|no|not|currently|neither|none|have|am|(?:an? )?(?:\w+ ){0,3}(?:citizens?|nationals?|permanent residents?|residents?|persons?|refugee|asylee) ?(?:of|or|in|under|$)|an? (?:person|individual) (?:lawfully |legally )?(?:admitted|granted|who|with)|(?:lawful|legally|ordinarily|authori[sz]ed|require|willing|located|based)|.*\bpassport holders?)\b/;
  /** A text box that wants more than the yes or no: "… If not, please explain." */
  const explains = (asks, a, verdict, isChoice) => !isChoice && asks.some((b) => b !== a && (/^(?:if|in case) (?:yes|so)\b/i.test(b.cond) ? verdict.answer.value === true : /^(?:if|in case) (?:no|not)\b/i.test(b.cond) && verdict.answer.value === false));

  const asOptions = (list) => list.map((text, i) => ({ i, text, value: '' }));

  /** Options that say something about the applicant ("I am a U.S. citizen", "Yes - Denver, CO"): the true one, or "none of the above". */
  function byStatements(raw, F, field, env) {
    if (!field.options) return null;
    let topic = '';
    const locates = LOCATE.test(norm(raw)) && !/\bmove out\b|\bplan(?:ning)? (?:to|on) (?:mov|relocat)/.test(norm(raw));
    // "Do you live near this job?" with "No, and I won't relocate" on the list: without knowing where the job is, neither is known.
    if (locates && !env.place && !Places.find(raw).length && !field.options.some((x) => Places.find(x).length)) return null;
    const spots = Places.find(raw).length ? '' : field.options.filter((x) => Places.find(x).length).join(' . '), listed = locates ? spots : '';
    const where = { ...env, place: Places.find(raw).length ? raw : listed || env.place || spots || raw, near: !!listed, asked: raw };
    const notes = new Map();
    const truth = (x) => {
      const verdict = judge(x, F, where);
      if (verdict) { topic ||= verdict.key ?? ''; notes.set(x, verdict.review); return verdict.v; }
      if (/\bveterans?\b/.test(norm(x)) && !/\b(?:spouse|partner|family|dependent|widow\w*)\b/.test(norm(x))) return /^(?:none|not-protected)$/.test(valueOf('diversity.veteran', F)?.value) ? NOT.test(norm(x)) : null; // nothing said of a veteran is true of somebody who never served
      return locates ? Places.isWithin(F.address, x.replace(/^\s*yes\b[\s,:–-]+/i, '')) : null;
    };
    const s = make.statements(truth), hit = s.select(asOptions(field.options));
    if (!hit) return null;
    const fit = field.kind === 'checkbox-group' || field.many ? field.options.filter((x) => truth(x) === true) : [];
    const open = fit.length && field.options.some((x) => truth(x) == null && ![O.DECLINE, O.NONE_OF_THESE, O.OTHER].some((rx) => rx.test(norm(x))));
    return { status: 'answer', key: topic || 'personal.location', answer: fit.length > 1 ? { ...s, items: fit.map((x) => make.text(x)) } : s, why: '',
      review: (fit.length ? fit.map((x) => notes.get(x)).find(Boolean) : notes.get(field.options[hit.i])) || (open ? 'Tick the others that are true — only you know them' : '') };
  }

  /** "Choose up to two", "maximum 2", "choose one": how many answers the question takes. 0: it doesn't say. */
  function atMost(field) {
    const m = /\b(?:up to|at most|(?:no|not) more than|max(?:imum)?(?: of)?|top|(?:select|choose|pick|check|tick|mark)(?: (?:only|exactly|your|the|top|best))*) (\d)\b(?! (?:or more|years?|months?|weeks?|days?|hours?|minutes?|files?|characters?|words|pages|[kmg]b))|\b(\d) (?:max(?:imum)?|at most|or (?:less|fewer))\b/.exec(inDigits(norm(`${field.label} ${field.above ?? ''} ${field.hint ?? ''}`)));
    return m ? +(m[1] ?? m[2]) : 0;
  }
  /** No more answers than that, the first ones of the profile. */
  function limited(out, field) {
    const most = out.answer?.items?.length > 1 && (field.options || field.many) ? atMost(field) : 0, list = field.options && asOptions(field.options);
    const fits = !most ? [] : list ? out.answer.items.filter((x) => x.select(list)?.score >= 72) : out.answer.items;
    return fits.length > most ? { ...out, answer: { ...out.answer, items: fits.slice(0, most) }, review: `They take only ${most}: the first in your profile` } : out;
  }

  /** Yes/no questions and first-person statements. */
  function decide(a, F, field, env) {
    const known = judge(a.raw, F, a.agrees ? { ...env, agrees: a.agrees } : env);
    if (!known) return null;
    if (known.v == null) return known.several ? LEAVE('several questions') : LEAVE('applicant', { topic: known.topic, why: known.reason });
    const named = Places.find(a.raw).length > 0, place = named ? a.raw : env.place || a.raw, told = named ? a.raw : env.told;
    const moving = field.options?.some((x) => RELOCATE.test(norm(x))), notes = new Map();
    const truth = (x) => {
      const rights = known.key?.startsWith('workAuth') ? rightsQualifier(norm(x), F) : null, own = rights == null ? judge(x, F, { ...env, place, told, asked: a.raw }) : null;
      if (own?.v == null && /^(?:personal\.location|prefs\.relocate)$/.test(own?.topic)) return 'unknown'; // "Yes, I live nearby"
      notes.set(x, own?.review);
      return rights ?? (own?.moves && moving ? null : own?.v ?? null);
    };
    let answer = make.bool(known.v, { truth });
    const there = known.key === 'prefs.relocate' && known.v === false && field.options?.find((x) => !O.polarity(x) && LOCATE.test(norm(x)) && !RELOCATE.test(norm(x)) && truth(x) === true);
    if (there) return { status: 'answer', key: 'personal.location', answer: make.text(there), why: `You live in ${F.placeName}`, review: '' };
    // "Do you hold a clearance?" over None / Secret / Top Secret, "Do you have a degree?" over a list of degrees.
    if (field.options && !answer.select(asOptions(field.options))) { const own = valueOf(known.key, F, { field }); if ((own?.type !== 'bool' || own.value === known.v) && own?.select(asOptions(field.options))) answer = own; }
    const chosen = field.options && !known.review ? answer.select(asOptions(field.options)) : null;
    return { status: 'answer', key: known.key, answer, why: known.why, review: known.review || (chosen && notes.get(field.options[chosen.i])) || '' };
  }

  /** Plan the answer to one field. See the header for the result. */
  /** What the profile doesn't answer about health, belief, family or the applicant's record is for the applicant alone: no AI, no guess, and no "Texas" for "State of the offense". */
  function guarded(field, out) {
    if ((out.status === 'answer' && !NOT_A_RECORD.test(out.key)) || ['consent', 'private', 'technical'].includes(out.reason) || field.kind === 'file') return out;
    const t = read(field.label || field.aria || field.placeholder || '').all;
    return PERSONAL.test(t) ? LEAVE('private', { key: out.key }) : RECORD.test(t) ? LEAVE('applicant', { key: out.key, topic: out.topic, why: out.why }) : out;
  }

  /** Facts about the applicant that no question about a record or an illness can be after. */
  const NOT_A_RECORD = /^(?:personal|address|links|education|experience|skills|prefs)\.(?!over18|totalYears|relocate)/;

  function plan(field, ctx) {
    if (field.section === 'reference' || field.section === 'emergency') return LEAVE('someone else');
    const out = guarded(field, understand(field, ctx));
    if (out.status === 'unknown' && SIGNED_BOX.test(field.attrs ?? '')) return LEAVE('consent');
    if (field.section === 'military' && out.key && !/^(?:diversity|workAuth|personal|documents)\./.test(out.key)) return { status: 'no-value', key: 'military.other' };
    if (ENTRY[field.section] && out.key && NOT_IN_ENTRY.test(out.key) && !OF_TODAY.test(norm(field.label || field.aria))) return { status: 'no-value', key: `${field.section}.other` };
    if (LINE[field.section] && out.key && (NOT_IN_LINE.test(out.key) || (out.key === 'skills.certifications' && !/certif|licen[cs]/.test(norm(field.label))))) return { status: 'no-value', key: `${field.section}.other` };
    if (out.status === 'answer' && SIGNED.test(out.key) && signs(field)) return LEAVE('consent', { key: out.key, why: 'This is your signature' });
    if (field.kind === 'checkbox' && out.status === 'answer' && !FITS_BOX.has(out.answer.type)) return LEAVE('unclear', { key: out.key });
    return limited(out, field);
  }

  /** A name or date that signs something: the site calls it a signature, or the sentence above says what typing the name means. */
  const SIGNED = /^(?:personal\.(?:fullName|firstName|lastName|preferredName|preferredFullName|middleName)|today)$/;
  const SIGNED_BOX = /signature|signed ?(?:date|on)|date ?signed/i;
  const SIGNS = /^(?:(?:applicants?|candidates?|employees?|your|digital|electronic|e) ?)*signature\b|^(?:\w+ ){1,5}signatures?$|\bi (?:\w+ ){0,3}(?:certify|affirm|attest|swear|declare)\b|\be ?signature\b|\belectronic signature\b|\bby (?:typing|entering|signing|providing|printing|writing) (?:(?:my|your|the|in|full|legal|first|last|and|below) )*(?:names?|signature|initials)\b|\b(?:type|enter|print|write) your (?:(?:full|legal|first|last|and) )*names? (?:\w+ ){0,3}to (?:sign|certify|confirm|acknowledge|agree)\b|\bpenalt(?:y|ies) of perjury\b/;
  const signs = (field) => /\b(?:e ?)?signature\b/.test(norm(`${field.attrs ?? ''} ${field.context ?? ''}`)) || `${field.above ?? ''}\n${field.intro ?? ''}`.split('\n').some((l) => SIGNS.test(norm(l)));

  /** "Current Address (City)": the note says which part of the address is meant. */
  const ADDRESS_PART = /^(?:street(?: address)?|city|town|state|province|region|zip|zip code|postal code|post code|postcode|country|county|apartment|suite|unit|line [12]|cont\w*)\b/;
  /** "(as shown on your passport)": how to spell it, not what to enter. */
  /** The box doesn't take the resume, or not only: the site reads it to fill in the form ("Autofill from resume"). */
  const READS = new RegExp([
    '\\b(?:auto|pre) ?(?:fill|complet|populat)', '\\bpars(?:e|es|ed|ing)\\b', '\\bimport(?:ing)? (?:your |my |a |the )?(?:resume|cv)\\b(?!$)', '\\bimport(?:ing)? (?:resume|cv)\\b',
    '\\b(?:fill|complete|populate)\\w*(?: in| out)? (?:in |out )?(?:\\w+ ){0,3}(?:application|form|profile|fields|details) (?:for you|faster|quicker|itself|automatically|(?:with|from|using) (?:your |my |a |the )?(?:resume|cv))\\b', '\\bform fill itself\\b',
    '\\bautomatisch (?:\\w+ )?(?:aus|in|uber|befull)\\w*', '\\b(?:ein|aus)gelesen\\b', '\\bubernehmen\\b.*\\blebenslauf\\b|\\blebenslauf\\b.*\\b(?:ubernehmen|auslesen)\\b',
    '\\bpre ?rempli', '\\bremplir (?:\\w+ ){0,3}automatiquement\\b', '\\bauto ?complet', '\\b(?:rellenar|completar|compilare|preencher|preenchimento|compilazione) (?:\\w+ ){0,3}automatic', '\\bautomatycznie\\b',
  ].join('|'));
  const SAVES_TIME = /\b(?:save time|speed up|faster|quicker)\b/;
  /** Not the resume, whatever the box is called inside the page. */
  const OTHER_PAPER = /\b(?:transcripts?|certificat\w*|diplom\w*|licen[cs]es?|portfolio|samples?|photo\w*|picture|headshot|letters?|references?|recommendations?|statements?|passport|visa|permit|proof|other|additional|supporting|supplement\w*|essays?|publications?|zeugniss?e?|foto|bild|sonstige\w*|weitere\w*|nachweise?|lettres?|autres?|justificatifs?|titulos?|otros?|outros?|overige|altri|andere)\b/;
  /** 2: the box is called so · 1: the words around it say so, or it only promises to save time · 0: a box for the document. */
  const readsOnly = (field) => {
    const name = norm([field.label, field.aria].join(' ')), near = norm(field.above);
    return READS.test(name) ? 2 : READS.test(near) || SAVES_TIME.test(`${name} ${near}`) ? 1 : 0;
  };
  const A_RESUME = /\b(?:resumes?|cvs?|curriculum|curriculo|lebenslauf)\b/, OTHER_PAPERS = 'cover covering letter letters motivation portfolio references certificate certificates transcript transcripts anschreiben motivationsschreiben zeugnis zeugnisse lettre carta';
  const ALL_PAPERS = onlyThese(`${OTHER_PAPERS} resume resumes cv curriculum vitae lebenslauf please upload attach add drop here us in one single a an your my the all full complete of and or with plus application applications job file files document documents attachment attachments materials `
    + 'bitte hier hochladen anhangen ihre ihren deine deinen alle gesamte gesamten vollstandige vollstandigen komplette kompletten und oder mit bewerbung bewerbungsunterlagen bewerbungsdokumente bewerbungsmappe unterlagen dokumente dateien anlagen anhange '
    + 'vos tous les de et y candidature dossier pieces jointes fichiers sus tus documentos adjuntos archivos la candidatura solicitud presentacion');
  /** One place for everything: "Application documents", "Attachments (resume, cover letter, portfolio)", "Dokumente" where the text above names the resume. Not "Additional documents". */
  const takesAll = (field, q) => {
    const said = [q.t, ...q.notes.map(norm)].filter((x) => !/\b(?:pdf|docx?|[mk]b)\b/.test(x)).join(' ');
    if (!q.t || !ALL_PAPERS.test(said)) return false;
    return /\b(?:applications?|bewerbung\w*|candidature|candidatura|solicitud)\b/.test(said) || (A_RESUME.test(said) ? said.split(' ').some((w) => OTHER_PAPERS.split(' ').includes(w)) : A_RESUME.test(norm(field.above)));
  };
  const PICTURE = /^(?:(?!(?:resume|cv|lebenslauf)\b)\w+ ){0,3}(?:photo\w*|pictures?|headshot|portrait\w*|foto|lichtbild|\w+(?:foto|bild))\b/;

  /** A sentence that tells where the job is done, not where the company was founded. */
  const OFFICE_AT = /\b(?:on ?site|offices?|hq|headquarter\w*|in person|hybrid|role|position|job|opportunity|located|location|based|commut\w*)\b/;
  /** "Are you comfortable with …", "Are you okay with …": more than a nod when the profile knows the answer. */
  const EASY = /^(?:are|would|is) (?:you|this|that|it)\b.{0,30}\b(?:ok|okay|comfortable|fine|happy)\b/;
  const AS_SHOWN = / ?\b(?:exactly )?as (?:it |they )?(?:is |are )?(?:shown|appears?|displayed|written|stated|listed|printed|given|on) (?:on|in|your|the)\b.*$| ?\b(?:as per|as in|according to|matching|(?:the )?same as) (?:\w+ ){0,4}(?:passport|id|identity|identification|licen[cs]e|aadhaa?r|pan|card|documents?|certificate|papers)\b.*$/;

  /** A short label that only makes sense with what stands right beside it: "Name" with "First" below, "Location" over "Address", "Title" in a part about one's job. */
  const PIECE_OF_NAME = /^(?:first|given|middle|last|family|surname|m ?i)(?: names?| initial)?$/;
  const OF_A_JOB = /\b(?:job|position|occupation|employ\w*|company|organi[sz]ation|work)\b/;
  function saidBeside(field, q) {
    const hint = norm(field.hint), above = String(field.intro ?? '').split('\n').map(norm).filter((l) => l && l !== q.all);
    if (/^(?:(?:first|middle|last) )?(?:(?:your|full|legal) )*name$/.test(q.t) && PIECE_OF_NAME.test(hint)) return /name|initial|surname/.test(hint) ? hint : `${hint} name`;
    if (q.t === 'location' && /^(?:(?:your|home|street|full) )*address$/.test(norm(field.placeholder))) return 'Address';
    if (/^(?:your )?title$/.test(q.t) && !ENTRY[field.section] && (OF_A_JOB.test(above[0]) || /\b(?:job|position|work|employment|current|organi[sz]ation) ?title\b/.test(norm(`${field.attrs} ${field.autocomplete}`)))) return 'Job title';
    return '';
  }

  /** "Years", "Lakhs" or "M/D/YYYY" is what goes into the box; the question stands above it. */
  function unlabelled({ label, intro, above }) {
    const said = String(label ?? '').trim(), part = /^(?:years?|months?|lakhs?|thousands?)$/i.test(said);
    if (!part && !/^\(?(?:[mdy]{1,4}[/. -]){1,2}[mdy]{2,4}\)?$/i.test(said)) return '';
    const line = `${intro ?? ''}\n${above ?? ''}`.split('\n').map((l) => l.replace(/[*✱∗]/g, '').trim()).find((l) => l.length > 3 && l !== said && l.length < 160);
    if (!line) return '';
    if (!part) return line;
    if (/^[ym]/i.test(said)) return /\bexperience\b/i.test(line) ? `Total experience (${said})` : '';
    return /\b(?:ctc|salary|compensation|pay|package)\b/i.test(line) ? `${line} (${said})` : '';
  }
  function understand(field, ctx) {
    if (field.code) return LEAVE('private'); // whatever its name says: nobody else can read it
    const F = factsOf(ctx);
    const q = read(field.label || field.aria || field.placeholder || '');
    if (underOthers(field, q)) return LEAVE('someone else');
    if (/ \(unit\)$/.test(field.label ?? '') && !/\b(?:current|previous|last|start\w*|final|ending)\b/.test(q.t)) { // the list right after an amount
      const key = /\bnotice\b/.test(q.t) ? 'prefs.noticeUnit' : /\b(?:salary|pay|compensation|wages?|rate)\b/.test(q.t) ? 'prefs.salaryPeriod' : '';
      if (key) return done(key, F, { field });
    }
    if (q.t === 'name' && NAME_IN[field.section]) return done(NAME_IN[field.section], F, { index: field.sectionIndex ?? 0, field });
    const part = /\baddress$/.test(q.t) && q.notes.length === 1 && ADDRESS_PART.test(norm(q.notes[0])) ? q.notes[0].replace(/^cont.*/i, 'Address 2') : '';
    // A second box for "Province - if applicable" beside the one for the state
    if (/^province\b/.test(norm(part || q.main)) && words(q.all) <= 8 && /\bif applicable\b/.test(q.all) && F.home === 'US') return LEAVE('optional');
    if (part) return understand({ ...field, label: part, aria: '', placeholder: '' }, ctx);
    const spelled = q.t.replace(AS_SHOWN, '');
    if (spelled && spelled !== q.t && words(spelled) <= 3) return understand({ ...field, label: spelled }, ctx);
    // "Position" under "Position You're Applying For" isn't the one they have.
    if (!field.section && q.t === 'position' && String(field.intro ?? '').split('\n').some((l) => APPLYING_FOR.test(norm(l)))) return LEAVE('specific', { key: 'job.title', why: 'Say which one you are applying for' });
    // One skill with its years beside it: the first one goes in, and how long is for the applicant to say (NEOGOV).
    if (q.t === 'skill' && field.kind === 'text' && !field.many && F.p.skills?.technical?.length && /name$/i.test(String(field.attrs ?? '').trim().split(/\s+/)[0] ?? '')) return { ...done('skills.technical', F, { field }), answer: make.text(String(F.p.skills.technical[0]?.name ?? F.p.skills.technical[0])) };
    if (/^(?:years?|months?)$/.test(q.t) && !field.options && /^experience$/im.test(String(field.intro ?? '')) && field.kind === 'text') return { status: 'no-value', key: 'experience.other' };
    const over = unlabelled(field);
    if (over) return understand({ ...field, label: over, aria: '', placeholder: '', intro: '' }, ctx);
    // "Employment dates" twice in one job: the first is the beginning, the second the end.
    if (ENTRY[field.section] && (field.kind === 'date' || /\b(?:start|end) date\b/.test(field.attrs ?? '')) && (field.nth === 0 || field.nth === 1) && /^(?:employment|work|job|attendance|school)?(?: ?dates?| ?period)(?: of (?:employment|attendance|study))?$/.test(q.t) && /dates|period/.test(q.t)  && /^(?:experience|education)$/.test(field.section)) return done(`${field.section}.${/\bend date\b/.test(field.attrs ?? "") || (field.nth && !/\bstart date\b/.test(field.attrs ?? "")) ? 'endDate' : 'startDate'}`, F, { index: field.sectionIndex ?? 0, field });
    // The second of two lists for one number: "8 years" and "2 months", "35 lakhs" and "0 thousands".
    const most = field.options?.length > 5 && field.options.every((o) => /^\d*\D{0,12}$/.test(o)) ? Math.max(...field.options.map((o) => parseInt(o, 10) || 0)) : 0;
    if (most && most <= 11 && /\bexperience\b/.test(q.all) && /\bmonths?\b/.test(q.all) && !/\byears?\b/.test(q.all) && F.months != null) return { ...done('experience.totalYears', F, { field }), answer: make.number(F.months % 12) };
    if (most && most < 100 && /\bthousands?\b/.test(q.all) && /\b(?:ctc|salary)\b/.test(q.all) && F.p.preferences?.desiredSalary) { const n = O.digits(String(F.p.preferences.desiredSalary)).replace(/\D/g, ''); if (+n >= 1e5) return { ...done('prefs.salary', F, { field }), answer: make.number(Math.floor((+n % 1e5) / 1000)) }; }
    // Indian forms: "Course" is the degree where the branch has a box of its own.
    if (field.section === 'education' && q.t === 'course' && /\bdegree/i.test(field.attrs ?? '')) return done('education.degree', F, { index: field.sectionIndex ?? 0, field });
    if (field.section === 'experience' && /^date of (?:relieving|leaving)$|^relieving date$/.test(q.t)) return done('experience.endDate', F, { index: field.sectionIndex ?? 0, field });
    const clearer = saidBeside(field, q);
    if (clearer) return understand({ ...field, label: clearer, hint: '' }, ctx);
    if (/^(?:your )?title$/.test(q.t) && !ENTRY[field.section] && ['text', 'textarea'].includes(field.kind)) return LEAVE('unclear', { key: 'personal.salutation' }); // Mr or Dr?
    const again = oneMore(q, F, field);
    if (again) return again;
    if (field.kind === 'checkbox' && !field.section && F.jobs[0] && GOES_ON_ABROAD.test(q.t)) return done('experience.current', F, { index: 0, field }); // a form for one job
    if (!field.section && q.t === 'centro' && /\b(?:estudios|formacion|educacion)\b/.test(norm(`${field.above ?? ''} ${field.context ?? ''} ${field.intro ?? ''}`))) return done('education.school', F, { index: 0, field });
    if (/^available to join\b/.test(q.t) && /\b(?:days?|weeks?|months?)\b/.test(q.all)) return done('prefs.notice', F, { field });
    if (q.t === 'experience' && !field.options && /\b(?:work ?)?experience(?: in)? years\b/.test(norm(String(field.attrs ?? '').replace(/([a-z])([A-Z])/g, '$1 $2')))) return done('experience.totalYears', F, { field });
    if (/^notice (?:period )?(?:required|needed) (?:from|by) (?:your |my )?(?:current |present )?employer$/.test(q.t)) return done('prefs.notice', F, { field });
    const english = !field.foreign && field.kind !== 'file' && ((ENTRY[field.section] && translateEntry(q.t, field.section)) || inEnglish(q.main, q.t, q.all, ctx.company, `${field.label}\n${field.above}`));
    if (english) return understand({ ...field, label: `${english}${q.notes.length ? ` (${q.notes.join(', ')})` : ''}`, foreign: q.raw }, ctx);
    const job = ctx.job ?? {};
    const env = { before: ctx.before ?? '', company: ctx.company, jobCountry: Places.country(job.country)?.iso2 ?? '', place: [q.context, ...q.notes].filter((x) => x && Places.find(x).length).join(' . ') || job.place || '' };
    const about = [...q.context.split(' . '), ...q.notes].filter((x) => x && OFFICE_AT.test(norm(x)) && Places.find(x).length).join(' . ');
    Object.assign(env, { told: about, context: q.context, whole: q.raw, jobPlace: job.place ?? '', pastJob: field.section === 'experience' && F.jobs[field.sectionIndex ?? 0]?.current === false });
    const f = { ...field, options: field.options?.length ? field.options : null, jobCountry: env.jobCountry, env };
    const index = (key) => (ctx.index ? ctx.index(key) : 0);

    if (field.kind === 'file') {
      if (PICTURE.test(q.t)) return LEAVE('file');
      if (takesAll(field, q)) return { ...done('documents.resume', F, { score: 2 }), reads: readsOnly(field), papers: true };
      const t = translate(q.t).label || q.t, reads = readsOnly(field);
      const hit = matchDef({ ...signals(field, t), kind: 'file', ...(OTHER_PAPER.test(t) && { attrs: '', context: '', autocomplete: '' }) }, 2);
      if (!hit && !reads) return { status: 'unknown' };
      return !hit || hit.def.key === 'documents.resume' ? { ...done('documents.resume', F, { score: hit?.score ?? 2 }), reads } : LEAVE('file', { key: hit.def.key });
    }
    if (!q.all && !field.attrs && !field.autocomplete) return { status: 'unknown' };
    // What one job paid is not what the applicant wants to earn now.
    if (field.section === 'experience' && /^(?:salary|currency|salary currency|annual salary|compensation)$/.test(q.t)) return { status: 'no-value', key: 'experience.other' };
    if (field.kind === 'text' && field.type === 'email' && ENTRY[field.section] && words(q.t) <= 2 && /^(?:id[_-])?e-?mail$/i.test(String(field.attrs ?? '').trim().split(/\s+/)[0] ?? '')) return done('personal.email', F, { field: f });
    if (f.options && /\bsalary\b|\bcompensation\b/.test(q.t) && f.options.filter((o) => /\b(?:dollars?|euros?|pounds?|rupees?|yen|francs?|pesos?|kron[ea]r?|dinars?)\b/i.test(o)).length > 2) return done('prefs.salaryCurrency', F, { field: f });
    // "country_code" of the address: a list of countries, not of dial codes.
    if (f.options?.length > 5 && /\bcountry_code\b/.test(field.attrs ?? '') && !/phone|mobile|tel|dial/i.test(`${field.attrs} ${q.all}`) && !f.options.some((o) => /\+\s?\d/.test(o))) return done('address.country', F, { field: f });
    // "Location (Country)", "Location (City)": two lists for one place.
    const piece = /^\W*(?:location|residence|address)\s*\(\s*(country|city|state)\s*\)\W*$/i.exec(field.label ?? '')?.[1];
    if (piece && !field.section) return understand({ ...field, label: piece }, ctx);
    const aged = ageChoice(q, f, F) ?? schoolByLevel(q, F, f);
    if (aged) return aged;
    // Taxed as an employee, or billed by a company of one's own: nobody else can choose that.
    const kinds = (f.options ?? []).map(norm);
    if (kinds.some((x) => /^w ?2\b/.test(x)) && kinds.some((x) => /\b1099\b|\bc2c\b|^corp to corp\b/.test(x)) || /^(?:which|what) (?:employment|engagement|contract|tax) (?:types?|terms?) (?:are you open to|do you accept|would you accept|work for you)$/.test(q.t)) return LEAVE('applicant', { key: 'prefs.contract', why: 'W2, 1099 or your own company: only you can choose that' });
    if (f.options && isYesNoList(f.options)) {
      if (/^(?:do|have) you (?:have |had )?(?:any )?(?:previous|prior|past)? ?(?:employment|work experience|employers?|jobs?)(?: history| to (?:list|add))?$/.test(q.t) && F.jobs.length) return { status: 'answer', key: 'experience.employed', answer: make.bool(true), why: 'From your work history', review: '' };
      if (/^are you (?:currently |presently |still )?(?:in|attending|enrolled in|going to) (?:a )?(?:school|college|university)(?: currently| now)?$/.test(q.t) && F.schools.length) return { status: 'answer', key: 'education.current', answer: make.bool(F.schools.some((e) => e.current || !F.finished(e))), why: 'From your education list', review: '' };
    }
    if (f.options && /^what is (?:your|the) highest level completed$/.test(q.t)) return done('education.highestDegree', F, { field: f });
    if (field.section === 'education' && !f.options && /^(?:please )?(?:describe|list|state) (?:your )?(?:course|field|area) of study$/.test(q.t)) return done('education.fieldOfStudy', F, { index: field.sectionIndex ?? 0, field: f });
    if (!f.options && /^(?:please )?(?:provide|share|include|add) (?:us )?(?:with )?(?:a |the )?(?:link|url) to your (?:\w+ ){0,3}linked ?in\b/.test(q.t)) return done('links.linkedin', F, { field: f });
    if (!field.section && F.jobs[0] && /^is this (?:your|the applicants) current (?:job|role|position|employer|employment)$/.test(q.t)) return done('experience.current', F, { index: 0, field: f });
    if (/\bpercentage\b/.test(q.t) && /\b(?:graduation|degree|x|xii|10th|12th|ssc|hsc|ug|pg)\b/.test(q.t)) return LEAVE('unclear', { key: 'education.gpa' }); // the profile knows a grade, no percentage
    // Authored intent beats wording, except for things that are never filled.
    const asked = q.all.replace(AS_SHOWN, '');
    if (isSecret(asked, field.kind) && !/\bpin ?code\b/.test(q.all) && !/\bportfolio\b.*\b(?:link|url|site|website)\b.*\bpassword\b/.test(q.all)) return LEAVE('private');

    if (TECHNICAL.test(q.all)) return LEAVE('technical');
    const listed = listOf(f.options, q, field.section);
    if (listed === 'technical') return LEAVE('technical');
    if (listed) return done(listed, F, { index: field.sectionIndex ?? undefined, field: f });
    if (FAMILY.test(q.all) && !/\bare you\b|\brelat/.test(q.all)) return LEAVE('someone else');
    const asks = q.asks.length ? q.asks.map((a) => ({ ...a })) : [{ form: 'label', raw: q.main, t: q.t, cond: /^(?:if|in case)\b/i.test(q.main) ? q.main : '' }]; // copies: read() remembers its own
    const first = asks[0];
    const instructed = told(q, F, f, env);
    if (instructed) return instructed;
    const thisJob = APPLYING_FOR.exec(q.t);
    if (thisJob) {
      const what = thisJob[1] ?? thisJob[2];
      const place = /location|city|office|site|branch|store/.test(what);
      return aboutJob(place ? job.place : job.title, f, place) ?? LEAVE('specific', { key: place ? 'job.place' : 'job.title', why: 'Say which one you are applying for' });
    }
    if ([...q.notes, first.before, q.context].some((x) => x && meantFor(x, F) === false)) return notForMe(f);
    const choices = f.options && f.options.map(norm).filter((x) => x && !O.DECLINE.test(x));
    // "Our office is in Boston. Are you comfortable with this?" is no mere agreement for somebody who lives elsewhere and won't move.
    for (const a of asks) if (a.form === 'consent' && (EASY.test(a.t) || pointsBack(a.t, q.context))) {
      const back = pointsBack(a.t, q.context), known = judge(back ? q.context : a.raw, F, { ...env, agrees: nods(a.t) });
      if (known?.v != null && /^(?:screening\.|personal\.location$|prefs\.relocate$)/.test(known.key)) a.form = 'yesno';
    }
    // "This role is in the office. Do you agree to this requirement?" over "Yes, I'm located here", "Yes, I'd relocate": asks where they are.
    if (first.form === 'consent' && choices?.some((x) => LOCATE.test(x)) && choices.some((x) => RELOCATE.test(x)) && F.p.screening?.onsite === true) {
      const spelled = byStatements(q.context || first.raw, F, f, env);
      if (spelled) return spelled;
    }
    if (first.form === 'consent' || asks.every((a) => a.form === 'consent') || (choices?.length && (choices.every((x) => AGREES.test(x)) || choices.some((x) => CONSENT_ABROAD.test(x)))) || SIGNATURE.test(q.all) || (SIGNED_BOX.test(field.attrs ?? '') && (SAYS_NOTHING.test(q.t) || /\b(?:sign\w*|names?|dates?|initials?)\b/.test(q.all)))) return LEAVE('consent');
    if (f.options && /^diversity\.(?:veteran|disability)$/.test(topicOfOptions(f.options) ?? '') && !/^if (?:yes|so|no|not)\b/.test(norm(first.cond))) {
      const own = selfIdAnswer(topicOfOptions(f.options), q, F, f);
      return done(own.key, F, { answer: own.answer });
    }
    const condition = holds(first.cond, F, env);
    if (condition === 'no') return notForMe(f);
    if (condition === 'yes' && /\bunder (?:the age of )?(?:18|eighteen)\b/.test(norm(first.cond))) return LEAVE('applicant', { key: 'prefs.over18' }); // what a minor can bring along
    const dated = field.section ? null : JOB_BEGAN.test(q.t) ? 'experience.startDate' : JOB_ENDED.test(q.t) ? 'experience.endDate' : null;
    if (dated) {
      const at = whichEntry(q, dated, f, F);
      return at === null ? missingEntry(dated, f) : done(dated, F, { index: at ?? 0, at: { raw: q.all }, field: f });
    }
    // "If you live elsewhere, would you relocate?" is about relocating either way.
    if (condition === 'unknown' && (FOLLOW_UP.test(first.cond) || !ABOUT_PLACE.test(norm(first.cond)) || !RELOCATE.test(first.t))) return LEAVE('follow-up');
    // "(if different from …)": only when the applicant has both names, and never for the last name.
    const nickname = /\bprefer\w*|\bnick\w*|\blegal first\b/.test(q.t) && !/\b(?:last|surname|family)\b/.test(q.t) && F.p.personal.preferredName;
    if (!nickname && first.form !== 'yesno' && q.notes.some((n) => /^(?:optional\W+)?if\W+(?:other|yes|no|so|not|different|you (?:selected|answered|chose|have (?:selected|answered)))\b/i.test(n))) return LEAVE('optional');
    if (/^(?:please )?(?:specify|explain|describe|elaborate|provide (?:details|more information))(?: below| here)?$/.test(q.t)) return LEAVE('follow-up');
    if (/\bpronouns?\b/.test(q.all)) return done('personal.pronouns', F);
    if (SUMMARY.test(q.t)) return LEAVE('essay');
    const written = ['text', 'textarea'].includes(field.kind);
    if (written && ANYTHING.test(q.all)) return LEAVE('optional');
    if (written && /^other\b/.test(q.t) && !/\b(?:links?|websites?|urls?|profiles?|names?|phone|e ?mail)\b/.test(q.t)) return LEAVE('follow-up');
    if (field.kind === 'checkbox' && O.DECLINE.test(q.all)) return LEAVE('not applicable');

    const self = selfId(q, F, f);
    if (self && field.kind === 'checkbox' && !self.leave && self.answer) {
      // One sentence to tick or leave: only the applicant's own answer is ticked.
      const mine = self.answer.select(asOptions([q.raw]));
      return mine && mine.score >= 72 ? done(self.key, F, { answer: make.bool(true) }) : LEAVE('not applicable', { key: self.key });
    }
    if (self) return self.leave ? LEAVE(self.leave) : done(self.key, F, { answer: self.answer });
    // "Is this your current employer?", "Did you graduate?" beside one job or school
    const flag = (ENTRY[field.section] || field.section === 'language') && signals(f, '').yesno && matchDef({ ...signals(f, ''), label: q.t, aria: '', placeholder: '', attrs: '', context: '' }, 5);
    if (flag && flag.def.yesno) {
      const out = fromDef(flag, first, q, F, f, index);
      return out.status === 'answer' && NOT.test(q.t) ? { ...out, answer: make.bool(!out.answer.value) } : out;
    }

    const isChoice = !!f.options || !['text', 'textarea'].includes(field.kind);
    if (isChoice && asks.length === 2 && (!f.options || isYesNoList(f.options)) && LOCATE.test(asks[0].t) && !RELOCATE.test(asks[0].t) && RELOCATE.test(asks[1].t) && /^if (?:not|no)\b/.test(norm(asks[1].cond))) {
      const here = judge(asks[0].raw, F, env)?.v;
      if (here === true) return { status: 'answer', key: 'personal.location', answer: make.bool(true), why: `You live in ${F.placeName}`, review: '' };
      if (F.relocate == null || (here == null && !F.relocate)) return LEAVE('applicant', { topic: 'prefs.relocate' });
      return { status: 'answer', key: 'prefs.relocate', answer: make.bool(F.relocate), why: `You said you ${F.relocate ? 'would' : 'would not'} relocate`, review: 'Based on your relocation preference' };
    }
    for (const [i, original] of asks.entries()) {
      let a = original;
      if (a.polite && (!isChoice || (f.options && !isYesNoList(f.options)))) a = asks[i] = { ...a, form: ESSAY.test(a.polite) ? 'essay' : 'request', t: a.polite.replace(REQUEST, '') };
      if (a.form === 'consent') continue;
      // "Please describe your salary expectations" is not an essay.
      const plain = a.form === 'essay' && words(a.t) <= 10 ? infoAsked(a, q, F, f) : null;
      if (plain && ((/^prefs\./.test(plain.key ?? '') && (plain.key !== 'prefs.source' || /^(?:please )?(?:tell us|let us know) (?:how|where) you (?:first )?(?:heard|learned|learnt|found)\b/.test(a.t))))) a = asks[i] = { ...a, form: 'request' };
      if (a.form === 'essay') { if (!isChoice || asks.length === 1) return LEAVE('essay'); continue; }
      const others = isChoice ? [] : asks.filter((b) => b !== original && b !== a && !b.cond);
      const sameVerdict = (v) => others.every((b) => b.form === 'yesno' && judge(b.raw, F, env)?.v === v);
      const extra = others.some((b) => ['wh', 'essay', 'request', 'yesno'].includes(b.form));
      // "Candidates must live in Austin. Do you meet these requirements?"
      const back = pointsBack(a.t, q.context), target = back || EASY.test(a.t) ? { ...a, raw: back ? q.context : a.raw, agrees: nods(a.t) } : a;

      if (['yesno', 'statement', 'sentence'].includes(a.form) || (f.options && isYesNoList(f.options))) {
        const verdict = decide(target, F, f, env);
        if (verdict?.key === 'prefs.source' && !isChoice) return LEAVE('unclear'); // "… If so, by whom?"
        if (verdict?.status === 'answer') {
          const spelledOut = extra && rightsInWords(asks, F, env);
          if (spelledOut) return spelledOut;
          if (extra && !sameVerdict(verdict.answer.value)) return LEAVE('several questions');
          return explains(asks, a, verdict, isChoice) ? LEAVE('several questions') : verdict;
        }
        const spelled = /^screening/.test(verdict?.topic ?? '') ? null : byStatements(target.raw, F, f, env);
        if (spelled || verdict) return spelled ?? verdict;
        if (a.form === 'yesno' && !(f.options && !isYesNoList(f.options))) {
          const wants = isChoice ? null : thingWanted(a, q, F, f);
          if (wants) return done(wants.key, F, { at: { raw: q.all }, field: f, index: index(wants.key) });
          if (asks.length === 1 || isChoice) return LEAVE('unclear');
          continue;
        }
      }
      const info = infoAsked(a, q, F, f);
      // "Where are you located?" over options like "I am not in the NYC area, but would relocate".
      const spelled = f.options && count(f.options.map(norm), SENTENCE) >= f.options.length / 2 && !/^(?:prefs\.s|education|skills|experience)/.test(info?.key ?? '') ? byStatements(target.raw, F, f, env) : null;
      if (spelled) return spelled;
      if (/^(?:personal|address|links)\./.test(info?.key) && aboutOthers(a)) return LEAVE('someone else');
      if (info?.leave) return LEAVE(info.leave, { key: info.key, why: info.why });
      if (info?.notMe) return notForMe(f);
      if (info) {
        if (extra && a !== first) continue;
        if (others.some((b) => b.form === 'essay' || b.form === 'wh')) return LEAVE('several questions');
        if (extra && info.key === 'prefs.salary' && others.every((b) => FLEXIBLE.test(b.t))) info.review ??= 'They also ask whether that is flexible';
        const at = whichEntry(q, info.key, f, F);
        if (at === null) return missingEntry(info.key, f);
        return done(info.key, F, { answer: info.basis && f.options ? visaBasis(F, f, { ...env, asked: q.raw }) : info.answer, at: { ...info.at, raw: q.all, said: q.raw }, review: info.review, index: info.index ?? at ?? index(info.key), field: f, score: 5 });
      }
    }

    const named = bySubject(field, asks, q, F, f, index);
    if (named.status !== 'unknown') return named;
    const claimed = statementsOnly(q, F, f, env);
    return claimed.status === 'answer' ? claimed : named;
  }

  /** A text about oneself, not the description of one job. */
  const SUMMARY = /^(?:(?:my|your|brief|short|personal|professional|career|executive|work|employment|job|relevant|experience|skills|profile|resume) )+(?:and (?:\w+ ))?(?:summary|overview)$|^(?:brief |short )?(?:summary|overview) of (?:(?:my|your|relevant|professional|work|career|past|previous|and|job) )*(?:experiences?|career|background|qualifications?|skills|profile|history)\b|\brelevant (?:skills|experience)(?: (?:and|or))?(?: (?:skills|experience|qualifications))?\b.*\b(?:for|to) (?:this|the) (?:position|role|job|opening)$/;
  const FLEXIBLE = /\b(?:flexib\w*|negotiab\w*|open to (?:discuss\w*|negotiat\w*))\b/;
  const ANYTHING = /\banything (?:else |more |further )?(?:(?:that |which )?(?:you|we|i)\b|to (?:add|share|tell))|\b(?:additional|further|other) (?:information|comments?|notes?) (?:you|to|for|about)\b/;
  /** "What position are you applying for?" */
  const APPLYING_FOR = /^(?:what|which) (?:\w+ )?(position|role|job|vacancy|opening|location|office|city|site|branch|store)s? (?:are you|is this|you are|do you wish to be|would you like to be) (?:\w+ )?(?:applying|applied|considered|application)(?: (?:to|for|in|at))*$|^(?:name of )?(?:the )?(position|role|job(?: title)?|vacancy|location) (?:you are |being |you re |youre )?(?:applying|applied) ?(?:for|to)?$/;
  function aboutJob(value, f, place) {
    if (!value) return null;
    const answer = make.text(place ? [value, value.split(',')[0]] : value);
    if (f.options) { const hit = answer.select(asOptions(f.options)); if (!hit || hit.score < 85) return null; }
    return { status: 'answer', key: place ? 'job.place' : 'job.title', answer, why: 'From the job on this page', review: '' };
  }

  /** Short labels, and what is left of a question once the sentence around it is gone. */
  function bySubject(field, asks, q, F, f, index) {
    const a = asks.find((x) => ['wh', 'request', 'label'].includes(x.form));
    if (!a) return attributesOnly(field, q, F, f, index);
    if ((NOT_ME.test(q.t) && !/\breferral source\b|\bsource of (?:the )?referral\b/.test(q.t)) || aboutOthers(a) || (!ENTRY[field.section] && THEIRS.test(q.t))) return LEAVE('someone else');
    const native = translate(a.t);
    // One word a sentence in another language shares with English ("Region", "Portfolio") doesn't tell what it asks.
    if ((native.foreign && !native.label) || (a.form === 'label' && words(a.t) > 2 && SENTENCE_ABROAD.test(a.t))) return { status: 'unknown' };
    const pointed = a.form === 'request' && POINTER.test(a.t) && a.before && matchDef({ ...signals(field, ''), label: norm(a.before), aria: '', placeholder: '', attrs: '', context: '' }, 5);
    if (pointed) return fromDef(pointed, a, q, F, f, index);
    if (a.form === 'label' && /^(?:in|for|at|during|on|as|with|by|to) /.test(a.t)) return { status: 'unknown' };
    // "your website, portfolio, GitHub or similar": any of them will do
    const linkish = ['label', 'request'].includes(a.form) && LINKS_ONLY.test(a.t) && matchDef({ ...signals(field, ''), label: a.t, aria: '', placeholder: '', attrs: '', context: '' }, 5);
    if (linkish) return fromDef(linkish, a, q, F, f, index);
    const { head: label, tail } = a.form === 'label' ? { head: native.label, tail: '' } : subjectOf(a.t);
    if (a.form !== 'label' && (/\bwhy\b|\bhow (?!many|much|long|soon)/.test(a.t) || words(label) > 6 || !HARMLESS_TAIL.test(tail))) return { status: 'unknown' };
    const hit = matchDef({ ...signals(field, label), label, aria: '', placeholder: '', attrs: '', context: field.section ? norm(field.context) : '' }, 5);
    // "Which city would you like to work in?" is about the job, not about where the applicant lives.
    if (hit && a.form !== 'label' && (hit.def.exclude?.test(a.t) || (WISH.test(a.t) && /^(?:address|experience|personal\.location)/.test(hit.def.key)))) return { status: 'unknown' };
    if (hit) return fromDef(hit, a, q, F, f, index);
    // "Social Media (LinkedIn, GitHub, etc.)": the note names what the label only hints at.
    const noted = a.form === 'label' && q.notes.length && words(q.all) <= 9 && LINKS_ONLY.test(norm(q.notes.join(' ')).replace(/\b(?:etc|eg)\b/g, '').replace(/\s+/g, ' ').trim()) && matchDef({ ...signals(field, ''), label: q.all, aria: '', placeholder: '', attrs: '', context: '' }, 5);
    if (noted) return fromDef(noted, a, q, F, f, index);
    return a.form === 'label' ? attributesOnly(field, q, F, f, index) : { status: 'unknown' };
  }

  /** "Are you authorized to work? Will you need sponsorship?" above one text box: both answers, spelled out. */
  /** Where the job is, when only the work-rights questions of the form tell: "Are you authorized to work in Germany?". Two countries tell nothing. */
  function countryOfForm(labels) {
    const named = new Set(labels.flatMap((raw) => { const t = norm(raw); return SPONSOR.test(t) || (AUTH_WORD.test(t) && WORK_WORD.test(t)) ? Places.find(raw).filter((p) => p.kind !== 'region').map((p) => p.country) : []; }));
    return named.size === 1 ? [...named][0] : '';
  }

  const WITH_ARTICLE = new Set(['US', 'GB', 'NL', 'AE', 'PH', 'BS', 'GM', 'MV', 'DO', 'CF']);
  function rightsInWords(asks, F, env) {
    const verdicts = asks.map((a) => (a.form === 'yesno' ? judge(a.raw, F, env) : null));
    const about = (key) => verdicts.some((v) => v?.key === key);
    if (!verdicts.every((v) => typeof v?.v === 'boolean') || !about('workAuth.authorized') || !about('workAuth.sponsorship') || F.authorized == null || F.sponsorship == null) return null;
    const named = countriesIn(asks.map((a) => a.raw).join(' '));
    if (!F.home || (named.length && !named.includes(F.home))) return null;
    const where = `${WITH_ARTICLE.has(F.home) ? 'the ' : ''}${countryName(F.home)}`;
    const text = `${F.authorized ? 'Yes, I am' : 'No, I am not'} authorized to work in ${where}. ${F.sponsorship ? 'Yes, I require' : 'No, I do not require'} visa sponsorship.`;
    return { status: 'answer', key: 'workAuth.authorized', answer: make.text(text), why: 'From your work authorization answers', review: '' };
  }

  /** Nothing recognisable is asked, but the options are claims about the applicant ("EXPORT CONTROLS …"). */
  function statementsOnly(q, F, f, env) {
    const claims = f.options && !isYesNoList(f.options) && (count(f.options.map(norm), SENTENCE) >= f.options.length / 2 || (F.relocate === false && RELOCATE.test(q.all) && f.options.some((x) => RELOCATE.test(norm(x)))));
    return (claims && byStatements(q.raw, F, f, env)) || { status: 'unknown' };
  }

  const WISH = /\b(?:appl(?:y|ying|ied)|prefer\w*|would you like|you would like|youd like|want\w*|interested|ideal\w*|future|hiring for)\b/;
  /** "Do you have a LinkedIn profile?", "Do you have a notice period?" above a text box: they want the thing, not a yes. */
  function thingWanted(a, q, F, f) {
    const m = /^(?:do|have|did|are|is) (?:you|there) (?:currently |already )?(?:have|has|got|use|go by|own|maintain)?\b ?(?:an? |any |your |the )*(.+)$/.exec(a.t);
    if (!m) return null;
    const info = infoAsked({ ...a, t: m[1] }, q, F, f);
    if (/^(?:personal\.preferred|prefs\.(?:notice|earliest))/.test(info?.key ?? '')) return info;
    const hit = matchDef({ ...signals(f, ''), label: subjectOf(m[1]).head, aria: '', placeholder: '', attrs: '', context: '' }, 5);
    return hit && /^links\./.test(hit.def.key) ? hit.def : null;
  }

  const LINKS_ONLY = new RegExp(`^(?:(?:${'an? the your my any or and to of for with here below us link links url urls profile profiles page account site similar other relevant professional personal website websites portfolio blog online linked in linkedin git hub github twitter dribbble behance social media web homepage'.split(' ').join('|')})(?: |$))+$`);

  /** "please add yours here": what "yours" stands for was said just before. */
  const POINTER = /^(?:(?:yours|it|them|that|this|one|link|url|a link|the link) ?)?(?:here|below|above)?$/;
  const signals = (field, label) => ({ kind: field.kind, oneOfTwo: /\b(?:start|end) date$/.test(norm(field.attrs)), type: (field.type ?? '').toLowerCase(), autocomplete: (field.autocomplete ?? '').toLowerCase().trim(), label, aria: norm(field.aria), placeholder: norm(field.placeholder), attrs: norm(field.attrs), context: norm(field.context), explicit: field.explicit, lang: field.lang, section: field.section ?? null, yesno: field.kind === 'checkbox' || (!!field.options && isYesNoList(field.options)) });

  const WISHED_PLACE = /\b(?:prefer\w*|desired?|wish\w*|like to|interest\w*|target|appl(?:y|ying|ied)|requested|choice|job|store|branch|clinic|restaurant|shop|hospital|bevorzugt\w*|gewunscht\w*|wunsch\w*|souhait\w*|prefere\w*|dese[aj]\w*|gewenst\w*|voorkeur\w*|desiderat\w*)\b/;
  function fromDef(hit, a, q, F, f, index) {
    const nicknamed = /\bpreferred (?:first ?)?name\b/.test(norm(f.attrs)) && !/\b(?:legal|non preferred)\b/.test(`${q.all} ${norm(f.attrs)}`); // a second "First Name", for the name you go by
    const key = hit.def.key === 'personal.fullName' && /\bprefer\w*/.test(q.all) ? 'personal.preferredFullName' : hit.def.key === 'personal.firstName' && nicknamed ? 'personal.preferredName' : hit.def.key;
    if (/coverLetterFile/.test(key)) return LEAVE('file', { key });
    if (/^address\.(?:zipCity|cityZip)$/.test(key)) {
      const box = norm(`${f.attrs ?? ''} ${f.autocomplete ?? ''}`), zip = /zip|plz|post/.test(box), city = /city|town|stadt|\bort\b|level2/.test(box); // "PLZ / Ort" above two boxes: their names tell which is which
      if (zip !== city) return done(zip ? 'address.postalCode' : 'address.city', F, { field: f });
    }
    // Where somebody would like to work, or where the job is, is where they live only when they won't move and the list offers it.
    if (WISHED_PLACE.test(q.all) && /^(?:address\.(?!line|house|full)|personal\.location$)/.test(key) && !(f.options && F.relocate === false)) return { status: 'unknown' };
    const at = whichEntry(q, key, f, F);
    if (at === null) return missingEntry(key, f);
    if (/^workAuth\.(?:authorized|sponsorship|visaStatus)$/.test(key)) {
      const env = f.env ?? {}, where = jurisdiction(q.raw, F, env);
      if (!where.ok) return LEAVE('elsewhere', { key, why: where.reason });
      const basis = key !== 'workAuth.sponsorship' && f.options && visaBasis(F, f, { ...env, asked: q.raw });
      if (basis) return done(key, F, { answer: basis, score: hit.score });
      if (key !== 'workAuth.visaStatus' && standing(where, F).settled) return done(key, F, { answer: make.bool(key === 'workAuth.authorized'), score: hit.score });
    }
    const out = done(key, F, { at: { raw: q.all, said: q.raw }, index: at ?? index(key), field: f, score: hit.score });
    return hit.guessed && out.status === 'answer' && !out.review ? { ...out, review: 'Guessed from the page layout' } : out;
  }

  /** The label said nothing useful: autocomplete, name, id and wrapper attributes may. */
  function attributesOnly(field, q, F, f, index) {
    if (q.t && words(q.t) > 5) return { status: 'unknown' };
    const label = translate(q.t).label, sig = signals(field, label);
    const hit = matchDef(mute(sig) ? sig : { ...sig, autocomplete: '', attrs: '', context: '' });
    if (!hit || (q.t && hit.def.key === 'links.website' && hit.score < 5)) return { status: 'unknown' };
    return fromDef({ ...hit, guessed: hit.score < 3 || unread(sig) }, { t: label }, q, F, f, index);
  }

  /** Asked about a job or degree the applicant doesn't have ("GPA (Doctorate)", "Previous employer" in a first job): "Not applicable" if offered. */
  function missingEntry(key, f) {
    const na = f.options?.find((x) => NOT_APPLICABLE.test(norm(x)) || /do not (?:recall|hold|have)|did not/.test(norm(x)));
    const why = key.startsWith('experience') ? 'Your work history has no such job' : 'Your education list has no such degree';
    return na ? { status: 'answer', key, answer: make.text(na), why, review: '' } : LEAVE('not applicable', { key, why });
  }

  function visaBasis(F, f, env) {
    const notes = new Map();
    const s = make.statements((x) => { const verdict = judge(x, F, env); notes.set(x, verdict?.review); return verdict?.v ?? null; }, { text: F.p.workAuthorization?.visaStatus }), hit = s.select(asOptions(f.options));
    if (hit) return { ...s, review: notes.get(f.options[hit.i]) || '' };
    return isYesNoList(f.options) ? undefined : F.p.workAuthorization?.visaStatus ? make.text(F.p.workAuthorization.visaStatus) : undefined;
  }

  // ── Typing it ───────────────────────────────────────────────────────────

  const MASK = /(?<![\p{L}\p{N}])((\p{L})\2{0,3})([\s.\/,-]+)((\p{L})\5{0,3})(?:([\s.\/,-]+)((\p{L})\8{0,3}))?(?![\p{L}\p{N}])/gu;
  /** The letters for a month, and those for a year when only two of them stand there. Whatever else is a day: DD, TT, JJ, GG, PP, ДД. */
  const MONTH_LETTER = /^[MМKH]/u, YEAR_LETTER = /^[YRÅÉVГ]/u;
  /** "TT.MM.JJJJ", "jj/mm/aaaa", "GG.AA.YYYY", "MMM D, YYYY", "ÅÅÅÅ-MM-DD": [{ is: 'day' | 'month' | 'year', size, between }], or null. */
  function maskIn(words) {
    for (const m of words.normalize('NFC').toUpperCase().matchAll(MASK)) {
      const parts = [[m[1], ''], [m[4], m[3]], [m[7], m[6]]].filter(([g]) => g).map(([g, between]) => ({ is: MONTH_LETTER.test(g) ? 'month' : g.length > 3 || YEAR_LETTER.test(g) ? 'year' : '', size: g.length, between }));
      const has = (is) => parts.some((p) => p.is === is);
      if (parts.length === 3) {
        if (!has('month') && has('year') && !parts[1].is) parts[1].is = 'month'; // GG.AA.YYYY
        if (!has('year') && has('month') && /^[JA]/.test(m[7])) parts[2].is = 'year'; // JJ/MM/AA, TT.MM.JJ
      }
      if (parts.every((p) => p.size === 1) && /[^DTJGMYAR\s.\/,-]/u.test(m[0])) continue; // "(m/w/d)" are people
      for (const p of parts) p.is ||= 'day';
      const one = (is) => parts.filter((p) => p.is === is).length === 1;
      if (one('month') && (parts.length === 3 ? one('year') && one('day') : one('year') || parts.every((p) => p.size === 2))) return parts;
    }
    return null;
  }
  /** "e.g. 25/12/2026", "2026-12-31", "03/2027": a date shown as an example tells the order, unless both numbers could be the month. */
  function exampleIn(words) {
    const m = /(?<![\d.\/-])(\d{1,4})([.\/-])(\d{1,2})(?:\2(\d{4}|\d{2}))?(?![\d\/-])|(?<![\d.\/-])(\d{1,2})([.\/-])(\d{4})(?![\d.\/-])/.exec(words);
    if (!m) return null;
    if (m[7]) return [{ is: 'month', size: m[5].length, between: '' }, { is: 'year', size: 4, between: m[6] }];
    const [, a, by, b, c] = m, order = a.length === 4 ? (c ? 'year month day' : +b <= 12 ? 'year month' : '') : !c || a.length > 2 ? '' : +a > 12 ? 'day month year' : +b > 12 ? 'month day year' : '';
    const size = [a, b].some((x) => x.length === 1) ? 1 : 2;
    return order ? order.split(' ').map((is, i) => ({ is, size: is === 'year' ? [a, b, c][i].length : size, between: i ? by : '' })) : null;
  }

  /** How the page wants a date written, wherever around the box it says so. null: it doesn't. */
  function dateParts(field) {
    const shown = [field.format, field.placeholder, field.label, field.aria, field.hint, field.beside, field.title, field.above].filter(Boolean);
    for (const read of [maskIn, exampleIn]) for (const words of shown) { const parts = read(String(words)); if (parts) return parts; }
    return null;
  }

  /** The days of the unit a number is asked in: "(months)", "in Wochen". An example only shows how to write it: "e.g. 2 weeks". */
  function unitIn(words) {
    const t = norm(words).replace(/\b(?:e ?g|z ?b|p ?ex|for (?:example|instance)|such as|zum beispiel|par exemple|por ejemplo)\b.*|\d+ [a-z]+/g, ' ');
    const units = new Set(t.split(' ').map((w) => O.durationUnit(w)).filter(Boolean));
    return units.size === 1 ? [...units][0] : undefined;
  }
  /** What to type into a plain text box, honouring the format the page asks for. */
  function textFor(answer, field = {}) {
    if (answer.type === 'duration' && answer.days != null) {
      const unit = [field.label, field.aria, field.beside, field.placeholder].map(unitIn).find(Boolean), n = unit && answer.days / unit;
      const rounded = n >= 1 ? Math.round(n) : Math.round(n * 4) / 4;
      if (unit && (rounded || !answer.days)) return String(rounded);
      if (field.type === 'number') return unit ? '' : /\d+/.exec(answer.text)?.[0] ?? String(answer.days);
    }
    if (answer.type === 'place' && (SHORT_NAME.test(norm([field.label, field.aria, field.hint].join(' '))) || /^(?:(?:e\.?g|ex|z\.?b)\b\W*)?[A-Z]{2}$/.test(field.placeholder ?? ''))) return answer.candidates.find((t) => /^[A-Z]{2}$/.test(t)) ?? answer.text;
    if (answer.type !== 'date') return answer.text ?? '';
    const { y, m, d } = answer.date;
    const mm = O.pad(m), dd = O.pad(d || 1), yyyy = String(y);
    if (field.type === 'date') return `${yyyy}-${mm}-${dd}`;
    if (field.type === 'month') return `${yyyy}-${mm}`;
    const hint = norm(`${field.label ?? ''} ${field.aria ?? ''} ${field.placeholder ?? ''} ${field.attrs ?? ''}`);
    const parts = dateParts(field);
    if (parts) return parts.map((p) => p.between + { year: () => (p.size > 2 ? yyyy : yyyy.slice(2)), day: () => (p.size > 1 ? dd : String(d || 1)), month: () => (p.size > 3 ? O.MONTHS[m - 1] : p.size === 3 ? O.MONTHS[m - 1].slice(0, 3) : p.size > 1 ? mm : String(m)) }[p.is]()).join('');
    const month = /\b(?:month|mm|mois|mes|mese|maand)\b|monat\b/.test(hint), year = /\b(?:year|yyyy|yy|annee|ano|anno|jaar)\b|jahr\b/.test(hint);
    if (year && !month) return yyyy;
    if (month && !year) return mm;
    if (!d) return `${mm}/${yyyy}`;
    const local = LOCAL_DATE.find(([rx]) => rx.test(field.lang ?? ''))?.[1];
    return local ? local.replace('D', dd).replace('M', mm).replace('Y', yyyy) : answer.text;
  }
  /** Outside English nobody writes "March 15, 2027". */
  const LOCAL_DATE = [[/^(?:de|pl|cs|sk|ru|uk|fi|nb|nn|no|da|tr|ro|bg|hr|sl|et|lv)\b/i, 'D.M.Y'], [/^(?:fr|es|it|pt|el|he|ar|vi|id|ca)\b/i, 'D/M/Y'], [/^nl\b/i, 'D-M-Y'], [/^(?:sv|lt|hu|zh|ja|ko)\b/i, 'Y-M-D']];

  globalThis.HasanifyQuestions = Object.freeze({ read, plan, followsUp, countryOfForm, entriesNamed: (raw, key, ctx, loose) => entriesNamed(besidesExamples(read(raw)), key, factsOf(ctx), loose), judge: (raw, ctx, env) => judge(raw, factsOf(ctx), env), textFor, dateParts, totalYears, newestFirst, phoneOf, payOf, gradeOf, valueOf: (key, ctx, at) => valueOf(key, factsOf(ctx), at), national, DEFS, DEF_BY_KEY, matchDef, SCREENING: SCREENING.map(([k]) => k), parseDate });
})();
