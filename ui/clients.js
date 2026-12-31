/**
 * Hasanify — whose applications are these?
 * ---------------------------------------------------------------------------
 * For people who apply on behalf of others. The list of clients in the popup
 * and the side panel, and the line that says when the form in front was begun
 * for somebody else than the client who is chosen now. The dashboard adds and
 * removes clients (options/clients.js).
 */
(() => {
  'use strict';

  const make = (tag, props = {}, ...inside) => { const n = Object.assign(document.createElement(tag), props); n.append(...inside); return n; };
  const ADD = '+';

  /** Fills the list. `clients`: the answer to hasanify:getClients */
  function fillList(select, { active, list }, { add = false } = {}) {
    select.replaceChildren(...list.map((c) => make('option', { value: c.id, textContent: c.name || 'My profile' })), ...(add ? [make('option', { value: ADD, textContent: '+ Add a client…' })] : []));
    select.value = active;
  }

  /**
   *   box      where it goes; hidden as long as there is only one client
   *   send     (type, extra) → the worker's answer
   *   tabId()  the tab in front
   *   done()   somebody else is chosen, or the form begins again
   *   add()    opens the dashboard
   * → show(clients): draws what the worker says
   */
  function switcher(box, { send, tabId, done, add }) {
    const select = make('select', { ariaLabel: 'Client' }), note = make('p', { className: 'client-note', hidden: true });
    note.setAttribute('role', 'status');
    box.replaceChildren(make('label', { className: 'client-row' }, make('span', { textContent: 'Client' }), select), note);
    let now = null;
    const choose = async (type, extra) => {
      const res = await send(type, extra).catch(() => null);
      if (res?.ok) done(); else { show(now); note.hidden = false; note.textContent = res?.error ?? 'That didn’t work. Please try again.'; }
    };
    select.addEventListener('change', () => { if (select.value === ADD) { select.value = now.active; add(); } else choose('hasanify:chooseClient', { id: select.value }); });

    function show(clients) {
      if (!clients?.list) return;
      now = clients;
      box.hidden = clients.list.length < 2;
      if (document.activeElement !== select || select.value !== clients.active) fillList(select, clients, { add: true });
      const nameOf = (id) => clients.list.find((c) => c.id === id)?.name ?? '';
      note.hidden = !clients.here;
      if (!clients.here) return;
      const theirs = nameOf(clients.here), chosen = nameOf(clients.active);
      note.replaceChildren(make('b', { textContent: `This form was started for ${theirs}.` }), ` Autofill goes on with ${theirs}’s details. `,
        make('button', { type: 'button', textContent: `Switch to ${theirs}`, onclick: () => choose('hasanify:chooseClient', { id: clients.here }) }), ' ',
        make('button', { type: 'button', textContent: `Start over for ${chosen}`, title: 'Loads the page again, so the form is empty', onclick: () => choose('hasanify:startOver', { tabId: tabId() }) }));
    }
    return show;
  }

  globalThis.HasanifyClients = Object.freeze({ switcher, fillList });
})();
