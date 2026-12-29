/**
 * Collect real application questions from public job-board APIs, so the engine
 * can be measured against what employers actually ask.
 *
 *   node live/questions.mjs out.json [jobsPerCompany=3] [companies.json]
 *
 * companies.json: {"greenhouse": ["acme", …], "lever": […], "ashby": […], "workable": […]}
 *
 * Read-only: these endpoints publish the same questions the application pages
 * show. A few requests per company, with a pause in between.
 */
import fs from 'node:fs';

const [out = 'questions.json', perCompany = '3', companiesFile] = process.argv.slice(2);
const PER = Number(perCompany);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Polite fetch: when a board says "too many requests", wait as long as it asks (up to a minute) and try again. */
const get = async (url, init, tries = 3) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), ...init });
  if (r.status === 429 && tries > 1) {
    await sleep(Math.min(Number(r.headers.get('retry-after')) || 20, 60) * 1000);
    return get(url, init, tries - 1);
  }
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
};
/** Spread the picks over the list so different departments are covered. */
const spread = (list, n) => (list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));
const strip = (h) => String(h ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

const GREENHOUSE = `gitlab figma discord stripe airbnb databricks coinbase robinhood dropbox instacart lyft pinterest reddit twitch affirm asana brex chime
 cloudflare datadog duolingo elastic flexport gusto hubspot mongodb okta plaid samsara scaleai sofi squarespace toast twilio udemy verkada vimeo waymo wayfair
 spacex anthropic roblox epicgames riotgames thetradedesk upstart hellofresh celonis monzo adyen n26 contentful getyourguide sumup canonical grafanalabs postman
 webflow zscaler algolia fivetran airtable amplitude benchling calendly carta checkr cockroachlabs coursera oscar cityblockhealth headway springhealth66 tempus
 flatironhealth zocdoc omadahealth hims-and-hers warbyparker everlane peloton glossier sweetgreen theknotworldwide betterment nerdwallet creditkarma marqeta
 faire etsy mercari poshmark offerup nuro rivian lucidmotors zoox auroratech appliedintuition relativity astranis planetlabs hudl nytimes voxmedia buzzfeed
 khanacademy teachforamerica charitywater wikimedia mozilla acluinternships collegeboard`.split(/\s+/);
const LEVER = `palantir spotify netlify plaid voleon matchgroup veeva ro kinsta wealthfront metabase shieldai anchorage finix gopuff leverdemo clearcapital mistral
 octoenergy zeals crypto welocalize nielsen outreach brilliant weride belvederetrading jobgether wolve appen floqast imo sysdig`.split(/\s+/);
const ASHBY = `ramp notion linear openai vanta deel posthog supabase replit perplexity cursor elevenlabs modal sierra harvey cohere langchain lovable n8n clerk
 watershed mercury runway plain benchling quora whatnot zapier multiverse trm-labs oneschema alloy hightouch`.split(/\s+/);
const WORKABLE = `blueground huggingface skroutz workable-hr persado beat instashop efood moosend epignosis netdata welltech tymeshift orfium`.split(/\s+/);

const rows = [];
const add = (src, company, title, label, type, options, required, section = '') => {
  const q = strip(label);
  if (q) rows.push({ src, company, title, q, type, options: (options ?? []).map(strip).filter(Boolean).slice(0, 400), required: !!required, section });
};

async function greenhouse(c) {
  const { jobs } = await get(`https://boards-api.greenhouse.io/v1/boards/${c}/jobs`);
  for (const j of spread(jobs, PER)) {
    await sleep(150);
    const d = await get(`https://boards-api.greenhouse.io/v1/boards/${c}/jobs/${j.id}?questions=true`);
    const field = (q, section) => { const f = q.fields?.[0]; add('greenhouse', c, d.title, q.label, f?.type ?? 'input_text', f?.values?.map((v) => v.label), q.required, section); };
    d.questions?.forEach((q) => field(q, ''));
    d.location_questions?.forEach((q) => field(q, 'location'));
    d.compliance?.forEach((b) => b.questions?.forEach((q) => field(q, 'compliance')));
    if (d.demographic_questions) for (const q of d.demographic_questions.questions ?? []) add('greenhouse', c, d.title, q.label, q.type, q.answer_options?.map((o) => o.label), q.required, 'demographic');
  }
}

async function lever(c) {
  const jobs = await get(`https://api.lever.co/v0/postings/${c}?mode=json&limit=40`);
  for (const j of spread(jobs, PER)) {
    await sleep(200);
    const r = await fetch(j.applyUrl, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) continue;
    const html = await r.text();
    // Custom question cards carry their definition as JSON in a hidden input.
    for (const [tag] of html.matchAll(/<input[^>]*name="(?:cards|surveysResponses)\[[^"]*baseTemplate\]"[^>]*>/g)) {
      try {
        const card = JSON.parse(/ value="([^"]+)"/.exec(tag)[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
        for (const f of card.fields ?? card.questions ?? []) add('lever', c, j.text, f.text, f.type, f.options?.map((o) => o.text), f.required, card.text ?? '');
      } catch { /* a card we can't read */ }
    }
  }
}

