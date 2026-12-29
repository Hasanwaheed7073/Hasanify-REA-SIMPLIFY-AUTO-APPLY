/**
 * A public Google Form (docs.google.com/forms/d/e/…/viewform), rebuilt from the live DOM:
 * same nesting, classes, roles, aria-labelledby ids and jsname hooks.
 *
 *  • Text boxes are real inputs WITHOUT name or id; the question is only linked by aria-labelledby.
 *  • Radios, checkboxes and dropdowns are <div role=…>, there is no <input> behind them.
 *  • What the site sends is a set of hidden inputs `entry.N` at the top of the form. They are
 *    written by script when the visible control reports an `input` event or a click.
 *  • A dropdown opens on a click INSIDE it (not on the role=listbox element itself, not on
 *    mousedown), then clones its options into a popup inside the same listbox.
 */
import { htmlPage } from '../../harness/pages.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** items: { key, t: text|email|paragraph|radio|checkbox|list|date, q, help, req, options, other } */
export function gform({ title, about = '', items, page = 1, pages = 1, prior = {}, receipt = true }) {
  let n = 5;
  const id = () => `i${n++}`;
  const names = {};
  const text = (q, ids, type) => `<div class="AgroKb"><div class="rFrNMe k3kHxc RdH0ib yqQS1 zKHdkd" jsname="YPqjbf"><div class="aCsJod oJeWuf"><div class="aXBtI Wic03c"><div class="Xb9hP"><input type="${type}" class="whsOnd zHQkBf" jsname="YPqjbf" autocomplete="off" tabindex="0" aria-labelledby="${ids.h} ${ids.r}" aria-describedby="${ids.d} ${ids.e}" aria-disabled="false"${q.req ? ' required' : ''} data-entry="${q.entry}"><div jsname="LwH6nd" class="ndJi5d snByac" aria-hidden="true">Your answer</div></div></div></div></div></div>`;
  const toggle = (q, o, role, i, len) => {
    const x = id(); id(); id();
    const attr = role === 'radio' ? `class="Od2TWd hYsg7c" data-value="${esc(o)}" aria-posinset="${i + 1}" aria-setsize="${len}"` : `class="uVccjd aiSeRd FXLARc wGQFbe BJHAP oLlshd" data-answer-value="${esc(o)}"`;
    return `<label for="${x}" class="docssharedWizToggleLabeledContainer ${role === 'radio' ? 'ajBQVb' : 'Yri8Nb'}"><div class="bzfPab wFGF8"><div id="${x}" ${attr} aria-label="${esc(o)}" role="${role}" aria-checked="false" tabindex="0" data-entry="${q.entry}"><div class="tick"></div></div><div class="YEVVod"><div class="ulDsOb"><span dir="auto" class="aDTYNe snByac OIC90c">${o}</span></div></div></div></label>`;
  };
  const control = {
    text: (q, ids) => text(q, ids, 'text'),
    email: (q, ids) => text(q, ids, 'email'),
    paragraph: (q, ids) => `<div class="AgroKb"><div class="edhGSc zKHdkd kRy7qc RdH0ib yqQS1" jsname="YPqjbf"><div class="RpC4Ne oJeWuf"><div class="F1pOBe snByac" aria-hidden="true" jsname="LwH6nd">Your answer</div><div class="Pc9Gce Wic03c"><textarea class="KHxj8b tL9Q4c" jsname="YPqjbf" data-rows="1" tabindex="0" aria-label="Your answer"${q.req ? ' required' : ''} dir="auto" aria-labelledby="${ids.h} ${ids.r}" aria-describedby="${ids.d} ${ids.e}" data-entry="${q.entry}"></textarea></div></div></div></div>`,
    radio: (q, ids) => `<div class="oyXaNc"><input type="hidden" name="entry.${q.entry}_sentinel"><div><div class="lLfZXe fnxRtf cNDBpf" aria-labelledby="${ids.h} ${ids.r}" aria-describedby="${ids.d} ${ids.e}"${q.req ? ' aria-required="true"' : ''} role="radiogroup"><span role="presentation" class="H2Gmcc tyNBNd"><div class="SG0AAe">${q.options.map((o, i) => `<div class="nWQGrd zwllIb">${toggle(q, o, 'radio', i, q.options.length)}</div>`).join('')}</div></span></div></div></div>`,
    checkbox: (q, ids) => `<div class="Y6Myld"><input type="hidden" name="entry.${q.entry}_sentinel"><div role="list" aria-labelledby="${ids.h} ${ids.r}" aria-describedby="${ids.d} ${ids.e}">${q.options.map((o, i) => `<div class="eBFwI" role="listitem">${toggle(q, o, 'checkbox', i, 0)}</div>`).join('')}${q.other ? `<div class="eBFwI RVLOe" role="listitem"><div class="pzmVo">${toggle(q, 'Other:', 'checkbox', 0, 0)}<div class="xVfcde"><input type="text" class="Hvn9fb zHQkBf" jsname="YPqjbf" autocomplete="off" tabindex="0" aria-label="Other response" aria-disabled="false" data-entry="${q.entry}.other"></div></div></div>` : ''}</div></div>`,
    list: (q, ids) => {
      const opt = (o, first) => `<div class="MocG8c HZ3kWc mhLiyf LMgvRb${first ? ' KKjvXb DEh1R' : ' OIC90c'}" data-value="${first ? '' : esc(o)}" aria-selected="${!!first}" role="option" tabindex="${first ? 0 : -1}"><span class="vRMGwf oJeWuf">${o}</span></div>`;
      return `<div class="vQES8d"><div role="listbox" jsname="W85ice" aria-expanded="false" class="jgvuAb ybOdnf cGN2le t9kgXb llrsB" aria-describedby="${ids.d} ${ids.e}" aria-labelledby="${ids.h} ${ids.r}"${q.req ? ' aria-required="true"' : ''} data-entry="${q.entry}"><div jsname="LgbsSe" role="presentation"><div class="ry3kXd" jsname="d9BH4c" role="presentation">${opt('Choose', true)}<div class="mbHMhf" role="presentation"></div>${q.options.map((o) => opt(o)).join('')}</div><div class="e2CuFe eU809d" role="presentation"></div></div><div class="OA0qNb ncFHed QXL7Te" jsname="V68bde" role="presentation" style="display:none"></div></div></div>`;
    },
    date: (q, ids) => { const lab = id(); return `<div data-includesyear="true" data-supportsdate="true"><div class="A6uyJd"><div class="o7cIKf" jsname="q7Lpsb" aria-labelledby="${ids.h} ${ids.r}" aria-describedby="${ids.d} ${ids.e}"><div id="${lab}" class="ds3H7c">Date</div><div class="rFrNMe yqQS1" jsname="jPalo"><div class="Xb9hP"><input type="date" class="whsOnd zHQkBf" jsname="YPqjbf" autocomplete="off" tabindex="0" aria-labelledby="${lab}" aria-disabled="false" max="2076-01-01" data-entry="${q.entry}"></div></div></div></div></div>`; },
  };
  const blocks = items.map((it, i) => {
    const q = { ...it, entry: 1000000007 + (page * 100 + i) * 7919 };
    names[q.entry] = { key: q.key, t: q.t };
    const ids = { h: id(), d: id(), e: id(), r: id(), s: id() };
    return `<div class="Qr7Oae" role="listitem"><div jsmodel="CP1oW"><div jsname="WsjYwc" class="geS5n"><div class="z12JJ"><div class="M4DNQ"><div id="${ids.h}" class="HoXoMd D1wxyf RjsPE" role="heading" aria-level="3"${q.req ? ` aria-describedby="${ids.s}"` : ''}><span class="M7eMe">${q.q}</span>${q.req ? `<span class="vnumgf" id="${ids.s}" aria-label="Required question"> *</span>` : ''}</div><div class="gubaDc OIC90c RjsPE" id="${ids.d}">${q.help ?? ''}</div></div></div>${control[q.t](q, ids)}<div jsname="Rfh2Tc" class="SL4Sz" id="${ids.e}" role="alert"></div></div></div></div>`;
  }).join('\n');
  const button = (label, name, cls) => `<div role="button" class="uArJ5e UQuaGc ${cls} QvWxOd" jsname="${name}"${label === 'Submit' ? ' aria-label="Submit"' : ''} tabindex="0"><span class="l4V7wb Fxmcue"><span class="NPEfkd RveJvd snByac">${label}</span></span></div>`;

  return htmlPage(`
<div class="Uc2NEf"><div class="teQAzf"><form action="./formResponse" target="_self" method="POST" id="mG61Hd"><div jsname="o6bZLc"></div>
  <div class="RH5hzf RLS9Fe"><div class="lrKTG"><div class="ahS2Le"><div class="F9yp7e ikZYwf LgNcQe" dir="auto" role="heading" aria-level="1">${title}</div></div>
    <div class="cBGGJ OIC90c">${about}</div><div class="md0UAd" aria-hidden="true" dir="auto">* Indicates required question</div></div>
  <div class="o3Dpx" role="list">${blocks}</div>
  ${receipt ? `<div class="bpxLgf"><label for="i2" class="docssharedWizToggleLabeledContainer"><div class="bzfPab wFGF8"><div id="i2" class="uVccjd aiSeRd" role="checkbox" aria-checked="false" aria-label="Send me a copy of my responses." tabindex="0" data-entry="receipt"><div class="tick"></div></div><span class="aDTYNe">Send me a copy of my responses.</span></div></label></div>` : ''}
  <div class="ThHDze"><div class="DE3NNc CekdCb">${page > 1 ? button('Back', 'GeGHKb', 'l3F1ye') : ''}${page < pages ? button('Next', 'OCpkoe', 'l3F1ye') : button('Submit', 'M2UYVd', 'Y5sE8d VkkpIf')}${button('Clear form', 'X5DuWc', 'kCyAyd l3F1ye')}</div>
    <div class="T2dutf">Never submit passwords through Google Forms.</div></div></div>
  <input type="hidden" name="fvv" value="1"><input type="hidden" name="pageHistory" value="${Array.from({ length: page }, (_, i) => i)}">
  <div style="display:none"><textarea id="g-recaptcha-response" name="g-recaptcha-response"></textarea></div>
</form></div></div>
<script>(${site})(${JSON.stringify(names)}, ${JSON.stringify(prior)})</script>`, { title, head: CSS });
}

