/**
 * Hasanify — Learning & missed questions (dashboard section)
 * ---------------------------------------------------------------------------
 * Shows the questions Hasanify couldn't answer (recorded by the background
 * worker), lets the user answer one right here, and marks which ones have an
 * answer by now: learned on an application, or written as a custom answer.
 * What is ignored stays on a list of its own, and can be brought back.
 *
 * Runs after options.js and shares what is defined there.
 */
'use strict';

(() => {
  let MISSED_KEY, IGNORED_KEY; // of the client this page shows
  const { find, fillTemplate } = globalThis.HasanifyRecall;
  let missed = {};
  let ignored = []; // keys. The oldest ones have no row any more, then the key is all that is known of the question
  let filter = 'open';

  const ago = (ts) => {
    const d = Math.round((Date.now() - ts) / 86400000);
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
  };
  const show = (q) => fillTemplate(q, '[company]');
  /** The answer Hasanify would give today, found the way it is found on a page. */
  const answerTo = (question, answers = profile.customAnswers) => find(question, answers, { only: ['phrase', 'same'] })?.entry ?? null;
  /** The same, and what it would give on another site or for another kind of job. One that was written by hand is used everywhere. */
  function answersTo(question) {
    const all = [];
    let left = profile.customAnswers;
    for (let one = answerTo(question); one; one = answerTo(question, left)) {
      all.push(one);
      if (one.source !== 'learned') break;
      left = left.filter((c) => c !== one);
    }
    return all;
  }
  const drafts = new Map(); // question → the answer that is being written: it stays, whatever happens elsewhere

  async function load() {
    ({ [MISSED_KEY]: missed = {}, [IGNORED_KEY]: ignored = [] } = await chrome.storage.local.get([MISSED_KEY, IGNORED_KEY]));
  }

  function render() {
    const all = Object.entries(missed).filter(([key]) => !ignored.includes(key)).map(([key, r]) => ({ key, ...r, answer: answerTo(r.question)?.answer ?? null, writing: drafts.has(key) }));
    const open = all.filter((r) => r.answer == null).length, learned = (profile.customAnswers ?? []).filter((c) => c.source === 'learned').length;
    $('#learnStats').textContent = all.length ? `${open} not answered · ${all.length - open} answered · ${learned} learned answer${learned === 1 ? '' : 's'} in total` : '';

    const list = filter === 'ignored' ? ignored.map((key) => ({ question: key.charAt(0).toUpperCase() + key.slice(1), ...missed[key], key, away: true })).reverse() : all
      .filter((r) => r.writing || (filter === 'open' ? r.answer == null : filter === 'learned' ? r.answer != null : true))
      .sort((a, b) => (!!b.required - !!a.required) || (b.count - a.count) || (b.lastSeen - a.lastSeen));
    const box = $('#missedList');
    box.dataset.empty = filter === 'ignored' ? 'You haven’t ignored any question.' : filter === 'learned'
      ? 'Nothing answered yet. Answer a missed question here or on an application.'
      : all.length ? 'Nothing left to answer. Every missed question has a saved answer.' : 'No missed questions yet. They appear here after you autofill applications.';
    rows(box, list, (r) => r.key, card);
  }

  /** The keyboard goes on with the question that is at this place now, on the first or the last of its buttons. */
  function goOnAt(i, button = 0) {
    const all = $$('.missed'), row = all[Math.min(i, all.length - 1)];
    (row ? $$('.missed-actions button', row).at(button) : $('#missedFilter [aria-pressed="true"]')).focus({ preventScroll: true });
  }
  async function ignore(key, on, i) {
    const res = await send('hasanify:ignoreMissed', { key, on });
    if (!res.ok) { toast(res.error, true); return; }
    await load();
    render();
    const back = () => goOnAt(i, -1);
    toast(on ? 'Question ignored' : 'This question is tracked again', false, on ? { undo: () => ignore(key, false, i), back } : {});
    if (!on) back();
  }

  function card(r) {
    const el = document.createElement('div'), place = () => $$('.missed').indexOf(el);
    el.className = `missed${r.answer == null ? '' : ' learned'}`;
    Object.assign(el, { role: 'group', ariaLabel: show(r.question) });
    el.innerHTML = `
      <div class="missed-top">
        <span class="missed-count" title="Times seen"></span>
        <div class="missed-q"><b></b><span></span></div>
        <div class="missed-actions"></div>
      </div>`;
    el.querySelector('.missed-count').textContent = r.count ? `${r.count}×` : '';
    el.querySelector('b').textContent = show(r.question);
    el.querySelector('.missed-q span').textContent = [
      r.away ? 'Ignored' : r.answer == null ? r.reason : '✓ Answered', r.required ? 'Required' : null,
      r.lastSeen ? `last seen ${ago(r.lastSeen)}` : null, r.hosts?.length ? `on ${r.hosts.map((h) => h.replace(/^www\./, '')).join(', ')}` : null,
    ].filter(Boolean).join(' · ');

    const button = (words, className, act) => { const b = Object.assign(document.createElement('button'), { className: `btn btn-sm${className}`, textContent: words }); b.addEventListener('click', act); el.querySelector('.missed-actions').append(b); return b; };
    if (r.away) { button('Track again', '', () => ignore(r.key, false, place())); return el; }
    button(r.answer == null ? 'Add answer' : 'Edit answer', '', () => { if (!r.writing) drafts.set(r.key, r.answer ?? ''); render(); $$('.missed-answer textarea').find((t) => t.dataset.key === r.key)?.focus(); });
    button('Ignore', ' btn-ghost', () => ignore(r.key, true, place())).title = 'Stop tracking this question';
    if (r.writing) el.append(answerBox(r, place));
    return el;
  }

  const short = (words) => (words.length > 60 ? `${words.slice(0, 60).trim()}…` : words);
  function answerBox(r, place) {
    const box = document.createElement('div'), done = () => { const i = place(); drafts.delete(r.key); render(); goOnAt(i); };
    box.className = 'missed-answer';
    box.innerHTML = `<textarea placeholder="Your answer… (use {company} for the employer's name)"></textarea><small class="note"></small>
      <div class="row-end"><button class="btn btn-sm btn-ghost" data-cancel>Cancel</button><button class="btn btn-sm btn-primary" data-save>Save answer</button></div>`;
    const ta = box.querySelector('textarea'), used = answersTo(r.question), note = box.querySelector('.note');
    if (used.some((c) => c.answer !== used[0].answer)) note.textContent = `You gave different answers: ${used.map((c) => `“${short(c.answer)}”${c.learnedFrom ? ` on ${c.learnedFrom.replace(/^www\./, '')}` : ''}`).join(', ')}. This one replaces all of them. To change only one, go to “Custom answers”.`;
    else note.remove();
    ta.dataset.key = r.key;
    ta.ariaLabel = show(r.question);
    ta.value = drafts.get(r.key);
    ta.addEventListener('input', () => drafts.set(r.key, ta.value));
    box.querySelector('[data-cancel]').addEventListener('click', done);
    box.querySelector('[data-save]').addEventListener('click', async () => {
      const answer = ta.value.trim(), there = answersTo(r.question);
      if (!answer) { toast('Type an answer first', true); return; }
      if (there.length) { // it is changed where it stands, under "Custom answers"
        for (const c of there) c.answer = answer;
        renderList('customAnswers');
        if (!(await saveNow())) return;
      } else {
        const res = await send('hasanify:learnAnswer', { question: r.question, answer, kind: 'text', host: 'dashboard' });
        if (!res.ok) { toast(res.error, true); return; }
        await refresh();
      }
      done();
      toast('Answer saved. Hasanify fills it in from now on.');
    });
    return box;
  }

  for (const b of $$('#missedFilter button')) {
    b.addEventListener('click', () => {
      filter = b.dataset.filter;
      for (const x of $$('#missedFilter button')) x.setAttribute('aria-pressed', String(x === b));
      render();
    });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (MISSED_KEY in changes || IGNORED_KEY in changes)) load().then(render);
  });

  document.addEventListener('hasanify:profile', render);
  drawings.push(booted.then(() => { MISSED_KEY = keyOf('missed', CLIENT); IGNORED_KEY = keyOf('missedIgnored', CLIENT); return load(); }).then(render));
})();