async function ashby(c) {
  const { jobs } = await get(`https://api.ashbyhq.com/posting-api/job-board/${c}`);
  for (const j of spread(jobs, PER)) {
    await sleep(200);
    const d = await get('https://jobs.ashbyhq.com/api/non-user-graphql?op=ApiJobPosting', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ operationName: 'ApiJobPosting', variables: { organizationHostedJobsPageName: c, jobPostingId: j.id },
        query: `query ApiJobPosting($organizationHostedJobsPageName: String!, $jobPostingId: String!) { jobPosting(organizationHostedJobsPageName: $organizationHostedJobsPageName, jobPostingId: $jobPostingId) { title applicationForm { sections { title fieldEntries { isRequired descriptionHtml field } } } surveyForms { sections { title fieldEntries { isRequired descriptionHtml field } } } } }` }),
    });
    const p = d.data?.jobPosting;
    for (const [form, tag] of [[p?.applicationForm, ''], ...(p?.surveyForms ?? []).map((f) => [f, 'survey'])]) {
      for (const s of form?.sections ?? []) for (const e of s.fieldEntries ?? []) add('ashby', c, p.title, e.field.title, e.field.type, e.field.selectableValues?.map((v) => v.label), e.isRequired, tag || s.title || '');
    }
  }
}

async function workable(c) {
  const { results } = await get(`https://apply.workable.com/api/v3/accounts/${c}/jobs`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"query":"","location":[],"department":[],"worktype":[],"remote":[]}' });
  for (const j of spread(results, PER)) {
    await sleep(200);
    const form = await get(`https://apply.workable.com/api/v1/jobs/${j.shortcode}/form`);
    for (const s of form) for (const f of s.fields ?? []) add('workable', c, j.title, f.label ?? f.id, f.type, f.options?.map((o) => o.value ?? o.label), f.required, s.name);
  }
}

/** Recruitee publishes each offer with its extra questions (many are Dutch, German or French). */
async function recruitee(c) {
  const { offers } = await get(`https://${c}.recruitee.com/api/offers/`);
  for (const j of spread(offers, PER)) {
    for (const f of j.open_questions ?? []) {
      const options = f.open_question_options ?? f.options;
      add('recruitee', c, j.title, f.body ?? f.title, f.kind, options?.map((o) => o.body ?? o.name ?? o.label ?? o), f.required, '');
    }
  }
}

const LISTS = companiesFile ? JSON.parse(fs.readFileSync(companiesFile, 'utf8')) : { greenhouse: GREENHOUSE, lever: LEVER, ashby: ASHBY, workable: WORKABLE };
const jobs = [...LISTS.greenhouse.map((c) => ['greenhouse', greenhouse, c]), ...LISTS.lever.map((c) => ['lever', lever, c]), ...LISTS.ashby.map((c) => ['ashby', ashby, c]), ...LISTS.workable.map((c) => ['workable', workable, c]), ...(LISTS.recruitee ?? []).map((c) => ['recruitee', recruitee, c])];
const ok = {}, failed = [];
let next = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  while (next < jobs.length) {
    const [src, fn, c] = jobs[next++];
    const n = rows.length;
    try { await fn(c); if (rows.length > n) ok[src] = (ok[src] ?? 0) + 1; } catch (e) { failed.push(`${src}/${c}: ${e.message}`); }
  }
}));

// One row per distinct question (same words and same options), with how many employers ask it.
const uniq = new Map();
for (const r of rows) {
  const key = `${r.q.toLowerCase()}|${r.type}|${r.options.join('|').toLowerCase()}`;
  const u = uniq.get(key) ?? { ...r, companies: new Set() };
  u.companies.add(`${r.src}/${r.company}`);
  u.required ||= r.required;
  uniq.set(key, u);
}
const list = [...uniq.values()].map(({ companies, ...u }) => ({ ...u, n: companies.size })).sort((a, b) => b.n - a.n);
fs.writeFileSync(out, JSON.stringify(list, null, 1));
console.log(`${rows.length} questions seen, ${list.length} distinct; employers per board:`, ok, `· unavailable: ${failed.length}`);
console.log(failed.slice(0, 60).join(' · '));
