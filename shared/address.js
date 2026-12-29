/**
 * Hasanify — Address (shared)
 * ---------------------------------------------------------------------------
 * Which job does an address name? Works on addresses alone, in pages and in the
 * background worker: the tracker keeps one entry per job, and what the applicant
 * changed is remembered for one application, not for the next one.
 *
 *   same(a, b)     the same job? true · false · null when the addresses don't say
 *   namesJob(url)  is it certain which job this address means? "/careers/apply" may be the form of any
 *   key(url)       the page, without campaigns, language and step
 *   posting(url)   the job behind it: also without "/apply"
 *   names(url)     does it say which job it is? "/portalcareer?company=acme" doesn't
 */
(() => {
  'use strict';

  /** Behind the question mark only what names the job counts (?job=201, ?gh_jid=…), not campaigns, language or step. */
  const NAMES_JOB = /job|req|posting|position|vacanc|vacature|opening|opportunit|offer|stelle|annonce|(?:^|_)jid$|^(?:token|r_?id|pid|id|v?jk|j|jcode|prj|project_?id|yid|gni|advert_?id|record(?:_?id)?)$/i;
  const NAMES_OTHER = /source|src|site|board|title|name|categor|type|search|alert|page|lang|loc|refer|pipeline|step|request/i;
  const ANY_ID = /^(?:token|rid|pid|id|record(?:_?id)?)$/i; // may as well be the number of something else
  /** "#/jobs/1042?tab=2" goes on where the path ends; "#apply" is a place on the page. */
  const routeOf = (u) => { const at = /^#!?(\/.*)$/.exec(u.hash)?.[1]; return at ? new URL(at, 'https://route.invalid') : null; };
  /** "#jobDetails=340217_5127" */
  const inHash = (u) => new URLSearchParams(/^#!?([\w.-]+=.*)$/.exec(u.hash)?.[1] ?? '');
  const params = (u) => [...u.searchParams, ...(routeOf(u)?.searchParams ?? []), ...inHash(u)];
  const idsBehind = (u) => params(u).filter(([k, v]) => v && NAMES_JOB.test(k) && !NAMES_OTHER.test(k)).map(([k, v]) => [k.toLowerCase(), v]);
  /** Numbers and codes under names nobody knows: they may be the job's, or a session's. */
  const NO_NUMBER = /^(?:_|t|ts|v|q|s?sid|j?session\w*|time\w*|nonce|state|csrf\w*|hash|tk|trk\w*|iisn?|utm_.*|\w*clid|mc_.*|from|mode|view|tab|start|sort|query|keywords?|x|y|width|height)$/i;
  const unknown = (u) => new Map(params(u).map(([k, v]) => (v ? [k.toLowerCase(), v] : ['', k])).filter(([k, v]) => !NAMES_JOB.test(k) && !NAMES_OTHER.test(k) && !NO_NUMBER.test(k) && (k ? /\d/.test(v) : v.length > 15)));
  const written = (ids) => ids.map((p) => p.join('=')).sort().join('&');
  const bare = (path) => path.replace(/\/+$/, '');

  function key(url) {
    let u;
    try { u = new URL(url); } catch { return String(url ?? ''); }
    if (!/^https?:$/.test(u.protocol)) return String(url);
    const ids = written(idsBehind(u)), route = routeOf(u);
    return `${u.origin}${bare(u.pathname)}${ids ? `?${ids}` : ''}${route ? `#${bare(route.pathname)}` : ''}`;
  }

  /** The same posting, also when tracking parameters or "/apply" were added to its address. */
  function posting(url) {
    try {
      const u = new URL(url), ids = written(idsBehind(u));
      return `${u.hostname.replace(/^www\./, '')}${bare(u.pathname.replace(/\/(?:apply|application|thanks|thank-you|confirmation|submitted)\/?$/i, ''))}${ids ? `?${ids}` : ''}${routeOf(u) ? u.hash : ''}`.toLowerCase();
    } catch { return String(url ?? '').toLowerCase(); }
  }

  // ── What a path says ─────────────────────────────────────────────────────

  /** The piece behind one of these is a job … */
  const JOB = new RegExp(`^(?:${['jobs?', 'j', 'o', 'p', 'postings?', 'positions?', 'vacanc(?:y|ies)', 'openings?', 'roles?', 'requisitions?', 'offers?', 'opportunit(?:y|ies)', 'publications?', 'job[-_]?(?:advert|ad|post|posting|opening|offer|view|listing|detail|description)s?',
    'stellen?(?:angebote?|anzeigen?)?', 'vacatures?', 'annonces?', 'offres?(?:-(?:d-?)?emplois?)?', 'emplois?', 'ofertas?(?:-de-(?:empleo|trabajo|emprego))?', 'empleos?', 'vacantes', 'vagas?', 'offert[ae](?:-di-lavoro)?', 'lediga?-jobb', 'ledige-stillinger', 'stilling(?:er)?', 'oferty?(?:-pracy)?'].join('|')})$`);
  /** … unless it is one of these. */
  const STEP = /^(?:apply(?:-?now)?|applications?|candidates?|profile|login|sign-?in|register|search|new|edit|view|details?|list|all|results|steps?(?:-?\d{1,2})?|forms?|review|submit|start|thanks|thank-you|confirmation|submitted|questions?|index|home|bewerben|bewerbung|solliciteren|sollicitatie|postuler|candidature|candidati|candidatura|candidatar|inscribirse|aplicar|ansok|sok|soknad|aplikuj|\d{1,2})(?:\.\w{2,5})?$/;
  const UUID = /[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/;
  const isYear = (n) => /^(?:19|20)\d\d$/.test(n);
  /** "3187", "8619108-senior-data-analyst", "senior-data-analyst_r-1042", "a1b2c3d4e5", "c2.33d" */
  function idIn(piece) {
    const id = UUID.exec(piece)?.[0] ?? /^(\d{3,})(?:$|[-_])/.exec(piece)?.[1] ?? /_[a-z]*-?(\d{3,})(?:-\d+)?$/.exec(piece)?.[1] ?? '';
    if (id) return isYear(id) ? '' : id;
    const code = /^[a-z0-9.]{6,}(?=$|-[a-z])/.exec(piece)?.[0] ?? '';
    return (code.match(/\d/g) ?? []).length > 1 && /[a-z]/.test(code) && !/^[a-z]+\d+$/.test(code) ? code : '';
  }
  /** "/jobs/view/data-analyst", "/jobs/austin/data-analyst/apply/contact": what stands between "jobs" and the first step. Behind "apply" come steps only. */
  const SHOWS = /^(?:view|details?|show|search|list|all|results)$/;
  function wordsIn(behind) {
    const rest = behind.slice(Math.max(0, behind.findIndex((p) => !SHOWS.test(p)))), end = rest.findIndex((p) => STEP.test(p));
    return end < 0 ? rest : rest.slice(0, end);
  }
  /** → { name, id } of the last number or code, { words } behind "jobs", afterJob: is it certain that they mean a job? */
  function readPath(u) {
    let all = [u.pathname, routeOf(u)?.pathname ?? ''].join('/').split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p).toLowerCase(); } catch { return p.toLowerCase(); } });
    if (/^[a-z]{2}(?:[-_][a-z]{2,4})?$/.test(all[0] ?? '') && !JOB.test(all[0])) all = all.slice(1); // the language
    all = all.flatMap((p) => { const id = /^(?:job|vacancy|position)_?(?:id)?:(\w+)$/.exec(p)?.[1]; return id ? ['job', id] : [p]; }); // "/what:job/jobID:712345"
    const at = all.findLastIndex((p, i) => JOB.test(p) && all[i + 1] && (/^\d+$/.test(all[i + 1]) || all.slice(i + 1).some((x) => !STEP.test(x))));
    const behind = at < 0 ? all : all.slice(at + 1), last = behind.findLastIndex((p) => idIn(p));
    const short = at >= 0 && /^\d+$/.test(behind[0]) ? behind[0] : ''; // right behind "jobs" a small number is a job, elsewhere a step
    return { afterJob: at >= 0, id: last < 0 ? short : idIn(behind[last]), name: at >= 0 ? 'job' : behind.slice(0, Math.max(0, last)).findLast((p) => !idIn(p)) ?? '', words: at < 0 ? [] : wordsIn(behind) };
  }

  function names(url) {
    let u;
    try { u = new URL(url); } catch { return false; }
    const { id, words } = readPath(u);
    return !!(id || words.length || idsBehind(u).length);
  }

  function same(a, b) {
    let x, y;
    try { x = new URL(a); y = new URL(b); } catch { return null; }
    if (x.hostname.replace(/^www\./, '') !== y.hostname.replace(/^www\./, '')) return null;
    if (posting(a) === posting(b)) {
      const rest = names(a) ? new Map() : unknown(y);
      return [...unknown(x)].some(([k, v]) => rest.has(k) && rest.get(k) !== v) ? null : true;
    }
    const p = readPath(x), q = readPath(y), these = idsBehind(x), those = new Map(idsBehind(y));
    const both = these.filter(([k]) => those.has(k)), differ = both.filter(([k, v]) => those.get(k) !== v);
    if (differ.some(([k]) => !ANY_ID.test(k))) return false;
    if (p.afterJob && q.afterJob) {
      if (p.id && q.id) return p.id === q.id;
      const n = Math.min(p.words.length, q.words.length);
      if (!p.id && !q.id && n) { if (p.words[0] !== q.words[0]) return false; if (p.words.slice(0, n).join('/') === q.words.slice(0, n).join('/')) return true; }
    }
    if (differ.length) return false;
    if (both.length) return true;
    const ids = (path, list) => [path.id, ...list].filter((id) => id.length > 3);
    if (ids(p, these.map(([, v]) => v)).some((id) => ids(q, [...those.values()]).includes(id))) return true;
    return p.id && q.id && p.name === q.name ? p.id === q.id : null;
  }

  const EMPLOYERS = /^(?:compan(?:y|ies)|employers?|clients?|customers?|organi[sz]ations?|(?:job-?)?boards?|sites?|portals?|accounts?|users?|candidates?|profiles?)$/; // a number behind these is theirs
  function namesJob(url) {
    try { const u = new URL(url), { id, name } = readPath(u); return (!!id && !EMPLOYERS.test(name)) || idsBehind(u).some(([k]) => !ANY_ID.test(k)); } catch { return false; }
  }

  globalThis.HasanifyAddress = Object.freeze({ same, namesJob, key, posting });
})();
