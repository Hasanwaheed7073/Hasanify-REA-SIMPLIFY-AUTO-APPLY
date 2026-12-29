import { htmlPage } from '../../harness/pages.mjs';
import { savedForLater } from './_saved.mjs';

/**
 * Paychex (AppOne): the page of a job, `recruiting.myapps.paychex.com/appone/MainInfoReq.asp?R_ID=<job>` (older: `www.appone.com/maininforeq.asp?Ad=0&R_ID=<job>`).
 * The jobs of ALL employers have the same address up to the question mark: only R_ID tells them apart.
 * Addresses and the title "Job Information: <job> Job" are those that search engines list; the page itself could not be visited and is made up.
 */
const page = (company, job, id) => htmlPage(`<center><table width="760" border="0"><tr><td><font face="Arial" size="4"><b>${company}</b></font></td></tr><tr><td><font face="Arial" size="3"><b>${job}</b></font><br><font face="Arial" size="1">Austin, TX</font></td></tr>
<tr><td><font face="Arial" size="2">Job Description:<br>Keep the reports of a small company honest.</font></td></tr><tr><td align="center"><a href="BioInfo.asp?R_ID=${id}"><font face="Arial" size="2">Apply Now</font></a></td></tr></table><font face="Arial" size="1">Powered by Paychex</font></center>`, { title: `Job Information: ${job} Job` });
const job = (base, id, company, title) => ({ url: `${base}R_ID=${id}`, company, title, html: page(company, title, id) });
const NEW = 'https://recruiting.myapps.paychex.com/appone/MainInfoReq.asp?', OLD = 'https://www.appone.com/maininforeq.asp?Ad=0&';

export default [
  savedForLater('Paychex (AppOne) — jobs of two employers, both saved for later', [job(NEW, 7000001, 'Halden Grid', 'Data Analyst'), job(NEW, 7000002, 'Bright Harbor', 'Reporting Analyst')]),
  savedForLater('Paychex (AppOne), older address — jobs of two employers, both saved for later', [job(OLD, 7000001, 'Halden Grid', 'Data Analyst'), job(OLD, 7000002, 'Bright Harbor', 'Reporting Analyst')]),
];
