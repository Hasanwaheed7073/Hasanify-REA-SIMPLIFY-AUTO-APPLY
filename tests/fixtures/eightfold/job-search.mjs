/**
 * Eightfold — the address of a closed job leads to the job list. Its two search
 * boxes ("Search for job title or keywords", "Search for location") are not
 * application questions: typing the applicant's title and city there changes
 * the list the person is looking at. Nothing on this page is to be filled.
 */
import { htmlPage } from '../../harness/pages.mjs';

const box = (n, id, label, list, cls) => `<div class="searchContainer-185iD"><div role="status" aria-live="polite" class="visuallyhidden"></div>
<div class="input-module_input-wrapper__shFjF"><div class="input-module_expandable-wrapper__bunkT"><div class="input-module_input-group__XS3F4 input-module_left-icon__qeVKP">
<input aria-controls="search-results-${n}" role="combobox" aria-haspopup="listbox" aria-autocomplete="list" aria-expanded="false" aria-disabled="false" aria-label="${label}" autocomplete="off" class="${cls} input-module_pill-shape__CUJRY" id="${id}" name="${id}" placeholder="${label}" type="text" aria-invalid="false" value="">
</div></div></div><div id="search-results-${n}" class="searchResultContainer-2rqxh closed-1pRSO" role="listbox" aria-label="${list}"></div></div>`;

export default {
  name: 'Eightfold — job list with search boxes, no application',
  url: 'https://acme.eightfold.ai/careers?domain=acme.com&pid=170000000009&start=0',
  page: htmlPage(`<main id="main-content" class="appContainer-qUVDk"><h1 class="screenReaderOnly-sHi4G">Jobs</h1><div class="searchPageContainer-2bmqU">
<div class="stack-module_stack__LqslD stack-module_horizontal__m-79-">
${box('7127c299-32b2-4a43', 'position-query-search', 'Search for job title or keywords', 'Query Search Options', 'querySearchBox-ysI5j')}
${box('067b331c-6da8-40d4', 'position-location-search', 'Search for location', 'Location Search Options', 'locationSearchBox-1OH0-')}
<button aria-label="Search jobs" class="button-module_button__WDVlB" type="button">Search jobs</button></div>
<div class="positionsContainer-1o9" role="list" aria-label="Jobs"></div></div></main>
<style>.closed-1pRSO { display: none } input { width: 280px; height: 36px }</style>
<script>
const JOBS = [['Warehouse Associate', 'Reno, NV, United States'], ['Data Engineer', 'Austin, TX, United States'], ['Store Manager', 'Tempe, AZ, United States'], ['Senior Data Analyst', 'Remote']];
const boxes = [...document.querySelectorAll('input[role=combobox]')];
const draw = () => { const [q, l] = boxes.map((b) => b.value.toLowerCase());
  document.querySelector('.positionsContainer-1o9').innerHTML = JOBS.filter(([t, p]) => t.toLowerCase().includes(q) && p.toLowerCase().includes(l)).map(([t, p]) => '<div role="listitem"><a href="/careers/job/1">' + t + '</a><div>' + p + '</div></div>').join('') || '<p>No jobs found.</p>'; };
boxes.forEach((b, i) => {
  const list = document.getElementById(b.getAttribute('aria-controls'));
  const open = (on) => { list.classList.toggle('closed-1pRSO', !on); b.setAttribute('aria-expanded', on); };
  b.addEventListener('input', () => { // the text typed is offered first, then what the server suggests
    const more = JOBS.map((j) => j[i]).filter((t) => b.value && t.toLowerCase().includes(b.value.toLowerCase()) && t !== b.value);
    list.innerHTML = '<div>' + (b.value ? [b.value, ...new Set(more)] : []).map((t) => '<div tabindex="-1" role="option" aria-selected="false" aria-label="' + t + '"><div class="optionText-2ANYI">' + t + '</div></div>').join('') + '</div>';
    open(!!b.value); });
  list.addEventListener('click', (e) => { const o = e.target.closest('[role=option]'); if (o) { b.value = o.textContent; open(false); draw(); } });
  b.addEventListener('blur', () => setTimeout(() => open(false), 200));
});
document.querySelector('[aria-label="Search jobs"]').onclick = draw;
draw();
window.__answers = () => ({ jobSearch: boxes[0].value, locationSearch: boxes[1].value, jobsShown: document.querySelectorAll('[role=listitem]').length });
</script>`, { title: 'Jobs | Acme Careers' }),
  expect: { jobsShown: '4' },
  blank: ['jobSearch', 'locationSearch'],
  human: async (page) => { await page.waitForSelector('[role=listitem]'); }, // a person has nothing to answer here
};
