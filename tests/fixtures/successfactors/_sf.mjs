/**
 * SAP SuccessFactors candidate pages (career<n>.successfactors.com / .eu).
 *
 * The Quick Apply table and the paginated picklist are the real thing: markup
 * from a public Quick Apply page, behaviour from SAP's own public scripts. The
 * picklist is a text box that fetches its options from the server, 100 at a
 * time, each time it opens. It ignores `input`/`change` events: typing filters
 * through keyup only, keys are told apart by keyCode, and a key it does not
 * know (keyCode 0) counts as typing. The first option is always the empty "No
 * Selection". A dependent list stays disabled until its parent has a value.
 * The signed-in application page follows public notes by open-source tools.
 */
import { htmlPage } from '../../harness/pages.mjs';

const DIAL = 'AF93 AL355 DZ213 AS1684 AD376 AO244 AI1264 AG1268 AR54 AM374 AW297 AU61 AT43 AZ994 BS1242 BH973 BD880 BB1246 BY375 BE32 BZ501 BJ229 BM1441 BT975 BO591 BA387 BW267 BR55 VG1284 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 KY1345 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 CK682 CR506 CI225 HR385 CU53 CY357 CZ420 DK45 DJ253 DM1767 DO1809 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 FK500 FO298 FJ679 FI358 FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GD1473 GP590 GU1671 GT502 GG44 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IM44 IL972 IT39 JM1876 JP81 JE44 JO962 KZ7 KE254 KI686 KW965 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MQ596 MR222 MU230 MX52 FM691 MD373 MC377 MN976 ME382 MS1664 MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 NU683 KP850 MK389 MP1670 NO47 OM968 PK92 PW680 PA507 PG675 PY595 PE51 PH63 PL48 PT351 PR1787 QA974 RE262 RO40 RU7 RW250 WS685 SM378 ST239 SA966 SN221 RS381 SC248 SL232 SG65 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 KN1869 LC1758 VC1784 SD249 SR597 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 TL670 TG228 TO676 TT1868 TN216 TR90 TM993 TC1649 TV688 VI1340 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 VE58 VN84 YE967 ZM260 ZW263'.split(' ');
const region = new Intl.DisplayNames(['en'], { type: 'region' });
const sorted = (list) => list.sort((a, b) => a.localeCompare(b));
export const COUNTRIES = sorted(DIAL.map((d) => region.of(d.slice(0, 2))));
export const CODES = sorted(DIAL.map((d) => `${region.of(d.slice(0, 2))} (+${d.slice(2)})`));
export const STATES = 'Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming'.split(',');
export const YES_NO = ['Yes', 'No'];

/** The server side of every picklist: { name: [labels] | (parentLabel) => [labels] }. */
const PICKLISTS = '/xi/ajax/remoting/call/plaincall/picklistController.getPicklistByPage.dwr';
export const server = (lists) => ({ [PICKLISTS]: (req) => {
  const { list, parent, filter, page } = JSON.parse(req.postData());
  const labels = typeof lists[list] === 'function' ? lists[list](parent) : lists[list];
  const options = labels.map((label) => ({ label, value: String(4100 + labels.indexOf(label)) })).filter((o) => o.label.toLowerCase().includes((filter ?? '').toLowerCase()));
  const all = filter ? options : [{ label: 'No Selection', value: '' }, ...options];
  return { body: JSON.stringify({ total: all.length, items: all.slice(page * 100, page * 100 + 100) }), type: 'application/json', delay: 180 };
} });

