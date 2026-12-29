import { myExperience } from './_pages.mjs';
import { finalState, person, URL, workday } from './_site.mjs';

/** Customers name the sections themselves: here the jobs stand under "Professional Experience". A school has only three fields, and its name is a plain text box. */
export default {
  name: 'Workday — jobs under "Professional Experience", school as text',
  url: URL,
  page: workday({ steps: [myExperience({ title: 'Professional Experience', school: 'text', briefEducation: true })] }),
  async human(page) {
    const me = person(page);
    await me.add('Professional Experience'); await me.add('Professional Experience'); await me.add('Education'); await me.add('Education');
    await me.type('jobTitle', 'Senior Data Analyst'); await me.type('companyName', 'Northwind Analytics'); await me.type('jobTitle', 'Data Analyst', 2); await me.type('companyName', 'Contoso Retail', 2);
    await me.type('schoolName', 'University of Texas at Austin'); await me.choose('degree', "Master's Degree"); await me.type('schoolName', 'Texas State University', 2); await me.choose('degree', "Bachelor's Degree", 2);
  },
  ...finalState,
  expect: {
    jobs: 2, 'job1.jobTitle': 'Senior Data Analyst', 'job1.companyName': 'Northwind Analytics', 'job2.jobTitle': 'Data Analyst', 'job2.companyName': 'Contoso Retail',
    schools: 2, 'school1.school': 'University of Texas at Austin', 'school1.degree': "Master's Degree", 'school2.school': 'Texas State University', 'school2.degree': "Bachelor's Degree",
  },
};
