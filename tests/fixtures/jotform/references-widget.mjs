/**
 * Jotform references. The question is on the form, but its boxes ("Name", "Title", "Relationship", "Email",
 * "Phone Number") live in a widget iframe on another host, which never says that it is about somebody else.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { byHand, jotform } from './_form.mjs';

const WIDGET = 'https://widgets.jotform.io/multipleTextFields/';
const widget = (n, q) => ({ n, t: 'widget', q, html: `<div data-widget-name="Multiple Text Fields" style="width:100%;overflow-x:auto" data-component="widget-field" role="group" aria-labelledby="label_${n}" aria-label="Multiple Text Fields">
  <iframe data-client-id="multipleTextFields" title="Multiple Text Fields" class="custom-field-frame" src="${WIDGET}?qid=${n}&amp;ref=https%3A%2F%2Fform.jotform.com" style="width:460px;height:230px;border:none"></iframe>
  <div class="widget-inputs-wrapper"><input id="input_${n}" class="form-hidden form-widget" type="hidden" name="q${n}_reference" data-key="reference${n}" value=""></div></div>` });
// The form learns the widget's content through messages.
const listen = `<script>addEventListener('message', (e) => { const m = JSON.parse(e.data); document.getElementById('input_' + m.qid).value = m.value; });</script>`;
const frame = htmlPage(`<div id="inputsContainer"><table><tbody>${['Name', 'Title', 'Relationship', 'Email', 'Phone Number'].map((t, i) => `<tr><th><label for="input${i}">${t}</label></th><td><input type="text" id="input${i}"></td></tr>`).join('')}</tbody></table></div>
<script>window.__answers = () => ({}); const qid = new URLSearchParams(location.search).get('qid');
addEventListener('input', () => { const rows = [...document.querySelectorAll('tr')].map((r) => [r.querySelector('label').textContent, r.querySelector('input').value]); parent.postMessage(JSON.stringify({ qid, value: rows.some(([, v]) => v) ? rows.map((r) => r.join(': ')).join('\\n') : '' }), '*'); });</script>`, { title: 'Multiple Text Fields' });

export default {
  name: 'Jotform — references widget in an iframe',
  url: 'https://form.jotform.com/240000000000001',
  page: jotform({ title: 'Quill & Ember: apply', foot: listen, items: [
    { n: 3, t: 'name', key: ['firstName', 'lastName'], q: 'Name', req: true },
    { n: 5, t: 'email', key: 'email', q: 'E-mail', req: true },
    widget(14, 'Reference'), widget(15, 'Reference'),
  ] }),
  routes: { [WIDGET]: { body: frame } },
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' },
  blank: ['reference14', 'reference15'],
  human: (page) => byHand(page, { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' }),
};
