/**
 * Single controls, the way real job boards draw them. Each row is filled by the
 * extension's own code in real Chrome.
 *
 * Row: { name, html, js, pick, answer, value, state, within, status }
 *   js      the page's script (runs before anything is filled); `ask(ms)` waits, `$` is querySelector
 *   pick    which question of the snippet to fill (label regex; default: the first)
 *   answer  what the applicant would say: a text, true/false, a date { y, m, d }, or nothing: then the profile answers
 *   value   what the control must show afterwards (string, regex or a list of texts)
 *   state   JavaScript expression: what the page itself recorded (`want` must equal it)
 *   within  at most this many milliseconds
 *   again   status when the same answer is filled a second time
 *   review  what the applicant is told to check (regex)
 */
import { appPage, libPage } from '../harness/pages.mjs';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const row = (t) => `<div role="option" class="opt" style="height:24px">${t}</div>`;
/** A date box that keeps nothing but digits and slashes. */
const DIGITS = `$('#d').oninput = (e) => { e.target.value = e.target.value.replace(/[^\\d/]/g, ''); };`;

/** Workday's search box with chips: opens on a click, searches only when Enter is pressed. */
const prompt = (id, label, chosen = []) => `<div data-automation-id="formField-${id}"><label for="${id}">${label}</label>
  <div data-automation-id="multiSelectContainer" data-uxi-widget-type="multiselect" id="box-${id}" tabindex="-1"><div data-automation-id="multiselectInputContainer">
  <ul role="listbox" data-automation-id="selectedItemList" aria-label="items selected">${chosen.map((c) => `<li role="presentation" data-automation-id="menuItem"><div role="option" aria-selected="false" data-automation-id="selectedItem" title="${c}" aria-label="${c}, press delete to clear value." style="height:20px"><p data-automation-id="promptOption" data-automation-label="${c}">${c}</p></div></li>`).join('')}</ul>
  <input id="${id}" placeholder="Search" autocomplete="off" data-uxi-widget-type="selectinput"></div></div></div>`;
const promptScript = (id, items, first = 40) => `
  const box = $('#box-${id}'), input = $('#${id}'), chips = box.querySelector('ul'), ITEMS = ${JSON.stringify(items)};
  let pop = null, enter = false;
  const close = () => { pop?.remove(); pop = null; input.value = ''; };
  const take = (t) => { chips.innerHTML = '<li role="presentation" data-automation-id="menuItem"><div role="option" data-automation-id="selectedItem" title="' + t + '" style="height:20px"><p data-automation-id="promptOption" data-automation-label="' + t + '">' + t + '</p></div></li>'; window.chosen = t; close(); };
  const show = async (list) => { await ask(150); pop?.remove(); pop = document.createElement('div'); pop.setAttribute('data-automation-widget', 'wd-popup'); pop.style.cssText = 'position:absolute;top:200px;left:300px;width:240px;background:#fff';
    pop.innerHTML = '<div role="listbox">' + list.map((t) => '<div role="option" data-automation-id="menuItem" style="height:22px"><div data-automation-id="promptOption" data-automation-label="' + t + '">' + t + '</div></div>').join('') + '</div>';
    pop.addEventListener('click', (e) => { const p = e.target.closest('[role=option]'); if (p) take(p.textContent); }); document.body.append(pop); };
  box.addEventListener('click', () => { if (!pop) show(ITEMS.slice(0, ${first})); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enter = true; } });
  input.addEventListener('keyup', async (e) => { if (e.key !== 'Enter' || !enter) return; enter = false; window.searches = (window.searches ?? 0) + 1;
    const hits = ITEMS.filter((t) => t.toLowerCase().includes(input.value.toLowerCase())); if (hits.length === 1) { await ask(150); take(hits[0]); } else show(hits.length ? hits.slice(0, 50) : []); });`;
/** The same box for several answers; what isn't found is said in the title of the popup, above the old list. */
const manyScript = (id, items) => `
  const box = $('#box-${id}'), input = $('#${id}'), chips = box.querySelector('ul'), ITEMS = ${JSON.stringify(items)}; window.chosen = [];
  let pop = null, enter = false;
  const take = (t) => { if (!window.chosen.includes(t)) window.chosen.push(t); chips.innerHTML = window.chosen.map((c) => '<li role="presentation" data-automation-id="menuItem"><div role="option" data-automation-id="selectedItem" title="' + c + '" style="height:20px"><div data-automation-id="DELETE_charm">×</div><p data-automation-id="promptOption" data-automation-label="' + c + '">' + c + '</p></div></li>').join(''); };
  const show = async (list, title) => { await ask(120); if (!pop) { pop = document.createElement('div'); pop.style.cssText = 'position:absolute;top:200px;left:300px;width:240px;background:#fff'; document.body.append(pop); }
    pop.innerHTML = (title ? '<div>' + title + '</div>' : '') + '<div role="listbox">' + list.map((t) => '<div role="option" data-automation-id="menuItem" style="height:22px"><div data-automation-id="promptOption" data-automation-label="' + t + '">' + t + '</div></div>').join('') + '</div>'; };
  document.addEventListener('click', (e) => { const p = pop?.contains(e.target) && e.target.closest('[role=option]'); if (p) take(p.textContent); });
  box.addEventListener('click', () => { if (!pop) show(ITEMS); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enter = true; } });
  input.addEventListener('keyup', (e) => { if (e.key !== 'Enter' || !enter) return; enter = false; window.searches = (window.searches ?? 0) + 1;
    const q = input.value.toLowerCase(), hits = ITEMS.filter((t) => t.toLowerCase().includes(q)); hits.length ? show(hits, q && 'Search Results (' + hits.length + ')') : show(ITEMS, 'No matches found'); });`;
const SCHOOLS = [...Array.from({ length: 60 }, (_, i) => `Aberdeen College ${i + 1}`), 'University of Texas at Arlington', 'University of Texas at Austin', 'University of Texas at Dallas', 'Utah State University'];

const SOURCES = ['Company website', 'Employee referral', 'Glassdoor', 'LinkedIn', 'Other'];
const optionsOf = (list, none = '---') => `<option value="">${none}</option>${list.map((t, i) => `<option value="${i + 1}">${t}</option>`).join('')}`;
/** A list drawn for a hidden one, without a role anywhere. `hears`: the event after which it looks at the hidden one again, if there is one · `around`: the hidden one stands inside of it. */
const drawnFor = (select, { looks, hears = '', around = false }) => `{ const s = $('${select}'), box = document.createElement('div');
  box.className = '${looks}'; box.tabIndex = 0; box.style.cssText = 'width:240px;border:1px solid #999';
  box.innerHTML = '<a><span></span></a><ul hidden>' + [...s.options].map((o, i) => '<li data-i="' + i + '">' + o.textContent + '</li>').join('') + '</ul>';
  const ul = box.querySelector('ul'), draw = () => { box.querySelector('span').textContent = s.selectedOptions[0]?.textContent ?? ''; };
  s.style.display = 'none'; s.after(box); ${around ? 'box.prepend(s);' : ''} draw();
  box.onclick = (e) => { const li = e.target.closest('li'); if (li) { s.selectedIndex = li.dataset.i; draw(); } ul.hidden = !!li || !ul.hidden; };
  ${hears ? `s.addEventListener('${hears}', draw);` : ''} }`;