/** The site's components, drawn in the page with ids numbered as they are made ("13:_input"). */
export const JUIC = String.raw`
let made = 8; const uid = () => (made++) + ':';
const $ = (id) => document.getElementById(id), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const NAMES = { 8: 'BACKSPACE', 9: 'TAB', 13: 'RETURN', 16: 'SHIFT', 17: 'CTRL', 18: 'ALT', 27: 'ESCAPE', 32: 'SPACEBAR', 37: 'ARROWLEFT', 38: 'ARROWUP', 39: 'ARROWRIGHT', 40: 'ARROWDOWN' };
const keyName = (e) => { const c = e.keyCode || e.charCode || 0; return c >= 48 && c <= 57 || c >= 96 && c <= 105 ? 'NUMERIC' : c >= 65 && c <= 90 ? 'ALPHA' : NAMES[c] || 'OTHER'; };
const picklists = {};
class Picklist {
  constructor(host, o) { // o: { field, list, label, required, parent, disabled, hidden, owns }
    Object.assign(this, { o, id: uid(), menu: uid(), value: { value: '', label: '' }, parentLabel: '', hiddenAt: 0, focused: 0, pages: 0 });
    const on = !o.parent && !o.disabled, id = this.id;
    host.innerHTML = '<span id="' + uid() + '" class="sfCascadingPicklist"><div id="' + id + '_selectContainer" class="paginatedPicklistContainer fd-input-group fd-input-group--control"><div class="sr-only"><div id="' + id + '_autocompleteStatus" role="status" aria-atomic="true" aria-live="polite"></div></div>'
      + '<input aria-label="' + esc(o.label) + '" autocomplete="off" type="text" placeholder="No Selection" title="" aria-' + (o.owns ? 'owns' : 'controls') + '="' + this.menu + '_listSelect" ' + (on ? 'role="combobox"' : 'disabled="true"') + (o.required ? ' aria-required="true"' : '') + ' class="rcmpaginatedselectinput rcmpaginatedselectitem rcmpaginatedselect_accessible fd-input" aria-expanded="false" id="' + id + '_input">'
      + '<button aria-label="' + esc(o.label) + '" tabindex="-1" class="rcmpaginatedselectbutton rcmpaginatedselectitem fd-select__button" type="button" id="' + id + '_selectButton" title=""' + (on ? '' : ' disabled') + '><span class="ui5" aria-hidden="true">&#x25BE;</span></button></div></span>';
    this.input = $(id + '_input'); this.button = $(id + '_selectButton');
    for (const e of [this.input, this.button]) e.addEventListener('click', () => { this.create(); this.input.focus(); });
    this.input.addEventListener('keydown', (e) => this.down(e)); this.input.addEventListener('keyup', (e) => this.up(e)); this.input.addEventListener('blur', () => this.blur());
    picklists[o.field] = this;
  }
  create() { this.popup ??= Object.assign(document.createElement('div'), { id: uid(), className: 'popupAligned-left popupAligned-top' }); this.filter(); this.input.setAttribute('aria-expanded', 'true'); }
  toggle() { if (!this.popup) this.create(); else if (!this.shown) this.reopen(); }
  reopen(text) { if (this.shown) this.hide(); if (!this.popup) this.toggle(); this.filter(text); }
  filter(text = '') { this.popup.innerHTML = '<div id="' + this.menu + '" class="globalMenu sf-combo-listselect"><div id="' + this.menu + 'container" class="scrollPage"></div></div>'; this.pages = 0; this.items = []; clearTimeout(this.fetching); this.fetching = setTimeout(() => this.page(text), 250); }
  async ask(page, filter) { return (await fetch('${PICKLISTS}', { method: 'POST', body: JSON.stringify({ list: this.o.list, parent: this.parentLabel, filter, page }) })).json(); }
  async page(filter) {
    const turn = this.turn = (this.turn || 0) + 1, n = this.pages++, { items, total } = await this.ask(n, filter);
    if (turn !== this.turn) return;
    const first = this.items.length, menu = this.popup.firstChild; this.items.push(...items);
    const part = Object.assign(document.createElement('div'), { id: this.menu + n, className: 'scrolling-page fetch-page-in-order' + (n ? '' : ' first-page') });
    part.innerHTML = items.length ? '<ul id="' + this.menu + '_listSelect" class="sf-list-select fd-list fd-list--dropdown" role="listbox" aria-expanded="true">' + items.map((o, i) => '<li role="option" id="' + this.menu + 'item' + (first + i) + '" class="globalMenuItem fd-list__item sf-list-item" aria-posinset="' + (first + i + 1) + '" aria-setsize="' + total + '" aria-selected="false" tabindex="-1"><a title="' + esc(o.label) + '" unselectable="on" role="menuitem">' + esc(o.label) + '</a></li>').join('') + '</ul>' : '<div role="alert" class="no-results globalMenuItem fd-list__item">No Results</div>';
    part.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) this.choose(+li.id.split('item')[1]); });
    menu.firstChild.append(part);
    menu.onscroll = () => { if (this.items.length < total && menu.scrollTop + menu.clientHeight > menu.scrollHeight - 40) { menu.onscroll = null; this.page(filter); } };
    if (!n) this.show();
  }
  show() {
    if (!this.shown && Date.now() - this.hiddenAt <= 250) return; // not again within 250 ms of a click elsewhere
    if (!this.shown) { this.shown = true; const r = this.input.getBoundingClientRect(); Object.assign(this.popup.style, { left: r.left + scrollX + 'px', top: r.bottom + scrollY + 'px' }); document.body.append(this.popup); document.addEventListener('mousedown', this.outside); }
    this.focus(Math.max(0, this.items.findIndex((o) => o.value === this.value.value)));
    $(this.menu + 'item' + this.focused)?.focus(); setTimeout(() => this.input.focus(), 0);
  }
  outside = (e) => { if (!this.popup.contains(e.target)) { this.hide(); this.hiddenAt = Date.now(); } };
  hide() { clearTimeout(this.typing); if (!this.popup) return; this.shown = false; this.popup.remove(); document.removeEventListener('mousedown', this.outside); this.input.setAttribute('aria-expanded', 'false'); }
  focus(i) { $(this.menu + 'item' + this.focused)?.classList.remove('is-selected'); this.focused = i; $(this.menu + 'item' + i)?.classList.add('is-selected'); }
  choose(i) { const o = this.items?.[i]; if (o) { this.set(o); this.hide(); this.input.focus(); } }
  down(e) { const k = keyName(e); if (k === 'ESCAPE') this.hide(); else if (k === 'TAB') { this.hide(); if (this.input.value !== this.value.label) this.input.value = ''; } else if (k === 'RETURN') { e.preventDefault(); e.stopPropagation(); this.toggle(); } else if (k === 'ARROWDOWN' || k === 'SPACEBAR') this.toggle(); }
  up(e) {
    const k = keyName(e);
    if (k === 'ESCAPE') this.hide(); else if (k === 'ARROWUP') this.focus(Math.max(0, this.focused - 1)); else if (k === 'ARROWDOWN') this.focus(Math.min((this.items?.length || 1) - 1, this.focused + 1));
    else if (k === 'RETURN') { if (this.shown) this.choose(this.focused); else this.reopen(this.input.value); }
    else if (['ALPHA', 'NUMERIC', 'SPACEBAR', 'BACKSPACE', 'OTHER'].includes(k)) { this.hide(); this.typing = setTimeout(() => this.reopen(this.input.value), 350); }
  }
  blur() { if (!this.shown && this.value.label !== this.input.value) this.input.value.length ? this.set(this.value) : this.set({ value: '', label: '' }); }
  set(v) {
    const label = v.value ? v.label : ''; this.input.value = label; this.input.title = label;
    if (v.value === this.value.value) return;
    this.value = v; if (this.o.hidden) $(this.o.hidden).value = v.value;
    for (const c of Object.values(picklists)) if (c.o.parent === this.o.field) c.follow(label);
  }
  async follow(parentLabel) {
    this.input.disabled = this.button.disabled = !parentLabel; if (parentLabel) this.input.setAttribute('role', 'combobox');
    this.parentLabel = parentLabel; this.set({ value: '', label: '' });
    if (parentLabel) { const { items } = await this.ask(0, ''); if (items.length === 2) this.set(items[1]); }
  }
}
const picked = (field) => picklists[field].value.value ? picklists[field].value.label : '';
const val = (id) => { const e = $(id) || document.getElementsByName(id)[0]; return !e ? '' : e.tagName === 'SELECT' ? (e.value ? e.selectedOptions[0].text : '') : e.type === 'checkbox' ? (e.checked ? 'yes' : '') : e.value; };
`;

