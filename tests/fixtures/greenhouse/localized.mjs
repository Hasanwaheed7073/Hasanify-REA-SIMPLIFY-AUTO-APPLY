/**
 * A job posted in another language. The board translates its own labels, the
 * month names and the country names in the dial-code list ("États-Unis +1"); ids
 * and autocomplete attributes stay the same. Company questions usually come in the
 * job's language with the company's own options.
 */
import { board, choose, services, tick, upload, write } from './_board.mjs';

const texts = {
  'First Name': 'Prénom', 'Last Name': 'Nom', Email: 'Adresse e-mail', Phone: 'Téléphone', Country: 'Pays', 'Location (City)': 'Localisation (ville)', 'Locate me': 'Localisez-moi',
  'Resume/CV': 'CV', Attach: 'Joindre', 'Enter manually': 'Saisir manuellement', 'Select...': 'Sélectionner une option…', Apply: 'Postuler', 'Apply for this job': 'Postuler à ce poste', 'Submit application': 'Soumettre la candidature',
  Employment: 'Carrière', 'Company name': "Nom de l'entreprise", Title: 'Titre', 'Start date month': 'Mois de début', 'Start date year': 'Année de début', 'End date month': 'Mois de fin', 'End date year': 'Année de fin', 'Current role': 'Poste occupé actuellement', 'Add another': 'Ajouter',
};
const questions = [
  { key: 'linkedin', id: 48000001, label: 'Profil LinkedIn', type: 'text' },
  { key: 'why', id: 48000002, label: 'Pourquoi souhaitez-vous rejoindre Acme ?', type: 'textarea', required: true },
];

export default {
  name: 'Greenhouse — job posted in French',
  url: 'https://job-boards.greenhouse.io/acme/jobs/5550111001',
  page: board({ job: 'Analyste de données', lang: 'fr', texts, location: 'required', employment: 'required', questions }), routes: services(),
  expect: {
    first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', country: 'us', phone: '+15125550143', location: 'Austin, Texas, United States', resume: 'Jordan_Testwell_Resume.pdf',
    'company.0': 'Northwind Analytics', 'title.0': 'Senior Data Analyst', 'job_start_month.0': 'Mars', 'job_start_year.0': '2021', 'current.0': 'true', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example',
  },
  blank: ['why', 'job_end_month.0', 'job_end_year.0'],
  human: async (page) => {
    await write(page, 'first_name', 'Jordan');
    await write(page, 'last_name', 'Testwell');
    await write(page, 'email', 'jordan.testwell@example.com');
    await choose(page, 'country', 'États-Unis +1', 'États');
    await write(page, 'phone', '5125550143');
    await choose(page, 'candidate-location', 'Austin, Texas, United States', 'Austin');
    await upload(page, 'resume');
    await write(page, 'company-name-0', 'Northwind Analytics');
    await write(page, 'title-0', 'Senior Data Analyst');
    await choose(page, 'start-date-month-0', 'Mars', 'Mars');
    await write(page, 'start-date-year-0', '2021');
    await tick(page, 'current-role-0_1');
    await write(page, '48000001', 'https://www.linkedin.com/in/jordan-testwell-example');
  },
};
