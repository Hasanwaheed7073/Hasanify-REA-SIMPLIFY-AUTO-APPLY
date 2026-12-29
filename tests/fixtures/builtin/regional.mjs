/**
 * Built In, on one of its regional addresses (www.builtinaustin.com/job/<job>/<number>). The host is real, the page is FROM MEMORY: the site
 * turned our visit away. Built In runs a site per region under its own name (builtinnyc.com, builtinchicago.org, builtinaustin.com, …); the
 * job pages carry the job as structured data and the title "<job> - <company> | Built In Austin". The header has the site's own search.
 * The point: these are the same job market as builtin.com, and not the career site of a company called "Built In Austin".
 */
import { htmlPage } from '../../harness/pages.mjs';
import { readAs, sleep } from '../fountain/_tools.mjs';

const page = ({ job, company, structured }) => htmlPage(`
<header><a href="/">Built In Austin</a> <nav><a href="/jobs">Jobs</a> <a href="/companies">Companies</a> <a href="/articles">Articles</a> <a href="/auth/login">Log In</a></nav></header>
<main><div class="job-post"><a href="/company/${company.toLowerCase().replace(/\W+/g, '-')}"><span>${company}</span></a><h1>${job}</h1><div><span>Posted 3 Days Ago</span> <span>Austin, TX, USA</span> <span>Hybrid</span> <span>Mid level</span></div>
<button type="button" id="save">Save</button> <a id="applyButton" href="https://careers.example.com/jobs/42" target="_blank">Apply</a><h2>The Role</h2><p>Keep our numbers right and explain them to people who cook.</p></div>
<section><h2>Similar Jobs</h2><div><a href="/job/data-engineer/9473837">Data Engineer</a><span>Sunny Side Robotics</span></div></section></main>
<script>document.getElementById('save').addEventListener('click', (e) => { e.target.textContent = 'Saved'; });</script>`, {
  title: `${job} - ${company} | Built In Austin`,
  head: structured ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'JobPosting', title: job, hiringOrganization: { '@type': 'Organization', name: company }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: 'Austin', addressRegion: 'TX', addressCountry: 'USA' } } })}</script>` : '',
});

const human = () => sleep(50);
const want = { company: 'Copper Kettle Systems', title: 'Data Analyst', ats: 'Built In' };
const make = (structured) => ({
  name: `Built In Austin — which job at which employer (${structured ? 'with' : 'without'} structured data)`, url: 'https://www.builtinaustin.com/job/data-analyst/9473836', page: page({ job: 'Data Analyst', company: 'Copper Kettle Systems', structured }), human,
  steps: async (tab, { problems }) => { await sleep(300); await readAs(tab, problems, want); },
});
export default [make(true), make(false)];
