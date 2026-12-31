/**
 * Hasanify — Page (shared)
 * ---------------------------------------------------------------------------
 * Which job is this, and at which company? Works from the address, the title,
 * the headings and the structured data of a page. Never reads what was typed.
 *
 *   info()   { title, company, ats, url }            for the tracker, {company}, the side panel
 *   job()    { site, employer, shared, title, place, country, seniority, remote }   for choosing answers;
 *            `shared`: many employers have their forms at this address
 *   text()   the readable page, for the chat assistant
 *
 * An unknown company stays '' : a form on docs.google.com is not Google's job.
 */
(() => {
  'use strict';
  const { norm, escapeRx } = globalThis.HasanifyOptions;
  const Places = globalThis.HasanifyPlaces;
  const oneLine = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
  const squash = (s) => norm(s).replace(/ /g, '');

  // ═════════════════════════════════════════════════════════════════════════
  // 1. Job boards
  // ═════════════════════════════════════════════════════════════════════════

  const parts = (u) => u.pathname.split('/').filter(Boolean);
  /** Path pieces without a language in front ("/en-US/acme/…"). */
  const pieces = (u) => { const all = parts(u); return /^[a-z]{2}(?:[-_][a-z]{2,4})?$/i.test(all[0] ?? '') ? all.slice(1) : all; };
  /** The name in front of the address, unless it is one that every board uses for itself. */
  const NOBODY = /^(?:www\w*|apps?|apply|jobs?|jobdb|careers?|candidates?|recruit|portal|login|secure\w*|forms?|share|web|my)$/i;
  const host = (u) => { const name = u.hostname.split('.')[0]; return NOBODY.test(name) ? '' : name; };
  const first = (u) => pieces(u)[0];
  const behind = (word) => (u) => { const p = parts(u); const i = p.findIndex((x) => x.toLowerCase() === word); return i < 0 ? '' : p[i + 1]; };
  const param = (name) => (u) => u.searchParams.get(name);
  /** "halden-grid-data-analyst-ee97c7b0…": where the company ends only the job tells. */
  const inFrontOf = (job, text = '') => (job ? text.slice(0, Math.max(0, text.indexOf(`-${norm(job).replace(/ /g, '-')}`))) : '');

  const ANYWHERE = /^/;
  /**
   * [domains, name, where the employer's short name stands in the address, which addresses are for applicants]
   * Without the last one: all but the front page, where the board sells its software, and "app.", where recruiters work. On many of these
   * domains employees have their personal data, too: nothing may be filled in there by itself.
   */
  const BOARDS = [
    ['greenhouse.io', 'Greenhouse', (u) => param('for')(u) ?? (first(u) === 'embed' ? '' : first(u)), /\/\/(?:job-)?boards\./],
    ['lever.co', 'Lever', first, /\/\/jobs\./],
    ['myworkdaysite.com', 'Workday', behind('recruiting')],
    ['myworkdayjobs.com myworkdayjobs-impl.com', 'Workday', host],
    ['ashbyhq.com', 'Ashby', first, /\/\/jobs\./],
    ['smartrecruiters.com', 'SmartRecruiters', (u) => behind('company')(u) || first(u)],
    ['icims.com', 'iCIMS', (u) => host(u).replace(/^.*?(?:careers?|jobs|internal|external|hourly)-/, '')],
    ['jobvite.com', 'Jobvite', (u) => behind('careers')(u) || first(u), /\/\/(?!www\.)/],
    ['bamboohr.com bamboohr.co.uk', 'BambooHR', host, /\/(?:careers|jobs)\b/i],
    ['tbe.taleo.net', 'Taleo', param('org')],
    ['taleo.net', 'Taleo', host, /\/careersection\//i],
    ['workable.com', 'Workable', (u) => host(u) || first(u)],
    ['recruitee.com', 'Recruitee', host],
    ['teamtailor.com', 'Teamtailor', host],
    ['personio.de personio.com personio.es personio.it personio.fr personio.nl personio.co.uk', 'Personio', host, /[.-]jobs\.personio\./],
    ['breezy.hr', 'Breezy', host],
    ['pinpointhq.com', 'Pinpoint', host],
    ['freshteam.com', 'Freshteam', host, /\/jobs\b/],
    ['zohorecruit.com zohorecruit.eu zohorecruit.in zohorecruit.com.au zohorecruit.ca zohorecruit.jp', 'Zoho Recruit', host],
    ['applytojob.com jazz.co', 'JazzHR', host],
    ['applicantstack.com', 'ApplicantStack', host, /\/x\//],
    ['catsone.com', 'CATS', host, /\/careers\b/i],
    ['hire.trakstar.com recruiterbox.com', 'Trakstar', host],
    ['hireology.com', 'Hireology', first, /\/\/careers\./],
    ['jobscore.com', 'JobScore', behind('careers'), /\/\/careers\./],
    ['rippling.com rippling-ats.com', 'Rippling', first, /\/\/ats\.|rippling-ats\.com/],
    ['gem.com', 'Gem', first],
    ['dover.com', 'Dover', (u) => behind('apply')(u) || behind('jobs')(u), /\/\/jobs\.|\/(?:apply|jobs)\//],
    ['comeet.com comeet.co', 'Comeet', behind('jobs'), /\/jobs\//],
    ['join.com', 'JOIN', behind('companies'), /\/companies\//],
    ['eightfold.ai', 'Eightfold', host],
    ['avature.net', 'Avature', host],
    ['successfactors.com successfactors.eu sapsf.com sapsf.eu', 'SuccessFactors', param('company'), /\/\/career|\/(?:portal)?career/i],
    ['csod.com', 'Cornerstone', host, /\/ats\//i],
    ['dayforcehcm.com', 'Dayforce', (u) => u.pathname.split('/').find((p) => p && !/^(?:candidateportal|[a-z]{2}-[a-z]{2})$/i.test(p)), /\/\/jobs\.|\/candidateportal\//i],
    ['ultipro.com ultipro.ca ukg.net ukg.com', 'UKG', () => '', /\/JobBoard\//i],
    ['adp.com', 'ADP', () => '', /\/\/(?:myjobs|recruiting)\w*\.|\/recruitment\//],
    ['paylocity.com', 'Paylocity', () => '', /\/\/recruiting\./],
    ['paycomonline.net paycomonline.com', 'Paycom', () => '', ANYWHERE],
    ['recruitingbypaycor.com', 'Paycor', () => '', ANYWHERE],
    ['oraclecloud.com', 'Oracle', () => '', /\.fa\.[^/]+\/hcmUI\/CandidateExperience\//i], // the rest of that domain is storage and servers that anybody can rent
    ['applicantpro.com', 'ApplicantPro', (u) => host(u) || behind('openings')(u), /\/\/(?!www\.)|\/openings\//],
    ['isolvedhire.com', 'isolved', host],
    ['clearcompany.com', 'ClearCompany', (u) => host(u) || first(u), /\/careers\/|\/\/apply\./],
    ['brassring.com', 'BrassRing', () => ''],
    ['jobs.gusto.com', 'Gusto', (u, job) => inFrontOf(job, behind('postings')(u)), ANYWHERE],
    ['careerplug.com', 'CareerPlug', host, /\/jobs\//],
    ['trinethire.com', 'TriNet Hire', behind('companies'), /\/(?:companies|confidential)\//],
    ['recruiting.myapps.paychex.com', 'Paychex', () => '', ANYWHERE],
    ['appone.com', 'Paychex', (u) => host(u) || (/^jobs\./.test(u.hostname) ? first(u) : ''), ANYWHERE],
    ['ourcareerpages.com', 'BirdDogHR', host],
    ['birddoghr.com', 'BirdDogHR', () => ''],
    ['hirebridge.com', 'Hirebridge', () => ''],
    ['applitrack.com', 'AppliTrack', first, /\/onlineapp\//i],
    ['tedk12.com', 'TalentEd', host],
    ['peopleadmin.com', 'PeopleAdmin', host, /\/\/(?!www\.)[^/]+\/(?!hr\b)/],
    ['interfolio.com', 'Interfolio', () => '', /\/\/(?:apply|dossier)\./],
    ['governmentjobs.com schooljobs.com', 'NEOGOV', (u) => (/^agency\./.test(u.hostname) ? first(u) : behind('careers')(u)), ANYWHERE],
    ['jobapscloud.com', 'JobAps', first, ANYWHERE],
    ['usastaffing.gov', 'USA Staffing', () => '', /\/\/apply\./],
    ['healthcaresource.com', 'HealthcareSource', behind('cs'), /\/cs\//i],
    ['pageuppeople.com', 'PageUp', (u) => (/\.careerpages\./.test(u.hostname) ? host(u) : ''), /\/apply\/|\/\/careers\.|\.careerpages\./],
    ['peopleclick.com', 'PeopleFluent', (u) => pieces(u).find((p) => /^client_/i.test(p))?.slice(7)],
    ['silkroad.com', 'SilkRoad', (u) => host(u) || first(u), /\/\/jobs\.|EmploymentListings/i],
    ['saashr.com', 'UKG Ready', () => '', /\.careers\b/i],
    ['inforcloudsuite.com', 'Infor', (u) => /^css-([a-z-]+)-(?:prd|tst|trn|dev)$/.exec(host(u))?.[1], /\/\/css-/],
    ['polymer.co', 'Polymer', first],
    ['homerun.co', 'Homerun', host],
    ['factorialhr.com factorialhr.es factorialhr.fr factorialhr.it factorialhr.pt factorialhr.de factorialhr.mx factorialhr.co.uk factorialhr.com.br factorial.co', 'Factorial', host],
    ['careers-page.com', 'Manatal', first, ANYWHERE],
    ['hirehive.com', 'HireHive', host],
    ['traffit.com', 'Traffit', host, /\/(?:public|career)\//],
    ['openings.co', 'Zwayam', host],
    ['kula.ai', 'Kula', first, /\/\/careers\./],
    // Of agencies
    ['jobadder.com', 'JobAdder', (u) => (/^clientapps\./.test(u.hostname) ? pieces(u)[1] : ''), /\/\/(?:clientapps|apply)\./],
    ['vincere.io', 'Vincere', host, /\/careers\//],
    ['crelate.com', 'Crelate', (u) => pieces(u).filter((p) => p !== 'v2')[1], /\/portal\//],
    ['recruiterflow.com', 'Recruiterflow', first, /\/jobs\b/],
    ['recruitcrm.io', 'Recruit CRM', () => '', /\/(?:apply|jobs)\//],
    ['pcrecruiter.net', 'PCRecruiter', (u) => param('uid')(u)?.split('.')[1], /\/pcrbin\//i],
    ['jobdiva.com', 'JobDiva', () => '', /\/portal\//],
    ['loxo.co', 'Loxo', () => '', /\/job\//],
    ['ceipal.com', 'Ceipal', () => '', /\/\/(?:candidateportal|jobsapi)\./],
    // By the hour: restaurants, shops, care
    ['harri.com', 'Harri', first, /\/job\//],
    ['workstream.us', 'Workstream', (u) => pieces(u)[2], /\/j\//],
    ['jobappnetwork.com', 'TalentReef', () => ''],
    ['apploi.com', 'Apploi', () => '', /\/\/(?:apply-)?jobs\./],
    ['joinhomebase.com', 'Homebase', behind('loc'), /\/loc\//],
    // Europe and South America
    ['softgarden.io softgarden.de', 'softgarden', host],
    ['onlyfy.jobs prescreenapp.io', 'onlyfy', host],
    ['dvinci-hr.com dvinci-easy.com', 'd.vinci', host],
    ['rexx-recruitment.com', 'rexx systems', host],
    ['umantis.com', 'Umantis', () => ''],
    ['concludis.de', 'concludis', host],
    ['hr4you.org', 'HR4YOU', host],
    ['erecruiter.net', 'eRecruiter', host],
    ['refline.ch', 'Refline', () => ''],
    ['talent-soft.com', 'Talentsoft', host],
    ['flatchr.io', 'Flatchr', behind('company')],
    ['taleez.com', 'Taleez', () => '', /\/apply\//],
    ['tribepad.com', 'Tribepad', host],
    ['eploy.net', 'Eploy', (u) => host(u).replace(/web$/, '')],
    ['tal.net', 'Oleeo', host],
    ['hr-manager.net', 'Talentech', () => '', /\/\/candidate\./],
    ['webcruiter.no webcruiter.com', 'Webcruiter', () => ''],
    ['reachmee.com', 'ReachMee', () => '', /\/ext\//],
    ['jobylon.com', 'Jobylon', () => ''],
    ['varbi.com', 'Varbi', host],
    ['gupy.io', 'Gupy', host],
    ['keka.com', 'Keka', host, /\/careers\b/i],
    ['darwinbox.in darwinbox.com', 'Darwinbox', host, /candidate|careers/i],
    ['hibob.com', 'HiBob', host, /\.careers\.hibob\./],
    ['talentlyft.com', 'TalentLyft', host],
    ['bullhornstaffing.com', 'Bullhorn', () => '', /career-?portal/i],
    ['welcomekit.co', 'Welcome to the Jungle', host, /\/\/(?!www\.)|\/candidates\//],
    ['fountain.com', 'Fountain', (u) => behind('apply')(u) || behind('c')(u), /\/\/(?!www\.)|\/(?:apply|c)\//],
    ['paradox.ai mchire.com', 'Paradox', behind('co')],
    ['phenompeople.com', 'Phenom', () => ''],
  ].map(([domains, name, slug, only]) => ({ domains: domains.split(' '), name, slug, only }));

  /** Sites with jobs of many employers: neither the address nor the site's name says whose job it is. */
  const MARKETS = [
    ['linkedin.com', 'LinkedIn'], ['indeed.com', 'Indeed'], ['ziprecruiter.com', 'ZipRecruiter'], ['wellfound.com angel.co', 'Wellfound'], ['glassdoor.com', 'Glassdoor'], ['monster.com', 'Monster'],
    ['dice.com', 'Dice'], ['simplyhired.com', 'SimplyHired'], ['careerbuilder.com', 'CareerBuilder'], ['naukri.com', 'Naukri'], ['seek.com.au seek.co.nz', 'SEEK'], ['reed.co.uk', 'Reed'], ['totaljobs.com', 'Totaljobs'],
    ['stepstone.de', 'StepStone'], ['xing.com', 'XING'], ['welcometothejungle.com', 'Welcome to the Jungle'], ['builtin.com builtinaustin.com builtinboston.com builtinchicago.org builtincolorado.com builtinla.com builtinnyc.com builtinseattle.com builtinsf.com', 'Built In'], ['joinhandshake.com', 'Handshake'], ['usajobs.gov', 'USAJOBS'], ['workatastartup.com', 'Work at a Startup'],
    ['infojobs.net infojobs.it infojobs.com.br', 'InfoJobs'], ['jobs.nhs.uk', 'NHS Jobs'], ['civilservicejobs.service.gov.uk', 'Civil Service Jobs'],
    ['themuse.com', 'The Muse'], ['flexjobs.com', 'FlexJobs'], ['snagajob.com', 'Snagajob'], ['bayt.com', 'Bayt'], ['rozee.pk', 'Rozee'], ['hiring.cafe', 'HiringCafe'],
  ].map(([domains, name]) => ({ domains: domains.split(' '), name, market: true }));
  /** Form builders: the form is somebody else's. A host name in front may be the customer. */
  const BUILDERS = [
    ['docs.google.com google.com forms.gle', 'Google Forms'], ['forms.office.com forms.cloud.microsoft forms.microsoft.com', 'Microsoft Forms'], ['typeform.com', 'Typeform', host],
    ['airtable.com', 'Airtable'], ['jotform.com jotform.eu jotform.io', 'Jotform'], ['tally.so', 'Tally'], ['fillout.com', 'Fillout'], ['surveymonkey.com', 'SurveyMonkey'], ['formstack.com', 'Formstack', host],
    ['wufoo.com', 'Wufoo', host], ['cognitoforms.com', 'Cognito Forms', (u) => (host(u) ? '' : first(u))], ['notion.site', 'Notion', host], ['paperform.co', 'Paperform'], ['smartsheet.com', 'Smartsheet'], ['hsforms.com', 'HubSpot'],
  ].map(([domains, name, slug]) => ({ domains: domains.split(' '), name, slug, builder: true }));

  const on = (hostname, domain) => hostname === domain || hostname.endsWith(`.${domain}`);
  const isFront = (b, u) => b.domains.includes(u.hostname.replace(/^(?:www|app)\./, ''));
  const forApplicants = (b, u) => (b.only ? b.only.test(u.href) : !isFront(b, u));
  const placeOf = (list, u) => list.find((b) => b.domains.some((d) => on(u.hostname, d)) && (b.market || b.builder || !isFront(b, u) || forApplicants(b, u))) ?? null;
  const boardOf = (u) => placeOf(BOARDS, u) ?? placeOf(MARKETS, u) ?? placeOf(BUILDERS, u);
  /** A whole address, or only a host name. Pages without an address of their own ("about:blank") have none. */
  function urlOf(address) {
    const said = String(address ?? '');
    try { const u = new URL(/^[\w-]+(?:\.[\w-]+)+$/.test(said) ? `https://${said}` : said); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; }
  }
  /** Boards that carry nothing but applications: filling may start by itself there. */
  const isApplicationHost = (address) => { const u = urlOf(address), b = u && placeOf(BOARDS, u); return !!b && forApplicants(b, u); };

  /**
   * Career pages a board runs on the employer's own address (careers.acme.com): what the page is built
   * from says whose it is. Seen on real pages. Not here: snippets that show a list of jobs on a page of the company.
   */
  const BUILT_FROM = [
    [/teamtailor-cdn\.com\/assets\/careersite/, 'Teamtailor'], [/careers\.recruiteecdn\.com\//, 'Recruitee'], [/assets\.cdn\.personio\.[a-z.]+\/.*personio-jobs/, 'Personio'], [/assets-cdn\.breezy\.hr\/breezy-portal/, 'Breezy'],
    [/static\.vscdn\.net\//, 'Eightfold'], [/cdn[\w-]*\.phenompeople\.com\//, 'Phenom'], [/zohocdn\.com\/recruit\//, 'Zoho Recruit'], [/static\.homerun\.co\//, 'Homerun'], [/static\.jobscore\.com\//, 'JobScore'],
    [/oraclecloud\.com(?::\d+)?\/hcmUI\/|\/oj-hcm-ce\//, 'Oracle'], [/d2n5ied94mazop\.cloudfront\.net\/packs|app\.pinpointhq\.com\//, 'Pinpoint'],
    [/^meta avature\.portal/m, 'Avature'], [/\/\/(?:pcw-cdn|pcw-fontcdn|static)\.softgarden\.de\//, 'softgarden'], [/static\.production\.onlyfy\.dev\//, 'onlyfy'], [/^meta dvinciVersion:/m, 'd.vinci'], [/^meta creator: concludis\b/m, 'concludis'],
    [/^meta copyright: rexx systems\b|\/rexxcha\//im, 'rexx systems'], [/^meta ATS: .*Umantis|\/umantis2012\.js|\/font-umantis\.css/m, 'Umantis'], [/\/Scripts\/libs\/duet\/(?:.*\n)*.*\/bundles\/|\/bundles\/(?:.*\n)*.*\/Scripts\/libs\/duet\//, 'eRecruiter'],
    [/\/\/pa-hrsuite-production\.s3\.amazonaws\.com\//, 'PeopleAdmin'], [/careers-static\.pageuppeople\.com\/|\/themes\/[0-9a-f]{32}\/branded_stylesheet\//, 'PageUp'],
  ];
  function builtBy(doc) {
    const from = [...doc.querySelectorAll('script[src], link[href], img[src], meta[name][content]')].slice(0, 300).map((n) => (n.localName === 'meta' ? `meta ${n.name}: ${n.content}` : n.getAttribute('src') ?? n.getAttribute('href'))).join('\n');
    const name = BUILT_FROM.find(([rx]) => rx.test(from))?.[1];
    return BOARDS.find((b) => b.name === name) ?? null;
  }

  /** Names under a country that belong to nobody alone: acme.co.uk, acme.gob.mx. But "sap" in jobs.sap.de is a company. */
  const SECOND = /^(?:(?:com?|org|net|edu|gov|govt|gob|gouv|gub|go|gv|ac|or|ne|re|sch|school|k12|nhs|police|ltd|plc|mil|nom|asso|asn|idv|firm|ind)\.[a-z]{2}|me\.uk|id\.au)$/;
  /** Platforms where strangers put their pages side by side. What one of them may do says nothing about the next. */
  const SHARED = 'github.io gitlab.io bitbucket.io netlify.app vercel.app pages.dev workers.dev web.app firebaseapp.com appspot.com run.app herokuapp.com onrender.com fly.dev glitch.me replit.app surge.sh amazonaws.com cloudfront.net oraclecloud.com azurewebsites.net azurestaticapps.net windows.net webflow.io framer.app framer.website framer.ai wixsite.com wixstudio.com wixstudio.io editorx.io squarespace.com wordpress.com blogspot.com weebly.com weeblysite.com strikingly.com carrd.co godaddysites.com site123.me'.split(' ');
  /** Parts of a form builder's address that are the same for everybody. */
  const ANYBODYS = /^(?:forms?|www|docs|sites|share|app|services|submit|embed|view|viewform|formresponse|pages?|responsepage\.aspx|surveys?|[a-z]{1,2}|\d)$/i;
  /**
   * Whose page is this? What the applicant allows on it holds for the whole site: "careers.acme.co.uk" → "acme.co.uk",
   * "acme.netlify.app" as it is. At a form builder it is the customer's own address, else this one form.
   */
  function siteOf(address) {
    const u = urlOf(address);
    if (!u) return '';
    const parts = u.hostname.split('.'), builder = placeOf(BUILDERS, u);
    if (builder && (builder.domains.includes(u.hostname) || ANYBODYS.test(parts[0]))) {
      const form = pieces(u).find((p) => !ANYBODYS.test(p)) ?? u.searchParams.get('id');
      return form ? `${u.hostname}/${form}` : u.hostname;
    }
    if (builder || parts.length <= 2 || /^\d+$/.test(parts.at(-1)) || SHARED.some((d) => on(u.hostname, d))) return u.hostname;
    return parts.slice(SECOND.test(parts.slice(-2).join('.')) ? -3 : -2).join('.');
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 2. Company and job title
  // ═════════════════════════════════════════════════════════════════════════

  const either = (...list) => `(?:${list.flat().join('|')})`;
  /** What belongs to a page about jobs, not to the company: "Acme Careers", "Karriereportal der Acme AG", "Fernwood University Employment Site". */
  const PORTAL = either(
    'careers?(?: (?:(?:web ?)?sites?|page|portal|cent(?:er|re)|home|hub|search|opportunities))?', '(?:current |open |all |search )?jobs?(?: ?(?:board|portal|page|site|cent(?:er|re)|offers?|openings?|opportunities|list|search))?', '(?:current |open |all )?(?:openings|vacancies|positions)',
    '(?:employment|recruit(?:ment|ing)|applicant|candidate|application|hiring) (?:(?:web ?)?site|portal|cent(?:er|re)|page|home|tracking(?: system)?)', 'portal', 'home ?page', 'logo',
    'karriere(?:seiten?|portal|center|webseite)?', '(?:job|stellen|bewerber|bewerbungs|recruiting)(?:portal|markt|b(?:ö|oe|o)rse|management)', '(?:offene |aktuelle )?stellen(?:angebote?)?',
    '(?:site|espace|page|portail) (?:carri[eè]res?|recrutement|emploi|candidats?)', "(?:toutes )?(?:nos |les )?offres? d['’ ]?emplois?", 'recrutement', 'carri[eè]res?', '(?:portal de |bolsa de )?empleos?', 'vagas', 'carreiras', 'vacatures', 'karri[aäæ]e?r', 'lediga (?:jobb|tj[aä]nster)', 'ledige (?:stillinger|job)', 'jobbs[oø]kerportal', 'kariera',
  );
  const WITH = "(?:at|@|with|of|bei|von|der|des|chez|en|em|bij|hos|p[åa]|presso)(?: (?:the|der|dem|die|la|le))?";
  const IN_FRONT = new RegExp(`^(?:welcome to(?: the)? |${PORTAL}(?:(?: (?:and|und|et|y|e|og|och|&) |, ?)${PORTAL})*(?:\\s*[-–—|:·]\\s+| ${WITH} )|(?:karriere(?:portal|seite)|(?:job|stellen|bewerber|bewerbungs)(?:portal|markt|management)|stellenangebote) (?=\\S))`, 'i');
  const BEHIND = new RegExp(`(?:\\s*[-–—|:·]\\s*(?:${PORTAL}|hiring|recruit(?:ing|ment))|\\s+${PORTAL})$`, 'i');

  /** The systems, by their own names and by others they have in titles. */
  const NAMES = either([...BOARDS, ...MARKETS, ...BUILDERS].map((b) => escapeRx(norm(b.name))), 'frontline(?: education)?', 'power school', 'tri net', '(?:y combinators )?work at a startup', 'built in(?: \\w+){1,3}', 'welcome kit', 'olivia', 'messenger');
  const APPLY = either('(?:(?:easy|quick|online|new|job|employment|my|your|the|this|our) )*(?:(?:re ?)?apply(?: (?:now|online|here|today|again))?|applications?(?: (?:form|process|manager|page|details|survey|summary|status|steps?))*|registration(?: form)?)');
  /** Pieces of a title that name neither the job nor the company (without accents, in small letters). */
  const NOISE = new RegExp(`^${either(
    APPLY, `${PORTAL}(?: ${PORTAL})*`, `(?:powered by )?${NAMES}(?: ${either(PORTAL, 'recruit(?:ing|ment)', 'hiring', 'hr', 'hcm', 'ats')})*`, '(?:an?|the|this|our|your|any|new|more|similar|other) (?:job|position|role|vacancy|opening|opportunity|team|company)s?', '(?:job|position|role|vacancy)s?(?: (?:details?|descriptions?|information|advert\\w*|posting|title|name|openings?))*', 'new job opening',
    'recruit(?:ing|ment)', 'hiring', 'home', 'sign ?(?:in|up|on)', 'log ?(?:in|on)', 'register', 'welcome', 'feed', 'untitled.*', 'blank', '(?:contact |online |web )?forms?', 'surveys?', 'questionnaire', 'preview', 'send', 'submit', 'next', 'back', 'start', 'loading', 'work', 'working', 'life', 'employment', 'internet explorer', '(?:page|step|part) \\d+(?: of \\d+)?', '\\d+',
    '(?:(?:jetzt|einfach|online|schnell|hier) )*bewerben', 'bewerbung(?:s ?formular|s ?prozess)?', 'registrierung', 'anmeld(?:en|ung)', 'formular', 'startseite', 'absenden', // German
    'candidature', 'postule[rz]', 'inscription', 'connexion', 'formulaire', 'accueil', 'solicitud', 'solicitar', 'postular(?:me)?', 'inscripcion', 'inscricao', 'formulario', 'inicio', 'registro', '(?:pagina da )?vaga', 'candidati', 'candidatura', 'candidatar(?: se)?', // French, Spanish, Portuguese, Italian
    'anso(?:kan|k|kningsformular)', 'soknad(?:sskjema)?', 'ansogning(?:s?skema)?', 'registrering', 'solliciteren', 'solliciteer(?: nu)?', 'sollicitatie(?:formulier)?', 'aanmelden', 'inloggen', 'aplikuj', 'formularz(?: aplikacyjny)?', // Nordic, Dutch, Polish
  )}$`);

  /** Words of the trades, in the languages of the boards: a line with one of them names a job, unless it is a question or a section. */
  const TRADE = new RegExp(`(?<!\\p{L})${either(
    'analyst', 'engineer', 'developer', 'programmer', 'manager', 'director', 'assistant', 'associate', 'specialist', 'co ?ordinator', 'administrator', 'consultant', 'representative', 'rep', 'techni(?:cian|cal lead)', 'technologist', 'supervisor', 'superintendent', 'officer', 'nurse', 'rn', 'lpn', 'cna', 'driver', 'cook', 'chef', 'server', 'barista', 'bartender', 'cashier', 'clerk',
    'teacher', 'instructor', 'professor', 'lecturer', 'scientist', 'researcher', 'fellow(?:ship)?', 'post ?doc\\w*', 'designer', 'architect', 'accountant', 'bookkeeper', 'controller', 'auditor', 'attorney', 'lawyer', 'counsel', 'paralegal', 'intern(?:ship)?', 'co op', 'apprentice(?:ship)?', 'trainee', 'operator', 'mechanic', 'electrician', 'plumber', 'welder', 'carpenter', 'painter', 'roofer',
    'janitor', 'custodian', 'cleaner', 'housekeep(?:er|ing)', 'receptionist', 'secretary', 'waiter', 'waitress', 'hostess', 'dishwasher', 'busser', 'caregiver', 'carer', 'aide', 'helper', 'therapist', 'counsell?or', 'pharmacist', 'physician', 'doctor', 'dentist', 'hygienist', 'surgeon', 'veterinarian', 'paramedic', 'stylist', 'barber', 'groomer', 'gardener', 'groundskeeper', 'landscaper',
    'recruiter', 'strategist', 'planner', 'scheduler', 'estimator', 'buyer', 'merchandiser', 'editor', '\\p{L}*writer', 'journalist', 'producer', 'photographer', 'translator', 'interpreter', 'librarian', 'curator', 'guard', 'agent', 'broker', 'banker', 'teller', 'underwriter', 'adjuster', 'advis[eo]r', 'worker', 'labou?rer', 'handler', 'picker', 'packer', 'loader', 'stocker', 'courier', 'baker', 'butcher',
    'tutor', 'coach', 'trainer', 'nanny', '(?:crew|team|staff) member', '(?:customer|client|guest) (?:support|services?|success|care)', 'sales', '\\p{L}+ lead(?:er)?', 'head of', 'vp', 'vice president', 'chief', 'executive', 'inspector', 'surveyor', 'machinist', 'fabricator', 'assembler', 'installer', 'dispatcher', 'tester', 'statistician', 'economist', 'actuary', '\\p{L}{3,}ologist', 'chemist', 'physicist', 'mathematician', 'investigator', 'attendant', 'steward(?:ess)?', 'pilot', 'firefighter', 'volunteer', 'salesperson', 'coder', 'devops', 'scrum master', 'product owner',
    `\\p{L}*${either('ingenieur', 'entwickler', 'leiter', 'referent', 'sachbearbeiter', 'mitarbeiter', 'fachmann', 'fachfrau', 'kaufmann', 'kauffrau', 'assistent', 'verkaufer', 'berater', 'techniker', 'mechani?ker', 'mechatroniker', 'elektr(?:on)?iker', 'monteur', 'schlosser', 'fahrer', 'koch', 'kellner', 'pfleger', 'schwester', 'arzt', 'lehrer', 'erzieher', 'student', 'praktikant', 'buchhalter', 'redakteur', 'architekt', 'jurist', 'anwalt', 'informatiker', 'einkaufer', 'helfer', 'hausmeister', 'spezialist', 'experte', 'koordinator', 'analyst', 'manager', 'administrator')}(?:in|innen|en|r)?`, '\\p{L}*fachkraft', '\\p{L}*assistenz', '\\p{L}*praktikum', 'volontariat', 'azubi', 'auszubildende[rn]?', 'ausbildung zu[mr]?',
    'analyste', 'developpeu(?:r|se)', 'chargee? de?\\p{L}*', 'responsable', 'chef(?:fe)? de', 'direct(?:eur|rice)', 'assistante', 'conseill(?:er|ere)', 'technicien(?:ne)?', 'comptable', 'infirmi(?:er|ere)', 'vendeu(?:r|se)', 'serveu(?:r|se)', 'cuisini(?:er|ere)', 'stagiaire', 'alternan(?:te?|ce)', 'gestionnaire', 'chauffeur', 'livreur', 'commerciale?', 'consultante', 'redact(?:eur|rice)', 'format(?:eur|rice)', 'enseignante?', 'medecin', 'juriste', 'avocate?', 'secretaire',
    'analista', 'ingenier[oa]', 'engenheir[oa]', 'ingegnere', 'desarrollador', 'desenvolvedora?', 'sviluppatore', 'gerente', 'jef[ea] de', 'diretora?', 'direttore', 'asistente', 'assistente', 'auxiliar', 'tecnic[oa]', 'contadora?', 'contable', 'enfermer[oa]', 'infermiere', 'vendedora?', 'camarer[oa]', 'cociner[oa]', 'conductora?', 'motorista', 'becari[oa]', 'estagiari[oa]', 'coord[ei]nadora?', 'encargad[oa]', 'responsabile', 'addett[oa]', 'impiegat[oa]', 'consultora?', 'especialista', 'administrativ[oa]', 'operari[oa]', 'profesora?', 'abogad[oa]', 'programadora?',
    `\\p{L}*${either('analytiker', 'utvecklare', 'udvikler', 'utvikler', 'ingenjor', 'ingenior', 'konsulent', 'konsult', 'medarbejder', 'medarbeider', 'medarbetare', 'sjukskoterska', 'sykepleier', 'sygeplejerske', 'larare', 'laerer', 'leder', 'ledare', 'radgiver', 'radgivare', 'sekreterare', 'handlaggare', 'saksbehandler', 'sagsbehandler', 'saljare', 'selger', 'saelger', 'analist', 'ontwikkelaar', 'medewerker', 'adviseur', 'verpleegkundige')}(?:en|er|e|n)?`, 'analityk', 'inzynier', 'specjalista', 'programista', 'kierownik', 'asystent', 'konsultant', 'przedstawiciel', 'ksiegow[ay]', 'magazynier', 'kierowca', 'sprzedawca',
  )}(?!\\p{L})`, 'u');
  /** "(m/w/d)", "F/H", "Analyst:in": only a job is written that way. */
  const FOR_ALL = /\(\s*\p{L}\s*(?:[/|*,]\s*\p{L}\s*){1,3}\)|\ball genders\b|(?<!\p{L})[HFM]\/[HFM](?!\p{L})|\p{Ll}(?:[*:_]|\/-?)in(?:nen)?(?!\p{L})/u;
  const isTrade = (t) => FOR_ALL.test(t) || TRADE.test(norm(t));

  /** A sentence, a question or the name of a section: no job, whatever words are in it. */
  const TALK = new RegExp(`^(?:${either(
    'your', 'my', 'our', 'we', 'you', 'who', 'what', 'why', 'how', 'when', 'where', 'which', 'are', 'is', 'do', 'does', 'did', 'have', 'has', 'will', 'would', 'can', 'could', 'if', 'please', 'lets', 'let us', 'here', 'there', 'this', 'these', 'any', 'join', 'about', 'before', 'welcome', 'thank you', 'thanks', 'add', 'upload', 'download', 'enter', 'provide', 'fill', 'complete', 'tell', 'click', 'choose', 'select', 'share', 'chat', 'edit', 'talk to', 'meet', 'follow', 'submit', 'send', 'create', 'invitation', 'introduce', 'similar', 'related', 'recommended', 'prior', 'previous', 'current', 'most recent', 'emergency', 'high school', 'position applying for', '(?:sign|log) ?in', 'sign up',
    'ihre?n?', 'deine?n?', 'unsere?', 'wir', 'diese', 'infos?', 'angaben', 'votre', 'vos', 'nos', 'mes', 'suivez', 'deposer', 'su', 'tu', 'trabaj[ae] con', 'trabalhe', 'lavora con', 'denne', 'dette', 'vi', 'om', 'ditt', 'jouw', 'uw',
  )} .*|.*(?<!\\b(?:of|for|in|and) )${either('questions?', 'questionnaire', 'information', 'informationen', 'details?', 'daten', 'verification', 'certification', 'licen[sc]es?', 'signature', 'agreement', 'disclosures?', 'statement', 'consent', 'acknowledge?ment', 'survey', 'account', 'attachments?', 'documents?', 'history', 'experience', 'education', 'request', 'instructions?', 'terms', 'policy', 'cookies?', 'cookies .*', 'jobs(?: (?:in|near) .*)?')})$`);
  /** Headings of a step or a section, not of the job. A trade in it makes it one after all: "General Manager", "Education Coordinator". */
  const STEP = /^(?:(?:job |online )?application\b.*|careers?|jobs?|(?:personal|basic|general|contact|candidate|applicant|professional|additional|screening|voluntary|equal|self|specific|other|work and|supplemental)\b.*|resume\b.*|cv\b.*|review\b.*|step \d.*|education\b.*|(?:work )?(?:experience|employment|history)\b.*|skills?\b.*|languages?\b.*|references?|certifi\w*\b.*|licen[sc]es?\b.*|college\b.*|university|profile|menu|search\b.*|filters?\b.*|privacy\b.*|equality\b.*|availability\b.*|diversity\b.*|veterans?\b.*|disability\b.*|gender\b.*|race\b.*|e ?signature\b.*|electronic signature|error\b.*|page not found.*|the (?:role|job|team|company|position)|requirements|qualifications|responsibilities|duties|benefits|compensation|salary|summary|overview|description|locations?|departments?|(?:full |first |last )?name|e ?mail\b.*|phone\b.*|address\b.*|persoe?nliche .*|lebenslauf\b.*|unterlagen|dokumente|anhange|berufserfahrung|ausbildung|kenntnisse|coordonnees|informations? .*|formation\b.*|formac\w+\b.*|experiencia\b.*|datos\b.*|dados\b.*|preguntas\b.*|perguntas\b.*|person(?:uppgifter|alia|oplysninger)|personlig\w* .*|utdanning|utbildning|uddannelse|arbeidserfaring|ovrige .*)$/;
  /** Can this line be the name of a job? */
  const isSection = (t) => TALK.test(norm(t)) || (!isTrade(t) && STEP.test(norm(t)));
  const mayBeJob = (t) => { const n = norm(t); return /^[^#]*\p{L}{2}/u.test(t) && t.length <= 120 && !/[?!…]$|(?<!\b[js]r)\.$|[.!?] \p{Lu}/iu.test(t) && !NOISE.test(n) && !isSection(t) && (isTrade(t) || (!IN_FRONT.test(t) && !BEHIND.test(t))); };

  /** What a title or a heading says in front of the job: "Apply for …", "Jetzt bewerben als …", "Sök jobbet …". */
  const LEAD = new RegExp(`^${either(
    `${APPLY}(?: (?:for|to|as)|:)(?: (?:the (?:job|position|role|vacancy)(?: (?:of|as))?|an?|the))?:?`, 'you are applying (?:for|to)(?: the (?:position|role)(?: of)?)?:?', '(?:new )?job opening:?', '(?:job|position|role|vacancy|posting)(?: (?:title|information|name))? ?:', 'career opportunities ?:',
    '(?:(?:jetzt|online|einfach) )*(?:bewerben(?: sie sich)?|bewerbung(?:sformular)?) ?(?:als|f[uü]r|auf|um|[-–:])(?: (?:die|eine|den|das))?(?: (?:stelle|position|stellenangebot))?(?: als)?:?', 'stellen(?:angebot|ausschreibung|anzeige):?', 'stelle ?:', // German
    "(?:candidature|postule[rz]) ?(?:pour|[aà]|au|[-–:])(?: (?:le |la |l['’])?(?:poste|offre)(?: de| d['’])?)?:?", "offre d['’]emploi ?[-–:]?", '(?:solicitud|candidatura|postulaci[oó]n|inscripci[oó]n|inscri[cç][aã]o) ?(?:para|al?|por|per|[-–:])(?: (?:el|la|o|il))?(?: (?:puesto|vaga|posizione|cargo)(?: d[ei])?)?:?', // French, Spanish, Portuguese, Italian
    '(?:s[oöø][kg]) (?:jobbet|stillingen|tj[aä]nsten)(?: som)?:?', '(?:ans[oö]kan|s[oø]knad|ans[oø]gning) ?(?:till?|p[aå]|om|[-–:]):?', 'solliciteer(?: nu)? (?:als|op|naar)(?: de functie)?:?', 'sollicitatie ?(?:voor|als|[-–:])', // Nordic, Dutch
  )} +`, 'i');
  /** The words that join job and company. The last one counts, the job may have one, too: "Analyst, Data at Scale at Acme". */
  const AT = /^(.+) (?:at|@|bei|chez|hos) ([\p{L}\p{N}].+)$/iu;
  const FROM = /^(?:.*\b)?(?:jobs?|careers?|career opportunities|stellen|karriere|working|work|arbeiten|empleos?|emplois?|vacatures|werken|opportunities) (?:at|bei|en|chez|bij|with|@) (.+)$/i;
  const LEGAL = /(?:^|[\s,])(?:gmbh(?: & co\.? kg)?|ag|kgaa|e\.? ?v\.?|inc\.?|llc|llp|ltd\.?|limited|plc|corp\.?|corporation|ab|asa?|aps|a\/s|oyj?|kf|b\.?v\.?|n\.?v\.?|s\.?a\.?s?|sarl|s\.?r\.?l\.?|s\.?p\.?a\.?|sp\. z o\.o\.)$/i;
  /** A longer form of the name in the address: "Danube Research Institute" at danube-research.onlyfy.jobs. */
  const KIND = /^\p{Lu}[\p{L}\p{N}&.' -]* (?:institute?|universit\p{L}+|college|schools?|group|gruppe|holding|hospital|clinic|labs?|systems|solutions|services|company|kommune?|stiftung|foundation|gmbh|ag|inc\.?|llc|ltd\.?|ab|as|bv|sa|sas)$/iu;
  const FORMS = / (?:(?:job|employment) application(?: form)?|application form)(?: survey)?$/i;
  const DOMAIN = /^[\w-]+(?:\.[\w-]+)+$/;
  const SPLIT = /(\s+[-–—|·•»]\s+|\s*\|\s*|:\s+)/;

  /** Nothing but a place: "Reno, NV", "Hamburg". */
  function isPlace(t) {
    let left = ` ${Places.fold(t)} `;
    const all = Places.find(t);
    for (const p of all) left = left.replace(` ${p.key} `, ' ');
    return all.length > 0 && (!/\p{L}{3}/u.test(left) || /^\p{Lu}[\p{L}.' -]+, ?[A-Z]{2}$/u.test(t));
  }
  const isNoise = (p) => !p || DOMAIN.test(p) || NOISE.test(norm(p.replace(/^\d+:\s*/, '')));
  const piecesOf = (text) => text.split(SPLIT).filter((p, i) => i % 2 === 0).map(oneLine).filter((p) => !isNoise(p));
  /** A title without the words of the site at both ends: "Easy apply - Analyst - Acme | Harri Jobs" → "Analyst - Acme" */
  function unframed(text) {
    const all = text.split(SPLIT);
    while (all.length > 1 && isNoise(all.at(-1))) all.length -= 2;
    while (all.length > 1 && isNoise(all[0])) all.splice(0, 2);
    return oneLine(all.join(''));
  }

  /**
   * "acme-outdoor" → "Acme Outdoor", "AcmeOutdoor1" → "Acme Outdoor", "ACMEMED" → "Acmemed", "harborview-careers" → "Harborview". A key ("db_5be1f0c7…") and a
   * single letter are no names.
   */
  function properName(slug) {
    let s = '';
    try { s = decodeURIComponent(slug ?? ''); } catch { s = String(slug); }
    s = s.replace(/[-_+.]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(?<=\p{L}{3})\d+$/u, '').trim();
    s = s.replace(/^(?:(?:careers?|jobs?|karriere|join|recruiting|apply) )+(?=\S)/i, '').replace(/(?: (?:careers?|jobs?|karriere|portal|recrute|recrutement|recruiting|recruitment|hiring))+$/i, '').replace(/(?<=\p{L}{3})(?:careers|karriere)$/iu, '');
    if (/[0-9a-f]{16}/i.test(s.replace(/ /g, '')) || !/\p{L}{2}/u.test(s)) return '';
    if (s === s.toUpperCase()) s = s.toLowerCase();
    return s.replace(/(^|\s)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
  }

  const metaIn = (doc) => (name) => oneLine(doc.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.getAttribute('content'));
  /** The words of an element, with a space where two parts of it meet: <span>You are applying for</span><span>Data Analyst</span>. */
  const wordsOf = (el) => oneLine([...el.childNodes].map((n) => (n.nodeType === 1 ? ` ${wordsOf(n)} ` : n.nodeType === 3 ? n.nodeValue : '')).join('')).replace(/ (?=[,.;:!?)])/g, '');

  /** schema.org JobPosting (Greenhouse, Lever, Workday, Ashby… publish it on the job page). */
  function posting(doc = document) {
    for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const items = [JSON.parse(s.textContent)].flat().flatMap((x) => x?.['@graph'] ?? [x]);
        const hit = items.find((x) => /JobPosting/i.test(String(x?.['@type'])));
        if (hit) return hit;
      } catch { /* malformed data on the page */ }
    }
    return null;
  }

  /** "Senior Data Analyst in Austin, Texas", "Data Analyst (54021)", "Apply for the Data Analyst job", "Crew Member | Austin, TX" → the job alone. */
  function jobName(text) {
    let t = unframed(oneLine(text));
    for (let was; was !== t;) { was = t; t = t.replace(LEAD, ''); }
    t = t.replace(/\s*\((?:job ?id|req(?:uisition)?|ref|no|nr)?[-_.: ]*(?:[A-Z]{1,4}[-_ ]?)?\d{3,}\)\s*$|\s+#\d[\d-]{2,}\b.*$/i, '').replace(/\s+(?:(?:(?:job|employment) )?application(?: form)?|job|position|vacancy)$/i, '');
    const parts = t.split(SPLIT);
    while (parts.length > 1 && isPlace(parts.at(-1))) parts.length -= 2;
    t = parts.join('');
    const placed = /^(.{4,}?) in (\p{Lu}.*)$/u.exec(t);
    if (placed && Places.find(placed[2]).length) t = placed[1];
    return oneLine(t).slice(0, 120);
  }
  /** The name alone, without quotes and without the words of a career page around it. Of "Careers" and of the name of a system nothing is left. */
  function companyName(text) {
    let t = oneLine(text).replace(/^["'„“”‚‘’«»]+|["'“”‘’«»]+$/g, '');
    for (let was; was !== t;) { was = t; t = t.replace(IN_FRONT, '').replace(BEHIND, '').trim(); }
    return isNoise(t) ? '' : t.slice(0, 80);
  }

  /** Where the page shows employer and job, for the systems whose address and title don't say it. */
  const SHOWN = {
    BirdDogHR: { company: '#pageheader h3', job: '#pageheader h2' }, Interfolio: { company: '.page-header-info' }, Paychex: { company: 'td b' }, Paycor: { job: '#gnewtonJobPosition' },
    TalentReef: { company: 'h6', job: 'h6 + p' }, Webcruiter: { company: 'h1 ~ div h2, h1 ~ h2' },
  };
  const JOB_IS_HERE = '[itemprop="title"], [data-ui="job-title"], [class*="job-title" i], [class*="jobtitle" i], [class*="job_title" i], [class*="jobname" i], [class*="job-name" i], [class*="position-title" i], [class*="position_title" i]';
  /** "Agency", "Position title" in a list of facts, and what stands behind it. */
  const fact = (doc, rx) => oneLine([...doc.querySelectorAll('dt, th')].slice(0, 40).find((n) => rx.test(norm(n.textContent)))?.nextElementSibling?.textContent);

  /** What stands above the first box says which job this is. Headings between the boxes are sections of the form. */
  function headOf(doc) {
    const signsIn = (b) => { const f = b.closest('form'); return !!f?.querySelector('[type="password"]') && f.querySelectorAll('select, textarea, input:not([type="hidden"], [type="checkbox"], [type="submit"], [type="button"])').length < 4; };
    const box = [...doc.querySelectorAll('input, select, textarea')].find((b) => !/^(?:hidden|search|button|submit|image|reset|checkbox|radio)$/.test(b.type) && !b.closest('nav, header, [role="search"]') && !signsIn(b));
    const above = (el) => !box || (box.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING) > 0;
    const texts = (sel) => [...doc.querySelectorAll(sel)].slice(0, 25).filter((h) => !h.closest('[data-hasanify-ignore]') && !h.querySelector('input, select, textarea')).map((el) => ({ text: wordsOf(el), above: above(el) })).filter((h) => h.text && h.text.length <= 120);
    const lines = [], skip = 'script, style, noscript, template, select, nav, footer, button, label, legend, [role="navigation"], [role="menu"], [data-hasanify-ignore]';
    const walker = doc.body && doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, (n) => (n.nodeType === 1 && n.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    for (let n = walker?.nextNode(); n && n !== box && lines.length < 60; n = walker.nextNode()) if (n.nodeType === 3 && /\p{L}{2}/u.test(n.nodeValue) && (doc !== document || n.parentElement.checkVisibility())) lines.push(oneLine(n.nodeValue));
    return { headings: [...texts('h1'), ...texts('h2, h3, [role="heading"]')], marked: texts(JOB_IS_HERE), lines: lines.filter((t) => t.length <= 90) };
  }

  /** "…/job/Austin-TX/Senior-Data-Analyst_R-1042/apply" → "Senior Data Analyst" */
  function titleInAddress(u) {
    const all = pieces(u).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
    const p = all.slice(all.findIndex((x) => /^(?:jobs?|j|o|p|postings?|positions?|vacanc(?:y|ies)|openings?|careers?|roles?|apply)$/i.test(x)) + 1 || all.length);
    const wordy = p.map((x) => x.replace(/_(?:[A-Z]*-?\d[\w-]*)$/i, '').replace(/^\d+[-_]/, '')).filter((x) => /^[\p{L}][\p{L}\p{N}]*(?:[-_ ]+[\p{L}\p{N}()&/.]+)+$/u.test(x) && (x.match(/\p{L}{2,}/gu) ?? []).length > 1 && !/^[0-9a-f-]{20,}$/i.test(x));
    return wordy.map((x) => oneLine(x.replace(/[-_]+/g, ' ')));
  }

  /**
   * The page's own words, sorted into company and job. A wrong name is worse than none, it ends up in answers: a company is only what the page itself calls so,
   * what a title joins to the job ("… at Acme"), what fits the address, or what is left of a title when the job is known.
   */
  function read(url, doc) {
    const u = new URL(url), here = boardOf(u), board = here ?? builtBy(doc), market = !!here?.market, builder = !!here?.builder;
    const meta = metaIn(doc), ld = posting(doc), shown = SHOWN[board?.name] ?? {}, at = (sel) => (sel ? oneLine(doc.querySelector(sel)?.textContent) : '');
    const titles = [doc.title, meta('og:title'), meta('title')].map((t) => oneLine(t).replace(/^\(\d+\+?\) /, '').replace(/ \(([^()]+)\)$/, (all, x) => (isNoise(x) ? '' : all))).filter((t, i, all) => t && all.indexOf(t) === i);
    const own = properName(here ? here.slug?.(u) : siteOf(u).split('.')[0]), mine = squash(own);
    const fits = (t) => { const x = squash(t); return mine.length > 2 && x.length > 2 && (x.startsWith(mine) || mine.startsWith(x)); };

    // Which lines name the job? The ones that title or address repeat, else the ones above the form.
    const inAddress = titleInAddress(u), inTitles = titles.map((t) => ` ${norm(t)} `), steps = titles.flatMap((t) => t.split(SPLIT)).filter((p) => p.length > 3 && !isTrade(p));
    const words = (t) => new Set(norm(t).split(' ').filter((w) => w.length > 1));
    const repeats = (t) => { const w = words(t); return w.size > 0 && inAddress.some((a) => { const x = words(a); const both = [...w].filter((k) => x.has(k)).length; return both >= Math.min(2, w.size) && both / w.size >= 0.6; }); };
    const said = (t) => repeats(t) || inTitles.some((x) => x.includes(` ${norm(t)} `));
    const { headings, marked, lines } = headOf(doc), withoutStep = (t) => { const step = steps.find((x) => t.endsWith(` ${x}`)), rest = step && t.slice(0, -step.length).replace(/[\s:|–—-]+$/, ''); return rest && (isTrade(rest) || !mayBeJob(step)) ? rest : t; };
    const jobs = [...marked, ...headings].map((h) => ({ ...h, text: jobName(withoutStep(h.text)) })).filter((h) => mayBeJob(h.text) && !(mine && squash(h.text) === mine) && (h.above || said(h.text)));
    const posted = jobName(ld?.title ?? ''), isJob = (t) => [posted, ...jobs.map((h) => h.text)].some((j) => j && squash(j) === squash(jobName(t)));

    // Whose job is it?
    const isName = (t) => /^[\p{Lu}\p{N}]/u.test(t ?? '') && !!companyName(t) && !isPlace(t);
    const joined = [...titles.map((text) => ({ text })), ...headings.filter((h) => h.above)].map(({ text, above }) => {
      const bare = unframed(text), rest = bare.replace(LEAD, ''), applied = rest !== bare, cut = rest.split(SPLIT);
      const first = cut.slice(0, isTrade(cut[0]) ? cut.findIndex((p, i) => i % 2 === 0 && AT.test(p)) + 1 || 1 : 1).join(''); // "Internship: Data at Acme - Apply"
      const m = AT.exec(first) ?? (applied && /^(.+) with (\p{Lu}.+)$/iu.exec(first));
      return m && isName(m[2]) && (applied || fits(m[2]) || !(above || isJob(bare))) ? { job: jobName(m[1]), company: m[2] } : null; // "Apply for Data Analyst at Acme"
    }).filter(Boolean);
    const pieces = titles.map((t) => piecesOf(t).map((p) => p.replace(LEAD, '').replace(FORMS, '')).filter((p) => !isPlace(p))), all = pieces.flat();
    const names = pieces.map((list) => list.filter((p) => !isSection(p)));
    const other = names.filter((list) => list.length === 2).map((list) => { const job = list.find(isJob) ?? list.find(isTrade) ?? list.find((p) => / application$/i.test(p)); return job && list.find((p) => p !== job); }).find(Boolean); // "Data Analyst - Acme"
    // "Brookline Books: job application", "Application | Acme": beside the words of a form stands who asks, unless it may be a job: "Dog walker application"
    const asks = titles.map((t, i) => { const p = names[i].length === 1 ? names[i][0] : ''; return p && (!builder || p !== t) && !isTrade(p) && (/&/.test(p) || !/(?:er|or|ist|ian|ant|man|woman|person|application)$/i.test(p)) && (builder || !isJob(p)) ? p : ''; }).find(Boolean);
    const employer = ld?.hiringOrganization, window = market && doc.querySelector('[role="dialog"], dialog') && headings.map((h) => /^(?:apply(?:ing)?|your application|application) (?:to|at|with|for .+ at) (.+)$/i.exec(h.text)?.[1]).find(Boolean);
    const company = (market ? [
      typeof employer === 'string' ? employer : employer?.name, window, at('[class*="card__company-name"], [class*="topcard__org-name"], [data-testid*="company-name" i], [data-company-name], [class*="companyName"]'), joined[0]?.company, other,
    ] : [
      typeof employer === 'string' ? employer : employer?.name, [at(shown.company).split(/, (?!inc|llc|ltd|corp)/i)[0]].find(isName), board && fact(doc, /^(?:agency|company|employer|organi[sz]ation)(?: name)?$/), joined[0]?.company,
      all.map((p) => FROM.exec(p)?.[1]).find(isName), all.find((p) => fits(p) && !isJob(p)), all.find((p) => companyName(p) !== p && !isJob(p) && isName(p) && !isSection(companyName(p))), all.find((p) => LEGAL.test(p)),
      !meta('og:site_name') && !builder && other, builder ? '' : [meta('og:site_name')].find((t) => !isJob(t)), headings.map((h) => h.text).find((t) => fits(t) && !isJob(t) && !isTrade(t)), lines.find((t) => fits(t) && KIND.test(t)), other, own, !mine && asks,
    ]).map((t) => companyName(t || '')).find(Boolean) ?? '';

    // And which job?
    const mates = (t) => squash(companyName(t)) === squash(company), tail = new RegExp(`\\s+(?:at|@|bei|chez|hos)\\s+${escapeRx(company)}$`, 'i');
    const jobOnly = (t) => { const p = jobName(t).split(SPLIT), kept = p.length > 1 ? p.filter((x, i) => i % 2 === 0 && !(company && mates(x))) : p; return kept.length * 2 - 1 === p.length ? jobName(p.join('')) : kept.join(' - '); };
    const free = (list) => list.map((t) => (company ? jobOnly(t).replace(tail, '') : jobOnly(t))).filter((t) => mayBeJob(t) && !(company && mates(t)) && (isTrade(t) || !(builder || fits(t))));
    const named = free(jobs.map((h) => h.text)), inTitle = free([...joined.map((j) => j.job), ...all]);
    const title = posted || jobName(at(shown.job) || (board && fact(doc, /^(?:position|job|posting|vacancy)(?: title| name)?$/)) || '')
      || named.find((t) => said(t) && isTrade(t)) || named.find((t) => repeats(t) || inTitle.some((p) => squash(p) === squash(t))) || inTitle.find((p) => isTrade(p) && named.some((t) => norm(t).startsWith(`${norm(p)} `)))
      || named.find(isTrade) || inTitle.find(isTrade) || inTitle.find(repeats) || (!market && (all.some(fits) && inTitle.length === 1 && inTitle[0]))
      || (board && !market && !builder && (free(lines.flatMap((t) => t.split(SPLIT))).find(isTrade) || free(inAddress).at(-1))) || '';
    return { u, board, ld, company: company || (market ? '' : properName(here?.slug?.(u, title))), title };
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 3. What kind of job, and where
  // ═════════════════════════════════════════════════════════════════════════

  const LOCATED = '[data-automation-id="locations"], [data-automation-id="location"], [data-ui="job-location"], [itemprop="jobLocation"], .posting-categories .location, .job__location, [class*="job-location" i], [class*="jobLocation"], [class*="posting-location" i], [data-testid*="job-location" i], [data-qa*="location"]';
  function whereIs(u, doc, ld) {
    const spots = [ld?.jobLocation].flat().filter(Boolean).map((l) => l?.address ?? l);
    const name = (x) => oneLine(typeof x === 'string' ? x : x?.name);
    const lines = spots.map((a) => (typeof a === 'string' ? a : [a.addressLocality, a.addressRegion, name(a.addressCountry)].map(oneLine).filter(Boolean).join(', '))).filter(Boolean);
    const from = [ld?.applicantLocationRequirements].flat().map(name).filter(Boolean);
    let place = lines.join('; ') || from.join('; ');
    if (!place) place = [...doc.querySelectorAll(LOCATED)].filter((n) => !n.closest('form, [data-hasanify-ignore]')).map((n) => oneLine(n.textContent)).find((t) => t && t.length <= 90 && Places.find(t).length) ?? '';
    if (!place) { const p = pieces(u).map((x) => x.toLowerCase()); const i = p.lastIndexOf('job'); const t = i >= 0 ? oneLine((pieces(u)[i + 1] ?? '').replace(/[-_]+/g, ' ')) : ''; if (t && Places.find(t.replace(/ ([A-Z]{2})$/, ', $1')).length) place = t; }
    const said = spots.map((a) => Places.country(name(a?.addressCountry))?.iso2).filter(Boolean);
    const countries = [...new Set(said.length ? said : Places.find(place.replace(/ ([A-Z]{2})$/, ', $1')).map((p) => p.country).filter(Boolean))];
    return { place: place.slice(0, 200), country: countries.length === 1 ? countries[0] : '' };
  }

  const LEVELS = [
    ['intern', /\b(?:intern|internship|co ?op|apprentice\w*|working student|werkstudent\w*|praktik\w*|trainee)\b/], ['junior', /\b(?:junior|jr|entry level|graduate|associate)\b/],
    ['staff', /\b(?:principal|staff|distinguished|architect)\b/], ['lead', /\b(?:head of|director|vp|vice president|chief|manager|lead)\b/], ['senior', /\b(?:senior|sr|iii|iv)\b/],
  ];

  // ═════════════════════════════════════════════════════════════════════════
  // 4. Results
  // ═════════════════════════════════════════════════════════════════════════

  function infoOf(url, doc) {
    const { u, board, company, title } = read(url, doc);
    return { title, company, ats: board && !board.builder ? board.name : '', url: /^#!?\//.test(u.hash) ? u.href : u.href.split('#')[0] }; // "#/jobs/1042" names the job, "#apply" a place on the page
  }
  function jobOf(url, doc) {
    const { u, ld, title, company } = read(url, doc);
    const { place, country } = whereIs(u, doc, ld);
    const head = `${title} ${(doc.body?.innerText ?? doc.body?.textContent ?? '').slice(0, 4000)}`.toLowerCase();
    const remote = ld?.jobLocationType === 'TELECOMMUTE' || /\b(?:fully remote|remote[- ]first|100% remote|remote \(|\(remote|remote - |- remote|remote,|work from home)\b/.test(head) ? 'remote' : /\bhybrid\b/.test(head) ? 'hybrid' : 'onsite';
    return { site: siteOf(u), employer: company, shared: !!boardOf(u), title, place, country, seniority: LEVELS.find(([, rx]) => rx.test(norm(title)))?.[0] ?? 'mid', remote };
  }

  // Pages finish late and change without reloading: remember a result only for a moment.
  const kept = new Map();
  function fresh(what, make) {
    const now = performance.now(), key = location.href, hit = kept.get(what);
    if (hit && hit.key === key && now - hit.at < 2500) return hit.value;
    const value = make(location.href, document);
    kept.set(what, { key, at: now, value });
    return value;
  }
  /** "Senior Data Analyst | Northgate Outfitters" stood in the tab before the application began in the same page: later the employer stands nowhere (BrassRing). */
  const titles = new Set();
  const noteTitle = () => { if (document.title && titles.size < 30) titles.add(document.title); };
  function employerBefore(title) {
    noteTitle();
    if (!title) return '';
    for (const t of titles) { const parts = t.split(/\s+\|\s+/); if (parts.length === 2 && norm(parts[0]) === norm(title) && parts[1].length < 60 && !/\b(?:careers?|jobs?|apply|application|home|search|login)\b/i.test(parts[1])) return parts[1].trim(); }
    return '';
  }
  const info = (url, doc) => (doc ? infoOf(url, doc) : fresh('info', (...a) => { const it = infoOf(...a); return it.company ? it : { ...it, company: employerBefore(it.title) }; }));
  const job = (url, doc) => (doc ? jobOf(url, doc) : fresh('job', (...a) => { const it = jobOf(...a); return it.employer ? it : { ...it, employer: employerBefore(it.title) }; }));
  if (document.head) { noteTitle(); new MutationObserver(noteTitle).observe(document.head, { subtree: true, childList: true, characterData: true }); }

  /** Is this page run by a job board, on the board's address or on the employer's? Nothing but applications (and what leads to them) is there. */
  const hosted = () => isApplicationHost(location.href) || fresh('hosted', (url, doc) => !boardOf(new URL(url)) && !!builtBy(doc));

  /** Words of a piece of HTML, line by line. */
  function linesOf(html) {
    const { body } = new DOMParser().parseFromString(html, 'text/html'); // inert: no scripts run, no images load
    for (const n of body.querySelectorAll('br, p, div, ul, ol, li, tr, h1, h2, h3, h4, h5, h6')) { n.before('\n'); n.after('\n'); if (n.localName === 'li') n.prepend('- '); }
    const t = body.textContent.replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim();
    return /<(?:p|br|ul|li|div)\b/i.test(t) ? linesOf(t) : t; // some boards escape it twice
  }
  /** Readable text for the chat assistant: what can be seen on the page, without the parts `skip` names. The job description comes first where only the structured data has it. */
  function text(skip) {
    const shown = globalThis.HasanifyControls.textIn(document.body, { max: 60000, beside: ' | ', without: skip }).replace(/[^\S\n]*(?:\|[^\S\n]*)+/g, ' | ').replace(/^[\s|]+|[\s|]+$/gm, '');
    const told = linesOf(String(posting()?.description ?? '')), words = norm(told).split(' '), all = norm(shown);
    const known = [0.2, 0.5, 0.8].filter((at) => all.includes(words.slice(words.length * at, words.length * at + 8).join(' '))).length > 1;
    return `${told && !known ? `${told}\n\n` : ''}${shown}`.slice(0, 16000);
  }

  // ── The button that sends the application ─────────────────────────────────

  const SENDS = new RegExp([
    '\\b(?:submit|send)\\b', '^(?:re-?)?apply(?: now| here| today| online)?$', '^apply (?:for|to) (?:this |the )?(?:job|position|role|vacancy|opening|opportunity)$', '\\bcomplete (?:my |your |the )?application$', '^finish(?: (?:my |your |the )?application)?$',
    '(?:^|\\s)(?:ab|ein|über)?senden$', '(?:^|\\s)(?:abschicken|einreichen)$', '^(?:jetzt |hier |online )?bewerben$', // German
    '^(?:envoyer|soumettre|transmettre|postuler|postulez|je postule)(?!\\p{L})', '^(?:je )?valider? ma candidature', // French
    '^(?:enviar|postular|postularme|postularse|solicitar|inscribirme|candidatar|candidatar-se|candidatar-me)(?!\\p{L})', '^(?:invia|candidati)(?!\\p{L})', // Spanish, Portuguese, Italian
    '^(?:solliciteren|solliciteer|versturen|verstuur|verzenden|verzend)(?!\\p{L})', '^(?:skicka|ansök|ansøg|søk|lähetä|hae|wyślij|aplikuj|odeslat|odoslať)(?!\\p{L})', // Dutch, Nordic, Polish, Czech, Slovak
    '^(?:提交|送信|応募|申请|申請|投递|投遞|제출|지원)',
    '^(?:finali[sz]|confirm|complet|termin|conclu|dépos)\\p{L}* (?:\\p{L}+ )?(?:candidatur[ae]|solicitud)$', '^(?:(?:full|fuld)før|slutför) .*(?:søknad|ansøgning|ansökan)', '^bewerbung abschließen$', '^sollicitatie (?:versturen|verzenden|indienen|afronden)$', // "complete my application"
  ].join('|'), 'iu');
  const SENDS_NOT = new RegExp(`(?<!\\p{L})(?:${[
    'next', 'continue', 'back', 'previous', 'search', 'filters?', 'subscribe', 'sign ?in', 'log ?in', 'sign ?up', 'upload', 'add (?:another|more)', 'save', 'cancel', 'withdraw', 'feedback', 'review', 'code', 'link', 'copy', 'invit\\w+', 'reminder', 'alerts?', 'later',
    'messages?', 'nachricht', 'mensaje', 'mensagem', 'messaggio', 'bericht', 'c[oó]digo', 'codice', 'resume', 'cv only', 'file', 'photo', 'comment', 'request', 'e-?mails?', 'courriel', 'correo', 'friends?', 'amis?', 'freunde?', 'amig[oa]s?', 'amic[oi]', '(?:with|via|using|mit|avec|con|com|met) (?:linkedin|indeed|seek|xing|google|facebook|apple|github|glassdoor|monster|stepstone)',
  ].join('|')})(?!\\p{L})`, 'iu');
  /** "Submit application", "Bewerbung absenden", "Postuler" — but not "Send code" or "Save and continue". */
  function saysSubmit(text) {
    const said = plainly(text);
    return said.length > 0 && said.length <= 60 && SENDS.test(said) && !SENDS_NOT.test(said);
  }
  const plainly = (text) => String(text ?? '').replace(/[^\p{L}\p{N}\s&-]+/gu, ' ').replace(/\s+/g, ' ').trim();
  /** "Apply now", "Bewerben", "Postuler": such a button may also lead to the form. "Submit" and "Send" never do. */
  const saysApply = (text) => saysSubmit(text) && /^(?:(?:re-?)?apply\b|(?:jetzt |hier |online )?bewerben$|(?:je )?postul|solicitar|inscrib|candidat|sollicite|ansök|ansøg|søk|hae|aplikuj|応募|申请|申請|지원)/iu.test(plainly(text));

  // ── Did the application arrive? ───────────────────────────────────────────

  // "Once your application has been submitted …" stands on forms and proves nothing.
  const NOT_YET = "(?<!(?<!\\p{L})(?:once|after|when|until|before|if|unless|that|whether|sobald|nachdem|wenn|falls|bevor|lorsque|quand|si|après que|cuando|una vez que|quando|dopo che|assim que|wanneer|nadat|zodra|als|när|når) (?:(?:your|the|an?|this|my|deine|ihre|die|votre|la|tu|su|sua|a sua|je|uw|din|ditt) )?)";
  // "Your application for the Data Analyst position has been …": the job may stand in between, but nothing that says "not", "later" or "first".
  const FOR_WHAT = "(?: (?:for|to|as|at|with|als|für|auf|um|zum|zur|bei|pour|au|à|chez|para|como|en|a|al|alla|ao|per|come|presso|voor|op|bij|till|hos|som|til|på)(?: (?!(?:not|never|be|will|must|should|may|can|cannot|could|once|when|if|until|after|before|unless|which|that|you|we|nicht|kann|muss|soll|wird|sobald|wenn|pas|n'\\p{L}+|sera|doit|quand|si|no|será|debe|cuando|não|deve|quando|non|sarà|niet|wordt|moet|inte|ikke|ska|skal|kommer|när|når)(?!\\p{L}))[^\\s!?;]+){1,16}?(?= (?:has|have|was|is|wurde|ist|a|est|ha|se|fue|foi|è|werd|har|är|er|blev|ble)(?!\\p{L})))?";
  const ARRIVED = new RegExp([
    "(?<!\\p{L})(?:thank you|thanks)(?: (?:so|very) much)?(?:,? \\p{Lu}\\p{L}+)?,? for (?:applying|submitting|(?:sending|completing) (?:us )?your|your (?:\\p{L}+ )?(?:application|submission))",
    `${NOT_YET}(?<!\\p{L})(?:application|submission|response)${FOR_WHAT}(?: (?:has been|have been|was|is|has))?(?: (?:successfully|now))? (?:submitted|received|sent|recorded|on its way)(?!\\p{L})`,
    '^\\W*(?:your |the )?(?:application|submission) (?:is |has been )?(?:successfully )?completed?\\W*$',
    "(?<!\\p{L})(?:we have|we've|we) (?:successfully )?received your (?:application|submission|response)", `${NOT_YET}(?<!\\p{L})you(?: have|'ve)?(?: already| successfully)? (?:applied|submitted your)(?!\\p{L})`, '^\\W*(?:already |successfully )?applied(?: successfully)?\\W*$',
    'dank für (?:deine|ihre|eure|die) (?:\\p{L}+ )?bewerbung', `${NOT_YET}(?<!\\p{L})bewerbung${FOR_WHAT} (?:wurde |ist )?(?:erfolgreich |bei uns )*(?:übermittelt|eingegangen|gesendet|versendet|versandt|abgeschickt|abgesendet|erhalten|eingereicht)`,
    'merci (?:beaucoup )?(?:pour|de|d.avoir) .{0,24}(?:candidature|postulé)', `${NOT_YET}(?<!\\p{L})candidature${FOR_WHAT} (?:a |est )?(?:bien |déjà )?(?:été )?(?:bien |correctement )?(?:envoyée|reçue|transmise|enregistrée|soumise)`,
    '(?:gracias|obrigad[oa]) (?:por|pela|pelo) .{0,16}(?:solicitud|candidatura|postulación|inscripción|postular|aplicar|inscribirte|candidatar)', `${NOT_YET}(?<!\\p{L})(?:solicitud|candidatura|postulación|inscripción|sollicitatie)${FOR_WHAT} (?:(?:ha sido|se ha|fue|foi|è|è stata|is|werd)(?: \\p{L}+mente)? )?(?:com sucesso |succesvol )?(?:enviad[oa]|recibid[oa]|registrad[oa]|recebida|registada|submetida|inviata|ricevuta|registrata|verzonden|ontvangen|verstuurd|ingediend)`,
    'grazie per .{0,16}(?:candidatura|esserti candidat)', 'bedankt voor .{0,8}sollicitatie', '(?:tack för|tak for|takk for) .{0,6}(?:ansök|ansøg|søknad)', `(?:ansökan|ansøgning|søknad)\\p{L}*${FOR_WHAT} (?:\\p{L}+ )?(?:har |är |er |blev |ble )?(?:skickats|skickad|mottagits|mottagen|sendt|modtaget|mottatt)`,
    'kiitos hakemukse', 'hakemuk\\p{L}* (?:on )?(?:vastaanotettu|lähetetty)', 'dziękujemy za .{0,16}(?:aplik|zgłosz)', 'aplikacj\\p{L}* (?:została )?(?:wysłana|przesłana|przyjęta)', 'děkujeme za .{0,16}(?:přihláš|odpověď|zájem)',
    '応募(?:が|は|を)?(?:完了|送信|受付|受け付け)', 'ご応募.{0,8}ありがとう', '感[谢謝]您?的?[申投]', '[申投][请請递遞](?:已|成功)', '已(?:提交|投[递遞])', '지원(?:이|서가)? ?(?:완료|접수|제출)', '지원해 ?주셔서',
  ].join('|'), 'iu');
  // Lists of earlier applications say nearly the same: "Application received", "You applied to this job on Dec 3".
  const THANKS = /(?<!\p{L})(?:thank|thanks|dank|merci|gracias|obrigad[oa]|grazie|bedankt|tack|tak|takk|kiitos|dziękujemy|děkujeme)(?!\p{L})|ありがとう|感[谢謝]|감사/iu;
  const TO_THEM = /(?<!\p{L})(?:your|we|you(?: have|'ve) successfully|ihre|deine|wir|votre|nous|tu|su|hemos|sua|recebemos|tua|abbiamo|je|uw|din|ditt)(?!\p{L})|[ぁ-ヿ一-鿿가-힣]/iu;
  const EARLIER = /(?<!\p{L})(?:already|previously|ago|bereits|schon|déjà|ya|já|già|reeds|redan|allerede)(?!\p{L})/iu;
  const DATED = /\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d\d-\d\d|\d{1,2}\.? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*\.? \d{1,2}(?!\d)/iu;
  const isSure = (said) => !EARLIER.test(said) && (THANKS.test(said) || (TO_THEM.test(said) && !DATED.test(said)));
  /** "Your application has been submitted", "Vielen Dank für deine Bewerbung". `sure`: said to the applicant about this one, also when nobody knows whether anything was sent. */
  const saysThanks = (text, { sure = false } = {}) => { const said = String(text ?? '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim(); return !/\?$/.test(said) && ARRIVED.test(said) && (!sure || isSure(said)); };
  /** Every such sentence that can be read on the page now. */
  const thanks = (how) => [...new Set(`${document.title}\n${document.body?.innerText ?? ''}`.split(/\n+|(?<=[.!?。！？])\s+/).map((t) => t.trim()).filter((t) => t.length > 5 && t.length < 400 && saysThanks(t, how)))];

  globalThis.HasanifyPage = Object.freeze({ info, job, text, posting, siteOf, hosted, isApplicationHost, saysSubmit, saysApply, saysThanks, thanks, properName, forget: () => kept.clear() });
})();
