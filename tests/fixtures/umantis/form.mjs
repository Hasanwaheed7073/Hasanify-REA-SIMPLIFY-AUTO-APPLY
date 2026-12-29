/**
 * Umantis (Haufe, now Abacus): /Vacancies/<job>/Application/New/1 at recruitingapp-<customer number>.umantis.com or on the
 * employer's own domain, as seen in December 2026 at two employers. One server-rendered page, names form_data1, form_data2 …
 *   • new design ("2023"): every question is a row with label, "*" and ":" as separate words; questions with many answers are
 *     hidden <select multiple> with a drawn pair of lists beside them ("available" / "selected"); nationalities are adjectives
 *   • older design: plain boxes and lists, a date of birth split over three hidden fields
 *   • what has to be answered: the star stands beside the <label>, not in it. The new design adds aria-required to most boxes,
 *     but not to the lists behind the drawn pairs; the older one has nothing but the star
 *   • both start every list with "Bitte wählen" and a line of dashes, both without a value
 *   • sending the form also opens an account, therefore the password box
 *   • the title of the page is "<Job> - Bewerbung | <name the employer gave the portal>"; <meta name="ATS"> names the system.
 *     One of the two employers has an address like bewerbung.kqx.de: three letters before ".de", as many German companies have
 * From memory: that a click moves an entry from one drawn list to the other. Simulated: the looks of a chosen file.
 * Left out: on the new design the real page changes the class of <body> about 8 times a second, for as long as it is open.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { libPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';
import { withoutExtension } from '../ashby/_form.mjs';

const JOB = 'Datenanalyst (w/m/d) im Qualitätsmanagement';
const HOSTED = 'https://recruitingapp-4711.umantis.com/Vacancies/461/Application/New/1', OWN = 'https://bewerbung.kqx.de/Vacancies/10801/Application/New/1';

const row = (id, label, inner, { need, group, set = group, plain = group } = {}) => `<div class="form_content_row"${group ? ` role="radiogroup" aria-labelledby="radio_group_${id}"` : ''}${need ? ` id="jquery_mustfield_${id}"` : ''}${need && group ? ' aria-required="true"' : ''}> ${set ? '<fieldset class="form_content_fieldset"><legend>' : ''}<div class="form_content_left_boundary"> <div class="form_content_left"${group ? ` id="radio_group_${id}"` : ''}>${plain ? `${label} ` : `<label class="form_content_label" for="input_${id}">${label} </label>`}${need && label ? '<span class="form_content_label_mustsign" aria-hidden="true">*</span>' : ''}${label ? '<span class="form_content_label_colon" aria-hidden="true">:</span>' : ''} </div> </div>${set ? '</legend>' : ''} <div class="form_content_right_boundary" itemid="${id}" id="value_${id}"> <div class="form_content_right ">${inner}</div> </div> <div style="clear: both" aria-hidden="true"></div>${set ? '</fieldset>' : ''} </div>`;
const text = (n, id, label, o = {}) => row(id, label, `<input${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.said ? ` aria-label="${o.said}"` : ''} id="input_${id}"${o.need ? ' class="mustfield"' : ''} type="${o.type ?? 'text'}" size="55" name="form_data${n}" value=""${o.need ? ' aria-required="true"' : ''}>`, o);
const area = (n, id, label, o) => row(id, label, `<textarea role="textbox" autocomplete="&nbsp;" aria-multiline="true" id="input_${id}" class=" textarea-nrows" name="form_data${n}" rows="5" cols="55"${o?.need ? ' aria-required="true"' : ''}></textarea>`, o);
const list = (n, id, label, options, o) => row(id, label, `<div class="select-wrapper"><select aria-label="${label} Dropdown-Listenfeld" class="form_dropdown" id="input_${id}" name="form_data${n}"><option value="">Bitte wählen</option><option value="">-----------------------------------------</option>${options.map(([v, t]) => `<option id="input_${id}_option_${v}" value="${v}" title="${t}">${t}</option>`).join('')}</select></div>`, o);
const radios = (n, id, label, options, o) => row(id, label, options.map(([v, t, on]) => ` <label class="form_element_radiobutton" for="input_${id}__${v}"><input id="input_${id}__${v}" role="radio" name="form_data${n}" class="form_element_radiobutton" type="radio" value="${v}"${on ? ' checked=""' : ''}><span>${t}</span></label> <br>`).join(''), { ...o, group: true });
const tick = (n, id, label, before = '') => row(id, before, `<div class="form_element_checkbox"><input class="form_element_checkbox" id="input_${id}" name="form_data${n}" type="checkbox" value="1"${before ? ' aria-required="true"' : ''}><label for="input_${id}"><span class="form_content_label">${label} </span></label></div>`, { need: !!before, plain: true });
const file = (n, id, label, o = {}) => row(id, label, `<div class="uploadBox__file"><i class="uploadBox__file-up icon"></i> <div class="uploadBox__file-wrap"> <input class="uploadBox__file-input" aria-label="Drücken Sie die Eingabetaste, um das Dokument hochzuladen ${label} " id="input_${id}" name="form_data${n}" type="file"${o.need ? ' aria-required="true"' : ''}> <label class="uploadBox__file-label hidden-mobile">Dateien zum Anhängen ablegen oder<span>Durchsuchen</span></label> </div> <i class="uploadBox__file-trash icon" role="button" aria-label="Löschen"></i> <div class="uploadBox__file-box"> <label class="uploadBox__file-title"></label> </div></div>`, o);
const pair = (n, id, label, options, o) => row(id, label, `<select class="form_multiselect u-visibility--sr-only" id="input_${id}" name="form_data${n}" multiple="" size="5">${options.map(([v, t], i) => ` <option id="option_${v}_${i + 1}" value="${v}" title="${t}">${t}</option>`).join('')} </select><div class="ui-multiselect ui-helper-clearfix ui-widget" id="input_${id}_dynamicmultiselect"><div class="available"><div class="actions ui-widget-header ui-helper-clearfix"><input aria-label="${label} multiselect" type="text" class="search empty ui-widget-content ui-corner-all"${o?.need ? ' aria-required="true"' : ''}><a href="#" class="add-all"><i class="icon addall" title="alle" aria-hidden="true"></i><span class="visually-hidden">alle</span></a></div><ul class="available connected-list" tabindex="-1"><li class="ui-helper-hidden-accessible"></li>${options.map(([v, t], i) => `<li class="ui-state-default ui-element" data-option-i="${i}" data-option-link="option_${v}_${i + 1}" title="${t}" tabindex="0">${t}</li>`).join('')}</ul></div><div class="selected"><div class="actions ui-widget-header ui-helper-clearfix"><span class="count">0 ausgewählt</span><a href="#" class="remove-all"><i class="icon removeall" title="keine" aria-hidden="true"></i><span class="visually-hidden">keine</span></a></div><ul class="selected connected-list" tabindex="-1"><li class="ui-helper-hidden-accessible"></li></ul></div></div>`, { ...o, set: true });
const section = (title, ...rows) => `<section class="form_content"> <div class="form_content_row"> <div class="actionbar_separatelinetext"> <button class="icon-button" aria-label="${title}" aria-expanded="true" type="button"> <i class="icon icon-chevron-down" aria-hidden="true"></i> </button> <h4 class="form_content_heading">${title}</h4> </div> </div>${rows.join('')}</section>`;

const NATIONS = [[29272, 'Österreichisch'], [29000, 'Afghanisch'], [29002, 'Ägyptisch'], [29010, 'Amerikanisch'], [29038, 'Britisch'], [29066, 'Deutsch'], [29150, 'Italienisch'], [29300, 'Schweizerisch'], [29340, 'Uruguayisch']];
const DEGREES = [[17020, 'Lehrabschluss'], [17040, 'Matura'], [17140, 'Doktorat / PHD'], [20000008, 'Pflichtschulabschluss'], [20000010, 'Universitätsabschluss'], [20000012, 'Fachhochschulabschluss']];
const release = (n) => radios(n, 153712, 'Datenfreigabe', [['DataAgree_Yes', 'Ich bin damit einverstanden, dass meine Daten auch über eine konkrete Stellenbesetzung hinaus gespeichert werden und ich auf interessante Stellenangebote hingewiesen werde.'], ['DataAgree_No', 'Ich möchte, dass meine Daten nach dem aktuellen Bewerbungsverfahren gelöscht werden.']], { need: true });
const password = (n) => text(n, 1151384, 'Passwort', { type: 'password', need: true });

const design2023 = [
  section('Persönliche Daten', file(3, 57632, 'Foto'), radios(4, 3611, 'Anrede', [['Salutation_F', 'Frau'], ['Salutation_M', 'Herr'], ['Salutation_D', 'Divers']], { need: true }), text(5, 132451, 'akademischer Titel', { auto: 'honorific-prefix', said: 'akademischer Titel' }), text(6, 3612, 'Vorname', { auto: 'given-name', said: 'Vorname', need: true }), text(7, 1153767, 'Mittlerer Name'), text(8, 3613, 'Nachname', { auto: 'family-name', said: 'Nachname', need: true }), text(9, 1153768, 'Titel nach Name'),
    text(11, 3614, 'E-Mail-Adresse/Login', { auto: 'email', need: true }), password(14), radios(15, 24896, 'Bevorzugte Kommunikationssprache', [['77010', 'Deutsch', true], ['77020', 'Englisch / English']])),
  section('Kontaktdaten', text(19, 3623, 'Telefonnummer', { said: 'Telefonnummer Textfeld 6' })),
  section('Weitere Angaben', pair(21, 1153770, 'Nationalität', NATIONS, { need: true }), pair(23, 135112, 'Ausbildungsabschluss', DEGREES), area(24, 135113, 'Anmerkungen zur Ausbildung', { need: true })),
  section('Dokumente', file(26, 26224, 'Lebenslauf / CV', { need: true }), file(27, 26223, 'Motivationsschreiben'), file(28, 26225, 'Zeugnisse / Bestätigungen'), file(29, 3631, 'weitere Dokumente')),
  section('Beziehung zu unserem Unternehmen', list(32, 3432, 'Wie sind Sie auf uns aufmerksam geworden?', [[14030, 'Freunde, Bekannte'], [20000080, '▹ LinkedIn'], [20000082, '▹ XING'], [14100, 'Sonstiges']]), tick(34, 153328, 'Ich bin bereits Mitarbeiter*in'), tick(35, 1153779, 'War schon mal für das Unternehmen tätig'), area(36, 1153780, 'Bemerkungen zu früherer Tätigkeit')),
  section('Datenschutzerklärung', release(41), tick(44, 3634, 'Ich bin mit der Datenschutzerklärung einverstanden', 'Bitte bestätigen')),
];
const older = [
  section('Persönliche Daten', text(8, 3612, 'Vorname', { need: true }), text(9, 3613, 'Nachname', { need: true }),
    `<div class="form_content_row"> <div class="form_content_left_boundary" id="label_26683"> <div class="form_content_left">Geburtsdatum<span class="form_content_label_colon">:</span> </div> </div> <div class="form_content_right_boundary"> <fieldset class="date singular-input" data-picker-enabled="true"> <label class="date"> <span class="u-visibility--sr-only" id="label_26683_span">Geburtsdatum</span> <input type="text" data-picker-type="date" aria-labelledby="label_26683_span" placeholder="mm/dd/yyyy"> ${['month', 'day', 'year'].map((p) => `<input class="input_26683" id="input_26683_${p}" type="hidden" name="form_data10" value="">`).join(' ')} </label> <button type="button" class="picker-trigger" aria-hidden="true"> <i class="calenderfrom icon"></i> </button> </fieldset> </div> </div>`,
    text(12, 3614, 'E-Mail-Adresse/Login', { need: true }), password(15), text(17, 128557, 'Straße', { need: true }), text(18, 128558, 'PLZ', { need: true }), text(19, 128559, 'Ort', { need: true }), text(20, 3622, 'Telefon', { need: true })),
  section('Ausbildung', list(25, 1153776, 'Schulabschluss', [[1012000, 'Abitur'], [1012002, 'Fachhochschulreife'], [1012004, 'Mittlerer Schulabschluss']]), list(29, 135123, 'Ihre Studienrichtung', [[38999441, 'Wirtschaftsinformatik'], [1003002, 'Informatik'], [1003004, 'Mathematik'], [1003008, 'andere Studienrichtung'], [1003010, 'kein Studium']], { need: true }), text(30, 135121, 'Bemerkung'),
    list(31, 135112, 'Ihr Studienabschluss (Höchster Abschluss)', [[17010, 'Bachelor'], [17020, 'Master'], [17030, 'Diplom'], [17040, 'Promotion'], [17090, 'kein Studium'], [38999234, 'anderer Abschluss']], { need: true }), text(32, 135125, 'Bemerkung')),
  section('Dokumente', file(35, 26223, 'Anschreiben oder Bewerbungsmappe', { need: true }), file(36, 26224, 'Lebenslauf'), file(40, 3631, 'Weitere Dokumente')),
  section('Sonstiges', list(45, 3432, 'Wie sind Sie auf unsere Stellenausschreibung aufmerksam geworden?', [[38999226, 'Ausbildung.de'], [14010, 'Indeed'], [14020, 'XING'], [20000436, 'LinkedIn'], [14040, 'Homepage']], { need: true }), text(50, 135128, 'Bitte teilen Sie uns Ihre Gehaltsvorstellung mit (Jahresbrutto inkl. Sonderzahlungen)', { need: true }), release(51)),
];

const olderDesign = older.map((s) => s.replaceAll(' aria-required="true"', '')); // there only the star beside the label tells

const behaviour = () => {
  const $ = window.jQuery, form = document.forms.EditForm;
  $('.ui-multiselect').each(function () { // the drawn pair of lists: a click moves an entry to the other side
    const pair = $(this), options = pair.prev('select')[0].options;
    const move = (li) => {
      const o = options[li.dataset.optionI];
      o.selected = !o.selected;
      pair.find(o.selected ? 'ul.selected' : 'ul.available').append(li);
      pair.find('.count').text(`${pair.find('ul.selected .ui-element').length} ausgewählt`);
      $(o.parentNode).trigger('change');
    };
    pair.on('click', '.ui-element', (e) => move(e.currentTarget)).on('click', '.actions a', (e) => e.preventDefault());
    pair.find('.search').on('input', function () { pair.find('ul.available .ui-element').each((_, li) => $(li).toggle(li.title.toLowerCase().includes(this.value.toLowerCase()))); });
  });
  $('.uploadBox__file-input').on('change', function () { $(this).closest('.uploadBox__file').addClass('is-uploaded').find('.uploadBox__file-title').text(this.files[0]?.name ?? ''); });
  form.addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
  window.__answers = () => {
    const out = {}, data = new FormData(form);
    for (const el of form.elements) if (/^form_data/.test(el.name)) out[el.name] = data.getAll(el.name).map((v) => v.name ?? v).filter(Boolean).join('|');
    return out;
  };
};
const umantis = ({ sections, title, own }) => () => {
  const page = libPage({
    title, scripts: ['jquery/dist/jquery.js'],
    head: '<meta name="keywords" content="Abacus-Umantis, human resources, hr solutions, Umantis"><meta name="author" content="Abacus-Umantis team"><meta name="ATS" content="Abacus-Umantis"><style>.form_content_row{margin:8px 0;overflow:hidden}.form_content_left_boundary{float:left;width:260px}.form_content_right_boundary{margin-left:270px}fieldset{border:0;margin:0;padding:0}legend{float:left;padding:0}.u-visibility--sr-only,.visually-hidden,.ui-helper-hidden-accessible{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.ui-multiselect{display:flex;width:560px;border:1px solid #aaa}.ui-multiselect>div{width:50%}.connected-list{height:130px;overflow:auto;margin:0;padding:0;list-style:none}.ui-element{padding:3px;border:1px solid #ddd;cursor:pointer}.uploadBox__file-wrap{position:relative;width:420px;height:34px;border:1px dashed #888}.uploadBox__file-input{position:absolute;inset:0;width:100%;height:100%;opacity:0}</style>',
    body: `<header><a class=" nav__logo-extern" href="/SelfService" title="Hauptseite">Hauptseite</a></header><main><div class="container_content" id="maincontent"><div class="form"><a href="/Jobs" title="Stellenmarkt"><span>Stellenmarkt</span></a> ${own ? `<h1 class="form_title" id="maintitle_1">${JOB} - Bewerbung</h1>` : `<div class="jobtitleBox"> <h2 class="jobtitleBox__title" id="jobtitleBox__title_69863">${JOB}</h2> </div>`}
    <form action="" method="post" enctype="multipart/form-data" name="EditForm"><input type="hidden" name="form_save" value="true"><input type="hidden" name="token" value="0"><div class="form_content_wrapper">${sections.join('\n')}<div class="form_content_row form_content_row_buttons"><button class="Button ping-before-submit" id="Button_1161113" type="submit" name="form_submit" value="Bewerbung einreichen" data-checkform="true">Bewerbung${own ? '' : ' definitiv'} einreichen</button> <a class="ButtonCancel" href="/Jobs?CustomFunction=CheckMarket">Abbrechen</a></div></div></form></div></div></main><footer><span class="footertxt">Umantis</span></footer>`,
    js: `(${behaviour})()`,
  });
  return { ...page, html: page.html.replace('<html lang="en">', '<html lang="de">') };
};
const page2023 = umantis({ sections: design2023, title: `${JOB} - Bewerbung | Karlsfeld Medizintechnik Job Portal` });

/** What a person does: { box name: text or choice }; lists with the arrow keys, drawn pairs with the mouse. */
async function fill(page, values) {
  for (const [n, value] of Object.entries(values)) {
    const el = await page.$(`[name="form_data${n}"]`), kind = await el.evaluate((e) => (e.multiple && e.type !== 'file' ? 'pair' : e.type === 'file' ? 'file' : e.localName));
    if (kind === 'file') {
      const cv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
      fs.writeFileSync(cv, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      const [dialog] = await Promise.all([page.waitForFileChooser(), el.click()]);
      await dialog.accept([cv]);
    } else if (kind === 'pair') await (await page.waitForSelector(`#${await el.evaluate((e) => e.id)}_dynamicmultiselect li[title="${value}"]`)).click();
    else if (kind === 'select') {
      const steps = await el.evaluate((e, v) => [...e.options].findIndex((o) => o.text === v) - e.selectedIndex, value);
      await el.focus();
      for (let i = 0; i < Math.abs(steps); i++) await page.keyboard.press(steps > 0 ? 'ArrowDown' : 'ArrowUp');
    } else { await el.click(); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value); await page.keyboard.press('Tab'); }
  }
}
const read = async (tab, problems, employer) => {
  const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
  if (info.title !== JOB || !employer.test(info.company) || !/umantis/i.test(info.ats)) problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
};
/** An open question with a star has to stand on the assistant's list as required; the check before sending goes by the same mark. */
async function open(tab, problems, questions) {
  const answers = await tab.answers(), { report } = await tab.summary();
  const quiet = Object.entries(questions).filter(([n, words]) => !answers[`form_data${n}`] && !report.some((r) => r.label.startsWith(words) && r.required && !r.answered));
  if (quiet.length) problems.push(`assistant: open and marked with a star, but not listed as required: ${quiet.map(([, w]) => w).join(', ')}`);
}
const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, '')), CV = 'Jordan_Testwell_Resume.pdf', letter = (v) => !v || /cover|anschreiben/i.test(v), frau = (v) => !v || v === 'Salutation_F';
const changes = { 8: 'Jo', 17: '', 20: '+49 30 5550143', 31: 'Diplom', 45: 'Indeed' };
const names = (spec) => Object.fromEntries(Object.entries(spec).map(([n, v]) => [`form_data${n}`, v]));