export const CSS = '<style>.sr-only, .hiddenAriaContent { position: absolute; left: -9999px } .hide, .displayNone, .sectionContentClosed { display: none } .sf-combo-listselect { max-height: 220px; width: 330px; overflow: auto; background: #fff; border: 1px solid #888 } [class^=popupAligned] { position: absolute; z-index: 50 } .sf-list-select { list-style: none; margin: 0; padding: 0 } .sf-list-item { padding: 4px 8px; cursor: pointer } .is-selected { background: #def } .rcmpaginatedselectinput { width: 300px } th { text-align: left; font-weight: 400; width: 40% } td, th { padding: 6px } .topBar { width: 100%; text-align: left } .radioCheck { cursor: pointer; margin-right: 14px } .dot { display: inline-block; width: 10px; height: 10px; border: 1px solid #555; border-radius: 6px } .radioOn .dot { background: #06c }</style>';

/** A person choosing from a picklist: click the box, type a few letters, click the option. */
export async function pick(p, field, text) {
  const input = (await p.evaluateHandle((f) => picklists[f].input, field)).asElement();
  await p.waitForFunction((f) => !picklists[f].input.disabled, {}, field);
  await input.click();
  await p.waitForFunction((f) => picklists[f].shown, {}, field);
  if (text.length > 5) await p.keyboard.type(text.slice(0, 12));
  const option = await p.waitForFunction((f, t) => picklists[f].shown && [...picklists[f].popup.querySelectorAll('[role=option] a')].find((a) => a.title === t), {}, field, text);
  await option.click();
  await p.waitForFunction((f, t) => picked(f) === t && !picklists[f].shown, {}, field, text);
}
/** A person typing into boxes: { id or name: text }. */
export async function type(p, values) {
  for (const [id, text] of Object.entries(values)) {
    const e = (await p.evaluateHandle((k) => document.getElementById(k) || document.getElementsByName(k)[0], id)).asElement();
    if (await e.evaluate((n) => n.tagName === 'SELECT')) await e.select(await e.evaluate((n, t) => [...n.options].find((o) => o.text.trim() === t).value, text));
    else { await e.click(); await e.type(text); }
    await p.keyboard.press('Tab');
  }
}
export { htmlPage };
