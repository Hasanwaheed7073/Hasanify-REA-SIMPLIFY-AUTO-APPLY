/**
 * Bullhorn's career portal (github.com/bullhorn/career-portal, Angular + novo-elements): it runs on the staffing
 * agency's own website, <agency>/…/#/jobs/<id>, most often inside WordPress under /wp-content/plugins/bullhorn-oscp/.
 *
 * Seen on two live portals: address, order of loading, header, job page, the "Apply Now" window with its tags, classes
 * and ids (first name, last name, e-mail, mobile phone, resume), and the invisible decoy form that Bullhorn's "trust
 * snippet" adds at the end of <body>. Read from the portal's public script (v3.8): when a box is registered (`input`),
 * how novo-select, novo-chips, novo-checkbox and novo-file-input open, choose and close, when "Apply" can be pressed.
 * Only from the open source, because no live portal had them switched on: the self-identification block and the consent box;
 * and what follows "Apply": the window closes, a small message says thank you for three seconds, the button says "Already Applied".
 */
import { htmlPage } from '../../harness/pages.mjs';

/* eslint-disable */
function PAGE(o) {
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const app = document.querySelector('app-root'), form = {}; // the Angular form group: what is sent
  const needed = new Set(['firstName', 'lastName', 'email', 'resume', ...(o.consent ? ['consent'] : [])]);
  let applyButton = null, seq = 0;
  const has = (k) => (Array.isArray(form[k]) ? form[k].length > 0 : !!form[k]);
  const valid = () => [...needed].every(has) && /^\S+@\S+\.\S+$/.test(form.email ?? '');
  /** novo-control: the row around every question. */
  const control = (key, kind, label, inner) => {
    const row = h(`<div class="novo-form-row"><novo-control class="${kind}" data-automation-id="${key}"><div class="novo-control-container"><span><i class="bhi-lock" hidden></i></span>
      <div class="novo-control-outer-container">${label ? `<label class="novo-control-label" for="${key}">${label}</label>` : ''}
      <div class="novo-control-inner-container${needed.has(key) ? ' required' : ''}"><div class="novo-control-inner-input-container novo-control-empty"><i class="required-indicator ${kind} bhi-circle"${needed.has(key) ? '' : ' hidden'}></i>
      <div class="novo-control-input ${kind}"></div></div><div class="field-message ${kind} error-hidden"><div class="messages"><span class="error-text"></span></div></div></div></div></div></novo-control></div>`);
    row.querySelector('.novo-control-input').append(inner);
    row.refresh = () => { const box = row.querySelector('.novo-control-inner-input-container'), i = row.querySelector('.required-indicator'); box.classList.toggle('novo-control-empty', !has(key)); box.classList.toggle('novo-control-filled', has(key)); i.classList.toggle('bhi-circle', !has(key)); i.classList.toggle('bhi-check', has(key)); };
    rows.push(row);
    return row;
  };
  const rows = [], set = (k, v) => { form[k] = v; rows.forEach((r) => r.refresh()); applyButton.disabled = !valid(); };
  /** The list of a select or picker: a cdk overlay at the end of <body>, gone with the next press outside of it. */
  const overlay = (anchor, content, closed, over = false) => {
    let host = document.querySelector('.cdk-overlay-container') ?? document.body.appendChild(h('<div class="cdk-overlay-container"></div>'));
    const r = anchor.getBoundingClientRect(), n = ++seq;
    const box = h(`<div class="cdk-overlay-connected-position-bounding-box"><div id="cdk-overlay-${n}" class="cdk-overlay-pane" style="position:fixed;left:${r.left}px;top:${Math.min(over ? r.top : r.bottom, innerHeight - 250)}px;width:${Math.max(r.width, 220)}px"><div role="listbox" class="novo-overlay-panel" id="novo-overlay-${Date.now()}-${n}"></div></div></div>`);
    box.querySelector('[role=listbox]').append(content);
    host.append(box);
    const away = (e) => { if (!box.contains(e.target) && !anchor.contains(e.target)) close(); };
    const close = () => { document.removeEventListener('mousedown', away, true); box.remove(); closed?.(); };
    document.addEventListener('mousedown', away, true);
    return { close };
  };
  const text = (key, label, type) => {
    const box = h(`<div class="novo-control-input-container novo-control-input-with-label"><input autocomplete="" id="${key}" type="${type}" placeholder=""></div>`);
    box.firstChild.addEventListener('input', (e) => set(key, e.target.value));
    return control(key, 'textbox', label, box);
  };
  const file = (key) => {
    const box = h(`<novo-file-input id="${key}" name="${key}"><div></div><div class="file-output-group"></div><div class="file-input-group"><input type="file" tabindex="-1" name="${key}" id="${key}"><section><label class="boxed" for="${key}"><span>Choose a file</span><small>or <strong class="link">click to browse</strong></small></label></section></div></novo-file-input>`);
    const input = box.querySelector('input'), out = box.querySelector('.file-output-group');
    box.querySelector('label').addEventListener('click', (e) => { e.preventDefault(); input.click(); }); // the id exists twice
    input.addEventListener('change', () => {
      const f = input.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const item = h(`<div class="file-item"><label></label><div class="actions"><div><button type="button" theme="icon" icon="bhi-close" tabindex="-1"><div class="flex-wrapper"><i class="bhi-close"></i></div></button></div></div></div>`);
        item.firstChild.textContent = f.name;
        item.querySelector('button').addEventListener('click', () => { item.remove(); input.value = ''; set(key, ''); });
        out.replaceChildren(item);
        set(key, f.name);
      };
      reader.readAsDataURL(f);
    });
    const row = control(key, 'file', '', box);
    row.querySelector('.messages').append(h('<span class="description"> Accepted Resume types are ["html","text","txt","pdf","doc","docx","rtf","odt"] </span>'));
    return row;
  };
  /** novo-select: a bare <div tabindex=0>, no role; the list comes with a click or with the keyboard's focus. */
  const select = (key, label, options) => {
    const host = h(`<novo-select name="${key}"><div type="button" tabindex="0" class="empty">Select...<i class="bhi-collapse"></i></div></novo-select>`), face = host.firstChild;
    let open = null, at = -1;
    const show = () => { face.classList.toggle('empty', at < 0); face.firstChild.data = at < 0 ? 'Select...' : options[at][0]; };
    const choose = (i) => { at = i; show(); set(key, options[i][1]); };
    const toggle = (want = !open) => {
      if (!want) { open?.close(); return; }
      if (open) return;
      const ul = h('<ul tabindex="-1" class="novo-select-list active"></ul>');
      options.forEach(([t], i) => { const li = h(`<li class="${i === at ? 'active' : ''}" data-automation-value="${t}"><span>${t}</span>${i === at ? '<i class="bhi-check"></i>' : ''}</li>`); li.addEventListener('click', () => { choose(i); open.close(); }); ul.append(li); });
      open = overlay(face, ul, () => { open = null; }, true);
    };
    face.addEventListener('click', () => { setTimeout(() => face.focus()); toggle(); });
    host.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key === 'Tab') return toggle(false);
      if (e.key === 'Enter') return toggle(false);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); toggle(true); const n = at + (e.key === 'ArrowDown' ? 1 : -1); if (options[n]) choose(n); return; }
      if (/^[a-z]$/i.test(e.key)) { toggle(true); const n = options.findIndex(([t]) => t.toLowerCase().startsWith(e.key.toLowerCase())); if (n >= 0) choose(n); }
    });
    return control(key, 'select', label, host);
  };
  /** novo-chips: a search box with chips. A press takes the row the mouse is ON (mouseenter), at first the top one. */
  const chips = (key, label, placeholder, options) => {
    const host = h(`<novo-chips><div class="novo-chip-container"></div><div class="chip-input-container"><novo-picker><input type="text" autocomplete="off" class="picker-input" placeholder="${placeholder}"><i class="bhi-search"></i></novo-picker></div><div class="preview-container"><span></span></div><i class="bhi-search"></i></novo-chips>`);
    const input = host.querySelector('input'), list = h('<picker-results class="active"></picker-results>'), picked = [];
    let open = null, active = 0, timer, matches = options;
    const draw = () => {
      const rows = h('<novo-list direction="vertical"></novo-list>');
      matches.forEach(([t, v], i) => {
        const li = h(`<novo-list-item class="${i === active ? 'active' : ''} ${picked.includes(v) ? 'disabled' : ''}"><div class="list-item"><item-content><span></span></item-content></div></novo-list-item>`);
        li.querySelector('span').textContent = t;
        li.addEventListener('mouseenter', () => { active = i; [...rows.children].forEach((x, j) => x.classList.toggle('active', j === i)); });
        li.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); take(matches[active]); });
        rows.append(li);
      });
      list.replaceChildren(rows);
    };
    const chipsNow = () => { host.classList.toggle('with-value', picked.length > 0); host.firstChild.replaceChildren(...picked.map((v) => { const c = h(`<novo-chip><span><span>${options.find((x) => x[1] === v)[0]}</span></span><i class="bhi-close"></i></novo-chip>`); c.lastChild.addEventListener('click', () => { picked.splice(picked.indexOf(v), 1); chipsNow(); }); return c; })); set(key, [...picked]); };
    let marked = false; // Backspace marks the last chip first, and removes it the second time
    const take = (m) => { if (m && !picked.includes(m[1])) picked.push(m[1]); input.value = ''; matches = options; active = 0; chipsNow(); draw(); input.focus(); };
    const show = () => { if (!open) { matches = options; active = 0; draw(); open = overlay(input, list, () => { open = null; }); } };
    input.addEventListener('focus', show); input.addEventListener('click', show);
    input.addEventListener('keyup', (e) => {
      if (['Escape', 'ArrowUp', 'ArrowDown', 'Enter', 'Tab'].includes(e.key)) return;
      clearTimeout(timer);
      timer = setTimeout(() => { matches = options.filter(([t]) => t.toLowerCase().includes(input.value.toLowerCase())); active = 0; show(); draw(); }, 250);
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && open) { e.preventDefault(); take(matches[active]); } else if (e.key === 'Escape' || e.key === 'Tab') open?.close(); else if (e.key === 'Backspace' && !input.value && picked.length) { if (marked) { picked.pop(); chipsNow(); } marked = !marked; } });
    return control(key, 'chips', label, host);
  };
  const consent = () => {
    const box = h(`<novo-checkbox><div class="check-box-group"><input type="checkbox" name="consent" id="consent" style="display:none"><label for="consent"><i class="bhi-checkbox-empty"></i></label></div></novo-checkbox>`);
    const input = box.querySelector('input'), i = box.querySelector('i');
    let model = false; // only a press on the label (the drawn box) reaches the form; the hidden input alone changes the drawing
    const draw = () => { input.checked = model; i.className = model ? 'bhi-checkbox-filled' : 'bhi-checkbox-empty'; };
    input.addEventListener('change', () => { model = input.checked; draw(); });
    box.querySelector('label').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); model = !model; draw(); set('consent', model); });
    const row = h('<div class="consent-form novo-form-row" style="display:flex;gap:6px"></div>');
    row.append(control('consent', 'checkbox', '', box), h(`<label class="consent-checkbox-label">By checking this box you're agreeing to our <a href="#/privacy" target="_blank">Privacy Policy</a></label>`));
    return row;
  };
  const openWindow = () => {
    for (const k of Object.keys(form)) delete form[k]; // every window starts empty
    const win = h(`<novo-modal-container style="position:fixed;inset:0;background:#0006;z-index:10"><span></span><app-apply-modal><novo-modal style="display:block;max-width:560px;margin:20px auto;background:#fff;max-height:92vh;overflow:auto"><header theme="neutral" class="apply-modal-header novo-header"><section><div class="header-title"><div class="header-titles"><h1>${o.job}</h1></div></div></section><div class="job-details">${o.category}</div><div class="job-details">Austin, Texas | Contract</div></header>
      <section><novo-form layout="vertical"><div class="novo-form-container"><header></header><form novalidate class="novo-form"></form></div></novo-form></section>
      <footer><button theme="standard" data-automation-id="create-modal-cancel"><div class="flex-wrapper">Cancel</div></button><button theme="primary" icon="bhi-check" data-automation-id="apply-modal-save" disabled><div class="flex-wrapper"> Apply <i class="bhi-check"></i></div></button></footer></novo-modal></app-apply-modal></novo-modal-container>`);
    applyButton = win.querySelector('[data-automation-id=apply-modal-save]');
    const f = win.querySelector('form');
    f.append(text('firstName', ' First Name ', ''), text('lastName', ' Last Name ', ''), text('email', ' Email ', 'email'), text('phone', ' Mobile Phone ', 'tel'), file('resume'));
    if (o.eeoc) {
      const block = h('<div class="eeoc-form"><novo-fieldset-header><h6><i class="bhi-section"></i>Voluntary Self-Identification Form for Race, Gender and Ethnicity</h6></novo-fieldset-header></div>');
      const said = (row, text) => { row.querySelector('.messages').append(h(`<span class="description">${text}</span>`)); return row; };
      f.append(block);
      block.append(
        select('gender', ' Gender ', [['Male', 'M'], ['Female', 'F'], ['I do not wish to self-identify', 'D']]),
        chips('ethnicity', ' Ethnicity / Race ', 'Select all that apply', [['Hispanic or Latino', 'HL'], ['White', 'WH'], ['Black or African American', 'BL'], ['Asian', 'AS'], ['Native Hawaiian or Pacific Islander', 'NP'], ['American Indian or Alaskan Native', 'IA'], ['I do not wish to self-identify', 'DN']]),
        said(select('veteran', ' Veteran Status ', [['Protected Veteran', 'P'], ['Veteran', 'V'], ['Non-Veteran', 'N'], ['Decline to Answer', 'D']]), 'We are a government contractor and ask every applicant to answer this. It is voluntary.'),
        said(select('disability', ' Disability Status ', [['Disability', 'Y'], ['No Disability', 'N'], ['I do not wish to self-identify', 'D']]), 'We measure how well we reach people with disabilities. Your answer is confidential.'));
    }
    if (o.consent) f.append(consent());
    const close = () => { win.remove(); document.body.classList.remove('modal-open'); };
    win.querySelector('[data-automation-id=create-modal-cancel]').addEventListener('click', close);
    applyButton.addEventListener('click', () => {
      window.__submitted = (window.__submitted ?? 0) + 1;
      setTimeout(() => {
        const toast = h('<novo-toast theme="success" class="growlTopRight show" style="position:fixed;top:12px;right:12px;background:#dfd;padding:12px"><div class="toast-icon"><i class="bhi-check"></i></div><div class="toast-content"><h5>Thank you!</h5><p>You will be contacted by a recruiter shortly</p></div></novo-toast>');
        close(); app.append(toast); setTimeout(() => toast.remove(), 3000);
        const again = app.querySelector('[data-automation-id=apply-button]'); again.disabled = true; again.firstElementChild.textContent = 'Already Applied';
      }, 500);
    });
    document.body.classList.add('modal-open');
    app.append(win);
  };
  // The page itself: a spinner, then app.json with the agency's name, then the job.
  fetch('app.json').then((r) => r.json()).then(async (config) => {
    await new Promise((r) => setTimeout(r, 200));
    app.innerHTML = `<header icon="company" theme="neutral" condensed="true" class="novo-header condensed"><section><div class="header-title"><i class="header-icon bhi-company"></i><div class="header-titles"><h1>${config.companyName}</h1></div></div></section></header>
      <div><router-outlet></router-outlet><app-job-details><div class="background"><div class="job-container"><button theme="dialogue" icon="bhi-previous"><div class="flex-wrapper">Back</div></button>
      <div class="job-header"><span class="job-title">${o.job}</span><br><span class="category"> ${o.category} </span></div><div class="job-description-text"><p>Our client in Austin is looking for an analyst.</p></div>
      <div class="share"><button theme="primary" data-automation-id="apply-button"><div class="flex-wrapper">Apply Now</div></button><button theme="dialogue"><div class="flex-wrapper">Share This Post</div></button></div></div></div></app-job-details></div>`;
    document.title = o.job;
    app.querySelector('[data-automation-id=apply-button]').addEventListener('click', openWindow);
  });
  // Bullhorn's trust snippet: a form no person can see (1 px, off the page), against programs that fill in everything.
  setTimeout(() => {
    document.head.append(h('<style>.h9k2{position:absolute;left:-9999px;top:1000px;width:1px;height:1px;overflow:hidden;opacity:0}</style>'));
    document.body.append(h(`<form aria-hidden="true"><div class="h9k2"><label for="uq1">Qualifications</label><input type="text" id="uq1" name="uq1" tabindex="-1" autocomplete="off"></div><div class="h9k2"><label for="uq2">Languages</label><input type="text" id="uq2" name="uq2" tabindex="-1" autocomplete="off"></div>
      <div class="h9k2"><label><input type="checkbox" id="uq3" name="uq3" tabindex="-1"> I accept the terms and conditions</label></div><div class="h9k2"><button type="button" id="uq4" name="uq4" tabindex="-1">Reveal Job Description</button></div></form>`));
  }, 300);
  window.__answers = () => ({ ...form, consent: form.consent ? 'yes' : '', canApply: applyButton && !applyButton.disabled ? 'yes' : '', decoys: ['uq1', 'uq2'].map((id) => document.getElementById(id)?.value ?? '').join('') + (document.getElementById('uq3')?.checked ? 'ticked' : '') });
}

