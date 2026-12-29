/**
 * Work at a Startup (www.workatastartup.com/jobs/<number>), the job page, from the live page (Dec 2026). "Apply to this role" leads to a
 * sign-in on another host (account.ycombinator.com); the application behind it was not seen and is not rebuilt. What the extension has to
 * get right here is the job and the employer it notes for the applicant's list: the page title is "<job> at <company> | Y Combinator's
 * Work at a Startup", whose tail contains another "at"; the name also stands in a link to /companies/<short name> above the headline.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { readAs, sleep } from '../fountain/_tools.mjs';

const page = ({ job, company, slug }) => htmlPage(`
<div id="jobs/public/pages/JobDetailV2Page-react-component-2f01e462"><div><header><div><nav aria-label="Main"><a href="/">Home</a> <a href="/jobs" aria-current="page">Jobs</a> <a href="/learn">Learn</a> <a href="/market">Market</a> <a href="/resume">Resume Review</a></nav>
<div><a href="/" aria-label="Y Combinator, Work at a Startup"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></a></div><div><a href="https://account.ycombinator.com/magic">Log in</a> <a href="https://account.ycombinator.com/authenticate">Sign up</a> <button type="button" aria-expanded="false" aria-label="Open menu"></button></div></div></header>
<div><section><div><div><span><img alt="${company} logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span><p><a href="/companies/${slug}">${company}</a> · S21</p></div><h1>${job}</h1><p>Dashboards for busy kitchens</p>
<div><div><span>Location</span> <span>Austin, TX</span></div><div><span>Type</span> <span>Full-time</span></div><div><span>Salary</span> <span>$120K - $150K</span></div><div><span>Visa</span> <span>US citizen/visa only</span></div></div>
<div><a href="https://account.ycombinator.com/authenticate?continue=application">Apply to this role</a></div></div></section>
<section><div><h2>About the role</h2><div><p>You will build the reports our customers look at every morning.</p><h1><strong>What You'll Do</strong></h1><ul><li><p>Write queries and keep the numbers right</p></li></ul><h1><strong>What We Look For</strong></h1><ul><li><p>Curiosity, and patience with data</p></li></ul></div></div></section>
<section><h2>About ${company}</h2><p>A small team that likes good food.</p></section></div></div></div>`, { title: `${job} at ${company} | Y Combinator's Work at a Startup` });

const human = () => sleep(50);
const reads = (want) => async (tab, { problems }) => { await sleep(300); await readAs(tab, problems, { ats: 'Work at a Startup', ...want }); };
export default [
  {
    name: 'Work at a Startup — which job at which employer', url: 'https://www.workatastartup.com/jobs/98819', page: page({ job: 'Senior Data Analyst', company: 'Copper Kettle Systems', slug: 'copper-kettle-systems' }), human,
    steps: reads({ company: 'Copper Kettle Systems', title: 'Senior Data Analyst' }),
  },
  {
    name: 'Work at a Startup — a job with "at" in its name', url: 'https://www.workatastartup.com/jobs/98820', page: page({ job: 'Head of Sales at Scale', company: 'Sunny Side Robotics', slug: 'sunny-side-robotics' }), human,
    steps: reads({ company: 'Sunny Side Robotics', title: 'Head of Sales at Scale' }),
  },
];
