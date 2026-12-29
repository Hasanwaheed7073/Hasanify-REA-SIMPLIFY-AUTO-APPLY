/**
 * Reed (www.reed.co.uk/jobs/<job>/<number>): the site's own search above every page, from the live page (Dec 2026; the job had expired, and an
 * application needs an account, so it was not seen). Here the search is a <form role="search">, and the extension leaves it alone: this
 * page keeps it that way. The labels point to ids that the boxes don't have; the boxes are named by their examples only.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { retype, sleep } from '../fountain/_tools.mjs';

const page = (what, where) => htmlPage(`
<header><a href="/">reed.co.uk</a> <a href="/courses">Courses</a> <a href="/career-advice">Career advice</a> <a href="/account/signin">Sign in</a></header>
<form role="search" action="/jobs" method="GET" class="index-module_formContainer__uvKGe form-inline"><div class="row">
<div><label class="form-label" id="keywords" for="keywords">What</label> <div class="position-relative"><input class="form-control" type="text" name="keywords" autocomplete="off" value="${what}" placeholder="e.g. &quot;mechanical engineer&quot;" aria-label="e.g. &quot;mechanical engineer&quot;"></div></div>
<div><label class="form-label" id="location" for="location">Where</label> <div class="position-relative"><input class="form-control" type="text" name="location" autocomplete="off" placeholder="town or postcode" aria-label="town or postcode" value="${where}"> <button type="button" title="Get current location"></button></div></div>
<button class="btn btn-primary" type="submit">Search jobs</button> <a href="/popularjobs">Browse jobs</a></div></form>
<main><h1>Data Analyst</h1><p>Copper Kettle Systems · London · £45,000 - £55,000 per annum</p><button type="button" id="apply">Apply now</button><h2>Job details</h2><p>Keep our numbers right and explain them to people who cook.</p></main>
<script>window.__answers = () => ({ what: document.querySelector('[name=keywords]').value, where: document.querySelector('[name=location]').value });</script>`, { title: 'Data Analyst in London | Copper Kettle Systems - reed.co.uk' });

const url = 'https://www.reed.co.uk/jobs/data-analyst/57102368';
export default [
  { name: 'Reed — the empty search boxes stay empty', url, page: page('', ''), blank: ['what', 'where'], human: () => sleep(50) },
  { name: 'Reed — what was searched for stays', url: `${url}?keywords=analyst`, page: page('analyst', 'Leeds'), expect: { what: 'data analyst', where: 'Leeds' }, before: (tab) => retype(tab.page, '[name=keywords]', 'data analyst'), human: (p) => retype(p, '[name=keywords]', 'data analyst') },
];
