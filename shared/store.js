/**
 * Hasanify — Store (background worker)
 * ---------------------------------------------------------------------------
 * The only place that writes the profile, the files, the settings and the list
 * of applications. Screens and pages say what changed; one change after the
 * other is applied to what is stored NOW, so two of them never undo each other.
 *
 * Somebody who applies for others has a profile, files, applications and missed
 * questions for each client. `client` is the id of one; without it, the one that
 * is chosen now is meant. The first keeps the names below, the others have their
 * id behind them ("hasanify.profile@k3x9"). Settings are the same for all.
 *
 *   hasanify.clients           { active: id, list: [{ id, name, at }] }. The name is the one in the profile
 *   hasanify.profile           what the dashboard shows, and learned answers. Files are only named in it.
 *   hasanify.file.resume       { fileName, mimeType, dataUrl }: read when it is attached, not sent along with the profile
 *   hasanify.file.coverLetter  the same for a cover letter
 *   hasanify.settings
 *   hasanify.applications      the tracker: [{ id, url, title, company, ats, status, savedAt, appliedAt, followUpAt, resume, source, notes, history }]
 */
(() => {
  'use strict';

  const { DEFAULT_PROFILE, DEFAULT_SETTINGS, mergeWithDefaults, mergeChanges, validateProfile, keyOf } = globalThis.HasanifySchema;
  const SETTINGS = 'hasanify.settings', CLIENTS = 'hasanify.clients', FIRST = 'first';
  const FILES = Object.freeze(['resume', 'coverLetter']);
  const OF_CLIENT = Object.freeze(['profile', 'applications', 'missed', 'missedIgnored', ...FILES.map((kind) => `file.${kind}`)]);

  const read = async (key) => (await chrome.storage.local.get(key))[key];
  /** Chrome can't write when the disk is full: said so that somebody can do something about it. */
  const put = (items) => chrome.storage.local.set(items).catch((err) => { throw new Error('This couldn’t be saved. Make some room on your disk, then try again.', { cause: err }); });
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  /** Read, change, write: one after another for each name. */
  const queues = new Map();
  function inTurn(name, work) {
    const run = (queues.get(name) ?? Promise.resolve()).then(work);
    queues.set(name, run.catch(() => {}));
    return run;
  }

  // ───────────────────────────────────────────────────────────────────────
  // Clients
  // ───────────────────────────────────────────────────────────────────────

  const nameIn = (profile) => [profile?.personal?.firstName, profile?.personal?.lastName].map((n) => String(n ?? '').trim()).filter(Boolean).join(' ');
  async function getClients() {
    const c = await read(CLIENTS), list = Array.isArray(c?.list) ? c.list.filter((x) => isObject(x) && x.id) : [];
    if (!list.length) return { active: FIRST, list: [{ id: FIRST, name: nameIn(await read(keyOf('profile', FIRST))), at: 0 }] };
    return { active: list.some((x) => x.id === c.active) ? c.active : list[0].id, list };
  }
  /** The client that is meant. One that was removed meanwhile is nobody: their answers must not end up with somebody else. */
  async function whose(client) {
    const { active, list } = await getClients();
    if (client == null) return active;
    if (!list.some((x) => x.id === client)) throw new Error('This client was removed.');
    return client;
  }
  const changeClients = (change) => inTurn('clients', async () => {
    const clients = structuredClone(await getClients()), res = await change(clients);
    if (res?.ok !== false) await put({ [CLIENTS]: clients });
    return res;
  });
  const chooseClient = (id) => changeClients((c) => {
    if (!c.list.some((x) => x.id === id)) return { ok: false, error: 'This client was removed.' };
    c.active = id;
    return { ok: true, client: id };
  });
  /** A new client with an empty profile, chosen at once. */
  async function addClient(name) {
    const [firstName = '', ...rest] = String(name ?? '').trim().split(/\s+/), profile = mergeWithDefaults(DEFAULT_PROFILE, { personal: { firstName, lastName: rest.join(' ') } });
    if (!firstName) return { ok: false, error: 'Write the client’s name first.' };
    return changeClients(async (c) => {
      const id = crypto.randomUUID().slice(0, 8);
      await put({ [keyOf('profile', id)]: profile });
      c.list.push({ id, name: nameIn(profile), at: Date.now() });
      c.active = id;
      return { ok: true, client: id };
    });
  }
  /** With everything that is stored about them. What is being written for them comes first, so nothing of it is left behind. */
  const removeClient = (id) => inTurn('profile', () => inTurn('applications', () => inTurn('missed', () => changeClients(async (c) => {
    const at = c.list.findIndex((x) => x.id === id);
    if (at < 0) return { ok: false, error: 'This client was removed.' };
    if (c.list.length < 2) return { ok: false, error: 'This is the only client. Add another one first.' };
    c.list.splice(at, 1);
    if (c.active === id) c.active = c.list[0].id;
    await put({ [CLIENTS]: c }); // first: nobody may start to use what goes now
    await chrome.storage.local.remove(OF_CLIENT.map((what) => keyOf(what, id)));
    return { ok: true, client: c.active };
  }))));
  /** Their name changed in the profile. */
  async function nameClient(id, name) {
    if ((await getClients()).list.find((x) => x.id === id)?.name === name) return;
    await changeClients((c) => { const one = c.list.find((x) => x.id === id); if (!one) return { ok: false }; one.name = name; return { ok: true }; });
  }

  // ───────────────────────────────────────────────────────────────────────
  // Profile and files
  // ───────────────────────────────────────────────────────────────────────

  const isFile = (f) => isObject(f) && /^data:/.test(f.dataUrl ?? '');
  function sizeOf(dataUrl) {
    const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    return Math.max(0, Math.floor(b64.length * 0.75) - (/=*$/.exec(b64)[0].length));
  }

  /** → [the profile with its files only named, { resume: { fileName, mimeType, dataUrl } }]. Backups and older versions have the files inside. */
  function apart(profile) {
    const files = {}, documents = { ...profile.documents };
    for (const kind of FILES) {
      const f = documents[kind];
      if (isFile(f)) {
        const { dataUrl } = f, fileName = f.fileName || `${kind}.pdf`, mimeType = f.mimeType || 'application/pdf';
        files[kind] = { fileName, mimeType, dataUrl };
        documents[kind] = { fileName, mimeType, size: sizeOf(dataUrl), at: f.at ?? Date.now() };
      } else if (!f?.size) documents[kind] = null;
    }
    return [{ ...profile, documents }, files];
  }
  const write = (client, profile, files = {}) => put({ [keyOf('profile', client)]: profile, ...Object.fromEntries(Object.entries(files).map(([kind, f]) => [keyOf(`file.${kind}`, client), f])) });
  const stored = async (client) => apart(mergeWithDefaults(DEFAULT_PROFILE, await read(keyOf('profile', client)))); // merged: keys that came with a newer version have their defaults

  /** Inside a turn: the profile as it is now. Files that an older version kept in it are moved out first. */
  async function current(client) {
    const [profile, files] = await stored(client);
    if (Object.keys(files).length) await write(client, profile, files);
    return profile;
  }
  async function getProfile(client) {
    const id = await whose(client), [profile, files] = await stored(id);
    if (Object.keys(files).length) inTurn('profile', () => current(id));
    return profile;
  }
  async function fileOf(kind, id) {
    const at = keyOf(`file.${kind}`, id), of = keyOf('profile', id), { [at]: file, [of]: profile } = await chrome.storage.local.get([at, of]);
    const old = profile?.documents?.[kind];
    return isFile(old) ? old : isFile(file) ? file : null;
  }
  const getFile = async (kind, client) => (FILES.includes(kind) ? fileOf(kind, await whose(client)) : null);

  /** Check and write. A file that is named without being here (a backup made without its files) is dropped. */
  async function save(id, input) {
    const next = mergeWithDefaults(DEFAULT_PROFILE, input), { valid, errors } = validateProfile(next);
    if (!valid) return { ok: false, errors };
    const [profile, files] = apart(next), gone = [];
    for (const kind of FILES) {
      if (files[kind]) continue;
      const file = profile.documents[kind] && await fileOf(kind, id);
      if (file) Object.assign(profile.documents[kind], { fileName: file.fileName, mimeType: file.mimeType });
      else { profile.documents[kind] = null; gone.push(keyOf(`file.${kind}`, id)); }
    }
    await write(id, profile, files);
    if (gone.length) await chrome.storage.local.remove(gone);
    await nameClient(id, nameIn(profile));
    return { ok: true, profile };
  }
  /** Whose it is, is settled when it is asked for, not when its turn comes: another client may be chosen meanwhile. */
  const forClient = (name, client, work) => { const id = whose(client); id.catch(() => {}); return inTurn(name, async () => work(await whose(await id))); };
  /** With `base`, the profile the screen started from, only what differs from it is changed. Without it everything is replaced. */
  const saveProfile = (mine, base, client) => forClient('profile', client, async (id) => { const now = await current(id); return save(id, base ? mergeChanges(base, mine, now) : mine); });
  /** Change what is stored with a function; `{ ok: false }` from it leaves everything as it is. */
  const changeProfile = (change, client) => forClient('profile', client, async (id) => {
    const profile = await current(id), res = await change(profile);
    return res?.ok === false ? res : save(id, profile);
  });
  const saveFile = (kind, file, client) => (!FILES.includes(kind) || (file && !isFile(file)) ? Promise.resolve({ ok: false, error: 'This is not a file' })
    : changeProfile((profile) => { profile.documents[kind] = file ? { fileName: String(file.fileName ?? ''), mimeType: String(file.mimeType ?? ''), dataUrl: file.dataUrl, at: Date.now() } : null; }, client));
  /** For a backup: the profile with its files in it. */
  async function exportProfile(client) {
    const id = await whose(client), profile = await getProfile(id);
    for (const kind of FILES) if (profile.documents[kind]) profile.documents[kind] = await fileOf(kind, id);
    return profile;
  }

  // ───────────────────────────────────────────────────────────────────────
  // Settings, applications
  // ───────────────────────────────────────────────────────────────────────

  const getSettings = async () => mergeWithDefaults(DEFAULT_SETTINGS, await read(SETTINGS));
  const changeSettings = (patch) => inTurn('settings', async () => {
    const settings = mergeWithDefaults(await getSettings(), patch);
    await put({ [SETTINGS]: settings });
    return { ok: true, settings };
  });

  const appsOf = async (id) => { const list = await read(keyOf('applications', id)); return Array.isArray(list) ? list.filter(isObject) : []; };
  const getApps = async (client) => appsOf(await whose(client));
  /** Change the list with a function; what it returns is the answer. */
  const changeApps = (change, client) => forClient('applications', client, async (id) => {
    const apps = await appsOf(id), before = JSON.stringify(apps), res = await change(apps);
    if (JSON.stringify(apps) !== before) await put({ [keyOf('applications', id)]: apps });
    return res;
  });

  globalThis.HasanifyStore = Object.freeze({ inTurn, forClient, keyOf, whose, getClients, chooseClient, addClient, removeClient, getProfile, saveProfile, changeProfile, getFile, saveFile, exportProfile, getSettings, changeSettings, getApps, changeApps });
})();
