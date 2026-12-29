import { myExperience } from './_pages.mjs';
import { finalState, person, URL, workday } from './_site.mjs';

const has = (...skills) => (v) => Array.isArray(v) && v.length === skills.length && skills.every((s) => v.includes(s));

/** Step 2: entries appear only after "Add". Dates are month and year boxes; school, field of study and skills are search lists. */
export default {
  name: 'Workday — My Experience',
  url: URL,
  page: workday({ steps: [myExperience()] }),
  async human(page) {
    const me = person(page);
    await me.add('Work Experience');
    await me.type('jobTitle', 'Senior Data Analyst'); await me.type('companyName', 'Northwind Analytics'); await me.type('location', 'Austin, TX');
    await me.tick('currentlyWorkHere'); await me.date('startDate', '032021'); await me.type('roleDescription', 'Built dashboards and forecasting models for the retail team.');
    await me.add('Work Experience');
    await me.type('jobTitle', 'Data Analyst', 2); await me.type('companyName', 'Contoso Retail', 2); await me.type('location', 'Dallas, TX', 2);
    await me.date('startDate', '062018', 2); await me.date('endDate', '022021', 2); await me.type('roleDescription', 'Owned weekly sales reporting and A/B test analysis.', 2);
    await me.add('Education');
    await me.search('school', 'University of Texas at Austin'); await me.choose('degree', "Master's Degree"); await me.search('fieldOfStudy', 'Statistics');
    await me.type('gradeAverage', '3.8'); await me.date('firstYearAttended', '2016'); await me.date('lastYearAttended', '2018');
    await me.add('Education');
    await me.search('school', 'Texas State University', undefined, 2); await me.choose('degree', "Bachelor's Degree", 2); await me.search('fieldOfStudy', 'Mathematics', undefined, 2);
    await me.type('gradeAverage', '3.6', 2); await me.date('firstYearAttended', '2012', 2); await me.date('lastYearAttended', '2016', 2);
    for (const [words, label] of [['SQL', 'SQL'], ['Python', 'Python (Programming Language)'], ['Tableau', 'Tableau (Software)']]) await me.search('skills', words, label);
    await me.upload();
    await me.type('linkedInAccount', 'https://www.linkedin.com/in/jordan-testwell-example');
  },
  ...finalState,
  expect: {
    jobs: 2, schools: 2, errors: '',
    'job1.jobTitle': 'Senior Data Analyst', 'job1.companyName': 'Northwind Analytics', 'job1.location': 'Austin, TX', 'job1.currentlyWorkHere': 'true', 'job1.startDate': '2021-03',
    'job1.roleDescription': 'Built dashboards and forecasting models for the retail team.',
    'job2.jobTitle': 'Data Analyst', 'job2.companyName': 'Contoso Retail', 'job2.location': 'Dallas, TX', 'job2.currentlyWorkHere': /^(false)?$/, 'job2.startDate': '2018-06', 'job2.endDate': '2021-02',
    'job2.roleDescription': 'Owned weekly sales reporting and A/B test analysis.',
    'school1.school': 'University of Texas at Austin', 'school1.degree': "Master's Degree", 'school1.fieldOfStudy': 'Statistics', 'school1.gradeAverage': '3.8', 'school1.firstYearAttended': '2016', 'school1.lastYearAttended': '2018',
    'school2.school': 'Texas State University', 'school2.degree': "Bachelor's Degree", 'school2.fieldOfStudy': 'Mathematics', 'school2.gradeAverage': '3.6', 'school2.firstYearAttended': '2012', 'school2.lastYearAttended': '2016',
    skills: has('SQL', 'Python (Programming Language)', 'Tableau (Software)'), // dbt is not on the list
    resume: 'Jordan_Testwell_Resume.pdf', linkedInAccount: 'https://www.linkedin.com/in/jordan-testwell-example',
  },
};
