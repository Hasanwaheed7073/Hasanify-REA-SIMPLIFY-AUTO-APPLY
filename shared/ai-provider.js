/**
 * Hasanify — the applicant's own AI provider (background worker only)
 * ---------------------------------------------------------------------------
 * Claude, OpenAI, Gemini or any server that speaks like OpenAI (Ollama, LM
 * Studio, OpenRouter …), with the applicant's own key.
 *
 *   ask({ system, messages, json, maxTokens })  → { ok, text, cut } · { ok: false, error }: what happened and what to do, in plain words
 *   config()                                    → what the settings may show: which key is saved, never the key
 *   save({ provider, apiKey, model, baseUrl, clearKey })
 *
 * Scripts in web pages can read chrome.storage.local. The keys are kept in the
 * extension's own database, where only the extension gets at them. A key
 * belongs to one provider, or to one address of the applicant's own, and is
 * never sent anywhere else.
 */
(() => {
  'use strict';

  const { inTurn } = globalThis.HasanifyStore;
  const SAVED = 'hasanify.ai'; // { provider, model, baseUrl, keys: { [owner]: { id, hint } } }

  const PROVIDERS = Object.freeze({
    anthropic: { label: 'Claude (Anthropic)', name: 'Claude', defaultModel: 'claude-haiku-5-5' },
    openai: { label: 'OpenAI', name: 'OpenAI', defaultModel: 'gpt-4.1-mini' },
    gemini: { label: 'Google Gemini', name: 'Gemini', defaultModel: 'gemini-2.5-flash' },
    custom: { label: 'OpenAI-compatible (custom URL)', name: 'your AI server', defaultModel: '' },
  });
  const SETTINGS = 'Settings → AI assist';

  // ───────────────────────────────────────────────────────────────────────
  // Keys
  // ───────────────────────────────────────────────────────────────────────

  const BOX = 'keys';
  const opened = () => new Promise((ok, no) => {
    const req = indexedDB.open('hasanify', 1);
    req.onupgradeneeded = () => req.result.createObjectStore(BOX);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
  async function inBox(mode, work) {
    const db = await opened();
    try {
      return await new Promise((ok, no) => {
        const turn = db.transaction(BOX, mode), req = work(turn.objectStore(BOX));
        turn.oncomplete = () => ok(req.result);
        turn.onerror = turn.onabort = () => no(turn.error);
      });
    } finally { db.close(); }
  }
  const getKey = async (id) => (id ? (await inBox('readonly', (box) => box.get(id))) ?? '' : '');
  const putKey = (id, key) => inBox('readwrite', (box) => box.put(key, id));
  /** Keys that no saved connection names any more. */
  async function dropOthers(ids) {
    const old = (await inBox('readonly', (box) => box.getAllKeys())).filter((id) => !ids.includes(id));
    for (const id of old) await inBox('readwrite', (box) => box.delete(id));
  }

  // ───────────────────────────────────────────────────────────────────────
  // The connection
  // ───────────────────────────────────────────────────────────────────────

  const urlOf = (text) => { try { return new URL(text); } catch { return null; } };
  const isHere = (host) => /^(?:localhost|127(?:\.\d+){3}|\[::1\])$|\.localhost$/.test(host);
  /** Another computer in the same house or office. */
  const isNear = (host) => /^(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.[\d.]+$|^[a-z\d-]+$|^\[f[cde]|\.(?:local|lan|home|internal|arpa)$/.test(host);
  /** "localhost:11434" and "…/v1/chat/completions" are meant well. */
  function address(text) {
    const said = String(text ?? '').trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '').replace(/^(https?):\/*/i, '$1://');
    if (!said || /^[a-z]+:\/\//i.test(said)) return said;
    const host = urlOf(`http://${said}`)?.hostname ?? '';
    return `${isHere(host) || isNear(host) ? 'http' : 'https'}://${said}`;
  }
  function whatIsWrong(baseUrl) {
    const url = urlOf(baseUrl);
    if (!url || /\s/.test(baseUrl) || !/^https?:$/.test(url.protocol)) return 'This is no web address. It looks like this: http://localhost:11434/v1';
    return url.protocol === 'http:' && !isHere(url.hostname) && !isNear(url.hostname) ? 'Use an address that starts with https://. With http:// anybody on the way could read your profile and your key.' : '';
  }
  /** Whose key is it? */
  const ownerOf = ({ provider, baseUrl }) => (provider === 'custom' ? `custom ${urlOf(baseUrl)?.origin ?? ''}` : provider);
  /** Theirs begin in their own way. */
  const makerOf = (key) => (/^sk-ant-/.test(key) ? 'anthropic' : /^AIza/.test(key) ? 'gemini' : /^sk-(?:proj|svcacct)-/.test(key) ? 'openai' : '');

  async function write({ apiKey, ...next }, key = apiKey) {
    if (key) {
      const id = crypto.randomUUID(), owner = next.provider === 'custom' ? ownerOf(next) : makerOf(key) || next.provider; // older versions kept the key when the provider was changed
      await putKey(id, key);
      next.keys = { ...next.keys, [owner]: { id, hint: `…${key.slice(-4)}` } };
    }
    await chrome.storage.local.set({ [SAVED]: next });
    await dropOthers(Object.values(next.keys).map((k) => k.id));
    return next;
  }
  /** Inside a turn: what is saved. Older versions kept the key beside it: it is moved. */
  async function saved() {
    const { [SAVED]: c } = await chrome.storage.local.get(SAVED), now = { provider: 'anthropic', model: '', baseUrl: '', keys: {}, ...c };
    if (!PROVIDERS[now.provider]) now.provider = 'anthropic';
    return c && 'apiKey' in c ? write(now) : now;
  }

  function shown(c) {
    const keyOf = (provider) => c.keys[ownerOf({ ...c, provider })], mine = keyOf(c.provider), url = c.provider === 'custom' && urlOf(c.baseUrl);
    return {
      provider: c.provider, model: c.model, baseUrl: c.baseUrl, hasKey: !!mine, keyHint: mine?.hint ?? '', defaultModel: PROVIDERS[c.provider].defaultModel,
      configured: c.provider === 'custom' ? !!url && !!c.model : !!mine,
      warning: url?.protocol === 'http:' && !isHere(url.hostname) ? 'This address isn’t encrypted: others in your network could read what is sent there.' : '',
      providers: Object.entries(PROVIDERS).map(([id, p]) => ({ id, label: p.label, defaultModel: p.defaultModel, hasKey: !!keyOf(id), keyHint: keyOf(id)?.hint ?? '' })),
    };
  }
  const config = () => inTurn('ai', async () => shown(await saved()));

  /** An empty key box means: the key this provider already has, if there is one. */
  const save = (form) => inTurn('ai', async () => {
    const now = await saved(), next = { ...now, provider: PROVIDERS[form.provider] ? form.provider : now.provider, model: String(form.model ?? now.model).trim(), baseUrl: address(form.baseUrl ?? now.baseUrl) };
    const key = form.clearKey ? '' : String(form.apiKey ?? '').trim().replace(/^(['"])(.*)\1$/, '$2'), maker = makerOf(key);
    if (/[^\x21-\x7e]/.test(key)) return { ok: false, error: 'This doesn’t look like a key. Copy it once more: it is one word without spaces.' };
    if (maker && next.provider !== 'custom' && maker !== next.provider) return { ok: false, error: `This is a key for ${PROVIDERS[maker].name}, not for ${PROVIDERS[next.provider].name}. Choose ${PROVIDERS[maker].name} as the provider, or paste the other key.` };
    const wrong = next.provider === 'custom' && next.baseUrl && whatIsWrong(next.baseUrl);
    if (wrong) return { ok: false, error: wrong };
    if (form.clearKey) next.keys = Object.fromEntries(Object.entries(now.keys).filter(([owner]) => owner !== ownerOf(next)));
    return { ok: true, config: shown(await write(next, key)) };
  });

  /** Everything a request needs, or what is missing. */
  async function connection() {
    const c = await inTurn('ai', saved), { name, defaultModel } = PROVIDERS[c.provider], model = c.model || defaultModel, url = c.provider === 'custom' ? urlOf(c.baseUrl) : null;
    const key = await getKey(c.keys[ownerOf(c)]?.id);
    const missing = c.provider !== 'custom' ? !key && `Add your ${name} key in ${SETTINGS} first.`
      : !url ? `Enter the address of your AI server in ${SETTINGS} first.` : !model && `Enter the name of the model in ${SETTINGS} first.`;
    // Most of these servers answer below /v1, and an address without it is easily pasted.
    const bases = !url ? [] : url.pathname === '/' ? [`${url.origin}/v1`, url.origin] : [c.baseUrl];
    return { provider: c.provider, name, model, key, host: url?.host ?? '', bases, missing: missing || '' };
  }

  // ───────────────────────────────────────────────────────────────────────
  // One request, as each of them wants it
  // ───────────────────────────────────────────────────────────────────────
  //
  // Only what every model takes: no temperature (new ones refuse it). The limit counts thinking as well, so it is a generous one.
  // What a model refuses all the same is left out of a second try: `without`.

  const SMALL = 4000; // tokens: also the oldest models write that many
  /** Models without instructions of their own read them first in the conversation. */
  const asOne = (system, [first, ...rest]) => [{ role: 'user', content: `${system}\n\n${first.content}` }, ...rest];

  const ASK = {
    anthropic: ({ key, model }, { system, messages, maxTokens }, without) => ({
      url: 'https://api.anthropic.com/v1/messages',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: { model, max_tokens: without.limit ? Math.min(maxTokens, SMALL) : maxTokens, system, messages },
    }),
    gemini: ({ key, model }, { system, messages, maxTokens, json }, without) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.replace(/^models\//, ''))}:generateContent`,
      headers: { 'x-goog-api-key': key },
      body: {
        ...(without.system ? {} : { systemInstruction: { parts: [{ text: system }] } }),
        contents: (without.system ? asOne(system, messages) : messages).map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { ...(without.limit ? {} : { maxOutputTokens: maxTokens }), ...(json && !without.json ? { responseMimeType: 'application/json' } : {}) },
      },
    }),
    openai: (c, talk, without) => ASK.custom({ ...c, base: 'https://api.openai.com/v1', limit: 'max_completion_tokens' }, talk, without),
    custom: ({ key, model, base, limit = 'max_tokens' }, { system, messages, maxTokens }, without) => ({
      url: `${base}/chat/completions`,
      headers: key ? { authorization: `Bearer ${key}` } : {},
      body: { model, messages: without.system ? asOne(system, messages) : [{ role: 'system', content: system }, ...messages], ...(without.limit ? {} : { [limit]: maxTokens }) },
    }),
  };

  /** Some models of their own servers think aloud first. */
  const spoken = (text) => String(text ?? '').replace(/<think(?:ing)?>[\s\S]*?(?:<\/think(?:ing)?>|$)/gi, '').replace(/^[\s\S]*<\/think(?:ing)?>/i, '').trim();
  const textOf = (parts) => (Array.isArray(parts) ? parts.filter((p) => !p?.thought).map((p) => p?.text ?? '').join('') : parts);
  /** The model's words, whether they were cut off, and whether it declined. */
  const READ = {
    anthropic: (d) => ({ text: textOf((d.content ?? []).filter((b) => b.type === 'text')), cut: /^(?:max_tokens|model_context_window_exceeded)$/.test(d.stop_reason), refused: d.stop_reason === 'refusal' }),
    gemini: (d) => { const [c] = d.candidates ?? []; return { text: textOf(c?.content?.parts), cut: c?.finishReason === 'MAX_TOKENS', refused: !!d.promptFeedback?.blockReason || /^(?:SAFETY|RECITATION|BLOCKLIST|PROHIBITED_CONTENT|SPII)$/.test(c?.finishReason) }; },
    custom: (d) => { const [c] = d.choices ?? []; return { text: textOf(c?.message?.content), cut: c?.finish_reason === 'length', refused: c?.finish_reason === 'content_filter' || !!c?.message?.refusal }; },
  };
  READ.openai = READ.custom;

  /** Some servers send an error with status 200. The one it should have had: */
  const meant = (e) => Number(e.code ?? e.status) || ([[/rate.?limit|exhausted/i, 429], [/overloaded|unavailable|server|internal|timeout|api_error/i, 503], [/auth|api.?key/i, 401], [/not.?found/i, 404]].find(([rx]) => rx.test(`${e.type} ${e.code} ${e.status}`))?.[1] ?? 400);
  /** → { status, data, headers }. Status 0: nobody could be reached (`slow`: or nobody answered in time). */
  async function post({ url, headers, body }, patience) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), patience);
    const awake = setInterval(() => chrome.runtime.getPlatformInfo(() => {}), 20000); // Chrome may stop a worker that only waits
    try {
      // No cookies, and no detour: a server that sends us on would get the key passed on as well.
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctl.signal, credentials: 'omit', redirect: 'error' }), text = await res.text();
      let data = null;
      try { data = JSON.parse(text); } catch { /* a web page: something in between answered */ }
      return { status: res.ok && data?.error ? meant(data.error) : res.status, data, headers: res.headers };
    } catch (err) {
      return { status: 0, data: null, slow: err?.name === 'AbortError' };
    } finally { clearTimeout(timer); clearInterval(awake); }
  }

  // ───────────────────────────────────────────────────────────────────────
  // When it doesn't work
  // ───────────────────────────────────────────────────────────────────────

  const errorOf = ({ data }) => { const e = data?.error ?? (data?.type === 'error' ? data : null) ?? data?.message ?? {}; return typeof e === 'string' ? { message: e } : e; };
  /** The names a server has for this error. Its sentences may change, and aren't for the applicant. */
  const codesOf = (res) => { const e = errorOf(res), more = [e.details].flat().filter(Boolean); return [e.type, e.code, e.status, ...more.map((d) => d.error_code ?? d.reason)].filter(Boolean).join(' ').toLowerCase(); };
  const NO_CREDIT = /insufficient_quota|billing|enforced_spend_limit|credit/;
  const WRONG_KEY = /api_key_invalid|invalid_api_key|authentication/;
  const TOO_LONG = /context_length|too_large|request_too_large/;

  /** Which part of the request does the model not take? */
  function refusedParts(res) {
    if (res.status !== 400 && res.status !== 422) return null;
    const said = JSON.stringify(errorOf(res)), limit = /max_?(?:completion_|output_?)?tokens/i.test(said), system = /\b(?:system|developer)\b/i.test(said), json = /json mode|response_?mime/i.test(said);
    return limit || system || json ? { limit, system, json } : null;
  }
  /** Busy, or broken for a moment: how long to wait before the second try. null: it wouldn't help. */
  function waitFor(res) {
    const asked = res.headers?.get('retry-after'), seconds = asked == null ? 1 : Number(asked);
    const passing = res.status === 0 ? !res.slow : [408, 409, 429].includes(res.status) || res.status >= 500;
    return passing && res.headers?.get('x-should-retry') !== 'false' && !NO_CREDIT.test(codesOf(res)) && seconds <= 10 ? seconds * 1000 : null;
  }
  const capital = (s) => s[0].toUpperCase() + s.slice(1);
  function explain(res, { provider, name, model, host }) {
    const codes = codesOf(res), { status } = res, own = provider === 'custom', who = capital(name), account = own ? `Your account at ${host}` : `Your ${name} account`;
    if (res.slow) return `${who} took too long to answer. Try again in a moment.`;
    if (!status) return own ? `Your AI server at ${host} can’t be reached. Check that it is running.` : `${who} can’t be reached. Check your internet connection, then try again.`;
    if (NO_CREDIT.test(codes) || status === 402) return /spend_limit/.test(codes) ? `${account} has reached its spending limit. Raise it there, or wait until next month.` : `${account} has no credit left. Add some there, then try again.`;
    if (status === 401 || WRONG_KEY.test(codes) || (status === 400 && /api.?key/i.test(errorOf(res).message))) return `${who} didn’t accept your key. Paste it again in ${SETTINGS}.`;
    if (status === 403) return own ? 'Your AI server turned the browser away (403). With Ollama: set OLLAMA_ORIGINS=chrome-extension://* and start it again.' : `${who} doesn’t let your key use “${model}”. Choose another model or key in ${SETTINGS}.`;
    if (status === 404) return own ? `Your AI server doesn’t know “${model}”. Check the name of the model and the address in ${SETTINGS}.` : `${who} has no model called “${model}”. Choose another one in ${SETTINGS}.`;
    if (status === 413 || TOO_LONG.test(codes)) return 'That was too much text for the AI. Shorten it and try again.';
    if (status === 429) return `${who} is getting too many requests from your account. Wait a minute, then try again.`;
    if (status >= 500) return `${who} has a problem right now. Try again in a few minutes.`;
    return `${who} didn’t take the request. Try another model in ${SETTINGS}.`;
  }

  /**
   * One exchange. messages: [{ role: 'user' | 'assistant', content }], the applicant's turn first and last.
   * A part the model refuses is left out once, and what fails for a moment is tried once more.
   */
  async function ask({ system, messages, json = false, maxTokens = 8000, patience = 120000 }) {
    const c = await connection(), bases = [...c.bases];
    if (c.missing) return { ok: false, error: c.missing, needsKey: true };
    let without = {}, again = true;
    for (;;) {
      const res = await post(ASK[c.provider]({ ...c, base: bases[0] }, { system, messages, json, maxTokens }, without), patience);
      if (res.status >= 200 && res.status < 300) {
        const { text = '', cut = false, refused = false } = res.data ? READ[c.provider](res.data) : {}, words = spoken(text);
        if (refused) return { ok: false, error: `${capital(c.name)} declined to answer this.` };
        if (words || cut) return { ok: true, text: words, cut };
        return { ok: false, error: res.data ? `${capital(c.name)} sent an empty answer. Try again, or choose another model in ${SETTINGS}.` : `Something else answered instead of ${c.name}: perhaps a login page of your network. Check your connection${c.host ? ' and the address' : ''}, then try again.` };
      }
      const refused = Object.keys(without).length ? null : refusedParts(res), wait = again ? waitFor(res) : null;
      if (res.status === 404 && bases.length > 1) { bases.shift(); continue; }
      if (refused) { without = refused; continue; }
      if (wait == null) return { ok: false, error: explain(res, c) };
      again = false;
      await new Promise((r) => setTimeout(r, wait));
    }
  }

  globalThis.HasanifyAiProvider = Object.freeze({ config, save, ask });
})();
