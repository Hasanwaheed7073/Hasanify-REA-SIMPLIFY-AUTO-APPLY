/**
 * Factorial's application form: https://<company>.factorialhr.com/apply/<job>-<id>, .factorialhr.es for employers in Spain,
 * and /embed/apply/… inside a frame on the employer's own site.
 *
 * Everything here is taken from real pages and the script they load: plain server-made HTML, read with FormData when the button
 * (no type attribute) is pressed and sent with fetch; errors come back into the empty "errors" boxes. The country code is a
 * list of its own with Spain preselected and 25 countries under "+1". The file box is hidden, its label is the button and gives
 * way to the file name once something is chosen. Radio questions have no fieldset and no role: the question is a plain <div>.
 *
 *   factorial({ company, title, lang, questions: [{ id, key, kind: text|area|radio, label, options, required }], embed, side: [..] })
 */
import { htmlPage } from '../../harness/pages.mjs';

const EN = { page: 'Job offers, offices and team', jobs: 'Jobs', form: 'Application form', personal: 'Personal information', first: 'First name', last: 'Last name', prefix: 'Phone prefix', phone: 'Phone', url: 'Personal URL', info: 'Application information', letter: 'Cover letter',
  file: 'Upload file (max. 20MB)', photo: 'Profile picture', questions: 'Questions', terms: 'I have read and acknowledge the <a class="underline" href="/terms">Privacy Policy</a>', pool: (c) => `Yes, ${c} can add me to the talent pool and contact me about future job opportunities.`, wrong: 'Something went wrong. Try again later.', send: 'Send my application' };
export const ES = { page: 'Ofertas de empleo, oficinas y equipo', jobs: 'Ofertas de trabajo', form: 'Formulario de aplicación', personal: 'Información personal', first: 'Nombre', last: 'Apellidos', prefix: 'Prefijo telefónico', phone: 'Teléfono', url: 'URL personal', info: 'Información sobre la solicitud', letter: 'Carta de presentación',
  file: 'Subir archivo (máx. 20 MB)', photo: 'Imagen de perfil', questions: 'Preguntas', terms: 'He leído y reconozco la <a target="_blank" class="underline" href="/terms">Política de privacidad</a>', pool: (c) => `Sí, ${c} puede añadirme a la bolsa de talentos y ponerse en contacto conmigo cuando haya futuras oportunidades de empleo.`, wrong: 'Algo ha salido mal. Vuelve a intentarlo más tarde.', send: 'Enviar mi solicitud' };

const DIAL = { ES: 34, GB: 44, US: 1, FR: 33, DE: 49, IT: 39, PT: 351, AS: 1, AI: 1, AG: 1, AR: 54, AU: 61, BS: 1, BB: 1, BM: 1, BR: 55, CA: 1, CL: 56, CO: 57, DM: 1, DO: 1, EC: 593, GD: 1, GU: 1, IN: 91, JM: 1, MX: 52, MS: 1, NL: 31, PE: 51, PR: 1, KN: 1, LC: 1, CH: 41, TT: 1, UM: 1, VG: 1, VI: 1, VE: 58 };
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const errors = (name) => `<div class="errors text-red-650 pt-1 hidden" data-error-field="${name}"> </div>`;
const block = (inner) => `<div class="mb-6 sm:mb-6"><div class="flex flex-col w-full"> ${inner} </div> </div>`;
const heading = (text) => `<div class="mb-2 sm:mb-4"><h4 class="text-base sm:text-xl leading-sm sm:leading-base font-bold text-gray-500 factorial__headingFontFamily">${text} </h4></div>`;
const box = (name, label, { type = 'text', required = true } = {}) => `<label class="pb-2 text-base" for="${name}"> ${esc(label)}${required ? ' *' : ''} </label> <input class="border border-gray-150 rounded-sm p-3" id="${name}" name="${name}"${required ? ' required' : ''} type="${type}" value="">`;
const area = (name, label, required) => `<label class="pb-2 text-base" for="${name}"> ${esc(label)}${required ? ' *' : ''} </label> <textarea class="border border-gray-150 rounded-sm p-3" id="${name}" name="${name}" placeholder=""${required ? ' required' : ''} rows="4"></textarea>`;
const upload = (name, label, button, required) => `<label class="pb-2 text-base" for="${name}"> ${esc(label)}${required ? ' *' : ''} </label> <div data-controller="uploader"> <input type="hidden" name="uploader_blob_names" id="uploader_blob_names">
  <input class="uploadInput border border-gray-150 rounded-sm p-3" id="${name}" name="${name}"${required ? ' required' : ''} type="file" value=""> <label class="buttonSecondary text-center inline-block outline-none px-6 py-2 rounded-sm flex-shrink-0" for="${name}"> ${button} </label>
  <div class="inline-block selectedFile hidden bg-gray-25 rounded-sm px-8 py-6"> <div class="flex items-center"> <div class="selectedFileContent"></div> <div class="close-btn cursor-pointer inline-block pl-8"><svg width="16" height="16"></svg></div> </div> </div> </div>`;
