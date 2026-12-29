/**
 * Hasanify — AI assist settings (dashboard → Settings)
 * ---------------------------------------------------------------------------
 * Provider / model / API key for the optional AI fallback. The key is sent
 * once to the background (hasanify:aiSaveConfig) and never read back: the
 * page only learns whether a key exists and its last 4 characters.
 *
 * Runs after options.js and shares its globals ($, send, toast, settings).
 */
'use strict';

(() => {
  let cfg = null; // what is saved
  const status = (text, kind = '') => {
    const el = $('#aiKeyStatus');
    el.textContent = text;
    el.dataset.kind = kind;
  };
  const chosen = () => cfg.providers.find((p) => p.id === $('#aiProvider').value);

  /** A key belongs to one provider, or to one address: that of another one isn't used here, so it isn't shown either. */
  function paintKey() {
    const p = chosen(), custom = p.id === 'custom', known = !custom || $('#aiBaseUrl').value.trim() === (cfg.baseUrl ?? ''), here = known && p.id === cfg.provider;
    const hasKey = known && (here ? cfg.hasKey : p.hasKey);
    $('#aiKey').placeholder = hasKey ? `Saved key ${here ? cfg.keyHint : p.keyHint}. Paste a new one to replace it.` : custom ? 'API key (many servers of your own need none)' : 'Paste your API key';
    $('#aiClearKey').hidden = !(here && hasKey);
  }
  function paintProvider() {
    const p = chosen();
    $('#aiModel').placeholder = p.defaultModel ? `${p.defaultModel} (default)` : 'Model name';
    $('#aiModel').value = p.id === cfg.provider ? cfg.model ?? '' : '';
    $('#aiBaseRow').hidden = p.id !== 'custom';
    paintKey();
  }
  /** What is typed stays as it is: this only says how things stand. */
  function paintStatus() {
    if (!cfg) return;
    if (chosen().id !== cfg.provider) status('Not in use yet. Press Save.', 'warn');
    else if (cfg.configured) status(cfg.warning || `Ready · ${chosen().label}`, cfg.warning ? 'warn' : 'ok');
    else status(!settings.aiAssist ? '' : cfg.provider === 'custom' ? 'Switched on. Enter the address and the model, then press Save.' : 'Switched on, but there is no key yet. Paste yours and press Save.', 'warn');
  }
  function paint() {
    const sel = $('#aiProvider');
    if (!sel.options.length) {
      for (const p of cfg.providers) sel.append(new Option(p.label, p.id));
    }
    sel.value = cfg.provider;
    $('#aiBaseUrl').value = cfg.baseUrl ?? '';
    $('#aiKey').value = '';
    paintProvider();
    paintStatus();
  }

  async function load() {
    const res = await send('hasanify:aiGetConfig');
    if (res.ok) { cfg = res.config; paint(); }
  }

  const written = () => ({ provider: $('#aiProvider').value, model: $('#aiModel').value, baseUrl: $('#aiBaseUrl').value, apiKey: $('#aiKey').value });
  async function save(extra = {}) {
    const form = written(), res = await send('hasanify:aiSaveConfig', { ...form, ...extra });
    if (!res.ok) { status(res.error, 'err'); return false; }
    cfg = res.config;
    if (same(form, written())) paint();
    else { paintKey(); paintStatus(); } // somebody goes on writing already: that stays
    return true;
  }

  $('#aiProvider').addEventListener('change', () => { paintProvider(); paintStatus(); });
  $('#aiBaseUrl').addEventListener('input', paintKey);
  $('#aiSave').addEventListener('click', async () => {
    if (await save()) toast('AI settings saved');
  });
  $('#aiClearKey').addEventListener('click', async () => {
    if (await save({ clearKey: true, apiKey: '' })) toast('API key removed');
  });
  $('#aiTest').addEventListener('click', async () => {
    if (!(await save())) return;
    status('Testing…');
    const res = await send('hasanify:aiTest');
    if (res.ok) status('✓ Connected. The model answered.', 'ok');
    else status(`✕ ${res.error}`, 'err');
  });

  settingPainters.push(paintStatus); // "Use AI …" was switched on or off
  drawings.push(load());
})();
