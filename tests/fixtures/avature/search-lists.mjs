/**
 * Avature — single-choice search lists ("AutocompleteSelectField", a select2 box). From the site's public script: the
 * server gets the search text, a page and a limit and answers 100 entries at a time; the next 100 come when the list is
 * scrolled. Markup around the box: the multi-choice box of a real form. The single-choice box itself is rebuilt from
 * select2's own behaviour: it opens on mousedown (or Enter), the search box sits in the layer at the end of the page,
 * an entry is taken on mouseup, Escape closes it, and keys are read by their number (event.which, core.js).
 * "LinkedIn" is among the first entries; "United States" is not, so somebody has to search for it.
 */
import { wizard, wait } from './_wizard.mjs';

const SOURCES = ['Career Fair', 'Company Website', 'Employee Referral', 'Glassdoor', 'Indeed', 'LinkedIn', 'Other', 'University'];
const AZ = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], region = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
const COUNTRIES = [...new Set(AZ.flatMap((a) => AZ.map((b) => region.of(a + b))).filter((n) => n && !/unknown|outlying oceania|world|pseudo|euro|nations/i.test(n)))].sort((a, b) => a.localeCompare(b));
const LISTS = { 5101: SOURCES, 5102: COUNTRIES };

const searchList = (id, label) => ({ html: `<div class="fieldSpec form__item--odd SelectFormField isRequired fieldSpecPadder" id="fieldSpecContainer${id}"><label class="requiredField WizardFieldLabel tc_formLabel" for="${id}" id="${id}-label">${label}<span aria-hidden="true" class="labelRequiredIcon"> *</span></label><div id="ui-widget_${id}" class="ui-widget AutocompleteSelectFieldUIWidget tc_formField" lang="en"><select name="${id}" tabindex="-1" class="SelectFormField AutoCompleteField AutocompleteSelectFieldChildHtmlElement select2-hidden-accessible" id="${id}" aria-hidden="true"><option value=""></option></select><span class="select2 select2-container WizardFieldInputContainer WizardFieldInput select2-container--default" dir="ltr"><span class="selection"><span class="select2-selection select2-selection--single select2Container${id}" style="display:block;height:28px;border:1px solid #aaa;cursor:pointer" role="combobox" aria-labelledby="${id}-label" aria-haspopup="true" aria-expanded="false" aria-required="true" aria-invalid="false" tabindex="0" aria-disabled="false" aria-controls="select2-${id}-container"><span class="select2-selection__rendered" id="select2-${id}-container" role="textbox" aria-readonly="true"><span class="select2-selection__placeholder">Select an option</span></span><span class="select2-selection__arrow" role="presentation"><b role="presentation"></b></span></span></span><span class="dropdown-wrapper" aria-hidden="true"></span></span></div></div>` });

