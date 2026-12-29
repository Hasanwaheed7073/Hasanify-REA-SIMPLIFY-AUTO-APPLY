/**
 * What the applicant answered before, and when it may be used again.
 *
 * Answers come from two places. The dashboard holds phrases somebody wrote on
 * purpose ("why do you want to work"): they win over everything. The others
 * were learned from what was typed into a form: they are used for the same
 * question, or, as a last resort and marked for a look, for one that asks the
 * same in other words. Not every one of them is an answer for everybody:
 *   • a fact about one employer ("Have you worked for Acme?") stays with that employer
 *   • "If yes, please explain" stays with the question it stood under
 *   • a day that has passed is no answer any more
 *   • numbers of papers and accounts, passwords and codes are never kept
 *
 * Pure logic: no page, no storage.
 */
(() => {
  const { norm, escapeRx, isSlow, polarity, isDecline, make } = globalThis.HasanifyOptions;
  const Places = globalThis.HasanifyPlaces;

  // ── The employer's name is a blank to fill in ───────────────────────────

  /** Employers called like an ordinary word: only the word written as a name counts. */
  const COMMON = new Set(`ada affirm align amplitude anchor apple arc ascend atlas aura base beam block bolt box branch brave bridge bright buffer cast cedar chain chime circle clear close cloud coast column common compass connect cover craft credit current data deal deel digit discord dish divvy dream drive edge element ember emerald engine envoy epic even express faire fast figure first flex flow focus forge form forward found frame front future gap general glass global grain gravity ground group guild gusto harbor harvest honey horizon hub human ideal impact indeed insight iris jobs kin ladder lattice launch lead level lever light linear link local loom lumen match maven merge meta method mode modern monday motion navy next nice noon notion nova numeral oak on one open oracle order origin path people pilot pine plaid plain plan point post primer pulse quest rain ramp range relay remote ripple rippling rise root rocket scale season segment sage shift signal simple slack smart snap spark sprout square stable stack stage standard stream stripe summit super sweet swift target team thrive tide together tomorrow tribe true turn twist unity upside upwork vast venture verse visa vital volt wave whole wise work world wonder zoom`.split(/\s+/));
  const named = (company) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRx(company.trim())}(?![\\p{L}\\p{N}])`, COMMON.has(company.trim().toLowerCase()) ? 'gu' : 'giu');
  function templatize(text, company) {
    if (!text || !company || company.trim().length < 3) return text ?? '';
    return String(text).replace(named(company), '{company}');
  }
  const fillTemplate = (text, company) => String(text ?? '').replace(/\{company\}/gi, () => company || 'your company');
  /** The question as it is compared: no employer, no punctuation. */
  const questionKey = (question, company) => norm(templatize(question, company));
  /** The key of a saved answer. A fact about an employer is kept with its name in the question. */
  const keyOf = (entry) => questionKey(entry.question, entry.ctx?.employer);

  // ── Whose question is it? ───────────────────────────────────────────────

  const anyOf = (...parts) => new RegExp(`\\b(?:${parts.join('|')})\\b`);
  const THEM = 'theemployer';
  /** The employer without a name. "Tell us" and "let us know" only ask. */
  const WE = new RegExp(`\\b(?:${[
    '(?<=\\b(?:for|by|about|at|of|from|through|join|joining|joined|know|find|found|left|contacted|visited|(?<!share )with|(?<!(?:tell|back) )to) )us', '(?:our|this|the) (?:company|organi[sz]ation|firm|employer|business|agency)(?! (?:you|that|where|which|name))', 'our (?:team|group|employees|staff)',
    'our(?= (?:products?|services?|apps?|software|platform|stores?|brands?|website|events?)\\b)', '(?<=\\b(?:works?|worked|working|employed|apply|applied|interviewed|anyone|someone|friends?|family|relatives?|know|been|started|interned) (?:\\w+ )?)here',
    '(?<=\\b(?:bei|fur|auf|von|mit|zu|uber|durch|kennen sie|kennst du) )uns', 'unser\\w* (?:unternehmen|firma|hause?|teams?|gruppe|produkte?|kunde\\w*|mitarbeiter\\w*)', '(?<=\\b(?:chez|avec|pour|connaissez) )nous', 'notre (?:entreprise|societe|groupe|organisation|equipe)',
    'nosotros', 'nuestr[ao]s? (?:empresa|compania|organizacion|grupo|equipo|productos?)', '(?<=\\b(?:bij|voor|met|van|over|door|ken je) )ons', '(?:ons|onze) (?:bedrijf|organisatie|team|producten)', '(?<=\\b(?:da|per|con|di|presso) )noi', 'nostr[ao] (?:azienda|societa|gruppo|team)', 'con?nosco', 'noss[ao]s? (?:empresa|companhia|organizacao|grupo|equipe|equipa|produtos?)',
  ].join('|')})\\b`, 'g');
  /** "… if employed by Acme", "… if you joined Acme": the rest is asked everywhere. */
  const IF_HIRED = new RegExp(`\\b(?:if|when|once|while) (?:(?:you|i) )?(?:(?:are|were|get|be|being) )?(?:employed|hired|selected|offered (?:employment|a job|a position)|chosen|accepted|appointed|join(?:ed)?)(?: (?:by|at|with|for))? ${THEM}\\b`);
  /** The question in plain words, with one word for the employer. "US" is a country, "us" is the employer. */
  function plain(question, company) {
    const text = templatize(question, company).replace(/\{company\}(?:['’]s)?/gi, ` ${THEM} `);
    const america = /\p{Ll}/u.test(text) ? /\bU\.?S\.?(?:A\b)?(?!\p{L})/gu : /(?<=\b(?:THE|IN) )U\.?S\.?(?!\p{L})/gu;
    return norm(text.replace(america, 'America')).replace(WE, THEM).replace(IF_HIRED, ' ');
  }

  /** A reason is the applicant's own, whoever asks. */
  const MOTIVE = anyOf('why', '(?<!conflicts? of )interest\\w*', 'motiv\\w*', 'excit\\w*', 'attract\\w*', 'appeal\\w*', 'draws?', 'drew', 'passion\\w*', 'inspir\\w*', 'want to', 'like (?:\\w+ )?about', 'your (?:attention|eye)', 'made you', 'reasons?(?! for (?:leaving|separation))',
    'warum', 'weshalb', 'wieso', 'reiz\\w*', 'begeister\\w*', 'pourquoi', 'attir\\w*', 'por ?que', 'atra\\w*', 'waarom', 'aantrek\\w*', 'perche', 'attra\\w*');
  /** About this employer, although it isn't named: "Who referred you?", "Are you a former employee?" */
  const ABOUT_THEM = anyOf(
    '(?:current|former|previous|past|existing|returning|internal|ex) (?:(?:or|and) (?:current|former|previous|past) )?(?!(?:government|federal|state|military|public|civil) )(?:\\w+ )?(?:employees?|interns?|contractors?|applicants?|candidates?)', 'rehired?', 'employee (?:id|number|no)',
    'referr(?:ed|ers?|als?)(?! source)', 'refer you', 'recommended (?:you|by)', '(?:ever|previously|already|last|recently|first|past|prior) (?:\\w+ ){0,4}appl(?:y|ied|ications?)', 'appl(?:y|ied|ications?) (?:\\w+ ){0,8}(?:before|previously|already|recently|(?:in|within) the (?:past|last))',
    'interviewed (?:with|by|at|here|for)', '(?:previous|prior|past|last) interviews?', 'interview (?:date|time|slot|day)s?', '(?:date|time|slot|day)s? (?:\\w+ ){0,3}interviews?',
    'empfohlen', 'empfehlung\\w*', 'geworben', 'ehemalige\\w* (?:mitarbeiter|angestellte|praktikant)\\w*', 'beworben', 'recommandee?', 'coopte\\w*', 'parraine?\\w*', 'ancienn?e? (?:salarie|employe|collaborateur|stagiaire)\\w*', 'deja (?:postule|candidate)',
    'recomendad[oa]', 'recomendo', 'recomendou', 'referid[oa]', 'ex ?(?:emplead|dipendent|funcionari|colaborador)\\w*', 'postulado', 'aanbevolen', 'aangeraden', 'aangedragen', '(?:oud|voormalig\\w*) ?(?:mede)?werknemers?', '(?:oud|voormalig\\w*) ?medewerkers?', 'gesolliciteerd', 'segnalat[oa]', 'raccomandat[oa]', 'gia candidat[oa]', 'indicou', 'indicad[oa]', 'candidatou');
  /** With the employer in the question: what the two had to do with each other so far. */
  const TIES = anyOf('ever', 'previous\\w*', 'before', 'former\\w*', 'already', 'past', 'prior', 'worked', 'employed', 'employees?', 'applied', 'interned', '(?:do|are) you (?:currently |presently |now )?work(?:ing)? (?:for|at|with|theemployer)', '(?:did|were|was|have) (?:you|your)', 'leaving', 'separation', 'conflicts?',
    'relatives?', 'related', 'relationships?', 'family', 'friends?', 'any(?:one|body)', 'some(?:one|body)', 'know\\w*', 'knew', 'hear', 'heard', '(?:find|found|learn\\w*) (?:out )?(?:about )?theemployer', 'familiar', 'customers?', 'clients?', 'users?', 'members?', 'subscribers?', 'investors?', 'suppliers?', 'vendors?', 'shares?', 'stocks?', 'shareholders?', 'accounts?', 'username',
    'use (?:\\w+ )?theemployer', 'theemployer (?:products?|services?|apps?|software|platform|stores?|brands?|website|events?)',
    'bereits', 'schon', 'jemals', 'fruher\\w*', 'zuletzt', 'gearbeitet', 'beschaftigt', 'angestellt', 'tatig', 'jemand\\w*', 'verwandte\\w*', 'angehorige\\w*', 'familie\\w*', 'freunde?', 'kenn(?:en|st)', 'wissen', 'weisst', 'aufmerksam', 'gehort', 'erfahren', 'kund(?:e|in|en)', 'nutzen',
    'deja', 'travaille', 'employee?', 'connai\\w*', 'quelqu\\w*', 'famille', 'proches?', 'amis?', 'entendu', 'connu', 'savez', 'client[ea]?s?', 'antes', 'trabaja(?:do|ste)', 'conoce\\w*', 'conocio', 'alguien', 'familiares?', 'amigos?', 'sabe\\w*', 'entero', 'enteraste',
    'eerder', 'ooit', 'al eens', 'gewerkt', 'werkzaam', 'ken(?:t|nen)?', 'iemand', 'vrienden', 'weet', 'gehoord', 'klant', 'gia', 'lavorato', 'conosc\\w*', 'qualcuno', 'parenti', 'amici', 'saputo', 'trabalh(?:ou|aram)', 'alguem', 'parentes?', 'conhece\\w*', 'soube');
  const RIGHTS = anyOf('authori[sz]\\w*', 'eligib\\w*', 'right to work', 'sponsor\\w*', 'visas?', 'permits?', 'citizen\\w*');
  /** Asked everywhere, also with the employer's name in it. */
  const TERMS = anyOf('start\\w*', 'begin\\w*', 'earliest', 'join\\w*', 'availab\\w*', 'notice', 'salar\\w*', 'compensation', 'pay', 'wages?', 'rate', 'willing', 'able', 'ability', 'comfortable', '(?:reach|contact|call|text|email) you', '(?:can|could|would|will|may) (?:you|we|theemployer)', 'relocat\\w*', 'commut\\w*', 'travel\\w*', 'hours', 'days', 'shifts?', 'contribut\\w*', 'bring', 'value', 'fit', 'suit\\w*', 'qualif\\w*', 'skills?', 'experience', 'strengths?', 'offer', 'help', 'consent', 'agree', 'expect\\w*', 'goals?', 'achieve', 'looking for');
  const ENGLISH = anyOf('the', 'you', 'your', 'what', 'which', 'how');
  // "How did you hear about this job?" LinkedIn is an answer for everybody, Sam Rivera is one for this employer.
  const HEARD = anyOf('hear', 'heard', 'find', 'found', 'learn(?:ed)?', 'discover(?:ed)?', 'aware', 'source', 'aufmerksam', 'erfahren', 'gefunden', 'entendu', 'connaissance', 'trouve', 'entero', 'enteraste', 'gehoord', 'gevonden', 'saputo', 'trovato', 'soube', 'encontrou');
  const CHANNEL = anyOf('linked ?in', 'indeed', 'glass ?door', 'google', 'bing', 'web', 'web ?sites?', 'web ?seite', 'home ?page', 'sites?', 'search\\w*', 'jobs?', 'boards?', 'social', 'media', 'face ?book', 'instagram', 'twitter', 'tik ?tok', 'you ?tube', 'news\\w*', 'e ?mails?', 'recruiters?', 'agency', 'events?', 'fairs?', 'conference', 'university', 'school', 'college', 'campus', 'adver\\w*', 'ads?', 'magazine', 'podcast', 'blog', 'forum', 'community', 'slack', 'discord', 'reddit', 'git ?hub', 'stack ?overflow', 'hand ?shake', 'monster', 'step ?stone', 'xing', 'zip ?recruiter', 'dice', 'internet', 'online', 'app', 'other', 'careers?', 'company', 'stellen\\w*', 'messe', 'zeitung');
  const TOLD = anyOf('refer\\w*', 'friends?', 'colleagues?', 'co ?workers?', 'recommend\\w*', 'told', 'employees?', 'family', 'brother', 'sister', 'wife', 'husband', 'empfehlung\\w*', 'empfohlen', 'freund\\w*', 'bekannte\\w*', 'kolleg\\w*', 'mitarbeiter\\w*', 'amie?s?', 'collegue\\w*', 'amig[oa]s?', 'coleg\\w*', 'vriend\\w*', 'amic[oi]');
  const namesPerson = (answer) => TOLD.test(norm(answer)) || (!CHANNEL.test(norm(answer)) && /^\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’.-]*){1,3}(?:,.*)?$/u.test(String(answer).trim()));

  /**
   * "Have you worked for Acme?" is answered for Acme alone, "Why do you want to work at Acme?" for everybody. An English
   * question that names the employer, and isn't known to be asked everywhere, counts as one about the employer.
   */
  function ofEmployer(question, { company = '', answer = '' } = {}) {
    const t = plain(question, company);
    if (MOTIVE.test(t)) return false;
    if (ABOUT_THEM.test(t)) return true;
    if (!t.includes(THEM)) return HEARD.test(t) && namesPerson(answer);
    return !RIGHTS.test(t) && (TIES.test(t) || (ENGLISH.test(t) && !TERMS.test(t)));
  }

  const FORMS = 'inc|incorporated|llc|llp|ltd|limited|plc|corp|corporation|gmbh|mbh|ag|se|kg|ug|sa|sas|sarl|srl|bv|nv|ab|asa|oy|oyj|aps|spa|pty|pte';
  const FORMS_RX = new RegExp(`\\b(?:${FORMS}|co|company|the|group|holdings?)\\b`, 'g');
  const nameKey = (name) => norm(name).replace(FORMS_RX, ' ').replace(/ /g, '') || norm(name);
  /** "Acme, Inc." and "ACME" are one employer, "Delta" and "Delta Dental" are two. */
  const sameEmployer = (a, b) => nameKey(a) !== '' && nameKey(a) === nameKey(b);
  /** Was this answer given to the employer who asks now? Without a name only the site tells it, unless many employers share that. */
  function isHere({ employer, site } = {}, { company, job }) {
    const name = job.employer || company;
    return employer && name ? sameEmployer(employer, name) : !!site && site === job.site && !job.shared;
  }

  // ── The employer's name in an answer ────────────────────────────────────

  const LETTER = anyOf('cover(?:ing)? letter', 'letter of (?:motivation|interest|intent)', 'motivation(?:al)? letter', '(?:message|note|letter) (?:to|for)', 'anschreiben', 'motivationsschreiben', 'bewerbungsschreiben', 'lettre de motivation', 'carta de (?:presentacion|motivacion|apresentacao)', '(?:motivatie|sollicitatie)brief', 'lettera (?:di )?(?:presentazione|motivazionale|motivazione)');
  const GREETS = /^\W*(?:dear|hello|hi|to whom|sehr geehrte\w*|liebe[rs]?|hallo|guten tag|madame|monsieur|bonjour|estimad\w+|hola|geachte|beste|gentile|egregi\w*|spettabile|prezad\w+)\b/i;
  /** Does the answer to this question speak of the employer? Elsewhere a name is a fact: a tool that was used, a client. */
  const speaksOfThem = (question, answer, company) => plain(question, company).includes(THEM) || LETTER.test(norm(question)) || GREETS.test(answer);
  // "Acme Administrator", "Acme-certified", "years of experience with Acme": a title, a certificate, a product.
  const THINGS = /^(?:['’]s)?[ -](?:admin\w*|developers?|entwickler\w*|consultants?|berater\w*|architects?|engineers?|specialists?|certifi\w*|zertifi\w*|credentials?|licen[cs]es?|reports?|dashboards?|platform|cloud|crm|software|suite|apps?|api|sdk|database)\b/i;
  const CAPITAL = /^(?:['’]s)? (?!(?:I|I['’]\w+|Team|Recruit\w*|Hiring|HR|Talent|Careers?|People)\b)\p{Lu}/u;
  const SKILLED = /\b(?:certifi\w+|trained|experienced?|proficien\w+|skilled|skills|expert\w*|worked|used?|using)(?: (?:in|with|on|of))? $/i;
  const IS_GERMAN = /(?<!\p{L})(?:ich|und|der|das|bei|für|mich|zu|ist|nicht|eine?)(?!\p{L})/iu; // begins every noun with a capital
  function templatizeAnswer(answer, question, company) {
    const text = String(answer ?? '');
    if (!company || company.trim().length < 3 || !speaksOfThem(question, text, company)) return text;
    const { source, flags } = named(company), isFact = (before, after) => THINGS.test(after) || SKILLED.test(before) || (CAPITAL.test(after) && !IS_GERMAN.test(text));
    return text.replace(new RegExp(`${source}(?:,? (?:${FORMS})\\b\\.?)?`, flags), (name, at) => (isFact(text.slice(0, at), text.slice(at + name.length)) ? name : '{company}'));
  }

  // ── A label without a subject ───────────────────────────────────────────

  /** "If yes, …": the question above says what. "If hired, …" is a question of its own. */
  const IF_SO = /^(?:if|in case) (?:(?:the |your )?(?:answer|response)s? (?:\w+ ){0,6}?(?:is|was) |(?:you |youve )?(?:have )?(?:previously )?(?:answered|selected|chose|chosen|checked|picked|said|marked|indicated|responded) )?(?:yes|so|no|other|not(?= (?:listed|please|what|why|when|which|where|how|would|will|are|do|can|tell|explain)\b|$))\b|^(?:falls|wenn) (?:ja|nein|so)\b|^si (?:oui|non)\b|^(?:en )?caso (?:afirmativo|negativo)\b|^(?:zo|indien) (?:ja|nee|niet)\b|^se (?:si|no|sim|nao)\b/;
  const GENERIC = new Set(`details detail date dates comment comments reason reasons number numbers other others else anything something explanation specify elaborate clarify clarification description additional further more extra info information note notes remark remarks
    answer answers answered response responses respond reply question questions say write typing send chat help above below previous following yes no not so applicable na n relevant option optional required text value field message messages title status type kind category level rating score rank amount quantity total period duration time day month year mm dd yy yyyy add know need
    angaben angabe datum kommentar kommentare bemerkung bemerkungen anmerkung anmerkungen grund grunde nummer sonstiges sonstige andere anderes weitere informationen begrundung erlautern erlauterung beschreiben beschreibung bitte falls wenn ja nein wann warum welche welcher welches hinweis hinweise nachricht zusatzliche eingeben eingabe schreiben schreibe senden antwort antworten frage fragen hier ein eine wie konnen wir ihnen helfen
    precisez preciser precisions expliquez expliquer commentaire commentaires raison raisons numero autre autres remarque remarques informations complementaires complementaire si oui non quand merci ecrivez ecrire tapez saisissez saisir envoyer envoyez repondre repondez reponse reponses posez poser un une ici pouvons nous aider
    detalles fecha comentario comentarios motivo motivos razon otro otros otra explique especifique observaciones informacion adicional mensaje caso afirmativo favor por cuando escribe escriba escribir envia enviar responder respuesta respuestas pregunta preguntas tu una aqui como podemos ayudar ayudarte ayudarle
    toelichting toelichten opmerking opmerkingen reden anders overige zo licht toe wanneer aanvullende informatie bericht graag schrijf typ stuur verstuur antwoord antwoorden vraag vragen uw kunnen helpen waarmee
    dettagli dettaglio data commento commenti altro altri specificare spiegare informazioni aggiuntive messaggio se quando scrivi scrivere invia inviare rispondi risposta risposte domanda domande qui il tuo tua possiamo aiutarti aiutarla
    detalhes outro outros observacoes informacoes adicionais mensagem sim nao escreva escrever digite digitar envie resposta respostas pergunta perguntas sua seu uma um ajudar`.split(/\s+/));
  const WRITE_HERE = /\bstart typing\b|\bleave (?=(?:us |me )?(?:an?|your) )|(?<!\bto )\bask (?=(?:me|us|an?|your|any(?:thing)?)\b)/g;
  /** "Details", "Date", "Please explain": they mean something only under the question above them. So does "Type your message" in a chat. */
  function isBare(question, company) {
    const t = norm(templatize(question, company).replace(/\{company\}/gi, ' ')).replace(WRITE_HERE, ' ');
    return IF_SO.test(t) || (t.split(' ').every((w) => !w || GENERIC.has(w) || STOP.has(w)) && !ofEmployer(question, { company })); // "How do you know us?"
  }
  /** Written under the same question, and that one was answered in the same way? */
  const isUnder = (was, is, employer, company) => !!was && !!is && questionKey(was.question, employer) === questionKey(is.question, company) && norm(was.answer) === norm(is.answer);

  // ── The same in other words ─────────────────────────────────────────────

  const STOP = new Set('a an the to of in on at for and or you your yours do does did are is be been being have has had having please if any this that these those with we us our ours i my me mine will would can could should shall from by as it its about currently presently now ever yet also were was am get got so then there here who which what how where when out up into over tell describe explain share list provide give enter select choose briefly want like feel de la le les des du et vous votre est ce que der die das und sie ihr ihre du dein deine hast bist ist in im bei uns el los las y su sus usted en een het je jij jouw bent heb van'.split(' '));
  /** Words that ask for the same thing. The first of each group is its name; "~" marks a word nearly every question has. */
  const CONCEPTS = [
    '~authorize authorized authorised authorization authorisation permitted permit eligible eligibility legally lawfully entitled allowed',
    'sponsor sponsorship sponsored sponsoring visa h1b immigration',
    '~require requires required requiring need needs needed',
    '~work worked working works employment employed employ',
    '~role position job jobs opening vacancy opportunity posting',
    '~company organization organisation firm employer business',
    'unitedstates us usa america american',
    'relocate relocation relocating move moving',
    'start starting join joining begin beginning available availability commence',
    'salary compensation pay remuneration ctc wage wages rate',
    'expect expected expectation expectations desired target',
    '~year years yrs yr',
    '~experience experienced experiences background expertise',
    'onsite office inperson hybrid commute commuting',
    'remote remotely wfh distributed',
    'refer referred referral referrer',
    'hear heard learn learned find found discover discovered source',
    'previously before formerly past prior previous former',
    'contractor contract freelance freelancer',
    'notice resign resignation',
    'convict conviction convicted felony criminal offense offence',
    'travel travelling traveling',
    'shift shifts weekend weekends overtime night nights',
    'degree diploma qualification',
    'why motivation motivates motivate interest interested excites excited attracted attracts draws drew',
    'drive driving driver drivers',
    'license licence licenses licences licensed',
    'manage managing managed manages management lead leading led supervise supervised supervising',
  ].map((line) => line.split(' '));
  const NAMED = new Map(CONCEPTS.flatMap(([name, ...rest]) => [name.replace('~', ''), ...rest].map((w) => [w, name])));
  const stem = (w) => (w.length > 5 ? w.replace(/(?:ations?|ings?|ed|es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w);
  const conceptOf = (w) => NAMED.get(w) ?? NAMED.get(stem(w)) ?? stem(w);

  const NOT = /\b(?:not|no|never|non|without|neither|cannot|(?:do|does|did|is|are|was|were|wo|would|could|should|ca|have|has|had|must|need)nt|nicht|kein\w*|nie|pas|plus|jamais|niet|geen|ninguna?)\b/;
  function tokensOf(question) {
    const t = norm(question)
      .replace(/\bnow (?:or|and) in the future\b|\bnow or later\b|\bat any time\b/g, ' ')
      .replace(/\bon site\b/g, 'onsite').replace(/\bin person\b/g, 'inperson').replace(/\bunited states(?: of america)?\b/g, 'unitedstates')
      .replace(/\bjoin(?:ing)? (?=(?:company|us|our|the|this)\b)/g, 'work ');
    return new Set(t.split(' ').filter((w) => w && (w.length > 1 || !/\p{Script=Latin}/u.test(w)) && !STOP.has(w) && !NOT.test(w) && !/^\d+$/.test(w)).map(conceptOf));
  }
  const telling = (w) => !w.startsWith('~');
  const setOf = (list) => [...new Set(list)].sort().join('|');
  const numbersIn = (t) => setOf(t.match(/\d+(?:[.,]\d+)*/g) ?? []);
  const placesIn = (t) => setOf(Places.find(t).map((p) => p.key ?? p.country ?? p.kind));

  /** 0…1: how much two questions ask the same. 0 when they differ in a number, a place, a "not", or each names something of its own. */
  function similarity(a, b) {
    if (NOT.test(norm(a)) !== NOT.test(norm(b)) || numbersIn(a) !== numbersIn(b) || placesIn(a) !== placesIn(b)) return 0;
    const A = tokensOf(a), B = tokensOf(b);
    if (!A.size || !B.size) return 0;
    const onlyA = [...A].filter((w) => !B.has(w)), onlyB = [...B].filter((w) => !A.has(w));
    const extraA = onlyA.filter(telling).length, extraB = onlyB.filter(telling).length;
    if (extraA && extraB) return 0;
    const both = A.size - onlyA.length;
    const shared = both / (both + onlyA.length + onlyB.length);
    // "Do you have cloud experience?" inside "Do you have cloud experience with AWS?"
    const inside = Math.min(A.size, B.size) >= 3 && Math.max(extraA, extraB) <= 1 ? (both / Math.min(A.size, B.size)) * 0.85 : 0;
    return Math.max(shared, inside);
  }
  const ALIKE = 0.72;

  // ── Which of several answers fits this job? ─────────────────────────────

  const countryKey = (c) => (c ? Places.country(c)?.iso2 ?? norm(c) : '');
  /** Salary, notice or relocation differ between jobs: prefer the answer given for one like this. */
  function contextFit(ctx, job = {}) {
    if (!ctx) return 0;
    let fit = 0;
    if (ctx.site && ctx.site === job.site && nameKey(ctx.employer) === nameKey(job.employer)) fit += 0.015; // less than any of the others: a job board has all kinds of jobs
    if (ctx.seniority && job.seniority) fit += ctx.seniority === job.seniority ? 0.06 : -0.03;
    if (ctx.remote && job.remote) fit += ctx.remote === job.remote ? 0.04 : -0.02;
    if (ctx.country && job.country) fit += countryKey(ctx.country) === countryKey(job.country) ? 0.06 : -0.04;
    return fit;
  }
  /** "Are you authorized to work?" is answered for one country; asked for a job elsewhere it is another question. */
  const PLACE_BOUND = /\b(?:authori[sz]\w*|eligible|right to work|work rights|sponsor\w*|visas?|(?:work|residence) permit|relocat\w*|commut\w*|onsite|on site|office|located|based|live|living|reside|local)\b/;
  function fromElsewhere(entry, question, job) {
    const there = countryKey(entry.ctx?.country), here = countryKey(job.country);
    return !!there && !!here && there !== here && PLACE_BOUND.test(norm(question)) && !Places.find(question).length;
  }

  // ── A day that has passed ───────────────────────────────────────────────

  const MONTH_WORDS = ['january januar janner janvier enero janeiro gennaio januari jan ene', 'february februar fevrier febrero fevereiro febbraio februari feb fev', 'march marz mars marzo marco maart mar', 'april avril abril aprile apr avr abr', 'may mai mayo maio maggio mei', 'june juni juin junio junho giugno jun',
    'july juli juillet julio julho luglio jul', 'august aout agosto augustus aug ago', 'september septembre septiembre setembro settembre sep sept set', 'october oktober octobre octubre outubro ottobre oct okt', 'november novembre noviembre novembro nov', 'december dezember decembre diciembre dezembro dicembre dec dez dic'].map((line) => line.split(' '));
  /** Words that may stand beside a date without making it anything else. */
  const DATE_WORDS = new Set(`on from after at by the of in mid middle early late end beginning start starting available as around approximately about week monday tuesday wednesday thursday friday saturday sunday mon tue wed thu fri sat sun
    ab am den der im bis mitte anfang ende vom zum montag dienstag mittwoch donnerstag freitag le du des au a partir debut fin lundi mardi mercredi jeudi vendredi el la los de desde finales principios mediados lunes martes miercoles jueves viernes
    vanaf op begin eind half maandag dinsdag woensdag donderdag vrijdag il dal dalla di da meta inizio fine no na em dia meados final`.split(/\s+/));
  /** The last day these words can mean; null when they say more than a date, or no date. Without a year: the first one after `since`. */
  function lastDay(answer, since) {
    const text = String(answer).replace(/\b\d{1,2}(?::\d{2})? ?(?:am|pm|a\.m\.|p\.m\.|uhr|h)(?!\p{L})|\b\d{1,2}:\d{2}\b/giu, ' ').replace(/(\d)(?:st|nd|rd|th|er|º|ª)(?!\p{L})/giu, '$1');
    const words = norm(text).split(' ').filter((w) => w && !DATE_WORDS.has(w));
    const month = words.findLast((w) => MONTH_WORDS.some((names) => names.includes(w))), quarter = words.map((w) => /^q([1-4])$/.exec(w)?.[1]).find(Boolean), numbers = words.filter((w) => /^\d+$/.test(w));
    if (words.length > 8 || words.some((w) => w !== month && !numbers.includes(w) && !/^q[1-4]$/.test(w))) return null;
    const year = +(numbers.findLast((n) => /^20\d\d$/.test(n)) ?? 0), small = numbers.filter((n) => n.length < 3).map(Number);
    if (small.length + (year ? 1 : 0) !== numbers.length) return null;
    const day = (y, m, d) => (m >= 1 && m <= 12 && (d ?? 1) <= 31 ? (d ? new Date(y, m - 1, d) : new Date(y, m, 0)) : null);
    if (quarter) return year && !small.length ? day(year, quarter * 3) : null;
    if (month) {
      const m = MONTH_WORDS.findIndex((names) => names.includes(month)) + 1, d = small.at(-1);
      if (year || !since) return year ? day(year, m, d) : null;
      const next = day(since.getFullYear(), m, d);
      return next && next < since ? day(since.getFullYear() + 1, m, d) : next;
    }
    if (!year || !small.length || small.length > 2) return null;
    const [a, b] = small;
    if (small.length === 1) return day(year, a);
    if (/^20\d\d$/.test(numbers[0])) return day(year, a, b);
    const readings = [day(year, b, a), !/\d\. ?\d/.test(text) && day(year, a, b)].filter(Boolean); // 1/12/2026 is a day in January or in December
    return readings.length ? new Date(Math.max(...readings)) : null;
  }
  const AHEAD = anyOf('start\\w*', 'begin\\w*', 'availab\\w*', 'earliest', 'join\\w*', 'commenc\\w*', 'onboard\\w*', 'eintritt\\w*', 'anfangen', 'verfugbar\\w*', 'fruhe?st\\w*', 'disponib\\w*', 'commencer', 'empezar', 'comenzar', 'incorpora\\w*', 'beschikbaar\\w*', 'inizi\\w*', 'cominci\\w*', 'comecar', 'iniciar', 'inicio');
  const BEHIND = anyOf('did', 'was', 'were', 'have you', 'had', 'current\\w*', 'last', 'previous\\w*', 'former\\w*', 'since', 'haben', 'hast', 'seit', 'bisher\\w*', 'aktuell\\w*', 'avez', 'depuis', 'actuel\\w*', 'desde', 'actual', 'sinds', 'huidig\\w*', 'attual\\w*', 'atual');
  /** "January 12, 2026", learned the week before, is no start date in December. When somebody finished school stays true. */
  function isOver({ question, answer, updatedAt }, now) {
    const since = updatedAt > 1e12 ? new Date(updatedAt) : null, end = lastDay(answer, since), dayOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (!end || end >= dayOf(now)) return false;
    return (!!since && end >= dayOf(since)) || (AHEAD.test(norm(question)) && !BEHIND.test(norm(question)));
  }

  // ── Looking an answer up ────────────────────────────────────────────────

  const SPACELESS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
  /** Whole words; the last one may go on ("relocat" finds "relocation"). A name with a capital inside counts as one word and as two: "TikTok", "tiktok", "Stack Overflow". */
  function says(question, phrase) {
    const p = norm(phrase);
    if (!p) return false;
    if (SPACELESS.test(p)) return norm(question).replace(/ /g, '').includes(p.replace(/ /g, ''));
    const readings = (s) => [norm(s), norm(String(s).toLowerCase())];
    const inside = (q, x) => ` ${q} `.includes(x.split(' ').at(-1).length >= 5 ? ` ${x}` : ` ${x} `);
    return readings(question).some((q) => readings(phrase).some((x) => inside(q, x)));
  }
  function matches(entry, question) {
    if (!entry.isRegex) return says(question, entry.question);
    if (isSlow(entry.question)) return false;
    try { return new RegExp(entry.question, 'iu').test(question); } catch { /* not a valid pattern with "u" */ }
    try { return new RegExp(entry.question, 'i').test(question); } catch { return false; }
  }

  /** What a learned answer is good for. Worked out once: a form is looked at again and again. */
  const judged = new WeakMap();
  function judge(entry) {
    const { question, answer, ctx, learnedFrom, under } = entry, company = ctx?.employer, known = judged.get(entry);
    if (known?.question === question && known.answer === answer && known.company === company) return known;
    const everywhere = learnedFrom === 'dashboard'; // written there for every employer, and with the blanks its writer wanted
    const is = {
      question, answer, company, everywhere, key: keyOf(entry), text: templatize(question, company), bare: isBare(question, company),
      fact: ofEmployer(question, { company, answer }) || (!!under && ofEmployer(under.question, { company, answer: under.answer })), // "Have you worked for Acme? Yes. When?"
      // Older versions kept secrets of other languages, and made a blank of every name: "{company} Administrator (2024)".
      usable: learnable(question, answer) && (everywhere || !/\{company\}/i.test(answer) || speaksOfThem(under?.question ?? question, answer, company)),
    };
    judged.set(entry, is);
    return is;
  }
  /** Is this learned answer one for the employer who asks? */
  const isFor = (entry, asks) => { const { fact, everywhere } = judge(entry); return !fact || everywhere || isHere(entry.ctx, asks); };

  /**
   * The saved answer for a question.
   *   { entry, how: 'phrase' | 'same' | 'similar', similarity, answer }   or null
   * `only` limits the search to some of the three. `under` is the question above this one, with its answer.
   */
  function find(question, answers, { company = '', job = {}, under = null, only, now = new Date() } = {}) {
    const key = questionKey(question, company);
    if (!key) return null;
    const usable = (answers ?? []).filter((a) => a?.question?.trim?.() && a.answer != null && String(a.answer).trim() !== '');
    const wants = (how) => !only || only.includes(how);
    const found = (entry, how, sim = 1) => ({ entry, how, similarity: sim, answer: fillTemplate(entry.answer, company) });
    if (wants('phrase')) {
      const said = usable.filter((a) => a.source !== 'learned' && matches(a, question)).sort((a, b) => norm(b.question).length - norm(a.question).length)[0];
      if (said) return found(said, 'phrase');
    }
    if (!wants('same') && !wants('similar')) return null;
    const asks = { company, job }, bare = isBare(question, company), about = templatize(question, company);
    const alikeTo = (a) => (judge(a).key === key || questionKey(a.question, company) === key ? 1 : wants('similar') && !bare ? Math.min(0.99, similarity(judge(a).text, about)) : 0);
    const mayUse = (a) => judge(a).usable && judge(a).bare === bare && isFor(a, asks) && (bare ? isUnder(a.under, under, a.ctx?.employer, company) : !a.under) && !fromElsewhere(a, question, job) && !isOver(a, now);
    const rows = usable.filter((a) => a.source === 'learned').map((entry) => ({ entry, sim: alikeTo(entry) })).filter((r) => r.sim >= ALIKE && mayUse(r.entry));
    const fit = (entry) => contextFit(entry.ctx, job) + (judge(entry).fact && !judge(entry).everywhere ? 1 : 0); // given to this very employer
    const best = (list) => list.map((r) => ({ ...r, score: r.sim + fit(r.entry) })).sort((a, b) => b.score - a.score || (b.entry.updatedAt ?? 0) - (a.entry.updatedAt ?? 0))[0];
    const same = wants('same') && best(rows.filter((r) => r.sim === 1));
    if (same) return found(same.entry, 'same');
    const alike = wants('similar') && best(rows.filter((r) => r.sim < 1));
    return alike ? found(alike.entry, 'similar', alike.sim) : null;
  }

  /** The answers that say something true to this employer, whatever is asked: for an AI that makes its own of them. */
  const general = (answers, { company = '', job = {}, now = new Date() } = {}) => (answers ?? []).filter((a) => a?.source !== 'learned' || (judge(a).usable && !judge(a).bare && isFor(a, { company, job }) && !isOver(a, now)));

  // ── Keeping one, and taking it back ─────────────────────────────────────

  const MOST = 6, MOST_EMPLOYERS = 20;
  const KIND = ['seniority', 'remote', 'country'], CTX = ['site', 'employer', ...KIND];
  const AS = { employer: nameKey, country: countryKey };
  const agree = (a, b) => (k) => (AS[k] ?? String)(a?.[k] ?? '') === (AS[k] ?? String)(b?.[k] ?? '');
  /** One answer for two jobs: what differs between them doesn't matter to it. */
  const inCommon = (a, b) => (a && b ? { ctx: Object.fromEntries(CTX.map((k) => [k, agree(a, b)(k) ? b[k] ?? '' : ''])) } : {});

  /**
   * An answer given now takes its place among the earlier ones. A question can have several right answers: for a senior and
   * a junior job, for another country; a fact has one for every employer.
   *   • the same answer for another kind of job → one entry for both
   *   • another answer for the same kind of job, or to the same employer → it replaces the old one
   *   • written in the dashboard → it goes for all jobs, but leaves the facts about single employers alone
   * → { is, was }: the entry, and those it replaced. `forget` needs them.
   */
  function keep(answers, entry) {
    const { key, fact, everywhere } = judge(entry), { ctx, under } = entry;
    const asked = answers.filter((a) => a?.source === 'learned' && judge(a).key === key && (a.under || under ? isUnder(a.under, under, a.ctx?.employer, ctx?.employer) : true));
    const ofOne = (a) => (a.ctx?.employer && ctx?.employer ? sameEmployer(a.ctx.employer, ctx.employer) : !!ctx?.site && a.ctx?.site === ctx.site);
    const rows = fact ? asked.filter((a) => judge(a).everywhere === everywhere && (everywhere || ofOne(a))) : asked;
    const elsewhere = (a) => !!ctx && !!a.ctx && PLACE_BOUND.test(norm(entry.question)) && !agree(a.ctx, ctx)('country'); // two countries, two rights to work
    const twin = rows.find((a) => a.answer === entry.answer && !elsewhere(a)), byAge = (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0);
    const old = fact ? rows : ctx ? rows.filter((a) => a.ctx && KIND.every(agree(a.ctx, ctx))) : [rows.find((a) => !a.ctx) ?? [...rows].sort(byAge)[0]];
    const { ctx: _, ...forAll } = entry, is = twin && !fact ? { ...forAll, ...inCommon(twin.ctx, ctx), ...(judge(twin).everywhere ? { learnedFrom: twin.learnedFrom } : {}) } : entry;
    const was = [...new Set([twin, ...old])].filter(Boolean), tooMany = asked.filter((a) => !was.includes(a)).sort(byAge).slice((fact ? MOST_EMPLOYERS : MOST) - 1);
    if (was.length) answers[answers.indexOf(was[0])] = is; else answers.push(is);
    for (const a of [...was.slice(1), ...tooMany]) answers.splice(answers.indexOf(a), 1);
    return { is, was: [...was, ...tooMany] };
  }
  /** What was kept a moment ago goes, and what it replaced is there again. Not when it was changed since then. */
  function forget(answers, saved) {
    const { is, was } = saved ?? {}, at = answers.findIndex((a) => !!is && a?.source === 'learned' && ['question', 'answer', 'updatedAt'].every((k) => a[k] === is[k]));
    if (at < 0) return false;
    const { key } = judge(answers[at]);
    answers.splice(at, 1, ...(Array.isArray(was) ? was : []).filter((a) => a?.source === 'learned' && judge(a).key === key));
    return true;
  }

  // ── Using it ────────────────────────────────────────────────────────────

  const COUNT = /^\W*(\d+(?:[.,]\d+)?)\s*\+?\s*(?:years?|yrs?|months?|weeks?|days?|%|percent|people|persons)?\W*$/i;
  /** "Mon, Tue, Fri" over the options "Mon, Tue" and "Fri": the longest option first, then what is between the commas. */
  function parts(text, options) {
    let rest = ` ${norm(text)} `;
    const found = [];
    for (const o of [...options].filter((x) => norm(x)).sort((a, b) => b.length - a.length)) {
      const at = ` ${norm(o)} `;
      if (rest.includes(at)) { found.push(o); rest = rest.replace(at, ' | '); }
    }
    return found.length && !/[\p{L}\p{N}]/u.test(rest) ? found : text.split(/\s*[,;\n|]\s*/).filter(Boolean);
  }

  /** Saved words as an answer the option matcher can use. */
  function toAnswer(value, { options } = {}) {
    const text = String(value ?? '').trim();
    const plain = make.text(text);
    const side = norm(text).split(' ').length <= 6 ? polarity(text) : '';
    const count = COUNT.exec(text);
    const other = [isDecline(text) && make.decline(text), side && make.bool(side === 'yes'), count && make.number(parseFloat(count[1].replace(',', '.')), { text, candidates: [text] })].filter(Boolean);
    return {
      type: 'remembered', text, candidates: [text],
      items: options ? parts(text, options).map((x) => make.text(x)) : undefined,
      select(list) {
        const exact = plain.select(list);
        if (exact?.score >= 85) return exact;
        for (const a of other) { const hit = a.select(list); if (hit) return hit; }
        return exact?.score >= 72 ? exact : null;
      },
    };
  }

  // ── Never remembered, never reported ────────────────────────────────────

  const NO = '(?:numbers?|num|no|nr|id|nummer|details?|info\\w*)', NUM = '(?:num\\w*|n|no|nr) (?:de |du |do |da |di |del |della |de la |d )?';
  /** Secrets, numbers of papers and accounts, payment, birth, signatures, search boxes. In the languages Hasanify reads. */
  const NEVER = anyOf(
    // passwords and codes
    'pass ?(?:words?|codes?|phrases?|wort)', 'kennwort', 'mots? de passe', 'contrasena', 'clave (?:de acceso|personal|secreta)', 'senha', 'palavra passe', 'wachtwoord', 'parola d ?ordine', 'secret (?:words?|answer|question|key|phrase)', 'api (?:key|token)', 'access token', 'private key', '(?:\\d digit |time |code )pin', 'pin (?:number|code)', 'otp', '[2m]fa', '(?:two|2|multi) (?:step|factor)',
    '(?:verif\\w*|confirm\\w*|authenti\\w*|access|login|log ?in|sign ?in|sms|e ?mail|security|back ?up|recovery|one ?time|activation|\\d digit) (?:\\w+ )?code', 'code (?:we|that was|you received|sent|from your)', '(?:enter|type) (?:the|your|this) (?:(?!(?:zip|postal|post|area|country|referral|promo) )\\w+ )?code', '(?:bestatigungs|sicherheits|zugangs|verifizierungs|aktivierungs|einmal|verificatie|bevestigings|beveiligings|toegangs)code',
    'code de (?:verification|confirmation|securite|validation|acces)', 'codigo de (?:verificacion|verificacao|confirmacion|confirmacao|seguridad|seguranca|acceso|acesso)', 'codice di (?:verifica|conferma|sicurezza|accesso)', 'security (?:question|answer)', 'maiden name', '(?:first|favou?rite) (?:pets?|teachers?)(?: name)?', 'pets? name', '(?:re|h)?captcha', 'fingerprint',
    // papers
    'ssn', 'ss number', 'social (?:security|insurance|number)', '(?:4|four)(?: digits)? of (?:your |the )?(?:social|ssn)', 'national (?:id\\w*|insurance)', '(?:ni|sin|tin|tfn|uan|ein|utr|nie|pan|fin|cnic|nicop|nric|aadhaa?r|voter|uscis|alien|sevis|green card|visa|permit|nhs|policy|insurance|passport|licen[cs]es?|dl|id|identity|identification|personal id\\w*|resident) (?:card )?(?:number|no|nr|id)', '(?:government|personal|citizen|resident|photo|state|emirates)(?: issued)? id', '(?:id|identity) (?:card|document)', 'aadhaa?r', 'cnic', 'nric', 'itin', 'iqama', 'nin', 'sevis', 'i ?94', 'pan card',
    'tax (?:id\\w*|number|payer|file)', 'steuer ?(?:id\\w*|nummer|nr)', '(?:sozial|renten|kranken|social ?)versicherung\\w*', 'versicherungsnummer', '(?:personal)?ausweis ?(?:nummer|nr|id)\\w*', 'securite sociale', 'seguridad social', 'seguranca social', 'codice fiscale', 'burgerservicenummer', 'bsn', 'rijksregisternummer', 'personnummer', 'pesel', 'cpf', 'dni', 'nif', 'curp', `${NUM}(?:fiscal|identi\\w*|contribuinte|carta d ?identita|bi)`,
    `(?:pass|reisepass|paspoort|passeport|pass?aport[eo]|fuhrerschein|rijbewijs|drivers? licen[cs]e|driving licen[cs]e|passport) ?${NO}`, 'passport (?:issu(?:e|ing)|expir\\w*|country|copy|scan)', `${NUM}(?:passeport|pass?aport[eo]|permis|licencia|patente|carta de conducao|carne)\\w*`, 'licen[cs]e plate', 'number plate',
    // birth
    'date of birth', '(?:place|city|town|country|state|year|month|day) of birth', 'birth ?(?:date|day|place|year|month|city|country)', 'dob', 'geburts\\w*', 'geboorte\\w*', 'naissance', 'nacimiento', 'nascimento', 'nascita',
    // money
    '(?:credit|debit) card', 'card (?:number|no|details?|info\\w*)', '(?<!green )card holder', 'name on (?:the |your )?card', 'cv[vc]2?', 'csc', 'mm yy', 'valid (?:thru|through)', 'expir(?:y|ation)', 'bank', 'accounts? (?:number|no|holder)', 'acct', 'routing', 'sort code', 'iban', 'bic', 'swift (?:code|number)', 'upi id', 'ifsc', 'pay ?pal (?:e ?mail|id|account|address)', '(?:wallet|bitcoin|crypto) address', '(?:seed|recovery|mnemonic) (?:phrase|words?)',
    'konto(?:nummer|inhaber|verbindung)', 'bank(?:verbindung|leitzahl|konto|rekening|gegevens)\\w*', 'kreditkarte\\w*', 'creditcard\\w*', 'rekening ?nummer', `${NUM}(?:compte|carte|cuenta|tarjeta|conta|cartao|conto)`, 'coordonnees bancaires', 'datos bancarios', 'dados bancarios', 'coordinate bancarie',
    // health and record, in the applicant's own words
    'describe (?:your |the |any )?(?:disabilit\\w*|illness\\w*|medical|health)', 'health insurance', '(?:criminal|medical|disability) (?:record )?details?',
    // what is signed or searched for here
    'e?signatures?', 'sign here', 'todays? date', 'date signed', 'search', 'i (?:hereby )?(?:agree|acknowledge|consent|certify|confirm|accept)', 'terms (?:and )?conditions', 'privacy (?:policy|notice)');
  /** The same as a whole label. Inside a sentence these words mean something else: "sin", "nie", "tin", "a number of". */
  const NEVER_ALONE = /^(?:(?:enter |your |the |my |new |valid |current |numero |n )*(?:pin|code|secret|sin|tin|tfn|uan|nie|nif|pan|fin|id|a number|passport|reisepass|passeport|pass?aport[eo]|paspoort|drivers? licen[cs]e|dl|bic|swift|(?:bank |payment )?card)(?: (?:numero|bic|swift|nie|dni|fin|nric|code))*)$/;
  /** What says which job this is, says nothing about the next one. */
  const THIS_JOB = anyOf('(?:job|req|requisition|posting|vacancy|position|reference|ref) (?:\\w+ )?(?:id|number|no|code|nr)', '(?:position|job|role)(?: title)? appl(?:ied|ying) for', '(?:position|job|role|vacancy) are you applying (?:for|to)', '(?:stellen|referenz|job|ausschreibungs|vacature|referentie) ?(?:nummer|nr|id)', 'kennziffer', 'reference de l ?(?:offre|annonce)', `${NUM}(?:l ?offre|l ?annonce|referencia|oferta|vaga|riferimento)`, '(?:referencia|codigo) de (?:la |da )?(?:oferta|vacante|vaga)');
  /** "10.", "Question 3 of 8": the words of the question were not found. The next form has another question under this number. */
  const COUNTED = new Set('question q frage pregunta pergunta vraag domanda item task statement aufgabe aussage no nr number numero num of von de sur di van'.split(' '));
  const isNumber = (t) => /\d|^[a-z]$/.test(t) && t.split(' ').every((w) => /^(?:q?\d+[a-z]?|[a-z])$/.test(w) || COUNTED.has(w));
  /** Whatever the label says: a card, an account, a social security number. */
  function isSecret(answer) {
    const text = String(answer ?? '').trim(), digits = text.replace(/[ -]/g, '');
    if (/^\d{13,19}$/.test(digits)) return [...digits].reverse().reduce((sum, d, i) => sum + (i % 2 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][d] : +d), 0) % 10 === 0;
    return /^\d{3}-\d{2}-\d{4}$/.test(text) || /^[A-Z]{2}\d{2}(?: ?[A-Z\d]{4}){3,7}(?: ?[A-Z\d]{1,3})?$/.test(text);
  }
  function learnable(question, answer) {
    const q = String(question ?? '').trim(), t = norm(q.replace(/#/g, ' number ')).replace(/ as (?:it |they )?(?:appears?|shown|written|stated|listed|printed|per|on|in) .*$/, ''); // "First name (as on your passport)"
    return q.length >= 3 && q.length <= 250 && !isNumber(t) && !NEVER.test(t) && !NEVER_ALONE.test(t) && !THIS_JOB.test(t) && !isSecret(answer);
  }

  globalThis.HasanifyRecall = Object.freeze({ templatize, templatizeAnswer, fillTemplate, questionKey, keyOf, sameEmployer, ofEmployer, isBare, similarity, contextFit, find, general, keep, forget, toAnswer, learnable });
})();