const choice = (name, text, i) => { const id = `${name}-${slug(text)}-${i}`; return `<div class="flex items-center"> <div class="pr-2 pb-2 flex align-center"> <div class="inputRadio"> <input class="border border-gray-150" id="${id}" name="${name}" type="radio" value="${esc(text)}"> <div class="check"><svg width="16" height="16"></svg></div> </div> </div> <label class="pb-2 text-base" for="${id}"> ${esc(text)} </label> </div>`; };
const KIND = {
  text: (q) => box(`aq_${q.id}`, q.label, { required: q.required !== false }), area: (q) => area(`aq_${q.id}`, q.label, q.required !== false),
  radio: (q) => `<div class="text-base leading-base font-normal text-gray-500 text-left">${esc(q.label)}${q.required !== false ? ' *' : ''} </div><div class="mt-2"> ${q.options.map((t, i) => choice(`aq_${q.id}`, t, i)).join('\n')} </div>`,
};
const tick = (name, html) => `<div class="flex items-center"> <div class="pr-2 pb-2 flex inputCheckbox"> <input class="border border-gray-150 rounded-sm p-3" id="${name}" name="${name}" type="checkbox" value="1"> <label class="pb-2 text-base" for="${name}"> ${html} </label> </div> </div>`;

const CSS = `body{font:15px sans-serif}.hidden{display:none!important}form{width:560px}.flex{display:flex;align-items:center}.flex-col{flex-direction:column;align-items:stretch}.gap-3{gap:12px}.w-2\\/5{width:40%}.flex-1{flex:1}.mb-6{margin-bottom:18px}input[type=text],input[type=email],select,textarea{height:40px;box-sizing:border-box;width:100%}textarea{height:90px}
  .uploadInput{width:.1px!important;height:.1px!important;opacity:0;overflow:hidden;position:absolute;z-index:-1}.inputRadio{position:relative;width:20px;height:20px}.inputRadio input{position:absolute;opacity:0;width:20px;height:20px;margin:0}.check{width:18px;height:18px;border:1px solid #999;border-radius:9px;pointer-events:none}.inputRadio input:checked+.check{background:#0bb}
  .inputCheckbox input{position:absolute;opacity:0;cursor:pointer;height:0;width:0}.inputCheckbox label:before{content:"";display:inline-block;width:16px;height:16px;border:1px solid #999;margin-right:8px}.inputCheckbox input:checked+label:before{background:#0bb}`;

function behaviour(keys) {
  const form = document.querySelector('form');
  form.addEventListener('submit', (e) => e.preventDefault());
  for (const u of document.querySelectorAll('[data-controller=uploader]')) {
    const input = u.querySelector('[type=file]'), label = u.querySelector('label'), chosen = u.querySelector('.selectedFile');
    const flip = () => { label.classList.toggle('hidden'); chosen.classList.toggle('hidden'); };
    input.addEventListener('change', () => { if (input.files.length) { u.querySelector('.selectedFileContent').textContent = [...input.files].map((f) => f.name).join(', '); flip(); } });
    u.querySelector('.close-btn').addEventListener('click', () => { input.value = null; flip(); });
  }
  window.__answers = () => {
    const out = Object.fromEntries(Object.values(keys).map((k) => [k, '']));
    for (const [k, v] of new FormData(form)) if (k !== 'uploader_blob_names' && k !== 'ai_notice_shown') out[keys[k] ?? k] = v instanceof File ? v.name : v;
    return out;
  };
}

