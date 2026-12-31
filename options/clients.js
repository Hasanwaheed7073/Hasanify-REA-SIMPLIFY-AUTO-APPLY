/**
 * Hasanify — Dashboard: clients
 * ---------------------------------------------------------------------------
 * Choose, add and remove the people whose applications are filled. This page
 * always shows one of them (CLIENT in options.js); for another it loads again.
 */
(() => {
  'use strict';

  const select = $('#clientList'), form = $('#clientForm'), name = $('#clientName'), adding = $('#clientAdd'), removing = $('#clientRemove');
  let clients = null;

  async function load() {
    const res = await send('hasanify:getClients');
    if (!res.ok) return;
    clients = res;
    globalThis.HasanifyClients.fillList(select, { ...res, active: CLIENT });
    removing.hidden = res.list.length < 2;
  }
  /** What was changed a moment ago is stored with its client first. */
  async function change(type, extra) {
    if (!(await saveNow())) return;
    const res = await send(type, extra);
    if (!res.ok) { toast(res.error, true); await load(); }
    // the page loads again when the worker has written it down: see below
  }
  const openForm = (on) => { form.hidden = !on; adding.hidden = on; if (on) name.focus(); else { name.value = ''; adding.focus(); } };

  select.addEventListener('change', () => change('hasanify:chooseClient', { id: select.value }));
  adding.addEventListener('click', () => openForm(true));
  $('#clientCancel').addEventListener('click', () => openForm(false));
  form.addEventListener('keydown', (e) => { if (e.key === 'Escape') openForm(false); });
  form.addEventListener('submit', (e) => { e.preventDefault(); history.replaceState(null, '', location.pathname); change('hasanify:addClient', { name: name.value }); });
  removing.addEventListener('click', () => {
    const who = clients.list.find((c) => c.id === CLIENT)?.name || 'this client';
    if (confirm(`Remove ${who}? Their profile, resume, cover letter, answers and list of applications are deleted from this computer. This can’t be undone. Use “Export” first if you may need them again.`)) change('hasanify:removeClient', { id: CLIENT });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !('hasanify.clients' in changes)) return;
    const { active } = changes['hasanify.clients'].newValue ?? {};
    if (active && active !== CLIENT) location.reload(); else load();
  });
  drawings.push(booted.then(load).then(() => { if (location.hash === '#new-client') openForm(true); }));
})();
