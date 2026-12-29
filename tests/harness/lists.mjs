/**
 * Choice lists of real widget libraries, and a person who uses them with a real mouse.
 *
 *   const tab = await chrome.open({ url, ...await formOf('radix', ['sponsor', 'source']) });
 *   const me = person(tab.page, 'radix');
 *   await me.pick('sponsor', YES);
 *
 * Every question stands in <div data-q="key">. What the site itself knows: window.__answers().
 */
import { appPage, libPage } from './pages.mjs';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const YES = 'Yes, I will need visa sponsorship', NO = 'No, I do not need visa sponsorship';
const STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Florida', 'Georgia', 'Illinois', 'Massachusetts', 'New York', 'Ohio', 'Oregon', 'Pennsylvania', 'Tennessee', 'Texas', 'Utah', 'Virginia', 'Washington'];
export const PLACES = { Canada: ['Alberta', 'British Columbia', 'Manitoba', 'Nova Scotia', 'Ontario', 'Quebec', 'Saskatchewan'], Germany: ['Bayern', 'Berlin', 'Hamburg', 'Hessen'], 'United Kingdom': ['England', 'Northern Ireland', 'Scotland', 'Wales'], 'United States': STATES };
/** key → [question, choices, what the test applicant answers] */
export const QUESTIONS = {
  sponsor: ['Will you now or in the future require sponsorship for a work visa?', [YES, NO], NO],
  source: ['How did you hear about us?', ['Company website', 'Employee referral', 'Glassdoor', 'Indeed', 'LinkedIn', 'Other'], 'LinkedIn'],
  degree: ['Highest level of education completed', ['High School Diploma / GED', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate (PhD)', 'Other'], "Master's Degree"],
  relocate: ['Are you willing to relocate?', ['Yes', 'No'], 'No'],
  gender: ['Gender', ['Male', 'Female', 'Non-binary', 'I prefer not to say'], 'Female'],
  notice: ['What is your notice period?', ['Immediately', '1 week', '2 weeks', '1 month', 'More than 1 month'], '2 weeks'],
  veteran: ['Veteran status', ['I identify as one or more of the classifications of a protected veteran', 'I am not a protected veteran', "I don't wish to answer"], 'I am not a protected veteran'],
  salary: ['Desired annual salary (USD)', ['Under $80,000', '$80,000 - $100,000', '$100,000 - $120,000', '$120,000 - $150,000', 'Over $150,000'], '$100,000 - $120,000'],
  country: ['Country', Object.keys(PLACES), 'United States'],
  state: ['State / Province', STATES, 'Texas'],
  langs: ['Which languages do you speak?', ['Dutch', 'English', 'French', 'German', 'Mandarin', 'Portuguese', 'Spanish'], ['English', 'Spanish']],
};
export const RIGHT = Object.fromEntries(Object.entries(QUESTIONS).map(([k, [, , answer]]) => [k, answer]));

const POP = `const pop = { background: '#fff', border: '1px solid #999', maxHeight: 260, overflow: 'auto', width: 340, zIndex: 9 }, O = (l) => l.map((t) => ({ value: t, label: t }));`;
const label = '<label htmlFor={q} style={{ display: "block" }}>{label}</label>';
/** `react`: a component Sel({ q, label, list, v, set, off }) that prints its question too; else a script that draws over every <select>. `open`/`row`: what is clicked. */
const LIBS = {
  native: { native: true, react: `function Sel({ q, label, list, v, set, off }) { return <>${label}<select id={q} value={v ?? ''} disabled={off} onChange={(e) => set(e.target.value || null)}><option value="">Please select</option>{list.map((t) => <option key={t}>{t}</option>)}</select></>; }` },
  'react-select': { open: '[class*="-control"]', clear: '[class*="indicatorContainer"]', react: `import Select from 'react-select'; function Sel({ q, label, list, v, set, off }) { return <>${label}<Select inputId={q} isClearable isDisabled={off} options={O(list)} value={v ? { value: v, label: v } : null} onChange={(x) => set(x?.value ?? null)} /></>; }` },
  antd: { open: '.ant-select', row: '.ant-select-item-option', clear: '.ant-select-clear', react: `import { Select } from 'antd'; function Sel({ q, label, list, v, set, off }) { return <>${label}<Select id={q} allowClear showSearch style={{ width: 340 }} disabled={off} options={O(list)} value={v ?? undefined} onChange={(x) => set(x ?? null)} /></>; }` },
  mui: { open: '[role="combobox"]', react: `import { TextField, MenuItem } from '@mui/material'; function Sel({ q, label, list, v, set, off }) { return <TextField select fullWidth id={q} label={label} value={v ?? ''} disabled={off} onChange={(e) => set(e.target.value)}>{list.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField>; }` },
  'mui autocomplete': { open: 'input', clear: '[aria-label="Clear"]', react: `import { Autocomplete, TextField } from '@mui/material'; function Sel({ q, label, list, v, set, off }) { return <Autocomplete id={q} options={list} value={v ?? null} disabled={off} onChange={(e, x) => set(x)} renderInput={(p) => <TextField {...p} label={label} />} />; }` },
  radix: { open: 'button', react: `import { Select as RS } from 'radix-ui'; function Sel({ q, label, list, v, set, off }) { return <>${label}<RS.Root value={v ?? ''} onValueChange={set} disabled={off}><RS.Trigger id={q} style={{ width: 340, display: 'block' }}><RS.Value placeholder="Select…" /></RS.Trigger><RS.Portal><RS.Content position="popper" style={pop}><RS.Viewport>{list.map((t) => <RS.Item key={t} value={t} style={{ padding: 4 }}><RS.ItemText>{t}</RS.ItemText></RS.Item>)}</RS.Viewport></RS.Content></RS.Portal></RS.Root></>; }` },
  headless: { open: 'button', react: `import { Listbox, ListboxButton, ListboxOptions, ListboxOption, Field, Label } from '@headlessui/react'; function Sel({ q, label, list, v, set, off }) { return <Field><Label style={{ display: 'block' }}>{label}</Label><Listbox value={v ?? null} onChange={set} disabled={off}><ListboxButton style={{ width: 340 }}>{v || 'Select…'}</ListboxButton><ListboxOptions anchor="bottom" style={pop}>{list.map((t) => <ListboxOption key={t} value={t} style={{ padding: 4 }}>{t}</ListboxOption>)}</ListboxOptions></Listbox></Field>; }` },
  'headless combobox': { open: 'button', react: `import { Combobox, ComboboxInput, ComboboxButton, ComboboxOptions, ComboboxOption, Field, Label } from '@headlessui/react'; function Sel({ q, label, list, v, set, off }) { const [s, setS] = useState(''); return <Field><Label style={{ display: 'block' }}>{label}</Label><Combobox value={v ?? null} onChange={set} onClose={() => setS('')} disabled={off}><ComboboxInput displayValue={(x) => x ?? ''} onChange={(e) => setS(e.target.value)} /><ComboboxButton aria-label="Open">▾</ComboboxButton><ComboboxOptions anchor="bottom" style={pop}>{list.filter((t) => t.toLowerCase().includes(s.toLowerCase())).map((t) => <ComboboxOption key={t} value={t} style={{ padding: 4 }}>{t}</ComboboxOption>)}</ComboboxOptions></Combobox></Field>; }` },
  'react aria': { open: 'button', react: `import { Select, SelectValue, Label, Button, Popover, ListBox, ListBoxItem } from 'react-aria-components'; function Sel({ q, label, list, v, set, off }) { return <Select value={v ?? null} onChange={set} isDisabled={off}><Label style={{ display: 'block' }}>{label}</Label><Button style={{ width: 340 }}><SelectValue /></Button><Popover><ListBox style={pop}>{list.map((t) => <ListBoxItem key={t} id={t} textValue={t} style={{ padding: 4 }}>{t}</ListBoxItem>)}</ListBox></Popover></Select>; }` },
  'react aria combobox': { open: 'button', react: `import { ComboBox, Label, Input, Button, Popover, ListBox, ListBoxItem } from 'react-aria-components'; function Sel({ q, label, list, v, set, off }) { return <ComboBox value={v ?? null} onChange={set} isDisabled={off}><Label style={{ display: 'block' }}>{label}</Label><Input style={{ width: 300 }} /><Button>▼</Button><Popover><ListBox style={pop}>{list.map((t) => <ListBoxItem key={t} id={t} textValue={t} style={{ padding: 4 }}>{t}</ListBoxItem>)}</ListBox></Popover></ComboBox>; }` },
  ark: { open: 'button', react: `import { Select, Portal, createListCollection } from '@ark-ui/react'; function Sel({ q, label, list, v, set, off }) { const collection = useMemo(() => createListCollection({ items: list }), [list]); return <Select.Root collection={collection} disabled={off} value={v ? [v] : []} onValueChange={(e) => set(e.value[0] ?? null)}><Select.Label style={{ display: 'block' }}>{label}</Select.Label><Select.Control><Select.Trigger style={{ width: 340 }}><Select.ValueText placeholder="Select…" /></Select.Trigger></Select.Control><Portal><Select.Positioner><Select.Content style={pop}>{list.map((t) => <Select.Item key={t} item={t} style={{ padding: 4 }}><Select.ItemText>{t}</Select.ItemText></Select.Item>)}</Select.Content></Select.Positioner></Portal></Select.Root>; }` },
  downshift: { open: '[role="combobox"]', react: `import { useSelect } from 'downshift'; function Sel({ q, label, list, v, set }) { const s = useSelect({ items: list, selectedItem: v ?? null, onSelectedItemChange: (c) => set(c.selectedItem) }); return <div><label {...s.getLabelProps()} style={{ display: 'block' }}>{label}</label><div {...s.getToggleButtonProps()} style={{ width: 340, border: '1px solid #999', padding: 5 }}>{v ?? 'Select…'}</div><ul {...s.getMenuProps()} style={{ ...pop, position: 'absolute', listStyle: 'none', padding: 0, margin: 0, display: s.isOpen ? 'block' : 'none' }}>{s.isOpen && list.map((t, i) => <li key={t} {...s.getItemProps({ item: t, index: i })} style={{ padding: 4 }}>{t}</li>)}</ul></div>; }` },
  'downshift combobox': { open: 'button', react: `import { useCombobox } from 'downshift'; function Sel({ q, label, list, v, set }) { const [items, setI] = useState(list); const s = useCombobox({ items, selectedItem: v ?? null, onInputValueChange: (c) => setI(list.filter((t) => t.toLowerCase().includes((c.inputValue ?? '').toLowerCase()))), onIsOpenChange: (c) => { if (c.isOpen) setI(list); }, onSelectedItemChange: (c) => set(c.selectedItem) }); return <div><label {...s.getLabelProps()} style={{ display: 'block' }}>{label}</label><input {...s.getInputProps()} style={{ width: 300 }} /><button type="button" aria-label="toggle menu" {...s.getToggleButtonProps()}>▾</button><ul {...s.getMenuProps()} style={{ ...pop, position: 'absolute', listStyle: 'none', padding: 0, margin: 0, display: s.isOpen ? 'block' : 'none' }}>{s.isOpen && items.map((t, i) => <li key={t} {...s.getItemProps({ item: t, index: i })} style={{ padding: 4 }}>{t}</li>)}</ul></div>; }` },
  // A box to search in on top of the open list: a popover of its own (shadcn/ui), or a line of the menu.
  'popover with a search': { open: 'button', react: `import { Popover } from 'radix-ui'; function Sel({ q, label, list, v, set, off }) { const [open, setOpen] = useState(false), [s, setS] = useState(''), rows = list.filter((t) => t.toLowerCase().includes(s.toLowerCase())), show = (o) => { setOpen(o); setS(''); }; return <>${label}<Popover.Root open={open} onOpenChange={show}><Popover.Trigger asChild><button type="button" id={q} role="combobox" aria-expanded={open} disabled={off} style={{ width: 340, display: 'block' }}>{v ?? 'Select ' + q + '...'}</button></Popover.Trigger><Popover.Portal><Popover.Content style={pop}><input placeholder={'Search ' + q + '...'} value={s} onChange={(e) => setS(e.target.value)} role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls={q + '-list'} /><div role="listbox" id={q + '-list'}>{rows.map((t) => <div key={t} role="option" aria-selected={t === v} style={{ padding: 4 }} onClick={() => { set(t === v ? null : t); show(false); }}>{t}</div>)}{!rows.length && 'No results found.'}</div></Popover.Content></Popover.Portal></Popover.Root></>; }` },
  'mui with a search': { open: '[role="combobox"]', react: `import { Select, MenuItem, ListSubheader, TextField } from '@mui/material'; function Sel({ q, label, list, v, set, off }) { const [s, setS] = useState(''); return <>${label}<Select fullWidth displayEmpty value={v ?? ''} disabled={off} SelectDisplayProps={{ id: q }} MenuProps={{ autoFocus: false }} onChange={(e) => set(e.target.value)} onClose={() => setS('')} renderValue={(x) => x || 'Select…'}><ListSubheader><TextField size="small" autoFocus fullWidth placeholder={'Search ' + q + '...'} onChange={(e) => setS(e.target.value)} onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); }} /></ListSubheader>{list.filter((t) => t.toLowerCase().includes(s.toLowerCase())).map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}</Select></>; }` },
  select2: { css: ['select2/dist/css/select2.css'], scripts: ['jquery/dist/jquery.js', 'select2/dist/js/select2.js'], js: `jQuery('select').select2({ width: '340px', allowClear: true, placeholder: 'Please select' });`, open: '.select2-selection', row: '.select2-results__option', clear: '.select2-selection__clear' },
  'choices.js': { css: ['choices.js/public/assets/styles/choices.css'], scripts: ['choices.js/public/assets/scripts/choices.js'], js: `document.querySelectorAll('select').forEach((s) => new Choices(s, { shouldSort: false, itemSelectText: '' }));`, open: '.choices__inner', row: '.choices__item--choice' },
  chosen: { css: ['chosen-js/chosen.css'], scripts: ['jquery/dist/jquery.js', 'chosen-js/chosen.jquery.js'], js: `jQuery('select').chosen({ width: '340px', allow_single_deselect: true });`, open: '.chosen-container', row: '.active-result', clear: '.search-choice-close' },
  'jquery ui': { css: ['jquery-ui-dist/jquery-ui.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js'], js: `jQuery('select').selectmenu({ width: 340 });`, open: '.ui-selectmenu-button', row: '.ui-menu-item' },
  'tom select': { css: ['tom-select/dist/css/tom-select.css'], scripts: ['tom-select/dist/js/tom-select.complete.js'], js: `document.querySelectorAll('select').forEach((s) => new TomSelect(s, { plugins: ['clear_button'] }));`, open: '.ts-control', row: '.ts-dropdown .option', clear: '.clear-button' },
};
export const LISTS = Object.keys(LIBS);

/**
 * An application with these questions, below a box for the first name.
 *   anew    'answer': every answer mounts all fields again (a component declared inside another one)
 *   clear   a button "Clear form"
 *   moving  the page changes four times a second, for ever
 *   preset  what the page has chosen itself, with a library for React
 *   also    more JSX, or more HTML, below the questions
 */
export async function formOf(lib, keys, { anew = '', clear = false, moving = false, preset = {}, also = '' } = {}) {
  const L = LIBS[lib], asked = keys.map((k) => [k, ...QUESTIONS[k].slice(0, 2)]);
  if (L.react) return appPage(`import React, { useState, useEffect, useMemo } from 'react'; import { createRoot } from 'react-dom/client'; ${L.react.includes('import') ? L.react : ''}
    ${POP} ${L.react.includes('import') ? '' : L.react}
    const ASKED = ${JSON.stringify(asked)}, PLACES = ${JSON.stringify(PLACES)};
    window.__log = [];
    const Outer = ({ q, text, list, a, put }) => <div data-q={q} style={{ margin: '16px 0', width: 380 }}><Sel q={q} label={text} list={q === 'state' && a.country !== undefined ? PLACES[a.country] ?? [] : list} off={q === 'state' && 'country' in a && !a.country} v={a[q] ?? null} set={(x) => put(q, x)} /></div>;
    function App() {
      const [a, setA] = useState({ ...(ASKED.some(([k]) => k === 'country') ? { country: null } : {}), ...${JSON.stringify(preset)} }), [n, tick] = useState(0);
      const put = (q, x) => { window.__log.push([q, x]); setA((s) => ({ ...s, [q]: x, ...(q === 'country' ? { state: null } : {}) })); };
      window.__state = a;
      ${moving ? 'useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 250); return () => clearInterval(t); }, []);' : ''}
      ${anew ? 'const Field = (p) => { const x = Outer(p); return x; };' : 'const Field = Outer;'}
      return <main className={'tick' + (n % 2)}><h1>Senior Data Analyst</h1>${moving ? '<p>The offer ends in {900 - (n >> 2)} seconds</p>' : ''}<form>
        <div data-q="first"><label htmlFor="fn">First name</label><input id="fn" value={a.first ?? ''} onChange={(e) => put('first', e.target.value)} /></div>
        {ASKED.map(([q, text, list]) => <Field key={q} q={q} text={text} list={list} a={a} put={put} />)}
        ${clear ? '<button type="button" id="clear" onClick={() => setA({})}>Clear form</button>' : ''}${also}</form></main>;
    }
    window.__answers = () => ({ ...window.__state });
    createRoot(document.getElementById('root')).render(<App />);`);
  const field = ([q, text, list]) => `<div data-q="${q}" style="margin:16px 0"><label for="${q}" style="display:block">${text}</label><select id="${q}" name="${q}" style="width:340px"><option value=""></option>${list.map((t, i) => `<option value="${100 + i}">${t}</option>`).join('')}</select></div>`;
  return libPage({
    css: L.css, scripts: L.scripts, js: `window.__log = []; window.__answers = () => Object.fromEntries([...document.querySelectorAll('select')].map((s) => [s.id, s.value ? s.selectedOptions[0].textContent : null]).concat([['first', document.getElementById('fn').value]])); ${L.js}`,
    body: `<main><h1>Senior Data Analyst</h1><form><div data-q="first"><label for="fn">First name</label><input id="fn" name="first"></div>${asked.map(field).join('')}${clear ? '<button type="reset" id="clear">Clear form</button>' : ''}${also}</form></main>`,
  });
}

/**
 * One form with a list of each library. None of them offers what the test applicant would say, but for those that take several answers. Some take
 * the entry that is only marked when they are left. window.__answers() knows them by the name of the library.
 *   popup   the form lies over the page and goes away on Escape, wherever that was meant for: window.__went says so
 */
export const manyLists = ({ popup = false } = {}) => `import React, { useState, useMemo } from 'react'; import { createRoot } from 'react-dom/client'; import Select from 'react-select'; import { Select as RS } from 'radix-ui'; import { Autocomplete, MenuItem, Select as Mui, TextField } from '@mui/material'; import { Combobox as ArkBox, Select as Ark, Portal, createListCollection } from '@ark-ui/react'; import { useCombobox, useSelect } from 'downshift';
  import { Listbox, ListboxButton, ListboxOptions, ListboxOption, Combobox, ComboboxInput, ComboboxButton, ComboboxOptions, ComboboxOption } from '@headlessui/react'; import { Select as Aria, SelectValue, Button, Popover, ListBox, ListBoxItem, ComboBox, Input } from 'react-aria-components';
  const RACE = ['East Asian', 'South Asian', 'White', 'Black'], LANGS = ['Dutch', 'English', 'French', 'German', 'Spanish'], O = (l) => l.map((t) => ({ value: t, label: t })), pop = { background: '#fff', border: '1px solid #999', width: 300, zIndex: 9 }, ark = createListCollection({ items: RACE });
  const hits = (s) => RACE.filter((t) => t.toLowerCase().includes((s ?? '').toLowerCase())), rows = (s, l) => <ul {...s.getMenuProps({}, { suppressRefError: true })} style={{ ...pop, margin: 0, padding: 0, position: 'absolute' }}>{s.isOpen && l.map((t, index) => <li key={t} {...s.getItemProps({ item: t, index })}>{t}</li>)}</ul>;
  const LISTS = {
    'react-select': ({ set, name }) => <Select aria-label={name} options={O(RACE)} onChange={(x) => set(x?.value)} />,
    mui: ({ v, set, name }) => <TextField select fullWidth label={name} value={v ?? ''} onChange={(e) => set(e.target.value)}>{RACE.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField>,
    'mui autocomplete': ({ v, set, name }) => <Autocomplete autoHighlight autoSelect options={RACE} value={v ?? null} onChange={(e, x) => set(x)} renderInput={(p) => <TextField {...p} label={name} />} />,
    radix: ({ v, set, name }) => <RS.Root value={v ?? ''} onValueChange={set}><RS.Trigger aria-label={name}><RS.Value placeholder="Select…" /></RS.Trigger><RS.Portal><RS.Content position="popper" style={pop}><RS.Viewport>{RACE.map((t) => <RS.Item key={t} value={t}><RS.ItemText>{t}</RS.ItemText></RS.Item>)}</RS.Viewport></RS.Content></RS.Portal></RS.Root>,
    headless: ({ v, set, name }) => <Listbox value={v ?? null} onChange={set}><ListboxButton aria-label={name}>{v || 'Select…'}</ListboxButton><ListboxOptions anchor="bottom" style={pop}>{RACE.map((t) => <ListboxOption key={t} value={t}>{t}</ListboxOption>)}</ListboxOptions></Listbox>,
    'headless combobox': ({ v, set, name }) => { const [s, setS] = useState(''); return <Combobox value={v ?? null} onChange={set} onClose={() => setS('')}><ComboboxInput aria-label={name} displayValue={(x) => x ?? ''} onChange={(e) => setS(e.target.value)} /><ComboboxButton aria-label="Open">▾</ComboboxButton><ComboboxOptions anchor="bottom" style={pop}>{hits(s).map((t) => <ComboboxOption key={t} value={t}>{t}</ComboboxOption>)}</ComboboxOptions></Combobox>; },
    aria: ({ v, set, name }) => <Aria aria-label={name} selectedKey={v ?? null} onSelectionChange={set}><Button><SelectValue /></Button><Popover><ListBox style={pop}>{RACE.map((t) => <ListBoxItem key={t} id={t}>{t}</ListBoxItem>)}</ListBox></Popover></Aria>,
    'aria combobox': ({ v, set, name }) => <ComboBox aria-label={name} selectedKey={v ?? null} onSelectionChange={set}><Input /><Button>▼</Button><Popover><ListBox style={pop}>{RACE.map((t) => <ListBoxItem key={t} id={t}>{t}</ListBoxItem>)}</ListBox></Popover></ComboBox>,
    ark: ({ v, set, name }) => <Ark.Root collection={ark} value={v ? [v] : []} onValueChange={(e) => set(e.value[0])}><Ark.Label>{name}</Ark.Label><Ark.Control><Ark.Trigger><Ark.ValueText placeholder="Select…" /></Ark.Trigger></Ark.Control><Portal><Ark.Positioner><Ark.Content style={pop}>{RACE.map((t) => <Ark.Item key={t} item={t}><Ark.ItemText>{t}</Ark.ItemText></Ark.Item>)}</Ark.Content></Ark.Positioner></Portal></Ark.Root>,
    downshift: ({ v, set, name }) => { const s = useSelect({ items: RACE, selectedItem: v ?? null, onSelectedItemChange: (c) => set(c.selectedItem) }); return <div><label {...s.getLabelProps()}>{name}</label><div {...s.getToggleButtonProps()} style={{ width: 300 }}>{v ?? 'Select…'}</div>{rows(s, RACE)}</div>; },
    'downshift combobox': ({ v, set, name }) => { const [items, setI] = useState(RACE), s = useCombobox({ items, defaultHighlightedIndex: 0, selectedItem: v ?? null, onInputValueChange: (c) => setI(hits(c.inputValue)), onIsOpenChange: (c) => { if (c.isOpen) setI(RACE); }, onSelectedItemChange: (c) => set(c.selectedItem) }); return <div><label {...s.getLabelProps()}>{name}</label><input {...s.getInputProps()} /><button type="button" aria-label="toggle menu" {...s.getToggleButtonProps()}>▾</button>{rows(s, items)}</div>; },
    'mui, several': ({ v = [], set, many }) => <><label id="ml">{many}</label><Mui multiple fullWidth labelId="ml" value={v} onChange={(e) => set(e.target.value)}>{LANGS.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}</Mui></>,
    'mui autocomplete, several': ({ v = [], set, many }) => <Autocomplete multiple autoHighlight autoSelect disableCloseOnSelect options={LANGS} value={v} onChange={(e, x) => set(x)} renderInput={(p) => <TextField {...p} label={many} />} />,
    'react-select, several': ({ set, many }) => <Select aria-label={many} isMulti closeMenuOnSelect={false} options={O(LANGS)} onChange={(x) => set(x.map((y) => y.value))} />,
    'ark combobox, several': ({ v = [], set, many }) => { const [items, setI] = useState(LANGS), collection = useMemo(() => createListCollection({ items }), [items]); return <ArkBox.Root collection={collection} multiple value={v} onValueChange={(e) => set(e.value)} onInputValueChange={(e) => setI(LANGS.filter((t) => t.toLowerCase().includes(e.inputValue.toLowerCase())))} openOnClick><ArkBox.Label>{many}</ArkBox.Label><ArkBox.Control><ArkBox.Input /><ArkBox.Trigger>▼</ArkBox.Trigger></ArkBox.Control><Portal><ArkBox.Positioner><ArkBox.Content style={pop}>{items.map((t) => <ArkBox.Item key={t} item={t}><ArkBox.ItemText>{t}</ArkBox.ItemText></ArkBox.Item>)}</ArkBox.Content></ArkBox.Positioner></Portal><p>{v.map((t) => <span key={t}>{t}</span>)}</p></ArkBox.Root>; },
    'headless, several': ({ v = [], set, many }) => <Listbox value={v} onChange={set} multiple><ListboxButton aria-label={many}>{v.join(', ') || 'Select…'}</ListboxButton><ListboxOptions anchor="bottom" style={pop}>{LANGS.map((t) => <ListboxOption key={t} value={t}>{t}</ListboxOption>)}</ListboxOptions></Listbox>,
  };
  window.__answers = () => ({ ...window.__v, last: document.getElementById('last')?.value });
  function App() { const [v, put] = useState({}); window.__v = v;
    return <form>{Object.entries(LISTS).map(([q, List]) => <div key={q} data-q={q} className="field" style={{ margin: 6 }}><List name="Race / Ethnicity" many="Which languages do you speak?" v={v[q]} set={(x) => put((o) => ({ ...o, [q]: x }))} /></div>)}<div className="field"><label htmlFor="last">Last name</label><input id="last" /></div></form>; }
  ${popup ? `document.body.innerHTML = '<div class="over" style="position:fixed;inset:0;background:#0006"><div style="background:#fff;margin:20px;padding:20px;height:85vh;overflow:auto"><h2>Apply</h2><div id="root"></div></div></div>'; document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { document.querySelector('.over')?.remove(); window.__went.push('Escape in ' + (e.target.closest('[data-q]')?.dataset.q ?? e.target.localName)); } });` : ''}
  createRoot(document.getElementById('root')).render(<App />);`;