const SINGLE = `<script>
for (const box of document.querySelectorAll('.select2-selection--single')) {
  const select = box.closest('.ui-widget').querySelector('select'), id = select.id, list = 'select2-' + id + '-results', whole = box.closest('.select2-container'), shown = box.querySelector('.select2-selection__rendered');
  let drop, timer, page, more, turn = 0;
  const close = () => { if (!drop) return; clearTimeout(timer); drop.remove(); drop = null; box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-owns'); whole.classList.remove('select2-container--open'); box.focus(); };
  const take = (li) => { select.replaceChildren(new Option('', ''), new Option(li.textContent, li.dataset.id, true, true)); shown.textContent = shown.title = li.textContent; select.dispatchEvent(new Event('change', { bubbles: true })); close(); };
  const ask = async () => {
    const mine = ++turn, r = await fetch('/careers/_wizardPortalOptionSearchApi', { method: 'POST', body: JSON.stringify({ searchText: drop.querySelector('input').value, fieldId: id, page, limit: 100 }) }), data = await r.json();
    if (!drop || mine !== turn) return;
    const ul = drop.querySelector('ul'); if (page === 1) ul.replaceChildren(); more = data.more;
    if (!data.results.length) ul.innerHTML = '<li role="alert" aria-live="assertive" class="select2-results__option select2-results__message">No results found</li>';
    for (const o of data.results) { const li = document.createElement('li'); li.className = 'select2-results__option select2-results__option--selectable'; li.id = 'select2-' + id + '-result-' + o.id; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false'); li.dataset.id = o.id; li.textContent = o.name; ul.append(li); }
  };
  const keys = (e) => { if (drop) { if (e.which === 27) { close(); e.preventDefault(); } } else if (e.which === 13 || e.which === 32) { open(); e.preventDefault(); } };
  const open = () => {
    drop = document.createElement('span'); drop.className = 'select2-container select2-container--default select2-container--open';
    drop.innerHTML = '<span class="select2-dropdown select2-dropdown--below" dir="ltr"><span class="select2-search select2-search--dropdown"><input class="select2-search__field" type="search" tabindex="0" autocorrect="off" autocapitalize="none" spellcheck="false" role="searchbox" aria-autocomplete="list" aria-controls="' + list + '"></span><span class="select2-results"><ul class="select2-results__options" style="max-height:200px;overflow-y:auto" role="listbox" id="' + list + '" aria-expanded="true" aria-hidden="false"><li role="alert" aria-live="assertive" class="select2-results__option loading-results">Searching…</li></ul></span></span>';
    const r = box.getBoundingClientRect(); Object.assign(drop.firstChild.style, { left: r.left + scrollX + 'px', top: r.bottom + scrollY + 'px' });
    document.body.append(drop); box.setAttribute('aria-expanded', 'true'); box.setAttribute('aria-owns', list); whole.classList.add('select2-container--open');
    const input = drop.querySelector('input'), ul = drop.querySelector('ul'); input.focus(); input.addEventListener('keydown', keys);
    input.addEventListener('input', () => { clearTimeout(timer); page = 1; timer = setTimeout(ask, 250); });
    ul.addEventListener('scroll', () => { if (more && ul.scrollTop + ul.clientHeight > ul.scrollHeight - 50) { more = false; page++; ask(); } });
    drop.addEventListener('mouseup', (e) => { const li = e.target.closest('.select2-results__option--selectable'); if (li) take(li); });
    page = 1; ask();
  };
  box.addEventListener('mousedown', (e) => { if (e.which === 1) { if (drop) close(); else open(); e.preventDefault(); } });
  box.addEventListener('keydown', keys);
  document.addEventListener('mousedown', (e) => { if (drop && !whole.contains(e.target) && !drop.contains(e.target)) close(); });
}
</script>`;

export default {
  name: 'Avature — single-choice search lists, 100 entries at a time',
  url: 'https://acmepayments.avature.net/careers/Register?jobId=15004',
  page: wizard({ sections: [{ id: 5100, title: 'Additional Information', items: [searchList(5101, 'How did you hear about this job?'), searchList(5102, 'Country of residence')] }], names: { source: 5101, country: 5102 }, extra: SINGLE }),
  routes: { '/careers/_wizardPortalOptionSearchApi': (req) => {
    const { searchText = '', fieldId, page, limit } = JSON.parse(req.postData()), all = LISTS[fieldId], hits = all.filter((n) => n.toLowerCase().includes(searchText.toLowerCase())), from = (page - 1) * limit;
    return { delay: 150, type: 'application/json', body: JSON.stringify({ results: hits.slice(from, from + limit).map((name) => ({ id: 7000 + all.indexOf(name), name })), more: hits.length > from + limit }) };
  } },
  expect: { source: 'LinkedIn', country: 'United States' },
  steps: async (tab, { problems }) => { if (await tab.page.$('.select2-results')) problems.push('a list is left hanging open over the page'); },
  human: async (page) => {
    for (const [id, text] of [[5101, 'LinkedIn'], [5102, 'United States']]) {
      await page.click(`.select2Container${id}`);
      await page.keyboard.type(text);
      const option = await page.waitForFunction((t) => { const all = [...document.querySelectorAll('.select2-results__option--selectable')]; return all.length < 9 && all.find((o) => o.textContent === t); }, {}, text);
      await option.click();
      await wait(100);
    }
    if (await page.$('.select2-results')) throw new Error('the list stays open for a person too');
  },
};
