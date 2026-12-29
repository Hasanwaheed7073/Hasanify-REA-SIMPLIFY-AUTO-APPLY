import { listed, readAs } from '../jobylon/_tools.mjs';
import { ME, answer, cv, person, talentsoft } from './_form.mjs';

const all = { ...ME, cv: 'Jordan_Testwell_Resume.pdf', ddlProfile: 'Assistant·e support' };
const url = (host) => `https://${host}.talent-soft.com/mon-compte/candidature/spontanee.aspx?LCID=1036`;

// The questions of the longer form: captions and choices from memory.
const ABOUT = [
  { key: 'ddlCivility', label: 'Civilité', type: 'select', options: ['Monsieur', 'Madame'] }, // the applicant goes by "they": not ours to choose
  { key: 'textboxMobile', label: 'Téléphone portable', type: 'text' }, { key: 'textboxAddress', label: 'Adresse', type: 'text' }, { key: 'textboxZip', label: 'Code postal', type: 'text' },
  { key: 'textboxCity', label: 'Ville', type: 'text' }, { key: 'ddlCountry', label: 'Pays', type: 'select', options: ['Allemagne', 'Belgique', 'Canada', 'Espagne', 'États-Unis', 'France', 'Italie', 'Royaume-Uni', 'Suisse'] },
];
const WORK = [
  { key: 'textboxAvailability', label: 'Date de disponibilité', type: 'date' },
  { key: 'ddlEducation', label: "Niveau d'études", type: 'select', options: ['CAP, BEP', 'Bac', 'Bac+2', 'Bac+3, Licence', 'Bac+5, Master', 'Doctorat'] },
  { key: 'ddlExperience', label: "Niveau d'expérience", type: 'select', options: ['Débutant', '1 à 2 ans', '3 à 5 ans', '6 à 10 ans', 'Plus de 10 ans'] },
  { key: 'ddlSource', label: 'Comment avez-vous connu cette offre ?', type: 'select', options: ['Site carrière', 'LinkedIn', 'Indeed', 'Cooptation', 'Autre'] },
];
const CONTRACT = { key: 'ddlContract', label: 'Type de contrat souhaité', type: 'select', options: ['Alternance', 'CDD', 'Stage', 'Thèse'] };
const byHand = (questions, answers) => async (p) => { await person(p); for (const q of questions) if (answers[q.key]) await answer(p, q, answers[q.key]); };

export default [{
  name: 'Talentsoft — quick form: the sign-in box and the job search above it stay empty',
  url: url('valmorin-recrute'), page: talentsoft(), expect: all, blank: ['Login', 'Keywords'], human: person,
}, {
  name: 'Talentsoft — address, phone and country in French; the form of address is left',
  url: url('orchamps-recrutement'), page: talentsoft({ employer: 'Groupe Orchamps', more: ABOUT }), blank: ['Login', 'ddlCivility'],
  expect: { ...all, textboxMobile: /512.?555.?0143/, textboxAddress: /1200 Barton Springs Rd/, textboxZip: '78704', textboxCity: 'Austin', ddlCountry: 'États-Unis' },
  human: byHand(ABOUT, { textboxMobile: '+1 512 555 0143', textboxAddress: '1200 Barton Springs Rd', textboxZip: '78704', textboxCity: 'Austin', ddlCountry: 'États-Unis' }),
}, {
  name: 'Talentsoft — start date, education, years of work and source in French',
  url: url('join-lestrade'), page: talentsoft({ employer: 'Lestrade Conseil', more: WORK }), blank: ['Login'],
  expect: { ...all, textboxAvailability: '15/03/2027', ddlEducation: 'Bac+5, Master', ddlExperience: '6 à 10 ans', ddlSource: 'LinkedIn' },
  human: byHand(WORK, { textboxAvailability: '15/03/2027', ddlEducation: 'Bac+5', ddlExperience: '6', ddlSource: 'LinkedIn' }),
}, {
  // "Veuillez sélectionner une valeur" has the value 0, as in the search box of the real page.
  name: 'Talentsoft — a list that still says "Veuillez sélectionner une valeur" is an open question',
  url: url('valmorin-recrute'), page: talentsoft({ more: [CONTRACT] }), expect: all, blank: ['ddlContract'], human: person,
  steps: (tab, { problems }) => listed(tab, problems, { open: [/contrat souhaité/i], quiet: [/^Identifiant|Rester connecté/, /^Mots clés/] }),
}, {
  name: 'Talentsoft — company, job title and job board',
  url: url('valmorin-recrute'), page: talentsoft({ title: 'Analyste de données - F/H' }), expect: { cv: 'Jordan_Testwell_Resume.pdf' }, human: cv,
  steps: (tab, { problems }) => readAs(tab, problems, { title: /^Analyste de données/, company: /^(?:(?:Société )?Valmorin)?$/i, ats: true }),
}];