/** Choices that are always open, drawn by a real library: `draw` is JSX with t (each choice), v (chosen) and set. */
const DEGREES = ['High School Diploma', "Bachelor's Degree", "Master's Degree", 'Doctorate'], SPOKEN = ['Dutch', 'English', 'French', 'Spanish'];
const openChoices = (imports, draw, [label, list, none = 'null']) => () => appPage(`import React, { useMemo, useState } from 'react'; import { createRoot } from 'react-dom/client'; ${imports}
  const LIST = ${JSON.stringify(list)}, look = (on) => ({ padding: 4, background: on ? '#cdf' : '#fff' });
  function Choices() { const [v, set] = useState(${none}); window.chosen = v; return ${draw}; }
  createRoot(document.getElementById('root')).render(<form><div><label htmlFor="fn">First name</label><input id="fn" /></div><div><p id="q">${label}</p><Choices /></div></form>);`);
const SPEAKS = ['Which languages do you speak?', SPOKEN, '[]'];

const VISA = 'Will you now or in the future require visa sponsorship?';
/** "Yes" and "No" as plain buttons without any word about their state. `preset`: chosen from the start; `look`: how the page shows the chosen one. */
const pair = (q, id = 'p') => `<div class="field"><p>${q}</p><div id="${id}" class="flex"></div></div>`;
const LOOKS = {
  class: `b.className = on ? 'rounded bg-slate-900 text-white' : 'rounded border bg-white text-slate-900';`,
  style: `b.style.background = on ? 'rgb(15, 23, 42)' : 'white'; b.style.color = on ? 'white' : 'black';`,
  around: `b.parentNode.className = on ? 'opt opt--on' : 'opt';`,
  nothing: '',
};
const pairScript = ({ id = 'p', preset = '', look = 'class' } = {}) => `{ const box = $('#${id}'); let v = '${preset}'; window.presses ??= []; window.said ??= {};
  const draw = () => { window.said['${id}'] = v; for (const b of box.querySelectorAll('button')) { const on = b.dataset.o === v; ${LOOKS[look]} } };
  for (const o of ['Yes', 'No']) { const wrap = document.createElement('div'), b = document.createElement('button'); b.type = 'button'; b.dataset.o = o; b.innerHTML = '<span>' + o + '</span>';
    b.onclick = () => { window.presses.push(o); v = v === o ? '' : o; draw(); }; wrap.append(b); box.append(wrap); }
  draw(); }`;

/** An amount in the number box of a library. */
const number = (names, jsx, from) => () => appPage(`import React from 'react'; import { createRoot } from 'react-dom/client'; import { ${names} } from '${from}';
  createRoot(document.getElementById('root')).render(<form>${jsx.includes('<Label>') ? '' : '<label htmlFor="a">Desired salary</label>'}${jsx}</form>);`);

const REACT = `import React, { useState } from 'react'; import { createRoot } from 'react-dom/client';`, DRAW = `window.skills = []; createRoot(document.getElementById('root')).render`;
/** A tag box the way most React pages make their own. keys: what ends a skill; cuts: it cuts the text at a comma; max: it takes no more. */
const tagBox = ({ keys, cuts = false, max = 99, hint = '', placeholder = '', cls = 'box' }) => () => appPage(`${REACT} function Skills() { const [tags, set] = useState([]), [text, setText] = useState(''); window.skills = tags; window.typed = () => text;
  const add = (t) => { if (!t || tags.length >= ${max} || tags.includes(t)) return; set([...tags, t]); setText(''); };
  return <div><label htmlFor="s">Skills</label><div className="${cls}">{tags.map((t) => <span className="rounded" key={t}>{t}<button type="button" aria-label={'Remove ' + t} onClick={() => set(tags.filter((x) => x !== t))}>x</button></span>)}<input id="s" value={text} placeholder="${placeholder}" onChange={(e) => { const v = e.target.value; ${cuts ? `v.endsWith(',') ? add(v.slice(0, -1).trim()) : setText(v)` : 'setText(v)'}; }} onKeyDown={(e) => { if (${JSON.stringify(keys)}.includes(e.key)) { e.preventDefault(); add(text.trim()); } }} /></div>${hint && `<small>${hint}</small>`}</div>; }
  createRoot(document.getElementById('root')).render(<Skills />);`);
const tags = { value: 'SQL, Python, Tableau, dbt', state: `[window.skills, window.typed?.() ?? '']`, want: [['SQL', 'Python', 'Tableau', 'dbt'], ''], review: '', again: 'as-is' };

