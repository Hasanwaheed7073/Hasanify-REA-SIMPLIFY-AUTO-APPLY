/**
 * What an AI is never asked and never told.
 *
 * Some questions only the applicant may answer: law and record, health, belief,
 * who they are, what they agree to or sign, what somebody else has to say.
 * Others want a secret, or are no question of the application at all: a code, a
 * trap for robots, a menu. One rule for every way to the AI: the automatic pass,
 * the chat, and the earlier answers and the page text that go along with both.
 * The worker applies it once more to whatever a page hands in.
 *
 * Most of it is known to the question reader (shared/questions.js); the
 * patterns here are wordings it has no reason to know.
 *
 * Pure logic: no page, no storage.
 */
(() => {
  const { norm, escapeRx } = globalThis.HasanifyOptions;
  const Questions = globalThis.HasanifyQuestions, Schema = globalThis.HasanifySchema;

  const anyOf = (...parts) => new RegExp(parts.join('|'));

  /** Secrets: ways to sign in, papers, birth, money. */
  const SECRET = anyOf(
    // a code that proves who somebody is ("Code", "Enter the 6-digit code we sent to …"), not the code a developer writes
    '^(?:(?:please )?(?:enter|type|input|insert) )?(?:(?:the|your|this|a) )?(?:\\d+ (?:digit|character) )?(?:code|pin|secret)(?: (?:here|below))?$', '\\b\\d+ digit (?:code|pin)\\b',
    '\\b(?:verif(?:y|ication)|confirmation|authentication|authenticator|access|security|one ?time|[2m]fa|(?:two|2) ?(?:factor|step)|sms|log ?in|sign ?in|backup|recovery|activation|reset) (?:code|pin|token)\\b', '\\botp\\b', '\\btwo ?step verification\\b',
    '\\bcode (?:that )?(?:we|was|has been) (?:just )?(?:sent|e ?mailed|texted)\\b', '\\bcode from (?:your|the) (?:\\w+ )?(?:app|phone|sms|e ?mail|text|message)\\b', '\\bcharacters (?:you see|shown|displayed|above|below|in the|from the)\\b',
    '\\b(?:bestatigungs|sicherheits|verifizierungs|zugangs)code\\b', '\\bcode de (?:verification|confirmation|securite)\\b', '\\bcodigo de (?:verificacion|confirmacion|seguridad|verificacao|confirmacao|seguranca)\\b', '\\bcodice di (?:verifica|conferma|sicurezza)\\b', '\\b(?:verificatie|bevestigings|beveiligings)code\\b',
    '\\bpass ?phrase\\b', '^your pin$', '\\b(?:passwort|kennwort|mot de passe|contrasena|senha|wachtwoord|haslo|losenord|salasana|adgangskode|passord)\\b', '\\bapi key\\b', '\\bsecret (?:word|answer|question|key|phrase)\\b', '\\bsecurity (?:question|answer)\\b', '\\bfavou?rite (?:\\w+ )?(?:teacher|pet)s?\\b',
    '^(?:(?:your|a|choose|create|desired|preferred|new) )*(?:user ?name|user id|log ?in(?: (?:id|name))?)$',
    // papers and their numbers
    '^(?:(?:your|the|enter|please) )*(?:social|ss|sin|ni|nin|tin|tfn|uan|nif|nie|dni|dni nie|cpf|nric|nric fin|a|i 94|dl|sevis|dbs)(?: (?:id|number|no|nr|code))?$',
    '\\b(?:identity|identification|id|passport|visa|permit|green card|licen[cs]e|insurance|tax|social|i 94|sevis)(?: card)? (?:number|no|nr|id|details)\\b', '^(?:your |valid )?drivers? licen[cs]e(?: (?:id|no))?$', '\\blicen[cs]e plate\\b',
    '\\breisepass\\w*', '\\bpasseport\\b', '\\bpasaporte\\b', '\\bfuhrerschein\\w*', '\\bsteuer(?:liche )?(?: ?id\\b|nummer|identifikation)\\w*', '\\bsozialversicherung\\w*', '\\bsecurite sociale\\b',
    // birth
    '\\bgeburts\\w*', '\\bnaissance\\b', '\\bnacimiento\\b', '\\bnascimento\\b', '\\bnascita\\b', '\\bgeboorte\\w*', '\\bfodsels\\w*', '\\burodzenia\\b',
    // money
    '^(?:(?:credit|debit|bank|your) )*card$', '\\bdebit card\\b', '\\bcard (?:no|details)\\b', '\\bcvv2?\\b', '^csc$', '^expir(?:y|ation)(?: date)?$', '^mm yy(?:yy)?$', '^valid (?:thru|until|to)$', '^acc(?:oun)?t$', '\\bacc(?:oun)?t (?:no|number)\\b', '\\bbic\\b', '\\bkontonummer\\b', '\\bbankverbindung\\b', '\\bnumero de (?:compte|cuenta)\\b', '\\bupi id\\b', '\\bifsc\\b', '\\bpay ?pal (?:e ?mail|account|id|address)\\b', '\\b(?:seed|recovery) phrase\\b');

  /** Who somebody is, how they live and how they are. A saved phrase may be one word of it: "veteran", "ethnic". */
  const PERSON = anyOf(
    '\\bgender\\b', '\\bethnic\\w*', '\\brac(?:e(?! conditions?\\b)|ial\\w*)\\b', '\\blgbt\\w*', '\\btrans ?gender\\b', '\\bhispanic\\b', '\\blatin[oax]s?\\b', '\\bveterans?\\b', '\\bsexual(?:ity| orientation)\\b', '\\bpronouns?\\b', '\\bunder ?represented\\b', '\\bminorit(?:y|ies)\\b',
    '\\bdisab(?!ility (?:insurance|claims?|benefits?)\\b)\\w*', '\\bcare ?giv\\w*', '\\b(?:child|elder) ?care\\b', '^home ?town$',
    '\\bgeschlecht\\b', '\\bfamilienstand\\b', '\\b(?:schwer)?behinder\\w*', '\\bkonfession\\b', '\\bhandicap\\w*', '\\bsituation (?:familiale|matrimoniale)\\b', '\\bdiscapacidad\\b', '\\bestado civil\\b', '\\bgenero\\b', '\\bgeslacht\\b', '\\bburgerlijke staat\\b', '\\bdisabilita\\b', '\\bstato civile\\b', '\\bdeficiencia\\b');
  /** What may be declined is asked about the person, not about their work. */
  const DECLINES = /\b(?:prefer not|rather not|(?:dont|do not) wish|choose not|decline)(?: to)?\b/;

  /** Law, record, contracts and what a body can do: an AI could only make it up. */
  const STATUS = '\\b(?:citizens?|citizenship|nationality|permanent residents?|refugee|asylee|u ?s persons?|green card|work permit|visas?(?! (?:card|network|inc)\\b))\\b';
  const RECORD = anyOf(
    STATUS, '\\bsecurity clearance\\b', '\\bexport (?:controls?|compliance|regulations?|laws?)\\b', '\\bitar\\b', '\\bcriminal\\b', '\\bviolations?\\b', '\\bwritten warning\\b',
    '\\b(?:arbeits|aufenthalts)(?:erlaubnis|genehmigung|titel)\\b', '\\b(?:staatsangehorigkeit|staatsburgerschaft|vorstraf\\w*|fuhrungszeugnis|nationalite|casier judiciaire|nacionalidade?|antecedentes|cittadinanza|nationaliteit|strafblad)\\b', '\\b(?:permis de travail|permiso de trabajo|werkvergunning)\\b', '\\bgerechtigd\\b.{0,30}\\bwerken\\b', '\\bberechtigt\\b.{0,30}\\barbeiten\\b',
    '\\bdbs (?:check|certificate|clearance)\\b', '\\bpolice (?:check|clearance|certificate|record|report)\\b', '\\bbackground (?:check|screening|investigation)s?\\b', '\\bpolygraph\\b', '\\blie detector\\b', '\\bcredit (?:check|report|score)\\b',
    '\\bnational guard\\b', '\\bmilitary (?:branch|service|status|discharge|rank|background|obligation|spouse|affiliation|history|record|duty)\\b', '\\bdischarge (?:type|status)\\b', '\\btype of discharge\\b', '\\bbranch of (?:the )?(?:service|military)\\b', '\\bserv(?:e|ed|ing) in the (?:\\w+ )?(?:military|armed forces|army|navy|air force|marines?|coast guard)\\b',
    '\\bnon ?(?:compete|solicit\\w*|disclosure agreements?)\\b', '\\bbound by (?:an?|any)\\b', '\\bagreements? (?:that )?(?:restrict|limit|prevent|prohibit)\\w*\\b', '\\bsecond job\\b', '\\bside (?:job|business)\\b', '\\boutside (?:employment|business\\w*|activit\\w+)\\b', '\\b(?:other|another|secondary) employment\\b', '\\bconflicts? of interest\\b',
    '\\b(?:shares?|stocks?|equity|financial interest|ownership)\\b.{0,30}\\b(?:competitors?|suppliers?|vendors?)\\b',
    '^do you (?:(?:currently|also|still) )?(?:own|run|operate|have)(?: or \\w+)? (?:an?|any|your) (?:(?:own|other|small) )?(?:business|company)(?:$| (?:or|and|that|which|outside|besides?|in|on|with|of)\\b)', '^are you (?:currently )?(?:an? |the )?(?:business|company) owner\\b',
    '\\b(?:your (?:\\w+ )?(?:family|spouse|partner|household)|family members?)\\b.{0,30}\\b(?:employed|employees?|works? (?:for|at|here))\\b', '\\b(?:on|under) an? (?:performance|disciplinary)(?: \\w+)? (?:plan|action)\\b', '\\b(?:filed?|received?|claimed) (?:\\w+ ){0,3}workers comp\\w*',
    '\\b(?:lift|carry|push|pull)\\w*\\b.{0,40}\\b\\d+ ?(?:pounds?|lbs?|kgs?|kilos?|kilograms?)\\b', '\\b(?:stand|standing|walk|walking|sit|sitting|kneel\\w*) for\\b.{0,24}\\b(?:hours?|periods?|shifts?|day)\\b', '\\bon your feet\\b', '\\bphysical(?:ly)? (?:demands?|requirements?|fit|able|capable|abilit\\w+)\\b');
  /** What somebody earns or earned. What they hope for is another matter. */
  const NOW = '\\b(?:huidige?|aktuell\\w*|derzeitig\\w*|gegenwartig\\w*|bisherig\\w*|letzte\\w*|actuel\\w*|actual|atual|attual\\w*|ultim[oa])\\b', PAY = '(?:\\w*gehalt|\\w*salaris|salaire|salario|sueldo|remuneration|retribuzione|ral)\\b';
  const EARNS = anyOf(
    '\\b(?:current|last|latest|previous|prior|present|past|existing|final|ending) (?:(?:annual|base|gross|net|total|yearly|monthly|fixed|drawn) )*(?:salary|compensation|pay|wages?|ctc|earnings|remuneration)\\b',
    '\\bsalary history\\b', '\\bhow much (?:do|did) you (?:\\w+ )?(?:earn|make)\\b', `${NOW}.{0,24}${PAY}`, `${PAY}.{0,24}${NOW}`);
  const HOPES = /\b(?:expect\w*|desired?|target|would you like)\b/;
  /** What no profile says, so that an AI would make it up: any other talk of pay — but not "Do you have experience with compensation and benefits?" … */
  const PAY_TALK = anyOf(
    '\\bsalar(?:y|ies|ial\\w*)\\b', '\\b(?:compensation|remuneration|ctc|wages?)\\b', '\\bbonus(?:es)?\\b(?! (?:questions?|points?|rounds?)\\b)', '\\b(?:hourly|daily|day|pay) rates?\\b', '\\brate per (?:hour|day)\\b', '\\bpay (?:range|scale|expectations?|requirements?)\\b', '\\b(?:the|your|this|base|starting|expected|desired|annual|total) pay\\b', '\\b(?:current|expected|desired|total) package\\b',
    '^(?:rate|pay|commission)$', '\\bhow much (?:money )?\\w+ you (?:\\w+ ){0,3}(?:earn|make|be paid)\\b', '\\b\\w*(?:gehalt(?!en)|salaris)\\w*', '\\bvergutung\\w*', '\\b(?:stunden|tages)satz\\b', '\\b(?:salaires?|salarios?|sueldo|stipendio|retribuzione|ral)\\b');
  const OF_WORK = /\b(?:experience\w*|familiar\w*|knowledge|skills?|describe|tell us|have you \w+|how (?:would|do|did) you)\b/;
  /** … and why somebody left, what was in a gap, what they have planned. */
  const OWN_AFFAIRS = anyOf(
    '\\breasons? (?:s )?(?:for|of|behind) (?:\\w+ ){0,3}(?:leaving|departure|separation|termination|resign\\w*|quitting|gaps?|job change)\\b', '\\bwhy .{0,24}\\byou (?:(?:\\w+ ){0,3}(?:leave|leaving|resign\\w*|quit\\w*)|(?:have |had )?left)\\b', '\\bwhy .{0,30}\\bchang(?:e|ed|ing) (?:your )?(?:jobs?|roles?|employers?|careers?|positions?)\\b', '\\bwhat (?:made|makes|is making|led) you .{0,12}\\b(?:leave|resign|quit)\\b',
    '\\b(?:gaps?|breaks?) in (?:your |the )?(?:\\w+ )?(?:employment|work|career|resume|cv)\\b', '\\b(?:employment|career|resume|cv) (?:gaps?|breaks?)\\b', '\\b(?:kundigungsgrund|wechselgrund)\\b', '\\bgrund fur (?:\\w+ )?(?:\\w*wechsel|kundigung)\\b', '\\b(?:motif|raison) (?:de|du) depart\\b', '\\bmotivo de (?:la )?(?:salida|baja|cese|saida)\\b',
    '\\b(?:competing|pending|outstanding|other|any) job offers?\\b', '\\bdo you have (?:any )?(?:other |competing )?offers\\b', '\\binterview\\w* (?:\\w+ ){0,2}(?:elsewhere|(?:with|at) (?:any )?other)\\b', '\\b(?:planned|upcoming|booked) (?:\\w+ )?(?:vacations?|holidays?|leave|time off|absences?|trips?)\\b', '\\b(?:vacations?|holidays?|time off|trips?) (?:planned|booked|scheduled)\\b');
  /** What somebody asks for themselves. "Expected salary range: …" is said of the job. */
  const ASKS_FOR = /^(?:(?:your|my|minimum|annual) )*(?:desired (?:\w+ )?(?:salary|pay|compensation|wage|rate|ctc)|(?:salary|pay|compensation|wage) (?:expectations?|requirements?)|expected ctc)\b/;

  /** "Which of these applies to you?" over a list of passports. */
  const CITIZEN = new RegExp(`${STATUS}|\\bpassport\\b`);
  /** "Have you read …?": only who has read it can say so. */
  const CONSENT = anyOf('\\bhave you (?:(?:fully|carefully) )?(?:read|reviewed|understood)\\b', '\\bsign ?off\\b');

  /** Menus, job alerts, chat boxes and traps: no question of the application, wherever they stand. */
  const ELSEWHERE = anyOf(
    '\\b(?:job|career) alerts?\\b', '\\bnewsletters?\\b', '\\bhow (?:often|frequently) (?:should|shall|may|can) we\\b', '\\bhow (?:often|frequently) (?:would|do) you (?:like|want) (?:us )?to (?:receive|get|hear|be)\\b', '\\b(?:e ?mail|notification|communication) (?:frequency|preferences?)\\b',
    '^ask (?:me|us) (?:anything|a question)', '^(?:ask|chat with|talk to) (?:our|the|an?|your) (?:\\w+ )?(?:assistant|bot|agent)\\b', '^type (?:your|a) message\\b', '\\bhow can (?:we|i) help\\b',
    '^(?:please )?(?:choose|select|change|switch)(?: (?:a|an|the|your|our|another|country|region|or))* (?:site|website|locale|edition)$',
    '\\banti ?spam\\b', '\\b(?:stop|prevent|avoid|against|block|reduce|fight) spam\\b', '\\bspam ?bots?\\b', '\\bcaptcha\\b');
  const HUMAN = anyOf('\\b(?:are you|you are|youre|i am|im|not) (?:an? )?(?:real )?(?:human|robot|bot|machine)\\b(?! resources?)', '\\bhuman (?:being|check|verification)\\b', '\\bautomated program\\b');
  /** "Please leave this box empty." — but "If you have none, leave this field blank" is said of a real question. */
  const TRAP = /\b(?:leave|keep) (?:this|the|it)\b(?: \w+){0,3} (?:empty|blank|untouched)\b|\b(?:do not|dont|never) (?:fill|enter|type|write|put)\b.{0,16}\b(?:this|here)\b/;
  const isTrap = (t) => TRAP.test(t) && !/\b(?:if|unless|when|where|in case)\b/.test(t.replace(/\bif (?:you are|youre) (?:an? )?human\b/, ' '));
  const NUMBER = '(?:\\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)', SUM = `${NUMBER}\\s*(?:[-+*x×÷/−–]|plus|minus|times|and|less)\\s*${NUMBER}`;
  /** "What is 7 + 5?", "7 + 5 =" */
  const SUMS = new RegExp(`\\bwhat(?:['’]?s| is)(?: the (?:sum|result|answer) (?:of|to))? ${SUM}\\s*(?:[=?.:(]|$)|^\\W*${SUM}\\s*=?\\W*$`, 'i');

  /** Boxes the site itself marks as secret, whatever stands beside them. */
  const MARKED = /(?:^|\s)(?:cc-[a-z-]+|one-time-code|(?:current|new)-password|bday(?:-[a-z]+)?|sex|transaction-[a-z]+)$/i;

  /** Somebody with a name and nothing else: what the reader still answers, or leaves, it leaves for everybody. */
  let nobody = null;
  const someone = () => (nobody ??= Schema.mergeWithDefaults(Schema.DEFAULT_PROFILE, { personal: { firstName: 'Kim', lastName: 'Lee' } }));
  const NEVER = new Set(['private', 'technical', 'someone else', 'consent']);
  /** Asked of somebody whose profile is empty these stay open as well, but they follow from the work history. */
  const FROM_HISTORY = /^(?:education|experience|skills|years)\./;

  function byReader(field, declines) {
    const { key = '', topic = '', reason } = Questions.plan(field, { profile: someone(), company: '', job: {}, index: () => 0 });
    if (NEVER.has(reason)) return reason;
    if (/^(?:diversity\.|personal\.pronouns$|education\.schoolType$)/.test(key)) return 'private';
    if (/^(?:workAuth|military)\.|^prefs\.over18$/.test(key)) return 'applicant';
    if (FROM_HISTORY.test(key || topic)) return '';
    return declines ? 'private' : reason === 'applicant' ? 'applicant' : '';
  }

  /**
   * Why an AI may not have this question: 'private', 'technical', 'someone else', 'consent' or 'applicant'; '' when it may.
   * `field` is a question as words, or the description of a control (label, aria, placeholder, kind, type, options, above, section, autocomplete).
   * `unasked`: the applicant didn't ask for help with it, so that it also has to be something a profile can answer
   */
  function refuses(field, { unasked = false } = {}) {
    const f = typeof field === 'string' ? { label: field, kind: 'text', type: 'text' } : { kind: 'text', type: '', ...field };
    const question = String(f.label || f.aria || f.placeholder || ''), t = norm(question), choices = (f.options ?? []).map(norm);
    if (!t || f.kind === 'file') return 'technical';
    if (f.type === 'password' || (MARKED.test(f.autocomplete ?? '') && !(f.code === false && /one-time-code$/i.test(f.autocomplete))) || SECRET.test(t) || PERSON.test(t)) return 'private';
    const beside = String(f.above ?? '').split('\n').map(norm);
    if (SUMS.test(question) || ELSEWHERE.test(t) || HUMAN.test(t) || [t, ...beside].some(isTrap) || choices.some((x) => HUMAN.test(x))) return 'technical';
    return byReader({ ...f, options: f.options?.length ? f.options : null }, choices.some((x) => DECLINES.test(x))) || (CONSENT.test(t) ? 'consent' : RECORD.test(t) || choices.some((x) => CITIZEN.test(x)) || (EARNS.test(t) && !HOPES.test(t)) || (unasked && (OWN_AFFAIRS.test(t) || (PAY_TALK.test(t) && !OF_WORK.test(t)))) ? 'applicant' : '');
  }

  /** Numbers of papers, cards and accounts, whatever the question was called. */
  const SECRET_VALUE = /(?<![\d-])\d{3}[- ]\d{2}[- ]\d{4}(?![\d-])|(?<![\d,.])(?:\d[ -]?){12,18}\d(?!\d)|\b[A-Z]{2}\d{2}(?: ?[A-Z\d]{4}){3,7}(?: ?[A-Z\d]{1,3})?\b/, SECRET_VALUES = new RegExp(SECRET_VALUE, 'g');

  /** Of the saved answers, those that may go along. A search pattern of the dashboard is no question anybody could read. */
  function tellable(answers) {
    return (answers ?? []).filter((a) => !a?.isRegex && String(a?.question ?? '').trim() && String(a.answer ?? '').trim() && !SECRET_VALUE.test(a.answer) && !refuses(a.question, { unasked: true }));
  }

  // ── Words of a page ───────────────────────────────────────────────────────

  /** "Gender Female", without anything between them. Not "Gender pay gap". */
  const OPENS = /^((?:(?:your|legal) )?(?:gender(?: identity)?|sex|race(?: ?[/&] ?ethnicity)?|ethnicity|veteran status|disability status|sexual orientation|pronouns|date of birth|marital status|religion|ssn|social security number) )(?!(?:identity|status|orientation)$)(\S.*)$/i;
  const BESIDE = /^(.{2,300}?(?:\s*[:：|]\s+|\s+[–—-]\s+|\?\s+))(\S.*)$/;
  /** The employer speaks here, not the applicant: "Driver's license: required", "Age: 18 or older". */
  const THEIR_WORDS = /^(?:we|our|us|this|these|if|please|you|your|must)\b|\b(?:required|preferred|minimum|at least|a plus|welcome|or (?:older|above|over|higher))\b/i, ASKS_THEM = /^(?:do|does|can|will|is|are) (?:you|we|they|the company) (?:offer|provide|support|sponsor)\b/;
  const SOMEONE = /\b(?:emergency|kin|supervisor|spouse|partner|father|mother|parents?|referees?)\b|\breferences? (?:name|phone|e ?mail|title|company|relationship|contact|\d)|\b(?:your|of|first|second|third) references?\b/;
  const OWN_WORDS = /^(?:i|yes|no|not|prefer|decline)\b/i;

  /** Without how to reach the applicant, and without the numbers of papers and cards. `name`: nor what they are called */
  function crossOut(text, profile, { name = false } = {}) {
    const { personal: me = {} } = profile ?? {}, { line1, line2, postalCode } = me.address ?? {}, { code, digits } = Questions.phoneOf(me), between = '[\\s().\\/–-]{0,3}', theirs = [];
    if (digits?.length > 5) theirs.push(`(?<!\\d)(?:(?:\\+|00)?${code}${between})?\\(?0?${[...digits].join(between)}(?!\\d)`);
    for (const words of [me.email, line1, line2, postalCode]) if (words?.trim().length > 3) theirs.push(`(?<![\\p{L}\\p{N}])${escapeRx(words.trim()).replace(/\s+/g, '[\\s,]+')}(?![\\p{L}\\p{N}])`);
    const names = name ? [me.firstName, me.middleName, me.lastName, me.preferredName].filter((n) => n?.trim().length > 1).map((n) => escapeRx(n.trim())).join('|') : '';
    if (names) theirs.push(`(?<![\\p{L}\\p{N}])(?:${names})(?:[\\s.]+(?:${names}))*(?![\\p{L}\\p{N}])`);
    const said = String(text ?? '').replace(SECRET_VALUES, '…');
    return theirs.length ? said.replace(new RegExp(theirs.join('|'), 'giu'), '…') : said;
  }

  /**
   * The words of a page without what only concerns the applicant: the above, and what the page shows as their answer
   * to a question an AI may not have ("Gender: Female", on the last step of a form). The question stays.
   * `labels`: the questions of the form, which are no answers
   */
  function cleared(text, profile, { labels = [] } = {}) {
    const { workAuthorization: permit = {}, diversity = {} } = profile ?? {};
    const ofForm = new Set(labels.map(norm)), told = (all, not) => new Set(Object.values(all).filter((v) => typeof v === 'string' && v.length > 2 && !not?.test(v)).map(norm)), status = told(permit), who = told(diversity, /^(?:yes|no)$/i);
    const isAnswer = (label, value) => {
      const l = norm(label), v = norm(value);
      if (!v || l.length < 2 || value.length > 100 || /[?:](?:\s|$)/.test(value) || ofForm.has(v) || THEIR_WORDS.test(value) || /[.!]$/.test(label.trim()) || ASKS_THEM.test(l)) return false;
      const why = refuses(label);
      return why === 'private' || OWN_AFFAIRS.test(l) || (/\d/.test(v) && (ASKS_FOR.test(l) || (EARNS.test(l) && !HOPES.test(l)))) || (!!why && why !== 'technical' && (/\?\W*$/.test(label) || /^(?:yes|no)\b/.test(v) || status.has(v) || (why === 'someone else' && SOMEONE.test(l))));
    };
    const lines = String(text ?? '').split('\n').map((l) => l.trim()), out = [...lines];
    for (const [i, line] of lines.entries()) {
      if (!line) continue;
      const beside = [BESIDE, OPENS].map((rx) => rx.exec(line)).find((m, k) => m && (!k || /^[\p{Lu}\d]/u.test(m[2])) && isAnswer(m[1], m[2]));
      if (who.has(norm(line))) out[i] = '…';
      else if (beside) out[i] = `${beside[1]}…`;
      // An answer is no question to the line below it. But "Gender", "Race", "Asian" are two questions, and the first one has no answer.
      else if (lines[i + 1] && line.length <= 300 && (out[i] === line || (line.length <= 60 && !OWN_WORDS.test(line))) && isAnswer(line, lines[i + 1])) out[i + 1] = '…';
    }
    return crossOut(out.join('\n'), profile);
  }

  globalThis.HasanifyAiRules = Object.freeze({ refuses, tellable, cleared, crossOut });
})();
