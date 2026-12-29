/**
 * Hasanify — AI profile builder
 * ---------------------------------------------------------------------------
 * 1. Generates a prompt the user pastes into ChatGPT / Claude / Gemini along
 *    with their resumes, questionnaires and intake forms. The prompt carries
 *    Hasanify's exact profile format, extraction rules, and an interview
 *    protocol (ask about anything missing before producing the final JSON).
 * 2. Takes the AI's final reply (read by reply.js), shows what it would change,
 *    and brings it into the stored profile. What the reply doesn't mention stays.
 *
 * Runs after options.js and shares what is defined there.
 */
'use strict';

(() => {
  const { OPENING, CLOSING, FORMAT, read, asked } = globalThis.HasanifyReply;
  const el = (id) => document.getElementById(id);

  // ═════════════════════════════════════════════════════════════════════════
  // 1. Prompt
  // ═════════════════════════════════════════════════════════════════════════

  /** The "Things that don't apply to you" of this page. Like the voluntary answers, Hasanify hands them to no AI. */
  const OWN = $$('[data-answers="false|null"] [data-bool]').map((b) => b.dataset.bool);
  const own = new Map(); // question → does it ask for something like that?
  function isOwn(question) {
    if (!own.has(question)) {
      const { key = '', topic = '', reason } = asked(question, profile);
      own.set(question, reason === 'private' || [key, topic].some((x) => x.startsWith('diversity.') || OWN.includes(x)));
    }
    return own.get(question);
  }

  /** The current profile without its files and without what no AI is told. `answered` names the latter: the AI needn't ask. */
  function currentProfileForPrompt() {
    const { diversity, documents, ...p } = structuredClone(profile);
    const answered = OWN.filter((path) => getPath(profile, path) != null);
    if (Object.entries(DEFAULT_PROFILE.diversity).some(([k, v]) => diversity[k] !== v)) answered.push('diversity');
    for (const path of OWN) delete p.screening[path.split('.')[1]];
    p.documents = { resume: null, coverLetterText: documents.coverLetterText };
    p.customAnswers = p.customAnswers.filter((c) => !c.isRegex && !c.under && !isOwn(c.question)).map(({ question, answer }) => ({ question, answer }));
    return { json: JSON.stringify(p, null, 2), resumeName: documents.resume?.fileName, answered };
  }

  function buildPrompt() {
    const include = el('includeCurrent').checked;
    const cur = include ? currentProfileForPrompt() : null;
    const hasData = include && computeCompleteness(profile).percent > 0;

    return `${OPENING}, a browser extension that autofills job applications (Workday, Greenhouse, Lever and others). Your final output will be imported automatically, so it must follow the exact format at the end of this message.

## What I'm giving you
My resume(s), questionnaires, intake forms, and possibly other documents (cover letters, LinkedIn export, transcripts).${hasData ? ' I am also including my CURRENT Hasanify profile at the bottom: update and complete it rather than starting over, and keep anything still correct.' : ''}

## Your process
1. Read every document carefully and extract everything relevant into the profile format.
2. BEFORE writing the final profile, ask me about anything missing, unclear or conflicting:
   - Ask in numbered batches of at most 8 short questions, most important first, then wait for my answers.
   - Always ask if unknown: full name, email, phone, city/state/country, whether I am legally authorized to work in the country I live in, whether I will need visa sponsorship now or in the future, and start/end dates for every job and degree.
   - Ask once about: desired salary, earliest start date, notice period, willingness to relocate, LinkedIn/GitHub/portfolio URLs, spoken languages, and my usual answer to "How did you hear about us?".
   - Ask once, as one list, the "screening" questions: what I can do (office, home, travel, weekends, nights, on call, driving, checks), and whether I can simply say "no" to the rest (non-compete, relatives, government official, conflict of interest, conviction, dismissal, adjustments). Tell me I may answer "ask me each time": that is null. Never conclude any of these from my documents.
   - For voluntary self-identification (gender, race, Hispanic/Latino, veteran, disability, sexual orientation, transgender), ask ONE question: do I want to answer these or decline all? If I decline or skip, use "Decline to self-identify".
   - If documents conflict (e.g. two resumes with different dates or titles), ask which is correct.
   - If I say "skip" or "don't know", leave that field empty ("" or null) and do not ask again.
3. When everything is answered (or nothing was missing), output the final profile.

## Rules
- Never invent, guess or embellish facts. Use only my documents and my answers. Rewording for clarity is fine; new claims are not.
- What you don't know stays empty: "", null or []. Never write "N/A", "none" or "unknown" instead, and never return the descriptions of the format as values.
- Dates are "YYYY-MM" (e.g. "2023-05"). Only earliestStartDate uses "YYYY-MM-DD". If a document gives only the year, ask me for the month.
- Booleans are true, false or null (unknown), never "Yes"/"No" strings.
- experience and education are ordered most recent first. For a job I still have set "current": true and "endDate": "". For a degree I am still working on set "current": true and put the date I expect to finish into "endDate".
- experience.description: 2-5 concise achievement lines from my resume, separated by "\\n".
- phone: digits only without the country code; put the code in phoneCountryCode.
- country: full name (e.g. "United States", "Pakistan").
- customAnswers: turn every reusable question + answer from my questionnaires and intake forms into an entry (e.g. why I want to work somewhere, greatest strength, a project I'm proud of, leadership example, preferred work style). "question" is the phrase that is typical of this one question, in lowercase and at least three words long, as it would stand in an application form (e.g. "why do you want to work"). Never use general words such as "experience", "company", "location" or "start date": the answer would turn up in other boxes. Write answers in first person, in my voice, under 120 words. Do not duplicate things that already have a field (name, salary, sponsorship, etc.).
- coverLetterText: only if I provide a cover letter or ask you to write one; otherwise "".
- documents.resume must stay null (I upload the file separately).
- Keep every key shown in the format, even when empty. Do not add other keys.

## Final output format
When you produce the final profile, reply with the line "Here is your Hasanify profile:" followed by ONE \`\`\`json code block containing valid JSON (no comments, no trailing commas) with this structure. The values below describe what belongs in each field:

${FORMAT}

After the code block, add: "Copy this whole message and paste it into Hasanify → AI profile builder → step 3."
${hasData ? `
## My current Hasanify profile${cur.resumeName ? ` (resume file "${cur.resumeName}" is already uploaded)` : ''}
${cur.answered.length ? `I have answered these in Hasanify already: ${cur.answered.join(', ')}. Leave them empty and don't ask me about them.
` : ''}\`\`\`json
${cur.json}
\`\`\`
` : ''}
Start now: read my attached documents. If I haven't attached any yet, ${CLOSING}`;
  }

  function renderPrompt() {
    el('aiPrompt').textContent = buildPrompt();
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for contexts where the async clipboard is unavailable.
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 2. The reply
  // ═════════════════════════════════════════════════════════════════════════

  const processReply = (text) => read(text, profile);
  let pending = null;

  function setStatus(text, isError = false) {
    const s = el('aiStatus');
    s.textContent = text;
    s.classList.toggle('error', isError);
  }

  /** What the applicant should know before importing, the most important first. */
  const NOTES = [
    ['open', 'Please check'], ['kept', 'Not in the reply, so it stays'], ['changed', 'Will be replaced'], ['questions', 'Saved answers for'],
    ['general', 'Left out, because these words are in other questions as well'], ['unused', 'Not used'], ['none', 'Left empty'], ['fixed', 'Read as'],
  ];
  function showNotes({ notes, questions, kept }) {
    const lines = {
      ...notes, questions: questions.map((q) => `“${q}”`),
      kept: [...kept.experience.map((e) => [e.title, e.company].filter(Boolean).join(' at ')), ...kept.education.map((e) => [e.degree, e.school].filter(Boolean).join(', '))],
    };
    el('aiNotes').replaceChildren(...NOTES.filter(([kind]) => lines[kind].length).map(([kind, words]) => {
      const li = document.createElement('li'), most = kind === 'open' || kind === 'kept' ? Infinity : 8, rest = lines[kind].length - most;
      li.append(Object.assign(document.createElement('b'), { textContent: words }), ` ${lines[kind].slice(0, most).join(' · ')}${rest > 0 ? ` and ${rest} more` : ''}`);
      if (kind === 'kept') {
        const label = Object.assign(document.createElement('label'), { className: 'check' });
        label.append(Object.assign(document.createElement('input'), { type: 'checkbox', id: 'aiDrop' }), lines.kept.length > 1 ? ' Remove them from my profile' : ' Remove it from my profile');
        li.append(label);
      }
      return li;
    }));
  }

  function showPreview({ merged, notes, questions, kept, ai }) {
    const { percent, missing } = computeCompleteness(merged);
    const ring = el('aiRing');
    ring.style.setProperty('--p', percent);
    ring.dataset.v = `${percent}%`;

    const name = [merged.personal.firstName, merged.personal.lastName].filter(Boolean).join(' ');
    el('aiPreviewTitle').textContent = `${name || 'No name yet'} — ${name && merged.personal.email ? 'ready to import' : 'not complete yet'}`;
    el('aiPreviewSub').textContent = missing.length
      ? `Still missing after import: ${missing.join(', ')}`
      : 'Profile will be 100% complete';

    const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    const chips = [
      [merged.personal.email, merged.personal.email || 'no email'],
      [merged.personal.phone, merged.personal.phone ? 'Phone' : 'no phone'],
      [ai.experience.length, count(ai.experience.length, 'job')],
      [ai.education.length, count(ai.education.length, 'school')],
      [ai.skills?.technical?.length, count(ai.skills?.technical?.length ?? 0, 'skill')],
      [ai.screening, count(Object.values(ai.screening ?? {}).filter((v) => typeof v === 'boolean').length, 'common question')],
      [merged.workAuthorization.authorizedToWork != null, merged.workAuthorization.authorizedToWork != null ? 'Work authorization' : 'work auth unknown'],
      [merged.workAuthorization.requiresSponsorship != null, merged.workAuthorization.requiresSponsorship != null ? 'Sponsorship' : 'sponsorship unknown'],
    ];
    el('aiStats').replaceChildren(...chips.map(([ok, label]) => {
      const span = document.createElement('span');
      span.textContent = `${ok ? '✓' : '!'} ${label}`;
      if (!ok) span.className = 'miss';
      return span;
    }));
    showNotes({ notes, questions, kept });
    el('aiPreview').hidden = false;
  }

  function bind() {
    // Step 1 — prompt
    el('includeCurrent').addEventListener('change', renderPrompt);
    el('expandPrompt').addEventListener('click', () => {
      const box = el('aiPrompt').parentElement;
      box.classList.toggle('open');
      el('expandPrompt').textContent = box.classList.contains('open') ? 'Collapse' : 'Show full prompt';
    });
    el('copyPrompt').addEventListener('click', async () => {
      renderPrompt(); // always copy the freshest profile
      await copyText(el('aiPrompt').textContent);
      const btn = el('copyPrompt');
      btn.classList.add('copied');
      btn.querySelector('span').textContent = 'Copied';
      toast('Prompt copied — paste it into your AI with your documents');
      setTimeout(() => { btn.classList.remove('copied'); btn.querySelector('span').textContent = 'Copy prompt'; }, 2200);
    });

    // Step 3 — paste & import
    el('aiCheck').addEventListener('click', () => {
      el('aiPreview').hidden = true;
      pending = null;
      const text = el('aiPaste').value;
      if (!text.trim()) return setStatus('Paste the AI’s reply first.', true);
      try {
        pending = processReply(text);
        setStatus('');
        showPreview(pending);
      } catch (err) {
        setStatus(err.message, true);
      }
    });
    el('aiPaste').addEventListener('input', () => { el('aiPreview').hidden = true; setStatus(''); });
    el('aiCancel').addEventListener('click', () => { el('aiPreview').hidden = true; pending = null; });

    el('aiImport').addEventListener('click', async () => {
      if (!pending) return;
      const { merged, from, kept } = pending;
      if (el('aiDrop')?.checked) for (const kind of ['experience', 'education']) merged[kind] = merged[kind].filter((e) => !kept[kind].includes(e));
      await saveNow(); // what was typed on this page a moment ago
      // Only what the AI changed is changed: the preview may have been open for a while.
      const res = await send('hasanify:saveProfile', { profile: merged, base: from });
      if (!res.ok) { setStatus(res.error ?? 'This reply can’t be imported. Ask the AI for the JSON once more, and paste its whole answer.', true); return; }
      pending = null;
      el('aiPreview').hidden = true;
      el('aiPaste').value = '';
      await refresh();
      el('personal').scrollIntoView();
      toast('Profile imported', false, {
        undo: async () => {
          await saveNow();
          const back = await send('hasanify:saveProfile', { profile: from, base: merged }); // only the import is taken back
          if (back.ok) { await refresh(); toast('Your profile is back as it was'); } else toast(back.error, true);
        },
        back: () => $('[data-path="personal.firstName"]').focus({ preventScroll: true }),
      });
    });
  }

  bind();
  renderPrompt();
  document.addEventListener('hasanify:profile', () => { if (!pending) renderPrompt(); });

  // Exposed for tests.
  globalThis.HasanifyAiBuilder = { buildPrompt, processReply };
})();
