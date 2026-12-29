/**
 * Taleo Enterprise — Work Experience and Education. The page starts with one
 * numbered block of each kind. "Add Work Experience" and "Add Education" send
 * the page to the server, which returns it with everything typed so far and one
 * more empty block, or, when the employer allows no more, without one. Month and
 * year are separate lists under a single label, and the job title is called
 * "Job Function".
 */
import { page, text, area, select, check, date, addLink, enter, GP, FLOW } from './_careersection.mjs';

const WE = `${GP}page_0-we-`, ED = `${GP}page_1-csef-`;
const job = (i) => `${WE}wei-${i}-frm-dv_cs_experience_`, current = (i) => `${WE}wei-${i}-frm:dv_cs_experience_CurrentEmployer`, school = (i) => `${ED}efi-${i}-frm-dv_cs_education_`;

/** The page for `jobs` and `schools` blocks, with the values the browser sent (empty at first). */
const render = (jobs, schools, sent = new URLSearchParams()) => {
  const posts = Number(sent.get('posts') ?? -1) + 1;
  const v = (id) => ({ value: sent.get(id) ?? '' }), d = (id) => ({ month: sent.get(`${id}.month`) || undefined, year: sent.get(`${id}.year`) || undefined });
  const work = Array.from({ length: jobs }, (_, i) => `<fieldset class="no-border" id="${WE}wei-${i}-frm"><h2>Work Experience ${i + 1}</h2><span class="action-bar"><a href="#" id="${WE}wei-${i}-cmdRemoveWorkExperience" title="Remove this work experience" role="button" onclick="return false">Remove</a></span>
${text(`${job(i)}Employer`, 'Employer', { required: true, ...v(`${job(i)}Employer`) })}${text(`${job(i)}JobFunction`, 'Job Function', { required: true, ...v(`${job(i)}JobFunction`) })}${check(current(i), 'Current Job', sent.has(current(i)))}
${date(`${job(i)}BeginDate`, 'Start Date', { required: true, ...d(`${job(i)}BeginDate`) })}${date(`${job(i)}EndDate`, 'End Date', d(`${job(i)}EndDate`))}${area(`${job(i)}Responsibility`, 'Responsibilities', v(`${job(i)}Responsibility`))}</fieldset>`).join('\n');
  const edu = Array.from({ length: schools }, (_, i) => `<fieldset class="no-border" id="${ED}efi-${i}-frm"><h2>Education ${i + 1}</h2>${text(`${school(i)}Institution`, 'Institution', { required: true, ...v(`${school(i)}Institution`) })}
<span class="entity-block"> <label for="${school(i)}Program" class="entity-label">Program</label> <span class="entity-value"><input type="text" class="input-text sugInput-input" autocomplete="off" id="${school(i)}Program" name="${school(i)}Program" value="${sent.get(`${school(i)}Program`) ?? ''}"><input type="hidden" id="${school(i)}Program-hidden" name="${school(i)}Program-hidden" value=""><div id="${school(i)}Program-list" role="listbox" class="sugInput-sug" style="position: absolute; visibility: hidden"></div></span> </span>
${select(`${school(i)}StudyLevel`, 'Education Level', ['1=High School', '2=Associate Degree', '3=Bachelor&#39;s Degree', '4=Master&#39;s Degree', '5=Doctorate'], { required: true, ...v(`${school(i)}StudyLevel`) })}${date(`${school(i)}graduationDate`, 'Graduation Date', d(`${school(i)}graduationDate`))}</fieldset>`).join('\n');
  const answers = Array.from({ length: jobs }, (_, i) => `employer${i + 1}: val('${job(i)}Employer'), title${i + 1}: val('${job(i)}JobFunction'), current${i + 1}: val('${current(i)}'), start${i + 1}: val('${job(i)}BeginDate.month') + ' ' + val('${job(i)}BeginDate.year'), end${i + 1}: val('${job(i)}EndDate.month') + ' ' + val('${job(i)}EndDate.year'), duties${i + 1}: val('${job(i)}Responsibility')`).join(', ');
  return page({ step: 'Work Experience', job: 'Fleet Data Analyst', body: `<span class="blockpanel"><h2 class="subtitle">Work Experience</h2>${work}${addLink(`${WE}cmdAddWorkExperience`, 'Add Work Experience', 'Add a work experience')}</span><span class="blockpanel"><h2 class="subtitle">Education</h2>${edu}${addLink(`${ED}cmdAddEducation`, 'Add Education', 'Add an education')}</span><input type="hidden" name="posts" value="${posts}">`,
    answers: `{ jobs: ${jobs}, schools: ${schools}, posts: ${posts}, ${answers}, ${Array.from({ length: schools }, (_, i) => `school${i + 1}: val('${school(i)}Institution'), program${i + 1}: val('${school(i)}Program'), level${i + 1}: val('${school(i)}StudyLevel'), graduation${i + 1}: val('${school(i)}graduationDate.month') + ' ' + val('${school(i)}graduationDate.year')`).join(', ')} }` });
};