export function factorial({ company, title, lang = 'en', questions = [], embed = false, photo = false, side = [] }) {
  const t = lang === 'es' ? ES : EN, name = new Intl.DisplayNames([lang], { type: 'region' }), code = (iso, on) => `<option value="+${DIAL[iso]}"${on ? ' selected' : ''}>${name.of(iso)} (+${DIAL[iso]})</option>`;
  const [near, rest] = [Object.keys(DIAL).slice(0, 7), Object.keys(DIAL).slice(7)], at = `${embed ? '/embed' : ''}`;
  const keys = { cv: 'cv', photo: 'photo', terms_of_service: 'terms', consent_to_talent_pool: 'pool', ...Object.fromEntries(questions.map((q) => [`aq_${q.id}`, q.key])) };
  const body = `${embed ? '' : `<div id="header"></div> <div class="topNav"><ul class="navMenu"><li><a href="/#values">Values</a></li><li><a href="/#jobs">Jobs</a></li></ul></div>`}
  <div class="relative bg-white z-30"> <div class="container mx-auto pl-6 pr-6"> <div class="mb-12"><ul class="flex"> <li> <a class="underline text-gray-275" href="${at}/jobs"> ${t.jobs} </a> </li> <li class="px-4 text-gray-275"> &gt; </li> <li> <a class="underline text-gray-275" href="${at}/job_posting/${slug(title)}-317364"> ${esc(title)} </a> </li> <li class="px-4"> &gt; </li> <li> <span> ${t.form} </span> </li> </ul></div>
  <div class="mb-12"><h2 class="text-xl2 sm:text-xl3 font-bold text-gray-500 factorial__headingFontFamily">${esc(title)} </h2></div>
  <div class="flex" style="align-items:flex-start"><form action="" enctype="multipart/form-data" method="POST" data-controller="application-form">
    ${heading(t.personal)} ${block(box('first_name', t.first) + errors('first_name'))} ${block(box('last_name', t.last) + errors('last_name'))}
    ${block(`<div class="flex gap-3" style="align-items:flex-start"> <div class="flex flex-col w-2/5"> <label class="pb-2 text-base" for="phone_prefix"> ${t.prefix} </label> <div class="relative flex"> <select class="border border-gray-150 rounded-sm py-3 px-6 appearance-none w-full bg-white" id="phone_prefix" name="phone_prefix"> ${near.map((c, i) => code(c, !i)).join('\n')} ${rest.map((c) => code(c)).join('\n')} </select> </div> ${errors('phone_prefix')} </div>
      <div class="flex flex-col flex-1"> ${box('phone', t.phone)} </div> </div> ${errors('phone')}`)}
    ${block(box('email', 'Email', { type: 'email' }) + errors('email'))} ${block(box('personal_url', t.url, { required: false }) + errors('personal_url'))}
    ${heading(t.info)} ${block(area('cover_letter', t.letter, false) + errors('cover_letter'))} ${block(upload('cv', 'Curriculum vitae', t.file, true) + errors('cv'))} ${photo ? block(upload('photo', t.photo, t.file, false) + errors('photo')) : ''}
    ${questions.length ? heading(t.questions) : ''} ${questions.map((q) => block(KIND[q.kind](q) + errors(`aq_${q.id}`))).join('\n')}
    ${block(tick('terms_of_service', t.terms) + errors('terms_of_service'))} ${block(tick('consent_to_talent_pool', esc(t.pool(company))) + errors('consent_to_talent_pool'))}
    <div class="mb-6 sm:mb-6 text-red-1000 hidden" data-error-field="messages" id="flash-container"> ${t.wrong} </div>
    <button class="outline-none text-center inline-block font-bold leading-xs rounded-full text-sm px-8 py-4 buttonThemed">${t.send} </button> </form>
  <div class="pl-4"><ul>${side.map((s) => `<li class="flex items-center border-b py-4 text-gray-350"> <span class="m-1"><svg width="16" height="16"></svg></span> <span class="inline-block align-middle mr-2 ml-2">${s} </span> </li>`).join('\n')}</ul></div></div> </div> </div>
  <script>(${behaviour})(${JSON.stringify(keys)})</script>`;
  return htmlPage(body, { title: `${company} - ${t.page}`, head: `<meta property="og:title" name="title" content="${esc(company)} - ${t.page}"><style>${CSS}</style>` }).replace('<html lang="en">', `<html lang="${lang}">`);
}

/** What a person does (fairness checks): { name: text, or the words of the choice }. `page` may be a frame; the keyboard belongs to the tab. */
export async function person(page, values, { keyboard } = page) {
  for (const [name, v] of Object.entries(values)) {
    const el = await page.$(`[name="${name}"]`);
    if (await el.evaluate((e) => e.tagName === 'SELECT')) { await el.focus(); await keyboard.type(v); await keyboard.press('Tab'); }
    else if (await el.evaluate((e) => e.type === 'radio')) await (await page.evaluateHandle((n, t) => [...document.querySelectorAll(`[name="${n}"]`)].find((r) => r.value === t).parentElement, name, v)).asElement().click();
    else { await el.click(); await keyboard.type(v); }
  }
}