export default [{
  name: 'Umantis — new design: nationality as an adjective, middle name, documents',
  url: HOSTED, page: page2023,
  async steps(tab, { problems }) {
    await read(tab, problems, /^Karlsfeld Medizintechnik$/);
    await open(tab, problems, { 4: 'Anrede', 21: 'Nationalität', 24: 'Anmerkungen zur Ausbildung', 41: 'Datenfreigabe' });
  },
  expect: names({ 4: frau, 6: 'Jordan', 7: 'Lee', 8: 'Testwell', 11: 'jordan.testwell@example.com', 19: callable, 21: '29010', 23: (v) => !v || v === '20000010', 26: CV, 27: letter, 32: '20000080' }),
  blank: Object.keys(names({ 3: '', 5: '', 9: '', 14: '', 24: '', 28: '', 29: '', 34: '', 35: '', 36: '', 41: '', 44: '' })),
  human: (page) => fill(page, { 6: 'Jordan', 7: 'Lee', 8: 'Testwell', 11: 'jordan.testwell@example.com', 19: '+1 512 555 0143', 21: 'Amerikanisch', 26: '', 32: '▹ LinkedIn' }),
}, {
  name: 'Umantis — older design on the employer\'s own domain; the applicant\'s changes stay',
  url: OWN, page: umantis({ sections: olderDesign, title: `${JOB} - Bewerbung  | Bewerbermanagement KQX Versicherung`, own: true }),
  async steps(tab, { check, problems }) {
    await read(tab, problems, /^KQX(?: Versicherung)?$/i);
    await open(tab, problems, { 29: 'Ihre Studienrichtung', 31: 'Ihr Studienabschluss', 51: 'Datenfreigabe' });
    await check({ expect: names({ 8: 'Jordan', 9: 'Testwell', 12: 'jordan.testwell@example.com', 17: /^1200 Barton Springs Rd/, 18: '78704', 19: 'Austin', 20: callable, 29: (v) => !v || v === '1003004' || v === '1003008', 31: '17020', 35: letter, 36: CV, 45: '20000436', 50: /^110[.,']?000/ }), blank: Object.keys(names({ 10: '', 15: '', 30: '', 32: '', 40: '', 51: '' })) }, 'filled');
    await fill(tab.page, changes);
    await tab.settle({ quiet: 2500 });
    await check(this, 'changed by the applicant');
    await tab.fill();
    await tab.settle({ quiet: 1500 });
  },
  expect: names({ 8: 'Jo', 9: 'Testwell', 17: '', 20: '+49 30 5550143', 31: '17030', 45: '14010' }),
  async human(page) {
    await fill(page, { 8: 'Jordan', 9: 'Testwell', 12: 'jordan.testwell@example.com', 17: '1200 Barton Springs Rd, Apt 4B', 18: '78704', 19: 'Austin', 20: '+1 512 555 0143', 29: 'Mathematik', 31: 'Master', 36: '', 45: 'LinkedIn', 50: '110000' });
    await fill(page, changes);
  },
}, {
  name: 'Umantis — the form is filled without pressing the button',
  url: HOSTED, page: page2023, auto: true,
  expect: names({ 6: 'Jordan', 8: 'Testwell', 11: 'jordan.testwell@example.com' }),
  async human(page, tab) { await withoutExtension(page, tab); await fill(page, { 6: 'Jordan', 8: 'Testwell', 11: 'jordan.testwell@example.com' }); },
}];
