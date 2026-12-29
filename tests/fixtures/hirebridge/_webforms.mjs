/**
 * Shared by the pages of public-sector and education systems (hirebridge, jobaps, tedk12, applitrack,
 * neogov, peopleadmin, usastaffing).
 */

/**
 * ASP.NET WebForms: some controls post the whole form when they change, and the server sends the whole
 * page again with what was posted filled in. The harness can't read multipart posts, so the page carries
 * its state itself (sessionStorage): what the server would print as value="…", `selected` and `checked`
 * is set by this script while the page is still being read. Put it at the end of the form's page.
 *
 * `server`: source of a function (target, values) => void, what the server does with a post.
 * `window.__posts` lists the controls that posted so far.
 */
export const webforms = (server = '() => {}') => `
var theForm = document.forms[0];
window.__posts = JSON.parse(sessionStorage.getItem('posts') || '[]');
window.__sent = JSON.parse(sessionStorage.getItem('sent') || '{}');
function __doPostBack(target, argument) {
  theForm.__EVENTTARGET.value = target; theForm.__EVENTARGUMENT.value = argument;
  const values = {};
  for (const [k, v] of new FormData(theForm)) if (!k.startsWith('__')) (values[k] ||= []).push(typeof v === 'string' ? v : v.name);
  (${server})(target, values);
  sessionStorage.setItem('posts', JSON.stringify([...window.__posts, target.split('$').pop()]));
  sessionStorage.setItem('sent', JSON.stringify(values));
  theForm.submit();
}
if (window.__posts.length) for (const el of theForm.elements) {
  if (!el.name || el.name.startsWith('__') || ['file', 'submit', 'button'].includes(el.type)) continue;
  const values = window.__sent[el.name] ?? [];
  if (el.type === 'checkbox' || el.type === 'radio') el.toggleAttribute('checked', values.includes(el.value));
  else if (el.localName === 'select') { for (const o of el.options) o.toggleAttribute('selected', values.includes(o.value)); }
  else if (el.localName === 'textarea') el.textContent = values[0] ?? '';
  else el.setAttribute('value', values[0] ?? '');
}`;

/** Full page loads: do something that makes the page load again, and wait until it has. */
export const afterLoad = (page, doIt) => Promise.all([page.waitForNavigation({ waitUntil: 'load' }), doIt()]);

/** A person replaces (or, with '', clears) what is in a text box. */
export async function retype(page, selector, text) {
  await page.click(selector);
  await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  if (text) await page.type(selector, text);
  await page.keyboard.press('Tab');
}

/** What the extension takes this page for (job tracker, drafts, "do you work for us?"). Values: text, RegExp or function. */
export async function readAs(tab, problems, want) {
  const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
  for (const [k, w] of Object.entries(want)) {
    if (!(w instanceof RegExp ? w.test(info[k]) : typeof w === 'function' ? w(info[k]) : info[k] === w)) problems.push(`page.${k}: expected ${w}, got ${JSON.stringify(info[k])}`);
  }
}

export const STATES = 'Alabama AL,Alaska AK,Arizona AZ,Arkansas AR,California CA,Colorado CO,Connecticut CT,Delaware DE,District of Columbia DC,Florida FL,Georgia GA,Hawaii HI,Idaho ID,Illinois IL,Indiana IN,Iowa IA,Kansas KS,Kentucky KY,Louisiana LA,Maine ME,Maryland MD,Massachusetts MA,Michigan MI,Minnesota MN,Mississippi MS,Missouri MO,Montana MT,Nebraska NE,Nevada NV,New Hampshire NH,New Jersey NJ,New Mexico NM,New York NY,North Carolina NC,North Dakota ND,Ohio OH,Oklahoma OK,Oregon OR,Pennsylvania PA,Rhode Island RI,South Carolina SC,South Dakota SD,Tennessee TN,Texas TX,Utah UT,Vermont VT,Virginia VA,Washington WA,West Virginia WV,Wisconsin WI,Wyoming WY'
  .split(',').map((s) => ({ name: s.slice(0, -3), code: s.slice(-2) }));
export const PROVINCES = 'Alberta AB,British Columbia BC,Manitoba MB,New Brunswick NB,Nova Scotia NS,Ontario ON,Quebec QC,Saskatchewan SK'.split(',').map((s) => ({ name: s.slice(0, -3), code: s.slice(-2) }));
