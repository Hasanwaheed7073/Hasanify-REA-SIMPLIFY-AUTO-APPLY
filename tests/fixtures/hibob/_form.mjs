/**
 * HiBob's application form: https://<company>.careers.hibob.com/jobs/<id>/apply (Angular 20, Angular Material overlays).
 *
 * From the real page: every tag, class, id and name ("/candidate/firstName"), the sections with "Add" (their name is a plain
 * <span>, the button only says "Add"), the small forms that open there with Cancel / Save and turn into text when saved, the
 * list that is a <div role="button"> and opens a panel with a search box and a role="tree" of 14 drawn rows, the end date that
 * goes away with "Is current", the skills box (Enter or a comma makes a tag; its suggestion list stays empty and hidden), that
 * the button "Add file" stands alone without any file box, and that the submit button is type="button".
 * From the script the page loads: the upload window (Uppy inside a dialog, the file goes up at once, "Done" hands it over) and
 * the questionnaire (yes/no and one choice are radio buttons under a plain <div class="label">, several choices are tick boxes,
 * the star of a required question is only in the style sheet). Left out: the calendar that opens beside a date.
 *
 *   hibob({ title, place, pro: ['skills', 'education', …], questions: [{ id, key, type: open_text|yes_no|one|many, label, required, options }], consent })
 */
import { htmlPage } from '../../harness/pages.mjs';

const CSS = `body{font:15px sans-serif;margin:0;background:#f7f7f7} careers-app-root *{box-sizing:border-box} .main-content{width:900px;margin:20px auto} .bcp-section{background:#fff;border:1px solid #ccc;margin-bottom:24px} .bcp-header,.bcp-panel{padding:20px 32px}
  .bfe-wrap{display:flex;align-items:center;border:1px solid #bbb;border-radius:4px;min-height:40px;background:#fff} .bfe-input{border:0;flex:1;padding:8px 12px;font:inherit;min-height:36px;outline:0} .form-element{margin:14px 0} .label.required:after,b-input.required .bfe-label:after,b-textarea.required .bfe-label:after,b-chip-input.required .bfe-label:after,b-single-select.required .bfe-label:after,b-datepicker.required .bfe-label:after{content:" *";color:#e52c51}
  .flx{display:flex} .flx-spread{justify-content:space-between;align-items:center} [data-placeholder]:has(.btt:empty):before{content:attr(data-placeholder);color:#777} .dpi-ghost-input{width:0;border:0;padding:0;opacity:0;position:absolute} .chips-wrap{display:flex;flex-wrap:wrap;gap:6px;flex:1} b-chip{background:#eee;padding:4px 8px;margin:4px;display:inline-block}
  .brd-input,.bchk-input{clip:rect(0 0 0 0);height:1px;width:1px;margin:-1px;border:0;overflow:hidden;position:absolute!important;appearance:none} .brd-label:before,.bchk-label:before{content:"";display:inline-block;width:18px;height:18px;border:1px solid #666;margin-right:8px} .brd-label:before{border-radius:50%} input:checked+label:before{background:#3a7} button{padding:8px 16px}
  .cdk-overlay-container{position:fixed;inset:0;pointer-events:none;z-index:1000} .cdk-overlay-container>*{pointer-events:auto} .cdk-overlay-backdrop{position:absolute;inset:0} .cdk-overlay-pane{position:absolute;background:#fff;border:1px solid #aaa} .mat-mdc-autocomplete-hidden{visibility:hidden} .v-scroll{display:block;height:224px;overflow:auto;position:relative} .cdk-virtual-scroll-content-wrapper{position:absolute;left:0;right:0} .option{height:32px;padding:6px 12px;cursor:pointer}
  .mat-mdc-dialog-panel{left:340px;top:120px;width:600px;padding:20px} .bmu-dashboard{position:relative;height:30px} .uppy-Root [hidden]{display:none} .bmu-empty-state{padding:30px;text-align:center} .bmu-footer{display:flex;justify-content:flex-end;gap:12px} .bmu-footer [hidden],b-media-uploader [hidden]{display:none!important}`;