const CSS = `<style>.vQES8d{width:260px}.jgvuAb{display:block;position:relative;border:1px solid #dadce0;border-radius:4px}
.MocG8c{height:0;overflow:hidden;opacity:0}.LgbsSeOpen .MocG8c{height:0}.ry3kXd .KKjvXb{height:36px;opacity:1;line-height:36px;padding:0 12px}
.OA0qNb{position:absolute;z-index:9;background:#fff;box-shadow:0 2px 8px #0005;min-width:240px}.OA0qNb .MocG8c{height:32px;opacity:1;line-height:32px;padding:0 12px}
.Od2TWd,.uVccjd{display:inline-block;width:20px;height:20px;border:2px solid #5f6368;margin:4px 12px}.Od2TWd{border-radius:50%}[aria-checked=true]{background:#673ab7}
.bzfPab{display:flex;align-items:center}.uArJ5e{display:inline-block;padding:8px 24px;margin:8px;background:#673ab7;color:#fff;cursor:pointer}</style>`;

/** Runs in the page: the site's own script. */
function site(names, prior) {
  const store = document.querySelector('[jsname="o6bZLc"]');
  const put = (name, values) => {
    store.querySelectorAll('input').forEach((i) => i.name === name && i.remove());
    for (const v of [].concat(values)) store.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value: v }));
  };
  const read = (name) => [...store.querySelectorAll('input')].filter((i) => i.name === name).map((i) => i.value);
  let receipt = false;

  // Text and date boxes report every `input` event.
  document.addEventListener('input', (e) => {
    const n = e.target.dataset?.entry;
    if (!n) return;
    if (e.target.type === 'date') { const [y, m, d] = e.target.value.split('-'); put(`entry.${n}_year`, y || ''); put(`entry.${n}_month`, String(+m || '')); put(`entry.${n}_day`, String(+d || '')); } else if (/other$/.test(n)) put(`entry.${n.replace('.other', '')}.other_option_response`, e.target.value);
    else put(`entry.${n}`, e.target.value);
  });

  const tick = (el) => {
    const n = el.dataset.entry, radio = el.getAttribute('role') === 'radio';
    if (radio) {
      if (el.getAttribute('aria-checked') === 'true') return;
      el.closest('[role=radiogroup]').querySelectorAll('[role=radio]').forEach((r) => r.setAttribute('aria-checked', String(r === el)));
      return put(`entry.${n}`, el.dataset.value);
    }
    const on = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(on));
    if (n === 'receipt') { receipt = on; return; }
    const kept = [...el.closest('[role=list]').querySelectorAll('[role=checkbox][aria-checked=true]')].map((c) => c.dataset.answerValue);
    put(`entry.${n}`, kept);
  };

  // Dropdown: the options shown in the closed box are only for measuring; the popup holds clones.
  const popup = (lb) => lb.querySelector('[jsname=V68bde]');
  const open = (lb) => {
    if (lb.getAttribute('aria-expanded') === 'true') return;
    lb.setAttribute('aria-expanded', 'true');
    popup(lb).replaceChildren(...[...lb.querySelectorAll('[jsname=LgbsSe] [role=option]')].map((o) => o.cloneNode(true)));
    popup(lb).style.display = '';
  };
  const close = (lb) => { lb.setAttribute('aria-expanded', 'false'); popup(lb).style.display = 'none'; popup(lb).replaceChildren(); };
  const pick = (lb, value) => {
    lb.querySelectorAll('[jsname=LgbsSe] [role=option]').forEach((o) => { const on = o.dataset.value === value; o.classList.toggle('KKjvXb', on); o.setAttribute('aria-selected', String(on)); o.tabIndex = on ? 0 : -1; });
    put(`entry.${lb.dataset.entry}`, value);
    close(lb);
  };
  document.addEventListener('click', (e) => {
    const inPopup = e.target.closest('[jsname=V68bde] [role=option]');
    if (inPopup) return pick(inPopup.closest('[role=listbox]'), inPopup.dataset.value);
    const face = e.target.closest('[jsname=LgbsSe]');
    document.querySelectorAll('[role=listbox][aria-expanded=true]').forEach((lb) => { if (!lb.contains(face)) close(lb); });
    if (face) return open(face.closest('[role=listbox]'));
    const box = e.target.closest('[role=radio], [role=checkbox]') ?? e.target.closest('label.docssharedWizToggleLabeledContainer')?.querySelector('[role=radio], [role=checkbox]');
    if (box) return tick(box);
    const btn = e.target.closest('[role=button]')?.getAttribute('jsname');
    if (btn === 'M2UYVd') window.__submitted = (window.__submitted || 0) + 1;
    if (btn === 'OCpkoe') { // Next: the whole form is posted and the server answers with the next section
      const carry = document.createElement('input'); carry.type = 'hidden'; carry.name = 'partialResponse'; carry.value = JSON.stringify(window.__answers()); store.append(carry);
      HTMLFormElement.prototype.submit.call(document.getElementById('mG61Hd'));
    }
  });
  document.addEventListener('keydown', (e) => {
    const lb = e.target.closest?.('[role=listbox]');
    if (!lb) return;
    if (['ArrowDown', ' ', 'Enter'].includes(e.key) && lb.getAttribute('aria-expanded') !== 'true') open(lb);
    if (e.key === 'Escape') close(lb);
  });

  window.__answers = () => {
    const out = { ...prior, copyOfResponses: receipt ? 'yes' : '' };
    for (const [n, { key, t }] of Object.entries(names)) {
      if (t === 'date') { const [y, m, d] = ['year', 'month', 'day'].map((p) => read(`entry.${n}_${p}`)[0] || ''); out[key] = y ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : ''; } else { const v = read(`entry.${n}`); out[key] = v.length > 1 ? v : v[0] ?? ''; }
    }
    return out;
  };
}

/** Real mouse and keyboard, for human(): answers = { key: value | [values] }. */
export async function byHand(page, items, answers) {
  const blocks = await page.$$('.Qr7Oae');
  for (const [i, q] of items.entries()) {
    const want = answers[q.key];
    if (want == null) continue;
    const box = blocks[i];
    if (['text', 'email', 'paragraph'].includes(q.t)) { await (await box.$('input, textarea')).click(); await page.keyboard.type(want); } else if (q.t === 'date') { await (await box.$('input')).focus(); const [y, m, d] = want.split('-'); await page.keyboard.type(`${m}${d}${y}`); } else if (q.t === 'list') {
      await (await box.$('[jsname=LgbsSe]')).click();
      await (await box.$(`[jsname=V68bde] [data-value="${want}"]`)).click();
    } else for (const v of [].concat(want)) await (await box.$(`[role][aria-label="${v}"]`)).click();
  }
}