export const portal = ({ company = 'Brightwater Staffing', job = 'Senior Data Analyst', category = 'Information Technology', eeoc = false, consent = false } = {}) => ({
  page: htmlPage(`<app-root><novo-loading></novo-loading></app-root><script>(${PAGE})(${JSON.stringify({ job, category, eeoc, consent })})</script>`, {
    title: 'Career Portal',
    head: '<style>body{font:14px sans-serif;margin:0}novo-control{display:block;margin:10px 16px}input[type=text],input[type=email],input[type=tel],input:not([type]),input[type=""]{width:320px;padding:6px}novo-select>div{border:1px solid #999;width:320px;padding:6px;cursor:pointer}novo-list-item{display:block;padding:6px;cursor:pointer}.novo-overlay-panel{background:#fff;border:1px solid #999;max-height:240px;overflow:auto}.novo-select-list{list-style:none;margin:0;padding:0}.novo-select-list li{padding:6px;cursor:pointer}.cdk-overlay-container{position:relative;z-index:1000}.active{background:#dee}.bhi-checkbox-empty::before{content:"\\2610"}.bhi-checkbox-filled::before{content:"\\2611"}.novo-chip-container{display:inline}novo-chip{background:#def;margin-right:4px}footer{padding:12px}</style><script async src="https://trust-snippet.bullhornstaffing.com/trust-snippet-career-portal.min.js"></script>',
  }),
  routes: { '/wp-content/plugins/bullhorn-oscp/app.json': { body: JSON.stringify({ companyName: company, defaultLocale: 'en-US' }), type: 'application/json' }, 'https://trust-snippet.bullhornstaffing.com/trust-snippet-career-portal.min.js': { body: '', type: 'text/javascript' } },
});

/** The applicant opens the window: until then there is no form. */
export async function openForm(page) {
  await (await page.waitForSelector('[data-automation-id=apply-button]', { timeout: 6000 })).click();
  await page.waitForSelector('novo-modal form #firstName', { timeout: 4000 });
  await new Promise((r) => setTimeout(r, 400));
}
