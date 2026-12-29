/**
 * Shared parts of a simulated PageUp application, secure.dc<n>.pageuppeople.com/apply/<client number>/aw/applicationForm/….asp,
 * for an invented employer. The real host answers automated visits with a picture puzzle, so nothing of the form itself was seen.
 * Known from what the public can read (December 2026): the addresses and their parameters, the window title "Edit profile -
 * Personal details - <Employer>", the order of the steps, the buttons "Save and continue" and "Submit application" (applicant guide
 * of a state employer), and the labels and choices of the questions (indexed pages of several employers).
 * From memory: tags, classes and names (the site's own way of naming, sFirstName, lCountryID, is only known from its addresses:
 * lJobID, sLanguage), and that every page is sent to its own address and comes back with the mistakes marked.
 */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const COMPANY = 'Harborview Institute', HOST = 'https://secure.dc4.pageuppeople.com', BASE = '/apply/1009/aw/applicationForm/';
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CSS = `body{margin:0;font:14px/1.5 Arial,sans-serif;color:#333}#wrapper{max-width:860px;margin:0 auto;padding:16px}.form-row{padding:7px 0;overflow:hidden}.form-label{float:left;width:260px}.form-field{margin-left:270px}.form-field input[type=text],.form-field input[type=email],.form-field input[type=tel],.form-field textarea,.form-field select{padding:5px;font:inherit;min-width:260px;box-sizing:border-box}.form-field .date-part{min-width:80px}.mandatory{color:#b00}.error{color:#b00;font-weight:bold}.steps{list-style:none;display:flex;gap:18px;padding:0}.steps .current{font-weight:bold}fieldset{border:0;border-top:1px solid #ccc;padding:10px 0;margin:0}legend{font-size:18px;padding-right:10px}`;