export const CONTROLS = [
  {
    name: 'Workday: a school far down the list is searched with Enter, without waiting for a list that never changes',
    html: prompt('school', 'School or University'), js: promptScript('school', SCHOOLS),
    answer: 'University of Texas at Austin', value: 'University of Texas at Austin', state: 'window.chosen', within: 1900,
  },
  {
    name: 'Workday: chips in other boxes are no open list to wait for',
    html: `${prompt('skills', 'Type to Add Skills', ['SQL', 'Python'])}${prompt('field', 'Field of Study')}`, js: promptScript('field', ['Accounting', 'Biology', 'Statistics', 'Zoology']),
    pick: /^Field of Study/, answer: 'Statistics', value: 'Statistics', state: 'window.chosen', within: 1000,
  },
  {
    name: 'Workday: skills the list does not have are passed over quickly',
    html: prompt('skills', 'Type to Add Skills'), js: manyScript('skills', ['Airflow', 'Excel', 'Python', 'Ruby', 'SQL', 'Tableau']),
    answer: ['SQL', 'dbt', 'Looker', 'Python'], value: 'SQL, Python', state: 'window.chosen', want: ['SQL', 'Python'], within: 3000,
  },
  {
    name: 'a list of categories: the answer is one level down',
    html: `<label for="src">How did you hear about us?</label><input id="src" role="combobox" aria-expanded="false" aria-controls="cats" autocomplete="off"><div id="cats" role="listbox" hidden style="width:220px;background:#fff"></div>`,
    js: `const TREE = { 'Agency': ['Recruiting Agency'], 'Company Website': ['Acme Careers Site'], 'Job Board': ['Glassdoor', 'Indeed', 'LinkedIn', 'Monster'], 'Social Media': ['Facebook', 'Instagram'] };
      const input = $('#src'), list = $('#cats'), draw = (rows, more) => { list.innerHTML = rows.map((t) => '<div role="option" style="height:24px">' + t + (more ? ' ›' : '') + '</div>').join(''); list.hidden = false; input.setAttribute('aria-expanded', 'true'); };
      input.addEventListener('click', () => draw(Object.keys(TREE), true));
      list.addEventListener('click', async (e) => { const o = e.target.closest('[role=option]'); if (!o) return; const t = o.textContent.replace(' ›', ''); if (TREE[t]) { await ask(180); draw(TREE[t]); } else { window.chosen = input.value = t; list.hidden = true; input.setAttribute('aria-expanded', 'false'); } });`,
    value: 'LinkedIn', state: 'window.chosen', within: 2600,
  },
  {
    name: 'a list of categories without ours: the search finds it',
    html: prompt('source', 'How did you hear about us?'),
    js: `const TREE = { 'Agency': ['Recruiting Agency'], 'Job Board': ['Glassdoor', 'Monster'], 'Social Media': ['Facebook', 'LinkedIn', 'X (Twitter)'] };
      const box = $('#box-source'), input = $('#source'), chips = box.querySelector('ul'); let pop = null, enter = false;
      const take = (t) => { chips.innerHTML = '<li data-automation-id="menuItem"><div role="option" data-automation-id="selectedItem" style="height:20px"><p data-automation-id="promptOption" data-automation-label="' + t + '">' + t + '</p></div></li>'; window.chosen = t; pop.remove(); pop = null; input.value = ''; };
      const show = async (list, title = '') => { await ask(120); if (!pop) { pop = document.createElement('div'); pop.style.cssText = 'position:absolute;top:200px;left:300px;width:240px;background:#fff'; document.body.append(pop); }
        pop.innerHTML = '<div>' + title + '</div><div role="listbox">' + list.map((t) => '<div role="option" data-automation-id="menuItem" style="height:22px"><div data-automation-id="promptOption" data-automation-label="' + t + '">' + t + '</div></div>').join('') + '</div>'; };
      document.addEventListener('click', (e) => { const o = pop?.contains(e.target) && e.target.closest('[role=option]'); if (!o) return; TREE[o.textContent] ? show(TREE[o.textContent], o.textContent) : take(o.textContent); });
      box.addEventListener('click', () => { if (!pop) show(Object.keys(TREE)); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enter = true; } });
      input.addEventListener('keyup', (e) => { if (e.key !== 'Enter' || !enter) return; enter = false; const q = input.value.toLowerCase(), hits = Object.values(TREE).flat().filter((t) => t.toLowerCase().includes(q)); hits.length === 1 && q ? take(hits[0]) : hits.length ? show(hits, 'Search Results') : show(Object.keys(TREE), 'No matches found'); });`,
    value: 'LinkedIn', state: 'window.chosen', within: 4500,
  },
  {
    name: 'ADP: a list drawn in a shadow root, its button has no aria-haspopup and no text',
    html: `<div>State<span>*</span></div><x-select id="st"></x-select>`,
    js: `customElements.define('x-select', class extends HTMLElement { connectedCallback() { const r = this.attachShadow({ mode: 'open' });
        r.innerHTML = '<style>.hidden{display:none}.t{border:1px solid;width:200px;height:30px}.opt{display:block;height:24px}</style><label id="label" style="position:absolute;clip:rect(0 0 0 0)">State</label><div class="combo"><div class="t" role="button" tabindex="0" aria-expanded="false" aria-labelledby="label selected-label"><span></span><i aria-hidden="true">▾</i></div><div class="pane hidden"><div role="listbox" id="listbox"></div></div></div>';
        const t = r.querySelector('.t'), pane = r.querySelector('.pane'), box = r.querySelector('#listbox');
        t.onclick = async () => { t.setAttribute('aria-expanded', 'true'); pane.classList.remove('hidden'); box.setAttribute('aria-busy', 'true'); await ask(250); box.removeAttribute('aria-busy'); box.innerHTML = ['Alabama', 'Alaska', 'Tennessee', 'Texas', 'Utah'].map((s) => '<span class="opt" role="option">' + s + '</span>').join(''); };
        box.onclick = async (e) => { const o = e.target.closest('[role=option]'); if (!o) return; t.querySelector('span').textContent = window.chosen = o.textContent; await ask(90); pane.classList.add('hidden'); t.setAttribute('aria-expanded', 'false'); }; } });`,
    value: 'Texas', state: 'window.chosen', within: 1500,
  },
  {
    name: 'a phone box that swallows typed keys and only understands pasting',
    html: `<label for="ph">Mobile phone</label><input id="ph" type="tel" autocomplete="off">`,
    js: `const i = $('#ph'); let kept = ''; i.addEventListener('keydown', (e) => e.preventDefault()); i.addEventListener('beforeinput', (e) => e.preventDefault());
      const draw = () => { i.value = kept; }; i.addEventListener('input', () => setTimeout(draw, 0)); i.addEventListener('blur', draw);
      i.addEventListener('paste', (e) => { e.preventDefault(); kept = (e.clipboardData.getData('text/plain').match(/\\d/g) ?? []).join('').replace(/^1(?=\\d{10})/, ''); window.chosen = kept; draw(); });`,
    value: '5125550143', state: 'window.chosen',
  },
  {
    name: 'a phone box that shows typed digits but only records pasted ones',
    html: `<label for="ph">Mobile phone</label><input id="ph" type="tel" autocomplete="off">`,
    js: `const i = $('#ph'); i.addEventListener('keydown', (e) => { if (e.key !== 'Tab') e.preventDefault(); });
      i.addEventListener('paste', (e) => { e.preventDefault(); const d = e.clipboardData.getData('text/plain').replace(/[^0-9]/g, ''); window.chosen = d; i.value = '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); });`,
    value: '(512) 555-0143', state: 'window.chosen', want: '5125550143',
  },
  {
    name: 'tags: every word becomes a chip, and the chips are the answer',
    html: `<label for="sk">Skills</label><div class="react-tagsinput"><span id="tags"><input id="sk" class="react-tagsinput-input" placeholder="Type a skill and press enter"></span></div>`,
    js: `const i = $('#sk'); window.chosen = []; const add = () => { const t = i.value.trim(); if (!t) return; window.chosen.push(t); const s = document.createElement('span'); s.className = 'react-tagsinput-tag'; s.innerHTML = t + '<a class="react-tagsinput-remove"></a>'; $('#tags').insertBefore(s, i); i.value = ''; };
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && i.value.trim()) { e.preventDefault(); add(); } }); i.addEventListener('blur', add);`,
    answer: ['SQL', 'Python', 'dbt'], value: 'SQL, Python, dbt', state: 'window.chosen', want: ['SQL', 'Python', 'dbt'], again: 'as-is',
  },
  {
    name: 'a currency list beside the amount',
    html: `<fieldset><legend>Expected salary</legend><input id="a" aria-label="Amount" inputmode="numeric"><select id="c" aria-label="Currency"><option value="EUR">EUR</option><option disabled aria-hidden="true">──────</option>${['CHF', 'GBP', 'SEK', 'USD', 'ZAR'].map((c) => `<option value="${c}">${c}</option>`).join('')}</select><select id="p" aria-label="Payment period"><option value="YEARLY">per year</option><option value="MONTHLY">per month</option></select></fieldset>`,
    pick: /^Currency/, value: 'USD', state: `document.querySelector('#c').value`,
  },
  {
    name: 'a list that is always open somewhere else on the page does not slow a dropdown down',
    html: `<div role="listbox" aria-label="Departments">${['Sales', 'Finance', 'Legal'].map(row).join('')}</div>
      <label id="l1">Degree</label><button type="button" id="deg" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="l1 deg">Select…</button><div id="pop" role="listbox" hidden style="width:200px">${["Bachelor's Degree", "Master's Degree", 'Doctorate'].map(row).join('')}</div>`,
    js: `$('#deg').onclick = () => { $('#pop').hidden = false; $('#deg').setAttribute('aria-expanded', 'true'); }; $('#pop').onclick = (e) => { const o = e.target.closest('[role=option]'); if (!o) return; $('#deg').textContent = window.chosen = o.textContent; $('#pop').hidden = true; $('#deg').setAttribute('aria-expanded', 'false'); };`,
    pick: /^Degree/, answer: "Master's Degree", value: "Master's Degree", state: 'window.chosen', within: 700,
  },
  // One tag for each skill, wherever the box says that it makes tags; and none of it where it doesn't
  { ...tags, name: 'tags: "Press Enter after each skill" stands under the box', page: tagBox({ keys: ['Enter'], hint: 'Press Enter after each skill' }) },
  { ...tags, name: 'tags: "Add up to 10 skills, press Enter to add each one"', page: tagBox({ keys: ['Enter'], hint: 'Add up to 10 skills, press Enter to add each one', placeholder: 'e.g. Excel' }) },
  { ...tags, name: 'tags: the box says nothing, and takes a comma', page: tagBox({ keys: ['Enter', ','] }) },
  { ...tags, name: 'tags: the box says nothing, and cuts at a comma', page: tagBox({ keys: [], cuts: true }) },
  { ...tags, name: 'tags: only the class of the box says it', page: tagBox({ keys: ['Enter'], cls: 'tags-input' }) },
  { ...tags, name: 'tags: jQuery tagsInput listens to keypress', html: `<label for="sk">Skills</label><div class="tagsinput"><div id="add"><input id="sk"></div></div>`,
    js: `const i = $('#sk'); window.skills = []; window.typed = () => i.value; i.onkeypress = (e) => { if (e.which !== 44 && e.which !== 13) return; e.preventDefault(); const t = i.value.trim(); i.value = ''; if (!t) return; window.skills.push(t); const s = document.createElement('span'); s.className = 'tag'; s.innerHTML = '<span>' + t + '&nbsp;&nbsp;</span><a href="#">x</a>'; $('#add').before(s); };` },
  { ...tags, name: 'tags: a box that knows the comma by the number of its key', html: `<label for="sk">Skills</label><div class="tags-input"><input id="sk"></div>`,
    js: `const i = $('#sk'); window.skills = []; window.typed = () => i.value; i.onkeydown = (e) => { if (e.keyCode !== 188 || !i.value) return; e.preventDefault(); window.skills.push(i.value); const s = document.createElement('span'); s.className = 'tag'; s.textContent = i.value; i.before(s); i.value = ''; };` },
  { ...tags, name: 'tags: Ark UI', page: () => appPage(`${REACT} import { TagsInput } from '@ark-ui/react/tags-input'; ${DRAW}(<TagsInput.Root onValueChange={(d) => { window.skills = d.value; }}><TagsInput.Label>Skills</TagsInput.Label><TagsInput.Context>{(api) => <><TagsInput.Control>{api.value.map((t, i) => <TagsInput.Item key={i} index={i} value={t}><TagsInput.ItemPreview><TagsInput.ItemText>{t}</TagsInput.ItemText><TagsInput.ItemDeleteTrigger>×</TagsInput.ItemDeleteTrigger></TagsInput.ItemPreview><TagsInput.ItemInput /></TagsInput.Item>)}</TagsInput.Control><TagsInput.Input placeholder="Add a skill" /></>}</TagsInput.Context></TagsInput.Root>);`) },
  { ...tags, name: 'tags: Select2 that takes new words', page: () => libPage({ css: ['select2/dist/css/select2.css'], scripts: ['jquery/dist/jquery.js', 'select2/dist/js/select2.full.js'], body: '<div><label for="sk">Skills</label><select id="sk" multiple></select></div><p>More questions below</p>', js: `$('#sk').select2({ width: 400, tags: true, placeholder: 'Type a skill and press enter' }).on('change', () => { window.skills = $('#sk').val(); }); window.typed = () => $('.select2-search__field').val();` }) },
  { ...tags, name: 'tags: MUI Autocomplete without a list', page: () => appPage(`${REACT} import Autocomplete from '@mui/material/Autocomplete'; import TextField from '@mui/material/TextField'; ${DRAW}(<Autocomplete multiple freeSolo id="s" options={[]} onChange={(e, v) => { window.skills = v; }} renderInput={(p) => <TextField {...p} label="Skills" placeholder="Add skills" />} />);`), within: 4000 },
  { ...tags, name: 'tags: Choices.js on a text box', page: () => libPage({ css: ['choices.js/public/assets/styles/choices.css'], scripts: ['choices.js/public/assets/scripts/choices.js'], body: '<label for="s">Skills</label><input id="s" type="text" placeholder="Add skills">', js: `const c = new Choices('#s', { removeItemButton: true }); Object.defineProperty(window, 'skills', { get: () => c.getValue(true) });` }), within: 4000 },
  { ...tags, name: 'tags: no more than the box takes', page: tagBox({ keys: ['Enter'], max: 3, placeholder: 'Type a skill and press Enter' }), value: 'SQL, Python, Tableau', want: [['SQL', 'Python', 'Tableau'], ''], review: 'Shortened to fit. Please check.' },
  { ...tags, name: 'tags: no more than the box says', page: tagBox({ keys: ['Enter'], hint: 'Up to 2 skills. Press Enter after each one.' }), value: 'SQL, Python', want: [['SQL', 'Python'], ''], review: 'Shortened to fit. Please check.' },
  { ...tags, name: 'tags: a box that makes none is left empty, and listed', html: '<label for="sk">Skills</label><div class="tags-input"><input id="sk" placeholder="Type a skill and press Enter"></div>', js: `window.skills = []; window.typed = () => $('#sk').value;`, status: 'failed', value: '', want: [[], ''], again: undefined, why: 'This box takes one skill at a time. Please add them yourself.' },
  ...[['a plain box', '', ''], ['a plain box, "separated by commas"', '', '<small>Please list your skills, separated by commas</small>'], ['a plain box, "separated by commas" in it', 'placeholder="SQL, Excel (separated by commas)"', '']].map(([name, attrs, hint]) => ({ ...tags, name: `tags: ${name}`, html: `<div><label for="sk">Skills</label><input id="sk" name="skills" ${attrs}>${hint}</div>`, js: `window.skills = []; window.typed = () => $('#sk').value;`, value: 'SQL, Python, Tableau, dbt', want: [[], 'SQL, Python, Tableau, dbt'] })),
  { ...tags, name: 'tags: Enter goes to the next question here, and is never pressed', html: `<div id="q"><label for="sk">Skills</label><input id="sk"><div><button type="button">OK</button> <span>press <b>Enter ↵</b></span></div></div>`, js: `window.skills = []; window.typed = () => $('#sk')?.value; for (const t of ['keydown', 'keypress']) document.addEventListener(t, (e) => { if (e.key === 'Enter') $('#q').remove(); });`, value: 'SQL, Python, Tableau, dbt', want: [[], 'SQL, Python, Tableau, dbt'] },
  {
    name: 'SmartRecruiters: a search whose rows are drawn two shadow roots below their list',
    html: `<x-auto></x-auto>`,
    js: `const def = (tag, draw) => customElements.define(tag, class extends HTMLElement { connectedCallback() { if (!this.shadowRoot) draw(this, this.attachShadow({ mode: 'open' })); } });
      def('x-item', (h, r) => { r.innerHTML = '<div role="option" aria-selected="false" style="height:24px"><slot></slot></div>'; });
      def('x-option', (h, r) => { r.innerHTML = '<x-item><slot></slot></x-item>'; });
      def('x-input', (h, r) => { r.innerHTML = '<label for="city">City</label><input id="city" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="menu-city" autocomplete="off">'; });
      def('x-auto', (h, r) => { r.innerHTML = '<x-input></x-input><div id="menu-city" role="listbox" hidden style="width:260px"></div>';
        const input = r.querySelector('x-input').shadowRoot.querySelector('input'), menu = r.querySelector('#menu-city'); let timer;
        const show = (on) => { menu.hidden = !on; input.setAttribute('aria-expanded', String(on)); };
        const search = () => { const q = input.value.toLowerCase().split(',')[0]; if (q.length < 3) return show(false);
          const hits = ['Austin, AR, US', 'Austin, MN, US', 'Austin, TX, US', 'Austintown, OH, US', 'Dallas, TX, US'].filter((t) => t.toLowerCase().includes(q)).concat('Cannot find your city? Click here to fill in manually');
          menu.replaceChildren(...hits.map((t) => { const o = document.createElement('x-option'); o.innerHTML = '<div>' + t + '</div>'; o.onclick = () => { window.chosen = input.value = t; show(false); }; return o; })); show(true); };
        input.addEventListener('input', () => { window.chosen = ''; clearTimeout(timer); timer = setTimeout(search, 300); });
        input.addEventListener('blur', () => setTimeout(() => { if (!window.chosen) input.value = ''; show(false); }, 180)); });`,
    value: 'Austin, TX, US', state: 'window.chosen', within: 1300,
  },
  {
    name: 'SmartRecruiters: a job title nobody else has is typed, without searching for it again and again',
    html: `<label for="t">Title</label><input id="t" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="menu-t" autocomplete="off"><div id="menu-t" role="listbox" hidden></div>`,
    js: `const input = $('#t'); let timer; input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(async () => { await ask(150); $('#menu-t').replaceChildren(); $('#menu-t').hidden = true; }, 300); });`,
    answer: 'Senior Data Analyst', value: 'Senior Data Analyst', within: 4500,
  },
  {
    name: 'Taleo: the job you still have ends "To Present", which stands among the years',
    html: `<h2>Employment History</h2><div role="group" aria-label="Employment History"><div><label for="c">Company Name</label><input id="c" name="company"></div>
      <div><label>Date To</label><div><select aria-label="Date To" title="Date To Month" name="dateTo_month"><option value="">Please select</option>${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select>
      <select aria-label="dateTo_year" name="dateTo_year"><option value="">Please select</option><option value="9000">To Present</option><option>2026</option><option>2025</option><option>2021</option></select></div></div></div>`,
    js: `$('[name=dateTo_year]').onchange = (e) => { $('[name=dateTo_month]').disabled = e.target.value === '9000'; };`,
    pick: /^Date To/, state: `document.querySelector('[name=dateTo_year]').value`, want: '9000',
  },
  {
    name: 'JobScore: the job you still have, "pres" in a list of years called "End"',
    html: `<h3>Work Experience</h3><div data-context="experience-row"><input name="employer" placeholder="Employer"><select name="position_start_date"><option value="">Start</option><option>2026</option><option>2021</option></select><select name="position_end_date"><option value="">End</option><option value="to_present">pres</option><option>2026</option><option>2025</option><option>2021</option></select><input name="title" placeholder="Title"></div>`,
    pick: /^End/, state: `document.querySelector('[name=position_end_date]').value`, want: 'to_present', again: 'as-is',
  },
  {
    name: 'Taleo: a panel of check boxes behind a text box, kept only by its Save button',
    html: `<div><label for="lang">Language(s) Spoken</label>
      <div id="panel" style="display:none;position:fixed;inset:40px;background:#fff"><a href="#" class="x" aria-label="Close"></a><h3>Language(s) Spoken</h3><a href="#" id="all">Select all</a>
      <div>${['English', 'Spanish', 'French', 'Mandarin', 'Portuguese', 'Other'].map((t, i) => `<div class="row"><div class="checkbox"><input type="checkbox" value="${i}" name="lang"><label> ${t} </label></div></div>`).join('')}</div>
      <div><a id="save" class="btn" href="#">Save</a> <button type="button" id="cancel">Cancel</button></div></div>
      <div class="input-group"><input type="text" id="lang" name="lang_total" tabindex="-1" placeholder="Select All That Apply..."><span><button type="button" aria-label="Language(s) Spoken">▾</button></span></div></div>`,
    js: `const panel = $('#panel'), box = $('#lang'), ticked = () => [...panel.querySelectorAll('input:checked')].map((b) => b.parentElement.textContent.trim()).join(', '); window.ticked = ticked; window.open_ = () => panel.style.display !== 'none';
      $('.input-group').onclick = (e) => { e.preventDefault(); panel.style.display = 'block'; };
      for (const row of panel.querySelectorAll('.row')) row.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); const b = row.querySelector('input'); setTimeout(() => { b.checked = !b.checked; }); });
      $('#save').onclick = (e) => { e.preventDefault(); box.value = ticked(); panel.style.display = 'none'; };
      $('#cancel').onclick = () => { panel.style.display = 'none'; };`,
    pick: /^Language/, value: 'English, Spanish', state: `window.ticked()`, want: 'English, Spanish', after: `!window.open_()`, again: 'as-is',
  },
  {
    name: 'Phenom: a list shows its old value again at once and takes the new one a moment later',
    html: `<div><label for="st">State</label><select id="st"><option value="">Select an option</option><option value="CA">California</option><option value="TX">Texas</option></select></div>`,
    js: `const box = $('#st'); window.kept = ''; box.addEventListener('change', () => { const v = box.value; box.value = window.kept; setTimeout(() => { window.kept = v; box.innerHTML = box.innerHTML; box.value = v; }, 160); });`,
    answer: 'Texas', value: 'Texas', state: `window.kept`, want: 'TX', again: 'as-is',
  },
  {
    name: 'a list that puts its old value back is not called filled',
    html: `<div><label for="st">State</label><select id="st"><option value="">Select an option</option><option value="CA">California</option><option value="TX">Texas</option></select></div>`,
    js: `const box = $('#st'); box.addEventListener('change', () => { setTimeout(() => { box.value = ''; }); });`,
    answer: 'Texas', value: '', status: 'failed', state: `document.querySelector('#st').value`, want: '',
  },
  // A list drawn for a hidden one
  {
    name: 'jQuery UI: the drawn list shows the answer as well, and the page is told',
    page: () => libPage({ css: ['jquery-ui-dist/jquery-ui.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js'],
      body: `<div><label for="s">How did you hear about us?</label><select id="s">${optionsOf(SOURCES)}</select></div>`, js: `jQuery('#s').selectmenu({ width: 340, change: (e, { item }) => { window.told = item.label; } });` }),
    answer: 'LinkedIn', value: 'LinkedIn', state: `[document.querySelector('.ui-selectmenu-text').textContent, window.told]`, want: ['LinkedIn', 'LinkedIn'], again: 'as-is', after: `!document.querySelector('.ui-selectmenu-open')`,
  },
  ...[
    ['it doesn’t look at the hidden one again', { looks: 'nice-select' }], ['the hidden one stands inside of it', { looks: 'SumoSelect', around: true }],
    ['a wrapper with nothing but these two', { looks: 'custom-select', around: true }], ['Chosen before version 1', { looks: 'chzn-container chzn-container-single', hears: 'liszt:updated' }],
  ].map(([what, how]) => ({
    name: `a drawn list shows the answer as well: ${what}`,
    html: `<div><label for="s">How did you hear about us?</label><div><select id="s">${optionsOf(SOURCES)}</select></div></div>`, js: drawnFor('#s', how),
    answer: 'LinkedIn', value: 'LinkedIn', state: `[document.querySelector('#s').value, document.querySelector('a span').textContent]`, want: ['4', 'LinkedIn'], within: 1500, again: 'as-is', after: `document.querySelector('ul').hidden`,
  })),
  {
    name: 'a drawn list that can’t be worked: the answer is in the hidden one, and to be checked',
    html: `<div><label for="s">How did you hear about us?</label><select id="s" style="display:none">${optionsOf(SOURCES)}</select><div class="nice-select" style="width:240px"><span>---</span></div></div>`,
    answer: 'LinkedIn', value: 'LinkedIn', review: /shows something else/,
  },
  // What the page has chosen before, in a list that takes several answers
  {
    name: 'a nationality the page has chosen before is not sent along with the right one',
    html: `<div><label for="n">Nationality</label><select id="n" multiple size="4"><option value="DE">Germany</option><option value="CH" selected>Switzerland</option><option value="US">United States of America</option></select></div>`,
    value: 'United States of America', state: `[...document.querySelector('#n').selectedOptions].map((o) => o.value)`, want: ['US'], review: /^$/,
  },
  {
    name: 'a language the page has chosen before stays, and is to be checked',
    html: `<div><label for="n">Which languages do you speak?</label><select id="n" multiple size="5"><option selected>Dutch</option><option>English</option><option>German</option><option>Spanish</option></select></div>`,
    value: 'Dutch, English, Spanish', review: /“Dutch” was chosen already/,
  },
  {
    name: 'a language the page has chosen before stays, and is to be checked: in a drawn list',
    page: () => appPage(`import { createRoot } from 'react-dom/client'; import Select from 'react-select';
      createRoot(document.getElementById('root')).render(<form><label htmlFor="l">Which languages do you speak?</label><Select inputId="l" isMulti defaultValue={[{ label: 'Dutch', value: 'Dutch' }]} options={['Dutch', 'English', 'German', 'Spanish'].map((t) => ({ value: t, label: t }))} /></form>);`),
    value: 'Dutch, English, Spanish', review: /“Dutch” was chosen already/,
  },
  {
    name: 'Ant Design: a long list without a search draws ten of its rows, in a box that hides that it scrolls',
    page: () => appPage(`import { createRoot } from 'react-dom/client'; import { Select } from 'antd';
      createRoot(document.getElementById('root')).render(<form><label htmlFor="st">State</label><Select id="st" style={{ width: 300 }} onChange={(x) => { window.chosen = x; }} options={[...Array.from({ length: 40 }, (_, i) => 'District ' + (i + 1)), 'Texas', 'Utah'].map((t) => ({ value: t, label: t }))} /></form>);`),
    answer: 'Texas', value: 'Texas', state: 'window.chosen', within: 2500, after: `!document.querySelector('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')`,
  },
  {
    name: 'Zoho: "Search and add skills" keeps only what is picked from the list that opens while typing',
    html: `<div><label for="addSkills">Skill Set</label><ul id="chips" style="list-style:none"><li><input id="addSkills" placeholder="Search and add skills" autocomplete="off"></li></ul></div><div><label for="st">Street</label><input id="st"></div>`,
    js: `const input = $('#addSkills'), ul = $('#chips'), ALL = ['SQL', 'SQL Server', 'Python', 'Tableau', 'Tableau Prep', 'dbt', 'dBase', 'Excel']; window.skills = []; let pop = null, timer;
      const hide = () => { pop?.remove(); pop = null; };
      const add = (s) => { if (!window.skills.includes(s)) { window.skills.push(s); const li = document.createElement('li'); li.className = 'skl-tag'; li.innerHTML = s + ' <span role="button" aria-label="Remove skill : ' + s + '">x</span>'; ul.insertBefore(li, ul.lastElementChild); } input.value = ''; hide(); input.focus(); };
      input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { hide(); const text = input.value.trim(); if (!text) return; const names = ALL.filter((s) => s.toLowerCase().startsWith(text.toLowerCase())); if (!names.some((s) => s.toLowerCase() === text.toLowerCase())) names.unshift(text);
        pop = document.createElement('div'); pop.style.cssText = 'position:absolute;top:90px;left:20px;background:#fff;width:220px'; pop.innerHTML = '<ul style="list-style:none;padding:0"></ul><div aria-label="Choose skill proficiency"><label><input type="radio" name="p" checked>Master</label><label><input type="radio" name="p">Beginner</label></div>';
        for (const s of names) { const li = document.createElement('li'); li.setAttribute('role', 'button'); li.tabIndex = 0; li.setAttribute('aria-label', 'Add skill : ' + s); li.textContent = s; li.onclick = () => add(s); pop.firstChild.append(li); }
        document.body.append(pop); }, 200); });
      document.addEventListener('click', (e) => { if (pop && !pop.contains(e.target) && e.target !== input) { hide(); input.value = ''; } });`,
    pick: /^Skill Set/, state: `window.skills.join(', ')`, want: 'SQL, Python, Tableau, dbt', again: 'as-is',
  },
  // Choices that are always open
  ...[
    ['React Aria ListBox', `import { ListBox, ListBoxItem } from 'react-aria-components';`, `<ListBox aria-labelledby="q" selectionMode="single" selectedKeys={v ? [v] : []} onSelectionChange={(k) => set([...k][0] ?? null)}>{LIST.map((t) => <ListBoxItem key={t} id={t} textValue={t} style={look(v === t)}>{t}</ListBoxItem>)}</ListBox>`],
    ['Ark UI Listbox', `import { Listbox, createListCollection } from '@ark-ui/react';`, `<Listbox.Root collection={createListCollection({ items: LIST })} value={v ? [v] : []} onValueChange={(d) => set(d.value[0] ?? null)}><Listbox.Content aria-labelledby="q">{LIST.map((t) => <Listbox.Item key={t} item={t} style={look(v === t)}><Listbox.ItemText>{t}</Listbox.ItemText></Listbox.Item>)}</Listbox.Content></Listbox.Root>`],
    ['Ant Design Segmented', `import { Segmented } from 'antd';`, `<Segmented aria-labelledby="q" options={LIST} value={v ?? undefined} onChange={set} />`],
    ['clickable chips of Material UI', `import { Chip, Stack } from '@mui/material';`, `<Stack direction="row" role="group" aria-labelledby="q">{LIST.map((t) => <Chip key={t} label={t} clickable color={v === t ? 'primary' : 'default'} onClick={() => set(t)} />)}</Stack>`],
  ].map(([what, imports, draw]) => ({ name: `always open: ${what}`, page: openChoices(imports, draw, ['Highest level of education completed *', DEGREES]), pick: /^Highest/, answer: "Master's Degree", value: "Master's Degree", state: 'window.chosen', again: 'as-is' })),
  ...[
    ['React Aria ListBox', `import { ListBox, ListBoxItem } from 'react-aria-components';`, `<ListBox aria-labelledby="q" selectionMode="multiple" selectedKeys={v} onSelectionChange={(k) => set([...k])}>{LIST.map((t) => <ListBoxItem key={t} id={t} textValue={t} style={look(v.includes(t))}>{t}</ListBoxItem>)}</ListBox>`],
    ['Radix ToggleGroup', `import { ToggleGroup } from 'radix-ui';`, `<ToggleGroup.Root type="multiple" aria-labelledby="q" value={v} onValueChange={set}>{LIST.map((t) => <ToggleGroup.Item key={t} value={t} style={look(v.includes(t))}>{t}</ToggleGroup.Item>)}</ToggleGroup.Root>`],
    ['React Aria ToggleButtonGroup', `import { ToggleButtonGroup, ToggleButton } from 'react-aria-components';`, `<ToggleButtonGroup aria-labelledby="q" selectionMode="multiple" selectedKeys={v} onSelectionChange={(k) => set([...k])}>{LIST.map((t) => <ToggleButton key={t} id={t} style={look(v.includes(t))}>{t}</ToggleButton>)}</ToggleButtonGroup>`],
    ['ToggleButtonGroup of Material UI', `import { ToggleButtonGroup, ToggleButton } from '@mui/material';`, `<ToggleButtonGroup aria-labelledby="q" value={v} onChange={(e, x) => set(x)}>{LIST.map((t) => <ToggleButton key={t} value={t}>{t}</ToggleButton>)}</ToggleButtonGroup>`],
  ].map(([what, imports, draw]) => ({ name: `always open, several answers: ${what}`, page: openChoices(imports, draw, SPEAKS), pick: /^Which languages/, value: 'English, Spanish', state: 'window.chosen', want: ['English', 'Spanish'], again: 'as-is' })),
  { name: 'always open: buttons that take one answer keep the first language', page: openChoices(`import { ToggleButtonGroup, ToggleButton } from '@mui/material';`, `<ToggleButtonGroup exclusive aria-labelledby="q" value={v} onChange={(e, x) => set(x)}>{LIST.map((t) => <ToggleButton key={t} value={t}>{t}</ToggleButton>)}</ToggleButtonGroup>`, [...SPEAKS.slice(0, 2)]), pick: /^Which languages/, value: 'English', state: 'window.chosen' },
  // The date format, where the page tells it only below the box
  { name: 'date format in small print under the box', html: `<div><label for="d">Start date</label><input id="d"><small class="help">Format: DD/MM/YYYY</small></div>`, answer: { y: 2027, m: 3, d: 15 }, value: '15/03/2027' },
  { name: 'date format in the description of the box', html: `<div><label for="d">Start date</label><input id="d" aria-describedby="h"></div><p id="h">For example 27/03/2026</p>`, answer: { y: 2027, m: 3, d: 15 }, value: '15/03/2027' },
  { name: 'date format of the next box is not taken', html: `<div><label for="d">Start date</label><input id="d"></div><div><small class="help">Format: DD/MM/YYYY</small><label for="e">Other date</label><input id="e"></div>`, answer: { y: 2027, m: 3, d: 15 }, value: 'March 15, 2027' },
  ...[
    ['beside the box', '<label for="d">Start date</label><div><input id="d"> <span>(dd/mm/yyyy)</span></div>'], ['before the box', '<label for="d">Start date</label><div><span>dd/mm/yyyy</span> <input id="d"></div>'],
    ['between the label and the box', '<label for="d">Start date</label><small>Please use dd/mm/yyyy</small><input id="d">'], ['in its title', '<label for="d">Start date</label><input id="d" title="dd/mm/yyyy">'],
  ].map(([where, html]) => ({ name: `date format ${where}`, html: `<div>${html}</div>`, answer: { y: 2027, m: 4, d: 3 }, value: '03/04/2027', review: '' })),
  // 04/03/2027 is the third of April, or the fourth of March: said when the page doesn't tell how it reads it
  { name: 'a date in numbers, on a page that says nothing about it', html: '<label for="d">Start date</label><input id="d">', js: DIGITS, answer: { y: 2027, m: 4, d: 3 }, value: '04/03/2027', review: 'Day and month may be swapped. Please check.' },
  { name: 'a date in numbers, for an employer in London', html: '<label for="d">Start date</label><input id="d">', js: DIGITS, phone: { there: '44' }, answer: { y: 2027, m: 4, d: 3 }, value: '03/04/2027', review: 'Day and month may be swapped. Please check.' },
  { name: 'a date in numbers, on a British page', html: '<label for="d">Start date</label><input id="d">', js: `document.documentElement.lang = 'en-GB'; ${DIGITS}`, phone: { there: '' }, answer: { y: 2027, m: 4, d: 3 }, value: '03/04/2027', review: 'Day and month may be swapped. Please check.' },
  { name: 'a date in numbers that can only be read one way', html: '<label for="d">Start date</label><input id="d">', js: DIGITS, answer: { y: 2027, m: 3, d: 15 }, value: '03/15/2027', review: '' },
  { name: 'a date in numbers, and the format is known', html: '<label for="d">Start date</label><input id="d" placeholder="MM/DD/YYYY">', js: DIGITS, answer: { y: 2027, m: 4, d: 3 }, value: '04/03/2027', review: '' },
  // The rules of the box itself
  { name: 'a date later than the box takes', html: '<label for="d">Start date</label><input id="d" type="date" min="2027-01-04" max="2027-02-28">', answer: { y: 2027, m: 3, d: 15 }, value: '2027-03-15', review: 'The page may not take this date. Please check.', within: 600 },
  { name: 'a date the box takes', html: '<label for="d">Start date</label><input id="d" type="date" min="2027-01-04" max="2027-04-28">', answer: { y: 2027, m: 3, d: 15 }, value: '2027-03-15', review: '' },
  { name: 'a date box with a pattern: the next way to write it', html: '<label for="d">Start date</label><input id="d" pattern="\\d{4}-\\d{2}-\\d{2}">', answer: { y: 2027, m: 4, d: 3 }, value: '2027-04-03', review: '' },
  { name: 'a date box with a pattern nothing fits', html: '<label for="d">Start date</label><input id="d" pattern="KW \\d{2}">', answer: { y: 2027, m: 4, d: 3 }, value: 'April 3, 2027', review: 'The page may want this written differently' },
  { name: 'a date box that takes no date keeps what it had', html: '<label for="d">Start date</label><input id="d" value="as soon as possible">', js: `const i = $('#d'); i.onblur = () => { if (/\\d/.test(i.value)) i.value = ''; };`, answer: { y: 2027, m: 4, d: 3 }, status: 'failed', value: 'as soon as possible' },
  ...['April (04)', '04 - April', '4. April', 'Apr'].map((april) => ({ name: `a list of months: ${april}`, answer: { y: 2027, m: 4, d: 3 }, value: `2027-${april}-3`, html: `<fieldset><legend>Start date</legend>${[MONTHS.map((m, i) => april.replace('April', m).replace('Apr', m.slice(0, 3)).replace('04', String(i + 1).padStart(2, '0')).replace('4.', `${i + 1}.`)), Array.from({ length: 31 }, (_, i) => i + 1), [2026, 2027, 2028, 2029, 2030, 2031]].map((list) => `<select><option value="">-</option>${list.map((t) => `<option>${t}</option>`).join('')}</select>`).join('')}</fieldset>` })),
  // Yes and No as plain buttons: only a colour says which one is chosen, and pressing it again takes the choice back
  ...['class', 'style', 'around'].map((look) => ({ name: `only a colour shows the choice (${look})`, html: pair(VISA), js: pairScript({ look }), answer: false, value: 'No', state: `[window.said.p, window.presses.join()]`, want: ['No', 'No'], again: 'as-is', after: `window.presses.length === 1` })),
  { name: 'only a colour shows the choice: the right one is chosen already', html: pair(VISA), js: pairScript({ preset: 'No' }), answer: false, value: 'No', state: `window.said.p`, want: 'No' },
  { name: 'only a colour shows the choice: the other one is chosen', html: pair(VISA), js: pairScript({ preset: 'Yes' }), answer: false, value: 'No', state: `[window.said.p, window.presses.join()]`, want: ['No', 'No'] },
  { name: 'only a colour shows the choice: what one question taught is known for the next', html: pair('Are you 18 years of age or older?', 'a') + pair(VISA), js: pairScript({ id: 'a' }) + pairScript({ preset: 'No' }), pick: /18/, answer: true, value: 'Yes', state: `[...document.querySelectorAll('.field')].length`, want: 2, reads: { visa: 'No' } },
  { name: 'nothing shows whether the choice was taken: pressed once, and listed', html: pair(VISA), js: pairScript({ look: 'nothing' }), answer: false, status: 'failed', state: `window.presses.join()`, want: 'No' },
  // Longer than the box: a shorter way to say the same, or nothing. Never a piece of it
  ...[
    ['State', 'maxlength="2"', 'TX'], ['Country', 'maxlength="2"', 'US'], ['Middle initial', 'maxlength="1"', 'L'], ['Middle initial', '', 'L'], ['Middle name', '', 'Lee'], ['ZIP code', 'maxlength="5"', '78704', { address: { postalCode: '78704-1234' } }],
    ['State', 'pattern="[A-Z]{2}"', 'TX'], ['State', 'placeholder="e.g. TX"', 'TX'], ['State (2-letter code)', '', 'TX'], ['State', '', 'Texas'], ['State', 'placeholder="State"', 'Texas'],
    ['Earliest start date', 'maxlength="10"', '03/15/2027'], ['Available from', 'maxlength="8"', '03/15/27'], ['LinkedIn profile URL', 'maxlength="50"', 'linkedin.com/in/jordan-testwell-example'], ['Location', 'maxlength="15"', 'Austin, Texas'],
  ].map(([label, attrs, value, personal]) => ({ name: `room for less: ${label} ${attrs}`, html: `<label for="a">${label}</label><input id="a" ${attrs}>`, profile: personal && { personal }, value, review: '', again: 'as-is' })),
  ...[['Last name', 5], ['Email', 20], ['LinkedIn profile URL', 25], ['Desired salary', 5], ['Street address', 15], ['City', 4]].map(([label, room]) => ({
    name: `no room: ${label} in ${room} characters`, html: `<label for="a">${label}</label><input id="a" maxlength="${room}" value="abc">`, status: 'failed', value: 'abc', why: 'Too long for this box. Please write a shorter answer.' })),
  { name: 'no room: the page cuts what is typed', html: '<label for="a">Last name</label><input id="a">', js: `$('#a').oninput = (e) => { e.target.value = e.target.value.slice(0, 5); };`, status: 'failed', value: '', why: 'Too long for this box. Please write a shorter answer.' },
  { name: 'room for less: the page cuts what is typed', html: '<label for="a">State</label><input id="a">', js: `$('#a').oninput = (e) => { e.target.value = e.target.value.slice(0, 2).toUpperCase(); };`, value: 'TX', review: '' },
  { name: 'room for less: a long text ends after a whole sentence', html: '<label for="a">Tell us about your work</label><textarea id="a" maxlength="120"></textarea>', answer: 'I build dashboards for the retail team. They are used every day by four hundred stores. Before that I worked in sales reporting, and wrote tests.', value: 'I build dashboards for the retail team. They are used every day by four hundred stores.', review: 'Shortened to fit. Please check.' },
  { name: 'room for less: a long text ends after a whole line', html: '<label for="a">Tell us about your work</label><textarea id="a" maxlength="100"></textarea>', answer: '• Built dashboards for the retail team\n• Led the weekly sales reporting of all stores\n• Wrote tests for the forecasting models', value: '• Built dashboards for the retail team\n• Led the weekly sales reporting of all stores', review: 'Shortened to fit. Please check.' },
  { name: 'no room: a long text without an end that fits', html: '<label for="a">Tell us about your work</label><textarea id="a" maxlength="60"></textarea>', answer: 'I build dashboards and forecasting models for the retail team of a company with four hundred stores.', status: 'failed', value: '' },
  { name: 'room for less: as many skills as fit', html: '<label for="a">Skills</label><textarea id="a" maxlength="18"></textarea>', answer: ['SQL', 'Python', 'Tableau', 'dbt'], value: 'SQL, Python', review: 'Shortened to fit. Please check.' },
  { name: 'room enough: a number box pays no attention to maxlength', html: '<label for="a">Desired salary</label><input id="a" type="number" maxlength="5">', value: '110000', review: '' },
  // What the page makes of an amount is read, too
  { name: 'an amount typed from the right: the last two digits are cents', html: '<label for="a">Desired salary</label><input id="a">', js: `const i = $('#a'); i.oninput = () => { const n = Number(i.value.replace(/\\D/g, '')) / 100; window.pay = n; i.value = n ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2 }) : ''; };`, value: '$110,000.00', state: 'window.pay', want: 110000, review: '', again: 'as-is' },
  { name: 'an amount the page makes smaller', html: '<label for="a">Desired salary</label><input id="a" value="90000">', js: `$('#a').onblur = (e) => { e.target.value = Math.min(100000, Number(e.target.value.replace(/\\D/g, ''))).toLocaleString('en-US'); };`, status: 'failed', value: '90,000', why: 'The page turns this into 100,000. Please check.' },
  { name: 'an amount the page writes its own way', html: '<label for="a">Desired salary</label><input id="a">', js: `$('#a').onblur = (e) => { const n = Number(e.target.value.replace(/\\D/g, '')); e.target.value = n ? n.toLocaleString('de-DE') + ',00 €' : ''; };`, value: '110.000,00 €', review: '', again: 'as-is' },
  { name: 'an amount at most 100000, Ant Design', page: number('InputNumber', '<InputNumber id="a" max={100000} onChange={(v) => { window.pay = v; }} />', 'antd'), status: 'failed', value: '', why: 'The page turns this into 100000. Please check.' },
  { name: 'an amount at most 100000, React Aria', page: number('NumberField, Label, Group, Input', '<NumberField maxValue={100000} onChange={(v) => { window.pay = v; }}><Label>Desired salary</Label><Group><Input /></Group></NumberField>', 'react-aria-components'), status: 'failed', value: '', why: 'The page turns this into 100,000. Please check.' },
  { name: 'an amount, Ant Design', page: number('InputNumber', '<InputNumber id="a" formatter={(v) => `$ ${v}`.replace(/\\B(?=(\\d{3})+(?!\\d))/g, ",")} parser={(v) => v.replace(/\\$\\s?|(,*)/g, "")} onChange={(v) => { window.pay = Number(v); }} />', 'antd'), value: '$ 110,000', state: 'window.pay', want: 110000, review: '' },
  { name: 'Paycor: Yes and No are two <div onclick>, and only a colour shows the choice', html: `<div class="field"><div>${VISA}</div><div><div id="y" onclick="choose(this)">Yes</div></div><div><div id="n" onclick="choose(this)">No</div></div></div>`, js: `window.presses = []; window.choose = (b) => { window.presses.push(b.textContent); for (const x of [$('#y'), $('#n')]) x.className = x === b ? 'chosen' : ''; };`, answer: false, value: 'No', state: `[window.presses.join(), document.querySelector('.chosen')?.id]`, want: ['No', 'n'], again: 'as-is', after: `window.presses.length === 1` },
  // A box that takes nothing but digits: 62.000 is sixty-two thousand
  { name: 'salary with a thousands dot into a digits-only box', html: `<label for="s">Desired salary (EUR)</label><input id="s">`, js: `$('#s').addEventListener('input', (e) => { if (/\\D/.test(e.target.value)) e.target.value = ''; });`, profile: { preferences: { desiredSalary: '62.000', salaryCurrency: 'EUR' } }, value: '62000' },
];