/** Somebody with a mouse, on a page or in one of its frames. Nothing here knows about the extension. */
export function person(page, lib = 'native') {
  const L = LIBS[lib], { mouse, keyboard } = page.mouse ? page : page.page();
  /** The middle of the first visible element that matches, waited for like a person does. */
  async function find(css, { q, text, timeout = 4000 } = {}) {
    for (const end = Date.now() + timeout; ;) {
      const at = await page.evaluate((css, q, text) => {
        const root = q ? document.querySelector(`[data-q="${q}"]`) : document;
        const el = [...root?.querySelectorAll(css) ?? []].find((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden' && (text == null || e.textContent.replace(/\s+/g, ' ').trim() === text); });
        if (!el) return null;
        el.scrollIntoView({ block: 'nearest' });
        const r = el.getBoundingClientRect(), at = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
        for (let w = window; w.frameElement; w = w.parent) { const f = w.frameElement.getBoundingClientRect(); at.x += f.x + w.frameElement.clientLeft; at.y += f.y + w.frameElement.clientTop; }
        return at;
      }, css, q ?? null, text ?? null);
      if (at) return at;
      if (Date.now() > end) throw new Error(`the person finds nothing to click: ${css} ${text ?? ''} ${q ? `in ${q}` : ''}`);
      await sleep(40);
    }
  }
  async function click(css, o) { const at = await find(css, o); await sleep(50); await mouse.move(at.x, at.y); await mouse.click(at.x, at.y); await sleep(60); }
  const ROW = L.row ?? '[role="option"]';
  const shows = (text) => find(ROW, { text, timeout: 900 }).then(() => true, () => false);
  /** While some lists are open, a press anywhere only closes them. Then they press again. */
  async function open(q, text) { for (let i = 0; i < 4; i++) { await click(L.open, { q }); if (await shows(text)) return; } }
  const take = (text) => click(ROW, { text });
  return {
    find, click, open, take,
    /** Where they would press to open the list of a question, and what a row of it looks like. */
    where: (q) => find(L.open, { q }), ROW,
    /** Open the list of a question, look at it, take a choice. */
    async pick(q, text) {
      if (L.native) { await page.focus(`[data-q="${q}"] select`); await keyboard.type(text.slice(0, 6)); await sleep(60); return; }
      for (let i = 0; i < 4; i++) { await open(q, text); await sleep(280); if (await shows(text)) break; } // it may have been the last one, on its way out
      await take(text);
      await sleep(120);
    },
    /** The little x of a list. Some show it only under the mouse. */
    async clear(q) { const at = await find(L.open, { q }); await mouse.move(at.x, at.y); await sleep(200); await click(L.clear, { q }); await sleep(100); },
    /** A file from their computer, dropped on an element. */
    async drop(css, file) {
      const { x, y } = await find(css), cdp = await page.createCDPSession(), data = { items: [], files: [file], dragOperationsMask: 1 };
      for (const type of ['dragEnter', 'dragOver', 'drop']) { await cdp.send('Input.dispatchDragEvent', { type, x, y, data }); await sleep(60); }
      await cdp.detach();
    },
    /** Replace what stands in a box. */
    async write(css, text) { await click(css); await keyboard.down('Control'); await keyboard.press('KeyA'); await keyboard.up('Control'); if (text) await keyboard.type(text); else await keyboard.press('Delete'); await sleep(60); },
  };
}