/** Runs in the page: what Angular does there. */
function app(spec) {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], on = (n, t, f) => n.addEventListener(t, f);
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const model = {}, chips = [], LISTS = { language: spec.languages, proficiency: spec.levels };
  let ids = 20;
  const mark = (n, ok) => { const h = $('[formelement]', n) ?? n; h.classList.remove('ng-pristine', 'ng-untouched', 'ng-valid', 'ng-invalid'); h.classList.add('ng-dirty', 'ng-touched', ok ? 'ng-valid' : 'ng-invalid'); };
  const label = (path, text) => `<b-form-element-label class="bfe-label flx flx-wrap"><label for="${path}" id="label-${path}"><div class="btt initialized" data-max-lines="1"><span>${text}</span></div></label></b-form-element-label>`;
  const host = (tag, path, f, inner, more = '') => `<div class="form-element ${path} col-md-${f.width ?? 'Full'}"><${tag} formelement="${path}" data-testid="${path}" aria-disabled="false" class="${f.required ? 'required ' : ''}has-label ng-untouched ng-pristine ${f.required ? 'ng-invalid' : 'ng-valid'}"${more}${f.required ? ' required=""' : ''}>${inner}</${tag}></div>`;
  const overlay = () => $('.cdk-overlay-container') ?? document.body.appendChild(make('<div class="cdk-overlay-container"></div>'));

  const CONTROL = {
    text(values, path, f) {
      const attrs = `${f.required ? ' required=""' : ''} id="${path}" name="${path}" aria-invalid="false" aria-describedby="${path}-message"`;
      const n = make(host(f.area ? 'b-textarea' : 'b-input', path, f, `${label(path, f.text)}<div class="mat-mdc-tooltip-trigger bfe-wrap">${f.area ? `<textarea class="bfe-input bta-input scroll-visible-alt bfe-textarea"${attrs}></textarea>` : `<input class="bfe-input" type="text"${attrs} autocomplete="off">`}</div>`));
      const box = $('input, textarea', n);
      on(box, 'input', () => { values[path] = box.value; mark(n, !f.required || !!box.value.trim()); });
      return n;
    },
    date(values, path, f) {
      const n = make(host('b-datepicker', path, f, `${label(path, f.text)}<div class="bfe-wrap has-prefix"><b-icon class="bfe-prefix input-icon"><span aria-hidden="true" class="b-icon b-icon-calendar-date"></span></b-icon><input class="bfe-input" type="text"${f.required ? ' required=""' : ''} autocomplete="off" id="${path}" name="${path}" placeholder="mm/dd/yyyy"><input type="text" readonly="" tabindex="-1" aria-hidden="true" class="mat-datepicker-input dpi-ghost-input" aria-haspopup="dialog" data-mat-calendar="mat-datepicker-${ids++}"><span class="bfe-suffix" hidden=""><b-icon role="button" class="clear-input"></b-icon></span></div><mat-datepicker hidden=""></mat-datepicker>`, ' data-type="date"'));
      const [box, ghost] = $$('input', n);
      const read = () => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(box.value.trim()); values[path] = m && m[1] <= 12 && m[2] <= 31 ? `${m[3]}-${m[1].padStart(2, 0)}-${m[2].padStart(2, 0)}` : ''; ghost.value = values[path] ? box.value : ''; mark(n, !f.required || !!values[path]); };
      on(box, 'input', read); on(box, 'change', read);
      return n;
    },
    tick(values, path, f) {
      const n = make(host('b-checkbox', path, f, `<div class="flx min-w-0"><input type="checkbox" tabindex="-1" class="bchk-input" id="${path}" name="${path}" aria-checked="false" aria-labelledby="bfe-label-${path} label-${path}"><label class="mat-mdc-tooltip-trigger bchk-label min-w-0" id="label-${path}" tabindex="0" for="${path}"><span class="bchk-label-content flx-col min-w-0"><span class="bchk-label-text-row flx"><span class="min-w-0 bchk-label-text hyphenate">${f.text}</span></span></span></label></div>`));
      const box = $('input', n);
      on(box, 'change', () => { values[path] = box.checked; box.setAttribute('aria-checked', box.checked); f.then?.(box.checked, n); });
      return n;
    },
    list(values, path, f) {
      const n = make(host('b-single-select', path, f, `${label(path, f.text)}<div cdkoverlayorigin="" role="button" aria-haspopup="true" id="${path}" aria-expanded="false" aria-labelledby="label-${path}" aria-describedby="${path}-message" tabindex="0" class="bfe-wrap has-suffix panel-no-arrow"><div class="bfe-input trigger-input" data-placeholder="Select"><div class="btt initialized" data-max-lines="1"></div></div><div class="bfe-suffix"><i aria-hidden="true" class="select-chevron b-icon-medium b-icon-chevron-down">v</i></div></div><span aria-hidden="true" class="panel-backdrop" hidden=""></span>`, ' data-with-typeahead="true" data-size="regular"'));
      const origin = $('[role=button]', n), all = LISTS[f.list];
      const close = () => { overlay().replaceChildren(); origin.setAttribute('aria-expanded', 'false'); };
      const open = () => {
        const r = origin.getBoundingClientRect(), id = `list__${path}`;
        let shown = all, active = -1;
        overlay().replaceChildren(make('<div class="cdk-overlay-backdrop b-panel-backdrop b-select-backdrop cdk-overlay-backdrop-showing"></div>'), make(`<div class="cdk-overlay-connected-position-bounding-box" dir="ltr"><div id="cdk-overlay-${ids++}" class="cdk-overlay-pane b-select-panel b-select-panel-no-arrow" style="left:${r.left}px;top:${Math.min(r.bottom, innerHeight - 290)}px;width:${r.width}px"><div class="b-select-panel panel-below panel-after"><b-single-list class="b-select-list"><b-search><div class="bfe-wrap has-suffix has-prefix focused"><input type="search" class="bfe-input" id="bsrch-${ids++}" placeholder="Search" autocomplete="off" tabindex="0" role="combobox" aria-haspopup="tree" aria-expanded="true" aria-controls="${id}"></div></b-search><div class="v-scroll-wrapper no-group-header collapsible"><cdk-virtual-scroll-viewport class="cdk-virtual-scroll-viewport v-scroll scroll-visible-alt cdk-virtual-scrollable" tabindex="-1"><div class="cdk-virtual-scroll-content-wrapper"><div role="tree" class="options" aria-labelledby="label-${path}" aria-multiselectable="false" id="${id}"></div></div><div class="cdk-virtual-scroll-spacer"></div></cdk-virtual-scroll-viewport></div></b-single-list></div></div></div>`));
        origin.setAttribute('aria-expanded', 'true');
        const box = overlay(), search = $('input', box), view = $('.v-scroll', box), tree = $('[role=tree]', box);
        const choose = (o) => { values[path] = o; $('.btt', origin).innerHTML = `<span>${o}</span>`; mark(n, true); close(); };
        const draw = () => { const from = Math.max(0, Math.floor(view.scrollTop / 32) - 3); $('.cdk-virtual-scroll-spacer', box).style.height = `${shown.length * 32}px`; $('.cdk-virtual-scroll-content-wrapper', box).style.transform = `translateY(${from * 32}px)`; tree.replaceChildren(...shown.slice(from, from + 14).map((o, i) => { const row = make(`<div role="treeitem" class="mat-mdc-tooltip-trigger option-select option single-group-option${from + i === active ? ' active' : ''}" id="${id}__${o}" aria-selected="${values[path] === o}" aria-level="1"><span class="option-value pre-wrap flx-grow"><div class="btt initialized" data-max-lines="2"><span>${o}</span></div></span></div>`); on(row, 'click', () => choose(o)); return row; })); };
        on(view, 'scroll', draw); on($('.cdk-overlay-backdrop', box), 'click', close);
        on(search, 'input', () => { const q = search.value.trim().toLowerCase(); shown = all.filter((o) => o.toLowerCase().includes(q)); active = -1; view.scrollTop = 0; draw(); });
        on(search, 'keydown', (e) => { if (e.key === 'ArrowDown') { active = Math.min(active + 1, shown.length - 1); draw(); } else if (e.key === 'Enter' && shown[active]) choose(shown[active]); else if (e.key === 'Escape') close(); });
        draw(); search.focus({ preventScroll: true });
      };
      on(origin, 'click', open); on(origin, 'keydown', (e) => { if (['Enter', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); open(); } });
      return n;
    },
    chips(values, path, f) {
      const n = make(host('b-chip-input', path, f, `${label(path, f.text)}<div matautocompleteorigin="" class="bfe-wrap empty"><b-chip-list class="chips-wrap empty" data-align="left" data-type="tag" data-wrap="true"><div role="list"></div><input class="mat-mdc-autocomplete-trigger bfe-input empty" type="text"${f.required ? ' required=""' : ''} autocomplete="off" id="${path}" name="${path}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-haspopup="listbox"></b-chip-list></div><mat-autocomplete class=""></mat-autocomplete>`));
      const box = $('input', n), list = $('[role=list]', n);
      const draw = () => { list.replaceChildren(...chips.map((c, i) => { const chip = make(`<b-chip role="listitem" tabindex="0" data-index="${i}" data-size="regular" data-type="tag" data-removable="true"><span class="chip-text flx-grow" id="chp-${i}-text"> ${c} </span><span hidden="" id="chp-${i}-remove">Remove</span><b-icon role="button" tabindex="0" class="remove-button" aria-labelledby="chp-${i}-remove chp-${i}-text"><span aria-hidden="true" class="b-icon has-hover b-icon-x"></span></b-icon></b-chip>`); on($('.remove-button', chip), 'click', () => { chips.splice(i, 1); draw(); }); return chip; })); values[path] = [...chips]; mark(n, !f.required || !!chips.length); };
      const add = () => { const t = box.value.replace(/,/g, '').trim(); box.value = ''; if (t && !chips.includes(t)) { chips.push(t); draw(); } };
      on(box, 'focus', () => overlay().replaceChildren(make(`<div class="cdk-overlay-connected-position-bounding-box" dir="ltr"><div id="cdk-overlay-0" class="cdk-overlay-pane" style="visibility:hidden"><div role="listbox" class="mat-mdc-autocomplete-panel mdc-menu-surface mdc-menu-surface--open chip-input-autocomplete mat-mdc-autocomplete-hidden" id="mat-autocomplete-0"></div></div></div>`)));
      on(box, 'blur', () => overlay().replaceChildren());
      on(box, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } });
      on(box, 'input', () => { if (box.value.includes(',')) add(); });
      return n;
    },
  };

  /** "Education* [+ Add]": one small form at a time, saved entries stand below as text. */
  const PARTS = {
    languages: { path: '/candidateLanguage', items: { language: { text: 'Language', kind: 'list', list: 'language', required: true, width: 'Half' }, proficiency: { text: 'Proficiency', kind: 'list', list: 'proficiency', required: true, width: 'Half' } }, says: (v) => [v.language, v.proficiency] },
    education: { path: '/candidateEducation', items: { school: { text: 'School', required: true }, fieldOfStudy: { text: 'Field of study', required: true }, degree: { text: 'Degree', required: true }, startDate: { text: 'Start date', kind: 'date', required: true, width: 'Half' }, endDate: { text: 'End date', kind: 'date', width: 'Half' } }, says: (v) => [v.school, `${v.degree}, ${v.fieldOfStudy}`] },
    experience: { path: '/candidateExperience', items: { title: { text: 'Title', required: true }, company: { text: 'Company', required: true }, industry: { text: 'Industry' }, summary: { text: 'Summary', area: true }, startDate: { text: 'Start date', kind: 'date', required: true, width: 'Half' }, endDate: { text: 'End date', kind: 'date', width: 'Half' }, isCurrent: { text: 'Is current', kind: 'tick' } }, says: (v) => [v.title, v.company] },
    volunteerExperience: { path: '/candidateVolunteerExperience', items: { organization: { text: 'Organization', required: true }, startDate: { text: 'Start date', kind: 'date', required: true, width: 'Half' }, endDate: { text: 'End date', kind: 'date', width: 'Half' } }, says: (v) => [v.organization] },
  };
  function entries(kind, name, required) {
    const { path, items, says } = PARTS[kind], saved = (model[kind] = []);
    const n = make(`<div class="form-element /application/${kind} col-md-Full"><b-component-renderer class="min-w-0"><careers-ui-experience-form-control data-testid="efc-${kind}"><div class="flx-row flx flx-spread flx-row-align-y mrg-b-32"><div class="flx clr-grey-600"><span class="b-big-body label${required ? ' required' : ''}">${name}</span></div><b-button b-btn="" mobilebuttonhapticfeedback="addButtonTapped"><button type="button" bicon="" id="addButton" data-testid="addButton" class="addButton secondary medium"> Add </button></b-button></div></careers-ui-experience-form-control></b-component-renderer></div>`);
    const box = $('careers-ui-experience-form-control', n), add = $('#addButton', n);
    const show = () => { $$('careers-ui-experience-display-item', n).forEach((x) => x.remove()); for (const v of saved) { const [a, b] = says(v); box.append(make(`<careers-ui-experience-display-item><div class="brd rounded mrg-t-16 pad-16 flx flx-row"><div class="mrg-l-16 flx-grow flx-col"><div class="clr-grey-700 b-heading">${a}</div><div class="clr-grey-600 b-bold-body">${b ?? ''}</div></div><div class="flx align-self-center"><b-action-menu-button><button type="button" class="has-hover tertiary medium" aria-label="Menu"></button></b-action-menu-button></div></div></careers-ui-experience-display-item>`)); } };
    on(add, 'click', () => {
      const values = {}, nodes = {}, edit = make('<careers-ui-experience-edit-item class="block brd mrg-t-16 rounded"><div class="pad-24 brd-b"><b-form-generator data-edit-mode="true"><form novalidate="" class="form-root row-gap flex-layout-12-cols ng-untouched ng-pristine ng-invalid"></form></b-form-generator></div><div class="pad-24 flx justify-end"><b-button b-btn="" class="mrg-r-16"><button type="button" id="cancel-btn" class="cancel-btn secondary medium"> Cancel </button></b-button><b-button b-btn=""><button type="button" id="save-btn" class="save-btn primary medium"> Save </button></b-button></div></careers-ui-experience-edit-item>');
      add.disabled = true;
      for (const [k, f] of Object.entries(items)) nodes[k] = CONTROL[f.kind ?? 'text'](values, `${path}/${k}`, { ...f, then: k === 'isCurrent' ? (yes) => { if (yes) { nodes.endDate.remove(); delete values[`${path}/endDate`]; } else nodes.startDate.after(nodes.endDate); } : undefined });
      $('form', edit).append(...Object.values(nodes)); box.append(edit);
      const done = () => { edit.remove(); add.disabled = false; show(); };
      on($('.cancel-btn', edit), 'click', done);
      on($('.save-btn', edit), 'click', () => {
        const bad = Object.entries(items).filter(([k, f]) => f.required && !String(values[`${path}/${k}`] ?? '').trim());
        for (const [k, f] of bad) { mark(nodes[k], false); if (!$('.error-message', nodes[k])) nodes[k].append(make(`<p b-input-message="" class="error-message">${f.text} is required</p>`)); }
        if (bad.length) return;
        saved.push(Object.fromEntries(Object.keys(items).map((k) => [k, values[`${path}/${k}`] ?? ''])));
        done();
      });
      $('input', edit)?.focus({ preventScroll: true });
    });
    return n;
  }

  /** "Add file": a window with Uppy in it. The file is sent as soon as it is chosen, "Done" puts it into the form. */
  function upload(name, text, required) {
    const n = make(`<div class="form-element /document/13875664 col-md-Full"><b-component-renderer class="min-w-0"><careers-ui-upload-document-control><div class="mrg-b-16 label${required ? ' required' : ''}">${name}</div><div class="clr-grey-600 mrg-b-16"> ${text} </div><b-button b-btn=""><button type="button" bicon="" class="secondary medium"> Add file </button></b-button></careers-ui-upload-document-control></b-component-renderer></div>`);
    const box = $('careers-ui-upload-document-control', n), plain = $('b-button', n);
    const put = (file) => { model.resume = file?.name ?? ''; if (!file) { $('b-file', box)?.remove(); box.append(plain); return; } plain.remove(); const f = make(`<b-file><div class="container flx flx-spread pad-x-16 pad-y-8 gap-16 brd rounded bg-white"><div class="flx align-center"><b-icon></b-icon><div class="flx-col file-details"><span b-truncate-tooltip="" class="filename">${file.name}</span> <span class="subtitle clr-grey-600">${Math.ceil(file.size / 1024)}KB pdf</span></div></div><div class="flx gap-8 controls"><b-square-button><button type="button" id="bf-delete-btn" class="tertiary medium"></button></b-square-button></div></div></b-file>`); on($('#bf-delete-btn', f), 'click', () => put(null)); box.append(f); };
    on($('button', n), 'click', () => setTimeout(() => {
      const input = (dir) => `<input class="uppy-Dashboard-input" hidden="" aria-hidden="true" tabindex="-1" type="file" name="files[]"${dir ? ' webkitdirectory=""' : ''} accept=".pdf,.doc,.docx,.txt,.rtf">`;
      overlay().replaceChildren(make('<div class="cdk-overlay-backdrop cdk-overlay-dark-backdrop cdk-overlay-backdrop-showing"></div>'), make(`<div class="cdk-global-overlay-wrapper" dir="ltr"><div id="cdk-overlay-${ids++}" class="cdk-overlay-pane mat-mdc-dialog-panel bmu-dialog"><mat-dialog-container tabindex="-1" class="mat-mdc-dialog-container mdc-dialog cdk-dialog-container mdc-dialog--open" role="dialog" aria-modal="true" id="mat-mdc-dialog-0" aria-labelledby="mat-mdc-dialog-title-0"><b-media-uploader-dialog><b-dialog class="bg-white flx-col flx-grow"><div class="dialog-header"><h2 mat-dialog-title="" id="mat-mdc-dialog-title-0" class="mat-mdc-dialog-title mdc-dialog__title">Add document</h2></div><b-round-button b-dialog-above-header="" class="close-button mrg-l-auto"><button type="button" bicon="" class="tertiary medium"></button></b-round-button><div b-dialog-content="" class="flx-col-grow gap-16"><b-media-uploader><div class="flx-grow" data-upload-type="document" data-panel-state="addFiles"><div class="bmu-dashboard flx-grow"><div class="uppy-Root" dir="ltr"><div class="uppy-Dashboard" aria-hidden="false" aria-label="File Uploader"><div class="uppy-Dashboard-inner"><div class="uppy-Dashboard-innerWrap"><div class="uppy-Dashboard-AddFiles">${input()}${input(true)}<div class="uppy-Dashboard-AddFiles-title">Drop files here or <button type="button" class="uppy-u-reset uppy-c-btn uppy-Dashboard-browse">browse files</button></div></div></div></div></div></div></div><b-empty-state class="bmu-empty-state pad-24"><div class="b-big-body">Drag document here or <a class="b-link primary pointer-events" role="button"> upload from computer </a></div></b-empty-state></div></b-media-uploader></div><div b-dialog-footer="" class="bmu-footer flx-grow"><span class="bmu-footer-txt blk mrg-r-auto" hidden=""></span><b-button b-btn="" class="bmu-footer-btn" hidden=""><button type="button" id="done" class="primary medium"> Done </button></b-button></div></b-dialog></b-media-uploader-dialog></mat-dialog-container></div></div>`));
      const win = overlay(), file = $('.uppy-Dashboard-input', win), says = $('.bmu-footer-txt', win), done = $('#done', win);
      const browse = () => file.click();
      on($('.uppy-Dashboard-browse', win), 'click', browse); on($('.b-link', win), 'click', browse);
      on($('.close-button button', win), 'click', () => win.replaceChildren());
      on(file, 'change', () => {
        const [f] = file.files; file.value = '';
        if (!f) return;
        $('.uppy-Dashboard-innerWrap', win).innerHTML = `<div class="uppy-Dashboard-files" role="list"><div class="uppy-Dashboard-Item is-inprogress" role="listitem"><div class="uppy-Dashboard-Item-name" title="${f.name}">${f.name}</div></div></div>`;
        $('b-empty-state', win).hidden = true; says.hidden = false;
        [['20', 150], ['70', 350]].forEach(([p, ms]) => setTimeout(() => { says.textContent = ` Uploading: ${p}% `; }, ms));
        setTimeout(() => { says.hidden = true; done.closest('b-button').hidden = false; }, 700);
        on(done, 'click', () => { win.replaceChildren(); put(f); });
      });
    }, 60));
    return n;
  }

  function question(q) {
    const path = `/question/${q.id}`, inner = (tag, body) => make(`<div class="form-element ${path} col-md-Full"><b-component-renderer class="min-w-0"><careers-ui-${tag}-question-control><div class="mrg-b-16 label${q.required ? ' required' : ''}">${q.label}</div>${q.description ? `<div class="clr-grey-600 mrg-b-16"> ${q.description} </div>` : ''}${body}</careers-ui-${tag}-question-control></b-component-renderer></div>`);
    if (q.type === 'open_text') return CONTROL.text(model, path, { text: q.label, area: true, required: q.required });
    if (q.type === 'many') {
      const n = inner('multiple-choice', '<div class="flx flx-col gap-24" style="flex-direction:column"></div>'), picked = (model[path] = []);
      $('.gap-24', n).append(...q.options.map((o, i) => { const v = {}, t = CONTROL.tick(v, `bchk-${q.id}-${i}`, { text: o, then: (yes) => { if (yes) picked.push(o); else picked.splice(picked.indexOf(o), 1); } }); return t.firstElementChild; }));
      return n;
    }
    const name = `brb-17y-${ids++}`, n = inner(q.type === 'yes_no' ? 'yes-no' : 'multiple-choice', `<b-radio-button class="ng-untouched"><div role="radiogroup" class="bfe-wrap col-gap-16 flx" style="border:0;${q.type === 'one' ? 'flex-direction:column;align-items:flex-start' : ''}" id="${name}" aria-describedby="message-${name}">${q.options.map((o, i) => `<div class="flx min-w-0"><input type="radio" tabindex="-1" class="brd-input" value="${i}" id="${name}-${i}" name="${name}" aria-invalid="false" aria-labelledby="brd-label${name}-${i}"><label class="brd-label min-w-0" id="brd-label${name}-${i}" for="${name}-${i}" tabindex="${i ? -1 : 0}"><span class="brd-label-content flx-col min-w-0"><span class="brd-label-text"><div class="btt"><span>${o}</span></div></span></span></label></div>`).join('')}</div></b-radio-button>`);
    $$('input', n).forEach((r, i) => on(r, 'change', () => { model[path] = q.options[i]; $$('.selected', n).forEach((x) => x.classList.remove('selected')); r.parentElement.classList.add('selected'); }));
    return n;
  }

  const section = (tag, title, nodes) => { const id = `bcp-17y-${ids++}`, s = make(`<careers-ui-${tag}-section><b-collapsible-section><section class="${id} bcp-section"><header class="${id} bcp-header"><div class="bcp-title-wrap flx-col"><div role="heading" class="bcp-title b-display-3" id="${id}-title" aria-level="4"><div class="btt"><span>${title}</span></div></div></div></header><div class="bcp-panel" id="${id}" aria-labelledby="${id}-title" aria-hidden="false"><div class="bcp-panel-content-wrap"><b-form-generator><form novalidate="" class="form-root row-gap grid-layout-12-cols ng-untouched ng-pristine ng-invalid"></form></b-form-generator></div></div></section></b-collapsible-section></careers-ui-${tag}-section>`); $('form', s).append(...nodes); return s; };
  const PRO = {
    skills: () => CONTROL.chips(model, '/candidate/skills', { text: 'Skills', required: true }), languages: () => entries('languages', 'Languages', true),
    education: () => entries('education', 'Education', true), experience: () => entries('experience', 'Experience', true), volunteer: () => entries('volunteerExperience', 'Volunteer Experiences', false),
    resume: () => upload('Resume', 'Upload your resume', true),
  };
  setTimeout(() => {
    $('careers-app-root').innerHTML = `<app-sb-banner class="flx flx-center no-select"></app-sb-banner><router-outlet></router-outlet><recruitment-public-job-ad><recruitment-public-navbar role="banner"><careers-ui-navbar-section><div class="navbar-section-wrapper bg-white shadow flx"><a target="_blank" class="logo-link flx flx-row-align-y"></a><div class="flx-grow"></div><div class="nav-links"><b-link tabindex="0"><a tabindex="0" class="b-link slct-all">Careers homepage</a></b-link> <b-link tabindex="0"><a tabindex="0" class="b-link slct-all">Current openings</a></b-link></div></div></careers-ui-navbar-section></recruitment-public-navbar>
      <careers-ui-job-ad-section role="main" class="flx-col-grow"><careers-ui-job-ad-header class="bg-grey-100 flx flx-col gap-16"><div class="content-wrapper"><div class="title-content flx-grow"><b-back-button b-btn=""><button type="button" bicon="" class="tertiary small"> Back </button></b-back-button><b-display-2 role="heading" aria-level="3" class="job-ad-title">${spec.title}</b-display-2><div class="flx gap-4"><div class="job-ad-subtitle"><div class="btt initialized">${spec.place}</div></div></div></div></div>
      <b-tabs class="flx-col w-100"><div mat-tab-nav-bar="" role="tablist" class="mat-mdc-tab-nav-bar"><a mat-tab-link="" class="mdc-tab mat-mdc-tab-link overview" aria-selected="false" id="mat-tab-link-0" tabindex="-1" role="tab"><span>Overview</span></a> <a mat-tab-link="" class="mdc-tab mat-mdc-tab-link application mdc-tab--active" aria-selected="true" id="mat-tab-link-1" tabindex="0" role="tab"><span>Application</span></a></div></b-tabs></careers-ui-job-ad-header>
      <div class="main-content-wrapper"><careers-ui-job-ad-application-form><div class="main-content"></div></careers-ui-job-ad-application-form></div></careers-ui-job-ad-section></recruitment-public-job-ad>`;
    const main = $('.main-content'), P = (k, text, required = true, width = 'Full') => CONTROL.text(model, `/candidate/${k}`, { text, required, width });
    main.append(section('personal-profile', 'Personal information', [P('firstName', 'First name', true, 'Half'), P('lastName', 'Last name', true, 'Half'), P('email', 'Email'), P('phone', 'Phone', false)]));
    main.append(section('professional-profile', 'Professional profile', spec.pro.map((k) => PRO[k]())));
    if (spec.questions.length) main.append(section('questionnaire', 'Questionnaire', spec.questions.map(question)));
    main.append(make('<careers-ui-privacy-policy class="mobile-padding"><div class="pad-t-16"><b-link><a tabindex="0" class="b-link slct-all" href="https://www.hibob.com/privacy/" target="_blank">Bob Hiring privacy notice (platform provider)</a></b-link></div></careers-ui-privacy-policy>'));
    const consent = main.appendChild(make('<careers-ui-consent class="mobile-padding"><form novalidate=""></form></careers-ui-consent>')).firstElementChild;
    if (spec.consent) consent.append(CONTROL.tick(model, 'initialConsent', { text: 'I agree that my personal data will be used in accordance with the privacy policies outlined above.', required: true }), CONTROL.tick(model, 'extendedConsent', { text: 'I agree that my data is kept for 12 months to be considered for other jobs.' }));
    else consent.append(make('<div class="form-element initialConsent pad-24 bg-light-grey rounded"><b-label-value-form-element formelement="initialConsent" class="has-label ng-untouched"><b-label-value><div class="blv-label flx"><span class="inl">By submitting your application, you acknowledge that your personal data will be used in accordance with the privacy policies outlined above.</span></div></b-label-value></b-label-value-form-element></div>'));
    main.append(make('<div class="content-footer mobile-padding"><b-button b-btn=""><button type="button" id="apply-to-job-btn" data-testid="apply-to-job-btn" class="apply-to-job-btn primary medium"> Apply </button></b-button></div>'));
    on($('#apply-to-job-btn'), 'click', () => { window.__submitted = (window.__submitted ?? 0) + 1; });
  }, 350);
  const row = (v) => Object.values(v).join('; ');
  window.__answers = () => ({
    firstName: model['/candidate/firstName'], lastName: model['/candidate/lastName'], email: model['/candidate/email'], phone: model['/candidate/phone'], skills: chips, resume: model.resume ?? '',
    languages: (model.languages ?? []).map(row), education: (model.education ?? []).map(row), experience: (model.experience ?? []).map(row), volunteer: (model.volunteerExperience ?? []).map(row), open: $$('careers-ui-experience-edit-item').length,
    ...Object.fromEntries(spec.questions.map((q) => [q.key, model[`/question/${q.id}`]])), consent: model.initialConsent ? 'yes' : '', keep: model.extendedConsent ? 'yes' : '',
  });
}

