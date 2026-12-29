/**
 * Hasanify — Store (background worker)
 * ---------------------------------------------------------------------------
 * The only place that writes the profile, the files, the settings and the list
 * of applications. Screens and pages say what changed; one change after the
 * other is applied to what is stored NOW, so two of them never undo each other.
 *
 *   hasanify.profile           what the dashboard shows, and learned answers. Files are only named in it.
 *   hasanify.file.resume       { fileName, mimeType, dataUrl }: read when it is attached, not sent along with the profile
 *   hasanify.file.coverLetter  the same for a cover letter
 *   hasanify.settings
 *   hasanify.applications      the tracker: [{ id, url, title, company, ats, status, savedAt, appliedAt, followUpAt, resume, source, notes, history }]
 */
(() => {
  'use strict';

  const { DEFAULT_PROFILE, DEFAULT_SETTINGS, mergeWithDefaults, mergeChanges, validateProfile } = globalThis.HasanifySchema;
  const KEYS = Object.freeze({ profile: 'hasanify.profile', settings: 'hasanify.settings', apps: 'hasanify.applications' });
  const FILES = Object.freeze(['resume', 'coverLetter']);
  const fileKey = (kind) => `hasanify.file.${kind}`;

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
  const write = (profile, files = {}) => put({ [KEYS.profile]: profile, ...Object.fromEntries(Object.entries(files).map(([kind, f]) => [fileKey(kind), f])) });
  const stored = async () => apart(mergeWithDefaults(DEFAULT_PROFILE, await read(KEYS.profile))); // merged: keys that came with a newer version have their defaults

  /** Inside a turn: the profile as it is now. Files that an older version kept in it are moved out first. */
  async function current() {
    const [profile, files] = await stored();
    if (Object.keys(files).length) await write(profile, files);
    return profile;
  }
  async function getProfile() {
    const [profile, files] = await stored();
    if (Object.keys(files).length) inTurn('profile', current);
    return profile;
  }
  async function getFile(kind) {
    if (!FILES.includes(kind)) return null;
    const { [fileKey(kind)]: file, [KEYS.profile]: profile } = await chrome.storage.local.get([fileKey(kind), KEYS.profile]);
    const old = profile?.documents?.[kind];
    return isFile(old) ? old : isFile(file) ? file : null;
  }

  /** Check and write. A file that is named without being here (a backup made without its files) is dropped. */
  async function save(input) {
    const next = mergeWithDefaults(DEFAULT_PROFILE, input), { valid, errors } = validateProfile(next);
    if (!valid) return { ok: false, errors };
    const [profile, files] = apart(next), gone = [];
    for (const kind of FILES) {
      if (files[kind]) continue;
      const file = profile.documents[kind] && await getFile(kind);
      if (file) Object.assign(profile.documents[kind], { fileName: file.fileName, mimeType: file.mimeType });
      else { profile.documents[kind] = null; gone.push(fileKey(kind)); }
    }
    await write(profile, files);
    if (gone.length) await chrome.storage.local.remove(gone);
    return { ok: true, profile };
  }
  /** With `base`, the profile the screen started from, only what differs from it is changed. Without it everything is replaced. */
  const saveProfile = (mine, base) => inTurn('profile', async () => { const now = await current(); return save(base ? mergeChanges(base, mine, now) : mine); });
  /** Change what is stored with a function; `{ ok: false }` from it leaves everything as it is. */
  const changeProfile = (change) => inTurn('profile', async () => {
    const profile = await current(), res = await change(profile);
    return res?.ok === false ? res : save(profile);
  });
  const saveFile = (kind, file) => (!FILES.includes(kind) || (file && !isFile(file)) ? Promise.resolve({ ok: false, error: 'This is not a file' })
    : changeProfile((profile) => { profile.documents[kind] = file ? { fileName: String(file.fileName ?? ''), mimeType: String(file.mimeType ?? ''), dataUrl: file.dataUrl, at: Date.now() } : null; }));
  /** For a backup: the profile with its files in it. */
  async function exportProfile() {
    const profile = await getProfile();
    for (const kind of FILES) if (profile.documents[kind]) profile.documents[kind] = await getFile(kind);
    return profile;
  }

  // ───────────────────────────────────────────────────────────────────────
  // Settings, applications
  // ───────────────────────────────────────────────────────────────────────

  const getSettings = async () => mergeWithDefaults(DEFAULT_SETTINGS, await read(KEYS.settings));
  const changeSettings = (patch) => inTurn('settings', async () => {
    const settings = mergeWithDefaults(await getSettings(), patch);
    await put({ [KEYS.settings]: settings });
    return { ok: true, settings };
  });

  const getApps = async () => { const list = await read(KEYS.apps); return Array.isArray(list) ? list.filter(isObject) : []; };
  /** Change the list with a function; what it returns is the answer. */
  const changeApps = (change) => inTurn('applications', async () => {
    const apps = await getApps(), before = JSON.stringify(apps), res = await change(apps);
    if (JSON.stringify(apps) !== before) await put({ [KEYS.apps]: apps });
    return res;
  });

  globalThis.HasanifyStore = Object.freeze({ inTurn, getProfile, saveProfile, changeProfile, getFile, saveFile, exportProfile, getSettings, changeSettings, getApps, changeApps });
})();
