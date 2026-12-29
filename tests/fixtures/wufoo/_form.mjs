/**
 * Wufoo (<employer>.wufoo.com/forms/<name or code>/), rebuilt from the live DOM of three public employment applications.
 *
 *  • The label of a compound question (name, address, phone, date, money) has no "for" attribute; every part has its own
 *    small label AFTER the box: "First", "###", "MM", "Dollars".
 *  • A phone number is three boxes of 3, 3 and 4 digits; a date is three boxes MM / DD / YYYY of which the last one carries
 *    the plain name of the field (Field19-1, Field19-2, Field19).
 *  • Multiple choice questions have their first choice selected when the page opens unless the employer changed that.
 *  • The trap is a hidden textarea "comment" with the label "Do Not Fill This Out".
 *  • Handlers stand in attributes, as here. From memory of the public script: autotab() moves on when a box is full,
 *    filterNonnumeric() drops everything but digits. The page's own script is otherwise not copied.
 */
import { sends } from '../wordpress/_site.mjs';

const star = (i) => (i.req ? ` <span id="req_${i.n}" class="req">*</span>` : '');
const HI = 'onkeyup="handleInput(this);" onchange="handleInput(this);"';
const ends = 'onfocus="this.selectionStart = this.selectionEnd = this.value.length;"';
const box = (i, id, cls, small, { size = 8, max, type = 'text', on = HI, must = i.req } = {}) => `<span><input id="Field${id}" name="Field${id}" type="${type}" class="field text ${cls}" value="" size="${size}"${max ? ` maxlength="${max}"` : ''} tabindex="0" ${on} placeholder=""${must ? ' required=""' : ''}><label for="Field${id}">${small}</label></span>`;
const digits = (id, next, before) => `onkeyup="handleInput(this); autotab(this, ${next ? `document.getElementById('Field${next}')` : 'this'}, ${before ? `document.getElementById('Field${before}')` : 'this'}); filterNonnumeric(this);" onchange="handleInput(this);" ${ends}`;
const money = `oninput="this.value=this.value.replace(/[^0-9]/g, ''); handleInput(this);"`;

const CONTROL = {
  text: (i) => `<div><input id="Field${i.n}" name="Field${i.n}" type="${i.type ?? 'text'}" class="field text medium" value="" maxlength="255" tabindex="0" ${HI}${i.req ? ' required=""' : ''} placeholder=""></div>`,
  area: (i) => `<div><textarea id="Field${i.n}" name="Field${i.n}" class="field textarea small" spellcheck="true" rows="10" cols="50" tabindex="0" ${HI}></textarea></div>`,
  name: (i) => box(i, i.n, 'fn', i.small?.[0] ?? 'First') + (i.middle ? box(i, i.n + 1, 'fn', 'Middle name', { must: false }) : '') + box(i, i.n + (i.middle ? 2 : 1), 'ln', i.small?.[1] ?? 'Last', { size: 14 }),
  phone: (i) => box(i, i.n, '', '###', { size: 3, max: 3, type: 'tel', on: digits(i.n, `${i.n}-1`) }) + '<span class="symbol">-</span>' + box(i, `${i.n}-1`, '', '###', { size: 3, max: 3, type: 'tel', on: digits(i.n, `${i.n}-2`, i.n) }) + '<span class="symbol">-</span>' + box(i, `${i.n}-2`, '', '####', { size: 4, max: 4, type: 'tel', on: digits(i.n, '', `${i.n}-1`) }),
  date: (i) => box(i, `${i.n}-1`, '', 'MM', { size: 2, max: 2 }) + '<span class="symbol">/</span>' + box(i, `${i.n}-2`, '', 'DD', { size: 2, max: 2 }) + '<span class="symbol">/</span>' + box(i, i.n, '', 'YYYY', { size: 4, max: 4 }) + `<span id="cal${i.n}"></span>`,
  money: (i) => `<span class="symbol">$</span>${box(i, i.n, 'currency nospin', 'Dollars', { size: 10, on: money })}<span class="symbol radix">.</span>${box(i, `${i.n}-1`, 'nospin', 'Cents', { size: 2, max: 2, on: money }).replace('<span>', '<span class="cents">')}`,
  address: (i) => `<div>${[['full addr1', 'Street Address'], ['full addr2', 'Address Line 2'], ['left city', 'City'], ['right state', 'State / Province / Region'], ['left zip', 'Postal / Zip Code']].map(([cls, small], k) => box(i, i.n + k, 'addr', small, { max: k === 4 ? 15 : null, must: i.req && k !== 1 }).replace('<span>', `<span class="${cls}">`)).join('')}
    <span class="right country"><select id="Field${i.n + 5}" name="Field${i.n + 5}" class="field select addr" tabindex="0" onclick="handleInput(this);" onkeyup="handleInput(this);"><option value="" selected="selected"></option>${['United States', 'United Kingdom', 'Australia', 'Canada', 'France', '----', 'Afghanistan', 'Albania', 'Mexico', 'United Arab Emirates', 'United States Minor Outlying Islands'].map((c) => `<option value="${c}">${c}</option>`).join('')}</select><label for="Field${i.n + 5}">Country</label></span></div>`,
  select: (i) => `<div><select id="Field${i.n}" name="Field${i.n}" class="field select medium" onclick="handleInput(this);" onkeyup="handleInput(this);" tabindex="0"${i.req ? ' required=""' : ''}>${i.options.map((o, k) => `<option value="${o}"${k ? '' : ' selected="selected"'}>${o}</option>`).join('')}</select></div>`,
  file: (i) => `<div><input id="Field${i.n}" name="Field${i.n}" type="file" class="field file" size="12" tabindex="0"></div>`,
};
const radio = (i) => `<fieldset><legend id="title${i.n}" class="desc notranslate"> ${i.q}${star(i)} </legend><div><input id="radioDefault_${i.n}" name="Field${i.n}" type="hidden" value="">${i.options.map((o, k) => `<span><input id="Field${i.n}_${k}" name="Field${i.n}" type="radio" class="field radio" value="${o}" tabindex="0" onchange="handleInput(this);" onmouseup="handleInput(this);"${i.preset === o ? ' checked="checked"' : ''}${i.req ? ' required=""' : ''}><label class="choice" for="Field${i.n}_${k}"><span class="choice__text notranslate">${o}</span><span class="choice__qty"></span></label></span>`).join('')}</div></fieldset>`;
const PARTS = ['name', 'phone', 'date', 'money', 'address'];
const row = (i) => (i.t === 'section' ? `<li id="fo41li${i.n}" class="notranslate section "><section><h3 id="title${i.n}"> ${i.q} </h3>${i.text ? `<div id="instruct${i.n}">${i.text}</div>` : ''}</section></li>`
  : i.t === 'radio' ? `<li id="fo41li${i.n}" class="notStacked ">${radio(i)}</li>`
    : `<li id="fo41li${i.n}" class="${i.t === 'phone' || i.t === 'date' ? `${i.t} ` : i.t === 'address' ? 'complex ' : ''}notranslate "><label class="desc" id="title${i.n}"${PARTS.includes(i.t) ? '' : ` for="Field${i.n}"`}> ${i.q}${star(i)} </label>${CONTROL[i.t](i)}</li>`);