const LANGUAGES = ['Afar', 'Abkhazian', 'Avestan', 'Afrikaans', 'Akan', 'Amharic', 'Arabic', 'Bengali', 'Bulgarian', 'Catalan', 'Chinese', 'Croatian', 'Czech', 'Danish', 'Dutch', 'English', 'Estonian', 'Finnish', 'French', 'German', 'Greek', 'Hebrew', 'Hindi', 'Hungarian', 'Italian', 'Japanese', 'Korean', 'Polish', 'Portuguese', 'Romanian', 'Russian', 'Serbian', 'Slovak', 'Spanish', 'Swedish', 'Turkish', 'Ukrainian', 'Vietnamese'];
const LEVELS = ['Native', 'Expert (C2)', 'Advanced (C1)', 'Upper Intermediate (B2)', 'Intermediate (B1)', 'Foundational (A2)', 'Beginner (A1)'];

export function hibob({ title, place = 'Hybrid · Austin, United States', pro = ['languages', 'skills', 'education', 'experience', 'volunteer', 'resume'], questions = [], consent = false }) {
  const spec = { title, place, pro, questions: questions.map((q) => (q.type === 'yes_no' ? { options: ['Yes', 'No'], ...q } : q)), consent, languages: LANGUAGES, levels: LEVELS };
  return htmlPage(`<careers-app-root ng-version="20.3.9"></careers-app-root><script>(${app})(${JSON.stringify(spec).replace(/</g, '\\u003c')})</script>`, { title: 'Careers', head: `<base href="/"><style>${CSS}</style>` });
}
