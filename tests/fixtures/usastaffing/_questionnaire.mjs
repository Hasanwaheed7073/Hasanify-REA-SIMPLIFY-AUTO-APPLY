import { htmlPage } from '../../harness/pages.mjs';

/**
 * USA Staffing, where USAJOBS sends applicants (apply.usastaffing.gov): the questionnaire of a federal job, after
 * two public previews (/ViewQuestionnaire/<id>). Blazor: the page is drawn late, radio buttons get a random name on
 * every load, check boxes and text boxes have no name at all, the site hears `change` only. A question is
 * div#questionText<id> with its number beside it, the answers stand in the next row; no fieldset per question.
 * Agency, job title and dates stand in a <dl> on top, not in a heading; the page's title is "Application Manager".
 * Real: all of that markup, sections and the usual federal questions (shortened). The preview locks everything with
 * <fieldset disabled>; that the form is the same without the lock, the last section and its buttons are from memory.
 */
const script = (sections, head) => `
const sections = ${JSON.stringify(sections)}, head = ${JSON.stringify(head)}, state = {}, bl = (() => { let n = 2; return () => '_bl_' + (++n) + '=""'; })();
let id = 107328529;
const guid = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
function control(key, kind, options) {
  if (kind === 'textarea') return '<div><textarea aria-labelledby="questionText' + id + '" rows="2" id="a' + id + '" class="form-control resize valid" ' + bl() + ' data-of="' + key + '"></textarea></div>';
  const name = guid();
  return (options ?? []).map((t, i) => kind === 'radio'
    ? '<div class="form-check"><input id="r' + id + i + '" class="form-check-input valid" type="radio" name="' + name + '" ' + bl() + ' data-of="' + key + '"> <label class="form-check-label" for="r' + id + i + '">' + t + '</label></div>'
    : '<div class="form-check"><input id="' + (id * 10 + i) + '" currentvalue="58449' + i + '" type="checkbox" class="form-check-input valid" value="True" ' + bl() + ' data-of="' + key + '"> <label class="form-check-label" for="' + (id * 10 + i) + '">' + t + '</label></div>').join('');
}
function draw() {
  document.querySelector('#app').innerHTML = '<div><div class="container am-container d-flex flex-column gap-2"><header class="content head"><div class="card border-0 w-100"><div class="card-body p-0 m-3"><div class="row justify-content-center"><div class="col-sm-4"><img class="img-fluid" alt="' + head.agency + ' Logo" src="/logo.gif"></div><div class="col-sm-6"><div class="card-text"><dl class="row g-0">'
    + [['Position Title', head.title], ['Agency', head.agency], ['Announcement Number', '<a target="_blank" href="https://www.usajobs.gov/GetJob/ViewDetails/899900100">OHS-26-13100742-DE</a>'], ['Open Period', 'Dec 02, 2026 to Jan 16, 2027']].map(([t, d]) => '<dt class="col-sm-4"><span>' + t + '</span></dt><dd class="col-sm-8">' + d + '</dd>').join('')
    + '</dl></div></div></div></div></div></header><div role="main" class="content am-content"><div class="container"><div class="row"><form><div class="row push-down-75"><div id="AnnouncementSections">'
    + sections.map(([title, questions]) => { let nr = 0; return '<div class="spacer-15"><div class="col-md-10 offset-md-1"><span class="font-18">' + title + '</span> <fieldset><div class="col flex-grow-1 ms-3">'
      + questions.map(([key, kind, words, options]) => { id++; return '<div class="my-3"><div class="row" id="questionText' + id + '">' + (kind === 'text' ? '<div class="col ps-0">' + words + '</div>' : '<div class="col-auto px-0"><span class="required"></span> ' + (++nr) + '.</div><div class="col-11 ps-1">' + words + '</div>') + '</div><div class="row"><div class="col mt-2 answertext">' + control(key, kind, options) + '</div></div> <br> <div></div></div>'; }).join('') + '</div></fieldset></div></div>'; }).join('')
    + '</div></div><div class="d-flex"><button type="button" class="btn btn-secondary">Previous</button> <button type="button" class="btn btn-primary">Save and Continue</button></div></form></div></div></div></div></div>';
}
document.addEventListener('change', (e) => { // @bind: the component hears of a finished change only
  const el = e.target, key = el.dataset.of; if (!key) return;
  const label = el.nextElementSibling?.textContent;
  if (el.type === 'radio') state[key] = label; else if (el.type === 'checkbox') state[key] = el.checked ? [...(state[key] ?? []), label] : state[key].filter((x) => x !== label); else state[key] = el.value;
});
setTimeout(draw, 700); // WebAssembly starts first
window.__answers = () => state;`;

/** `sections`: [heading, [[answer key, 'radio' | 'checkbox' | 'textarea' | 'text', words, options]]] */
export const questionnaire = (sections, head) => htmlPage(`<div id="app" class="d-flex flex-column min-vh-100"><div class="loading">Loading...</div></div><div id="blazor-error-ui" style="display:none"> An error has occurred. This application may no longer respond until reloaded. <a href="" class="reload">Reload</a> <a class="dismiss">x</a> </div><script>${script(sections, head)}</script>`,
  { title: 'Application Manager', head: '<style>body{font:15px sans-serif}.row{display:flex;flex-wrap:wrap}.col,.col-11{flex:1 1 0}.my-3{margin:16px 0}.required::before{content:"*";color:#b00}.font-18{font-size:18px;font-weight:700}fieldset{border:0}textarea{width:90%}dt{width:30%}dd{width:60%;margin:0}</style>' });

/** A person picks the answer `text` of question `key`. */
export async function pick(page, key, text) {
  await page.waitForSelector(`[data-of="${key}"]`);
  const el = await page.evaluateHandle((k, t) => [...document.querySelectorAll(`[data-of="${k}"]`)].find((x) => x.nextElementSibling.textContent === t), key, text);
  await el.asElement().click();
}
export const YES_NO = ['Yes', 'No'];
