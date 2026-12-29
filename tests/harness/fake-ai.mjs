/**
 * A pretend AI provider inside the extension's worker: fetch() answers there as Anthropic, OpenAI
 * and Gemini do in their documentation, and refuses what they refuse. Nothing leaves the computer.
 *
 *   const ai = await fakeAi(chrome, { answers: [['BI tool', 'Tableau']] });
 *   const tab = await chrome.open({ url, html: application(text('q1', 'Which BI tool …?')), ...withAi('anthropic') });
 *   await ai.calls()            every request: { url, headers, body, at }
 *   await ai.asked()            the questions of all requests, as the model reads them
 *   await ai.set({ … })         it behaves like this from now on
 *
 * What it does:
 *   answers  [[part of the question, answer, confidence = 0.95, words of the job it is for], …]; everything else is null
 *   raw      the model's words instead · chat: its words in a chat · both may be lists: one for each call, the last one for all others
 *   http     { status, body, headers }: an answer of the server as it is; a list: one for each call, null: a normal one
 *   delay    ms before it answers · held: it answers when the test says ai.letGo() · offline
 *   finish   why the model stopped · words: choices by their words, not their numbers
 */
import { htmlPage } from './pages.mjs';
import { poll } from './browser.mjs';

/** One saved connection for each provider. The keys are made up. */
export const CONNECTIONS = {
  anthropic: { provider: 'anthropic', apiKey: 'sk-ant-api03-FAKE-anthropic-0001', model: '', baseUrl: '' },
  openai: { provider: 'openai', apiKey: 'sk-proj-FAKE-openai-0002', model: '', baseUrl: '' },
  gemini: { provider: 'gemini', apiKey: 'AIzaFAKE-gemini-0003', model: '', baseUrl: '' },
  custom: { provider: 'custom', apiKey: '', model: 'llama3.1', baseUrl: 'http://localhost:11434/v1' },
};
/** For chrome.open(): "AI assist" is on, and this connection is saved. */
export const withAi = (connection = 'openai', { settings = {}, storage = {} } = {}) => ({
  settings: { aiAssist: true, ...settings },
  storage: { 'hasanify.ai': typeof connection === 'string' ? CONNECTIONS[connection] : connection, ...storage },
});

/** Runs in the worker. */
function install(first) {
  self.__ai = { calls: [], cfg: first };
  const json = (status, body, headers = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'content-type': typeof body === 'string' ? 'text/html' : 'application/json', ...headers } });
  const nth = (v, n) => (Array.isArray(v) ? v[Math.min(n, v.length - 1)] : v);
  const said = (body) => { const last = (body.contents ?? body.messages).at(-1); return last.parts ? last.parts.map((p) => p.text).join('') : last.content; };

  /** What the documentation says is an error. */
  function refusal(kind, body, headers) {
    const bad = (message, more = {}) => (kind === 'anthropic' ? json(400, { type: 'error', error: { type: 'invalid_request_error', message }, request_id: 'req_fake' })
      : kind === 'gemini' ? json(400, { error: { code: 400, message, status: 'INVALID_ARGUMENT' } }) : json(400, { error: { message, type: 'invalid_request_error', param: null, code: null, ...more } }));
    const turns = body.contents ?? body.messages.filter((m) => m.role !== 'system');
    if (turns[0]?.role !== 'user') return bad('the first message must use the "user" role');
    if (turns.at(-1).role !== 'user') return bad('This model does not support assistant message prefill. The conversation must end with a user message.');
    // The templates of many models that people run themselves (Mistral, Gemma) want one turn after the other.
    if (kind === 'custom' && turns.some((m, i) => i && m.role === turns[i - 1].role)) return bad('Conversation roles must alternate user/assistant/user/assistant/...');
    if (kind === 'anthropic') {
      if (!headers['x-api-key']) return json(401, { type: 'error', error: { type: 'authentication_error', message: 'x-api-key header is required' }, request_id: 'req_fake' });
      if (!headers['anthropic-version']) return bad('anthropic-version: header is required');
      if (!body.max_tokens) return bad('max_tokens: Field required');
      if (/^claude-(?:haiku-5|sonnet-5|fable|mythos|opus-(?:4-[78]|5))/.test(body.model)) for (const p of ['temperature', 'top_p', 'top_k']) if (p in body && body[p] !== 1) return bad(`\`${p}\` may only be set to 1 for this model.`);
    }
    if (kind === 'openai' && /^(?:gpt-5|o\d)/.test(body.model)) {
      if ('max_tokens' in body) return bad("Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead.", { param: 'max_tokens', code: 'unsupported_parameter' });
      if ('temperature' in body && body.temperature !== 1) return bad("Unsupported value: 'temperature' does not support 0 with this model. Only the default (1) value is supported.", { param: 'temperature', code: 'unsupported_value' });
    }
    return null;
  }

  /** The model's words. */
  function words(cfg, body, n) {
    if (cfg.raw != null) return nth(cfg.raw, n);
    let asked = null;
    const text = said(body), at = text.lastIndexOf('\n\n{"'); // below the rules, for a model that takes no system prompt
    try { asked = JSON.parse(at < 0 ? text : text.slice(at)); } catch { /* a chat */ }
    if (!asked?.questions) return nth(cfg.chat, n) ?? 'A short reply.';
    const job = JSON.stringify(asked.job ?? {}).toLowerCase();
    return JSON.stringify({ answers: asked.questions.map((q) => {
      const about = JSON.stringify(q).toLowerCase(), hit = (cfg.answers ?? []).find(([part, , , when]) => about.includes(part.toLowerCase()) && (!when || job.includes(when.toLowerCase())));
      if (!hit) return { id: q.id, answer: null, confidence: 0 };
      const all = Object.entries(q.choices ?? {}), number = (a) => Number(all.find(([, text]) => text === a)?.[0]), many = [hit[1]].flat(), picks = many.map(number);
      return { id: q.id, ...(!cfg.words && picks.every(Boolean) ? { choice: many === hit[1] ? picks : picks[0] } : { answer: hit[1] }), confidence: hit[2] ?? 0.95 };
    }) });
  }

  self.fetch = async (url, init = {}) => {
    const u = new URL(url), body = init.body ? JSON.parse(init.body) : null, headers = { ...init.headers }, n = self.__ai.calls.length, { cfg } = self.__ai;
    self.__ai.calls.push({ url: String(url), headers, body, at: Date.now() });
    const wait = (ms) => new Promise((ok, no) => { const t = setTimeout(ok, ms); init.signal?.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('The operation was aborted.', 'AbortError')); }); });
    if (cfg.held) await new Promise((ok) => { self.__ai.letGo = ok; });
    if (cfg.delay) await wait(nth(cfg.delay, n));
    if (nth(cfg.offline, n)) throw new TypeError('Failed to fetch');
    const http = nth(cfg.http, n);
    if (http) return json(http.status, http.body ?? '', http.headers);
    const kind = { 'api.anthropic.com': 'anthropic', 'generativelanguage.googleapis.com': 'gemini', 'api.openai.com': 'openai' }[u.host] ?? 'custom';
    const no = refusal(kind, body, headers);
    if (no) return no;
    const text = words(cfg, body, n), finish = nth(cfg.finish, n);
    if (kind === 'anthropic') { // it thinks first, and that counts: too small a limit is used up before the first word
      const cut = body.max_tokens < 500, content = [{ type: 'thinking', thinking: '', signature: 'c2ln' }, ...(text && !cut ? [{ type: 'text', text }] : [])];
      return json(200, { id: 'msg_fake', type: 'message', role: 'assistant', model: body.model, content, stop_reason: cut ? 'max_tokens' : finish ?? 'end_turn', stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 100 } });
    }
    if (kind === 'gemini') {
      const cut = body.generationConfig?.maxOutputTokens < 500;
      return json(200, { candidates: [{ content: { role: 'model', ...(text && !cut ? { parts: [{ text }] } : {}) }, finishReason: cut ? 'MAX_TOKENS' : finish ?? 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 1000, totalTokenCount: 1100 }, modelVersion: 'fake' });
    }
    const cut = (body.max_completion_tokens ?? 9999) < 500 && /^(?:gpt-5|o\d)/.test(body.model);
    return json(200, { id: 'chatcmpl-fake', object: 'chat.completion', created: 1, model: body.model, choices: [{ index: 0, message: { role: 'assistant', content: cut ? '' : text, refusal: null }, logprobs: null, finish_reason: cut ? 'length' : finish ?? 'stop' }], usage: { prompt_tokens: 1000, completion_tokens: 100, total_tokens: 1100 } });
  };
}

