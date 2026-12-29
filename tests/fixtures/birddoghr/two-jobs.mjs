import { application } from './_birddog.mjs';
import { savedForLater } from '../paychex/_saved.mjs';

/**
 * BirdDogHR: two jobs of one employer, both saved for later. The header says "Job Application for:", the employer in an <h3> and the job in the <h2>
 * below it (see _birddog.mjs), and the document has no title. Who takes the first heading for the job sees the same job twice.
 *  1. two different jobs;
 *  2. the same job in two towns, as employers with several locations advertise it: two numbers in the address, two applications.
 */
const job = (id, title, place = 'Reno, NV') => ({
  url: `https://jobs.ourcareerpages.com/jobapplication/${id}?appsource=HALDENBOARD`, company: 'Halden Grid', title,
  html: application({ job: title }).replace('Reno, NV&nbsp;&nbsp;&nbsp;89501', place),
});

const reader = { '/jobapplication/ParseResume': { body: '{"ok":true}', type: 'application/json' } }; // the page sends a chosen resume there

export default [
  savedForLater('BirdDogHR — two jobs of one employer, both saved for later', [job(4100200, 'Data Analyst'), job(4100311, 'Reporting Analyst')], reader),
  savedForLater('BirdDogHR — the same job in two towns, both saved for later', [job(4100200, 'Data Analyst'), job(4100422, 'Data Analyst', 'Tulsa, OK')], reader),
];
