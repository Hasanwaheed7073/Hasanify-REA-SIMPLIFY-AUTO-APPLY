/**
 * A company's job list on the same host (job-boards.greenhouse.io/<company>). It has a
 * search box and multi dropdowns that filter the list at once: Department, Office and
 * the company's own ones, for example "Posting Location". Nothing here is a question for
 * the applicant; an automatic choice silently hides jobs. Known job boards are filled
 * without pressing anything, so the page is also looked at before the button is pressed.
 */
import { appPage } from '../../harness/pages.mjs';
import { choose, FINGERPRINT, HEAD, sleep } from './_board.mjs';

const source = `
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Select, Text } from './fixtures/greenhouse/_board.jsx';
const list = (all) => all.map((label, i) => ({ label, value: String(4000 + i) }));
const JOBS = [['Senior Data Analyst', 'Analytics', 'Austin, TX', 'Full-time'], ['Data Engineer', 'Engineering', 'Boston, MA', 'Full-time'], ['Office Manager', 'Operations', 'Austin, TX', 'Part-time'], ['Product Designer', 'Design', 'Remote - United States', 'Contract']];
const FILTERS = [['department-filter', 'Department', ['Analytics', 'Design', 'Engineering', 'Operations'], 1], ['office-filter', 'Office', ['Austin', 'Boston', 'Remote'], 2],
  ['custom-field-4000101', 'Posting Location', ['Austin, TX', 'Boston, MA', 'Remote - United States'], 2], ['custom-field-4000102', 'Employment Type', ['Contract', 'Full-time', 'Part-time'], 3]];
function JobList() {
  const [chosen, setChosen] = useState({}), [keyword, setKeyword] = useState('');
  const shown = JOBS.filter((j) => j[0].toLowerCase().includes(keyword.toLowerCase()) && FILTERS.every(([id, , , at]) => !chosen[id]?.length || chosen[id].some((o) => j[at].startsWith(o.label))));
  window.__answers = () => ({ search: keyword, ...Object.fromEntries(FILTERS.map(([id, label]) => [label, (chosen[id] ?? []).map((o) => o.label)])), jobs: shown.length });
  return (
    <main className="main font-secondary job-board"><h1 className="section-header font-primary">Current openings at Acme</h1><div className="filters">
      <Text id="keyword-filter" label="Search" placeholder="Search" value={keyword} onChange={(e) => setKeyword(e.currentTarget.value)} />
      {FILTERS.map(([id, label, options]) => <Select key={id} id={id} label={label} isMulti isClearable={false} options={list(options)} value={chosen[id] ?? []} onSelect={(v) => setChosen((o) => ({ ...o, [id]: v }))} />)}
    </div><div className="job-posts"><h2>{shown.length + ' jobs'}</h2><table><tbody>{shown.map((j, i) => <tr className="job-post" key={j[0]}><td className="cell"><a href={'/acme/jobs/555011500' + i} target="_top"><p className="body body--medium">{j[0]}</p><p className="body body__secondary body--metadata">{j[2]}</p></a></td></tr>)}</tbody></table></div></main>);
}
createRoot(document.getElementById('root')).render(<JobList />); // ${FINGERPRINT}`;

let early;
export default {
  name: 'Greenhouse — a company\'s job list stays unfiltered',
  url: 'https://job-boards.greenhouse.io/acme',
  page: () => appPage(source, { title: 'Jobs at Acme', head: HEAD }),
  settings: { autoFillOnKnownATS: true },
  expect: { jobs: 4 }, blank: ['search', 'Department', 'Office', 'Posting Location', 'Employment Type'],
  before: async (tab) => { await sleep(5000); early = await tab.answers(); },
  steps: async (tab, { problems }) => {
    if (early.jobs !== 4) problems.push(`just by opening the page, ${4 - early.jobs} of 4 jobs were hidden: ${JSON.stringify(early)}`);
  },
  human: async (page, tab) => { // the filters work, and can be taken off again
    await choose(page, 'custom-field-4000101', 'Boston, MA');
    if ((await tab.answers()).jobs !== 1) throw new Error('the filter does nothing');
    await page.click('[aria-label="Remove Boston, MA"]');
    await page.click('h1');
  },
};
