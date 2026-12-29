import { myExperience } from './_pages.mjs';
import { finalState, orBlank, person, URL, workday } from './_site.mjs';

/**
 * "Autofill with Resume": the site has read the résumé itself and found only the older job and the older school, without the
 * place, the description and the grade. What is there stays, what is missing belongs to the job that stands in the entry.
 * Filling the gaps is welcome and leaving them open is fine; answers of the other job are not.
 */
const FOUND = {
  workExperience: [{ jobTitle: 'Data Analyst', companyName: 'Contoso Retail', startDate: '2018-06', endDate: '2021-02' }],
  education: [{ school: ['Texas State University'], degree: "Bachelor's Degree" }],
};

export default {
  name: 'Workday — the site has filled in the older job itself',
  url: URL.replace('applyManually', 'autofillWithResume'),
  page: workday({ steps: [myExperience()], saved: FOUND }),
  async human(page) {
    const me = person(page);
    await me.type('location', 'Dallas, TX'); await me.type('gradeAverage', '3.6');
    await me.add('Work Experience');
    await me.type('jobTitle', 'Senior Data Analyst', 2); await me.type('companyName', 'Northwind Analytics', 2); await me.type('location', 'Austin, TX', 2); await me.tick('currentlyWorkHere', 2); await me.date('startDate', '032021', 2);
  },
  ...finalState,
  expect: {
    'job1.jobTitle': 'Data Analyst', 'job1.companyName': 'Contoso Retail', 'job1.startDate': '2018-06', 'job1.endDate': '2021-02', 'job1.currentlyWorkHere': /^(false)?$/,
    'job1.location': orBlank('Dallas, TX'), 'job1.roleDescription': orBlank('Owned weekly sales reporting and A/B test analysis.'),
    'job2.jobTitle': orBlank('Senior Data Analyst'), 'job2.companyName': orBlank('Northwind Analytics'), 'job2.location': orBlank('Austin, TX'), 'job2.startDate': orBlank('2021-03'),
    'job2.roleDescription': orBlank('Built dashboards and forecasting models for the retail team.'),
    'school1.school': 'Texas State University', 'school1.degree': "Bachelor's Degree", 'school1.gradeAverage': orBlank('3.6'),
    'school2.school': orBlank('University of Texas at Austin'), 'school2.degree': orBlank("Master's Degree"), 'school2.gradeAverage': orBlank('3.8'),
  },
};