const CSS = `<style>body{font:14px sans-serif}#container{width:640px;margin:20px auto}form ul{list-style:none;padding:0}form li{margin:14px 0;clear:both}label.desc,legend.desc{display:block;font-weight:bold}span{display:inline-block;vertical-align:top}form li span label{display:block;font-size:11px}label.choice{display:inline!important}.hide{display:none}.instruct{display:none}</style>`;
const SITE = `<script>function handleInput() {} function autotab(at, next, before) { if (at.getAttribute && at.value.length == at.getAttribute('maxlength')) next.focus(); } function filterNonnumeric(el) { const t = el.value.replace(/\\D/g, ''); if (t !== el.value) el.value = t; }</script>`;

/** items: { n: field number, t: kind, q: question, req, options, preset }; map: { short name: 'Field14-1' } */
export const wufoo = ({ host, slug, logo, title, text = '', items, map, page = 1, button = '<input id="saveForm" name="saveForm" class="btTxt submit" type="submit" value="Submit" onmousedown="doSubmitEvents();">', after = '', script = '' }) => `<!doctype html><html class="firefox" lang="en"><head><meta charset="utf-8"><title>${title}</title><meta name="robots" content="noindex, nofollow">${CSS}${SITE}
<script>function doSubmitEvents() {} ${script || "addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });"}</script></head><body id="public" class="notranslate"><div id="container" class="ltr "><h1 id="logo"><a>${logo}</a></h1>
<form id="form41" name="form41" class="wufoo topLabel page${page}" accept-charset="UTF-8" autocomplete="off" enctype="multipart/form-data" method="post" novalidate="" action="https://${host}/forms/${slug}"><header id="header" class="info"><h2 class="">${title}</h2><div class="">${text}</div></header>
<ul>${items.map(row).join('\n')}<li class="buttons "><div><input type="hidden" name="currentPage" id="currentPage" value="ORJYhwuBe4Y=">${button}</div></li>
<li class="hide"><label for="comment">Do Not Fill This Out</label><textarea name="comment" id="comment" rows="1" cols="1"></textarea><input type="hidden" id="idstamp" name="idstamp" value="8JUBaSzl"></li></ul></form></div>
<div class="grecaptcha-badge" style="visibility:hidden"><textarea id="g-recaptcha-response-100000" name="g-recaptcha-response" class="g-recaptcha-response" style="display:none"></textarea></div>${after}${sends({ ...map, trap: 'comment' }, '#form41')}</body></html>`;