/** What the model was given in its last turn: an object where it is one. */
export function said({ body }) {
  const last = (body.contents ?? body.messages).at(-1), text = last.parts ? last.parts.map((p) => p.text).join('') : last.content;
  try { return JSON.parse(text); } catch { return text; }
}

export async function fakeAi(chrome, cfg = {}) {
  await chrome.ready();
  await chrome.background(install, cfg);
  const calls = () => chrome.background(() => self.__ai.calls);
  return {
    calls,
    asked: async () => (await calls()).flatMap((c) => said(c).questions ?? []),
    set: (next) => chrome.background((c) => { self.__ai.cfg = c; }, next),
    letGo: () => chrome.background(() => self.__ai.letGo()),
    /** The worker was stopped: the new one needs a provider as well. */
    again: (next = cfg) => chrome.background(install, next),
    /** Wait for so many requests. Fewer in this time: what came is returned. */
    async called(count, timeout = 6000) { await poll(async () => (await calls()).length >= count, timeout); return calls(); },
  };
}

/** What the assistant says about the AI, in any frame. */
export const notice = async (tab) => (await tab.engine((e) => e.getSummary().aiNotice)).filter(Boolean).join(' / ');

export const ACME = 'https://boards.greenhouse.io/acme/jobs/4012345';
export const text = (name, label, more = '') => `<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="text" ${more}></div>`;
export const select = (name, label, options, more = '') => `<div class="field"><label for="${name}">${label}</label><select id="${name}" name="${name}" ${more}><option value="">Select...</option>${options.map((o) => `<option>${o.replace(/</g, '&lt;')}</option>`).join('')}</select></div>`;
export const radio = (name, label, options = ['Yes', 'No'], more = '') => `<fieldset><legend>${label}</legend>${options.map((o) => `<label><input type="radio" name="${name}" value="${o}" ${more}> ${o}</label>`).join('')}</fieldset>`;
/** An ordinary application: the usual boxes and the given questions. */
export const application = (questions = '', { button = 'Submit application', company = 'Acme', title = 'Senior Data Analyst', before = '', after = '', head = '' } = {}) => htmlPage(`${before}<main><h1>${title}</h1><p>${company} · Austin, TX</p><form id="application">
  ${text('first_name', 'First Name *', 'required autocomplete="given-name"')}${text('last_name', 'Last Name *', 'required autocomplete="family-name"')}
  <div class="field"><label for="email">Email *</label><input id="email" name="email" type="email" required autocomplete="email"></div>
  ${questions}<button type="submit">${button}</button></form></main>${after}`, { title: `${title} at ${company}`, head });