/** What the server does with a pressed "Add": one more block, up to the number the employer allows. */
const server = (most) => (req) => {
  const sent = new URLSearchParams(req.postData() ?? ''), count = (id) => [...sent.keys()].filter((k) => k.endsWith(id)).length, pressed = sent.get('jsfCmdId') ?? '';
  const more = (n, id) => Math.min(most, n + (pressed.endsWith(id) ? 1 : 0));
  return { body: render(more(count('_experience_Employer'), 'cmdAddWorkExperience'), more(count('_education_Institution'), 'cmdAddEducation'), sent) };
};

const first = { employer1: 'Northwind Analytics', title1: 'Senior Data Analyst', current1: 'yes', start1: 'March 2021', end1: '', duties1: /dashboards and forecasting/, school1: 'University of Texas at Austin', program1: /^(Master of Science in )?Statistics$/, level1: "Master's Degree", graduation1: 'May 2018' };
const second = { employer2: 'Contoso Retail', title2: 'Data Analyst', current2: '', start2: 'June 2018', end2: 'February 2021', duties2: /weekly sales reporting/, school2: 'Texas State University', program2: /^(Bachelor of Science in )?Mathematics$/, level2: "Bachelor's Degree", graduation2: 'May 2016' };
const JOBS = [['Northwind Analytics', 'Senior Data Analyst', 'March', '2021', '', '', 'Built dashboards and forecasting models for the retail team.'], ['Contoso Retail', 'Data Analyst', 'June', '2018', 'February', '2021', 'Owned weekly sales reporting and A/B test analysis.']];
const SCHOOLS = [['University of Texas at Austin', 'Statistics', "Master's Degree", 'May', '2018'], ['Texas State University', 'Mathematics', "Bachelor's Degree", 'May', '2016']];
const typeJob = async (p, i) => {
  const [employer, title, m, y, endM, endY, duties] = JOBS[i];
  await enter(p, { [`${job(i)}Employer`]: employer, [`${job(i)}JobFunction`]: title, [`${job(i)}BeginDate.month`]: m, [`${job(i)}BeginDate.year`]: y, ...(endY ? { [`${job(i)}EndDate.month`]: endM, [`${job(i)}EndDate.year`]: endY } : {}), [`${job(i)}Responsibility`]: duties });
  if (!endY) await p.click(`[id="${current(i)}"]`);
};
const typeSchool = (p, i) => enter(p, { [`${school(i)}Institution`]: SCHOOLS[i][0], [`${school(i)}Program`]: SCHOOLS[i][1], [`${school(i)}StudyLevel`]: SCHOOLS[i][2], [`${school(i)}graduationDate.month`]: SCHOOLS[i][3], [`${school(i)}graduationDate.year`]: SCHOOLS[i][4] });
const add = async (p, id) => { const link = await p.$(`[id="${id}"]`); await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), link.click()]); };
const url = 'https://acme.taleo.net/careersection/acme_ext/jobapply.ftl?job=2600123&lang=en';

export default [{
  name: 'Taleo Enterprise — work experience and education, every further block comes with a round trip to the server',
  url,
  page: render(1, 1),
  routes: { [FLOW]: server(5) },
  expect: { jobs: '2', schools: '2', posts: (n) => +n <= 3, ...first, ...second },
  human: async (p) => { await typeJob(p, 0); await typeSchool(p, 0); await add(p, `${WE}cmdAddWorkExperience`); await typeJob(p, 1); await add(p, `${ED}cmdAddEducation`); await typeSchool(p, 1); },
}, {
  name: 'Taleo Enterprise — an employer that allows one job and one school: "Add" only loads the page again',
  url: url.replace('2600123', '2600124'),
  page: render(1, 1),
  routes: { [FLOW]: server(1) },
  expect: { jobs: '1', schools: '1', posts: (n) => +n <= 4, ...first },
  human: async (p) => { await typeJob(p, 0); await typeSchool(p, 0); await add(p, `${WE}cmdAddWorkExperience`); },
}];