const star = (r) => (r ? ' <span class="mandatory">*</span>' : '');
const row = (id, label, control, r, e) => `<div class="form-row${e ? ' has-error' : ''}"><div class="form-label"><label for="${id}">${label}${star(r)}</label></div><div class="form-field">${control}${e ? `<div class="error">${e}</div>` : ''}</div></div>`;
const options = (list, v, first = 'Select') => `<option value="">${first}</option>${list.map((o, i) => `<option value="${i + 1}"${String(v) === String(i + 1) ? ' selected' : ''}>${o}</option>`).join('')}`;
/** What a page can ask. Lists send numbers; `words` turns them back into what the applicant sees. */
export const text = (id, label, { required, type = 'text', max = 100, note = '' } = {}) => ({ id, required, label, html: (v, e) => row(id, label, `<input type="${type}" name="${id}" id="${id}" maxlength="${max}" value="${esc(v[id])}">${note ? `<div class="help">${note}</div>` : ''}`, required, e[id]) });
export const area = (id, label, { required } = {}) => ({ id, required, label, html: (v, e) => row(id, label, `<textarea name="${id}" id="${id}" rows="5" cols="50">${esc(v[id])}</textarea>`, required, e[id]) });
export const list = (id, label, choices, { required } = {}) => ({ id, required, label, choices, html: (v, e) => row(id, label, `<select name="${id}" id="${id}">${options(choices, v[id])}</select>`, required, e[id]) });
export const radio = (id, label, choices, { required } = {}) => ({ id, required, label, choices, html: (v, e) => `<div class="form-row${e[id] ? ' has-error' : ''}"><div class="form-label" id="${id}_label">${label}${star(required)}</div><div class="form-field" role="radiogroup" aria-labelledby="${id}_label">${choices.map((c, i) => `<div><input type="radio" name="${id}" id="${id}_${i + 1}" value="${i + 1}"${String(v[id]) === String(i + 1) ? ' checked' : ''}> <label for="${id}_${i + 1}">${c}</label></div>`).join('')}${e[id] ? `<div class="error">${e[id]}</div>` : ''}</div></div>` });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], numbers = (from, to) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + (to > from ? i : -i));
/** A date as three lists: Day, Month, Year. */
export const date = (id, label, { required, from = 2028, to = 1940 } = {}) => ({ id, required, label, parts: [`${id}_day`, `${id}_month`, `${id}_year`], html: (v, e) => { const l = (p, all, first) => `<select class="date-part" name="${id}_${p}" id="${id}_${p}" title="${first}"><option value="">${first}</option>${all.map(([x, t]) => `<option value="${x}"${String(v[`${id}_${p}`]) === String(x) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  return row(`${id}_day`, label, `${l('day', numbers(1, 31).map((n) => [n, n]), 'Day')} ${l('month', MONTHS.map((m, i) => [i + 1, m]), 'Month')} ${l('year', numbers(from, to).map((n) => [n, n]), 'Year')}`, required, e[id]); } });
export const group = (title, items) => ({ items, html: (v, e) => `<fieldset><legend>${title}</legend>${items.map((f) => f.html(v, e)).join('')}</fieldset>` });
export const html = (h) => ({ html: () => h });

const all = (items) => items.flatMap((f) => (f.items ? all(f.items) : f.id ? [f] : []));
/** `pages`: [{ path, title, heading, items, button }]. The server keeps what was sent, and only goes on when nothing required is missing. */
export function site(pages) {
  const saved = {};
  const words = (v) => Object.fromEntries(pages.flatMap((p) => all(p.items)).flatMap((f) => (f.parts ? f.parts.map((k) => [k, k.endsWith('_month') ? MONTHS[v[k] - 1] ?? '' : v[k] ?? '']) : [[f.id, f.choices ? f.choices[v[f.id] - 1] ?? '' : v[f.id] ?? '']])));
  const doc = (i, v = saved, e = {}) => { const p = pages[i];
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${p?.title ?? `Application submitted - ${COMPANY}`}</title><style>${CSS}</style></head><body><div id="wrapper"><div id="header"><img src="/logo.gif" alt="${COMPANY}" width="120" height="30"></div>
      ${p ? `<ol class="steps">${pages.map((x, n) => `<li${n === i ? ' class="current"' : ''}>${x.heading}</li>`).join('')}</ol><h1>${p.heading}</h1>${Object.keys(e).length ? '<div class="error" role="alert">Please correct the errors below and try again.</div>' : ''}
      <form name="frmApplication" id="frmApplication" method="post" action="${BASE}${p.path}">${p.items.map((f) => f.html(v, e)).join('')}<div class="buttons"><input type="submit" name="btnBack" value="Back" formnovalidate> <input type="submit" name="btnContinue" id="btnContinue" value="${p.button ?? 'Save and continue'}"></div></form>` : '<h1>Application submitted</h1><p>Your application has been submitted.</p><a href="#">Back to home</a> <a href="#">Close window</a>'}</div>
      <script>window.__page = ${i}; window.__refused = ${JSON.stringify(e)}; (function () { var saved = ${JSON.stringify(words(saved))}, lists = {};
      window.__answers = function () { var out = Object.assign({}, saved), f = document.getElementById('frmApplication'); if (!f) return out;
        [].forEach.call(f.elements, function (el) { if (!el.name || el.type === 'submit') return; if (el.type === 'radio') { if (!(el.name in lists)) lists[el.name] = 1, out[el.name] = ''; } else out[el.name] = el.localName === 'select' ? (el.value ? el.selectedOptions[0].text : '') : el.value; });
        [].forEach.call(f.querySelectorAll('input[type=radio]:checked'), function (r) { out[r.name] = f.querySelector('label[for="' + r.id + '"]').textContent; }); lists = {}; return out; }; })();</script></body></html>`; };
  const routes = { '/logo.gif': { type: 'image/gif', body: 'GIF89a' } };
  pages.forEach((p, i) => { routes[BASE + p.path.split('?')[0]] = (req) => {
    if (req.method() !== 'POST') return doc(i);
    const v = Object.fromEntries(new URLSearchParams(req.postData() ?? '')), e = {};
    for (const f of all(p.items)) if (f.required && (f.parts ?? [f.id]).some((k) => !v[k])) e[f.id] = 'This field is compulsory.';
    if (Object.keys(e).length) return doc(i, v, e);
    Object.assign(saved, v); return doc(i + 1);
  }; });
  return { routes };
}

// ---- For steps() and human() --------------------------------------------------------------------------------------
export async function type(page, id, value) { await page.click(`#${id}`, { count: 3 }); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value); await page.keyboard.press('Tab'); }
export async function choose(page, id, words) { await page.focus(`#${id}`); await page.keyboard.type(words); await page.keyboard.press('Tab'); }
export async function tick(page, id, words) { await page.evaluateHandle((n, w) => [...document.querySelectorAll(`input[name="${n}"]`)].find((r) => document.querySelector(`label[for="${r.id}"]`).textContent === w), id, words).then((h) => h.click()); }
/** Press the main button. True when the next page came, else what the site complains about. */
export async function next(page) { const at = await page.evaluate(() => window.__page); await Promise.all([page.waitForNavigation(), page.click('#btnContinue')]); const now = await page.evaluate(() => [window.__page, window.__refused]); return now[0] > at ? true : JSON.stringify(now[1]); }
