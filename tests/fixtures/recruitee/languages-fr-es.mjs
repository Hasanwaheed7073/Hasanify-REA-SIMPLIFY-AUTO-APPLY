import { answer, person, recruitee } from './_app.mjs';

const me = { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', phone: '+15125550143', cv: 'Jordan_Testwell_Resume.pdf' };

/** The form in French. Its fixed texts are the ones Recruitee shows; the questions are typical of French employers. */
const french = {
  name: 'Recruitee — French form',
  url: 'https://acme-nantes.recruitee.com/o/data-analyst-fh/c/new',
  page: recruitee({
    lang: 'fr', dial: '33', title: 'Data Analyst (F/H)',
    t: {
      info: 'Mes données', infoHint: 'Parlez-nous de vous', name: 'Nom complet', email: 'Adresse e-mail', emailHint: 'Votre adresse e-mail', phone: 'Numéro de téléphone', phoneHint: 'Votre numéro de téléphone', code: 'Sélectionner l\'indicatif du pays',
      cv: 'CV', cvHint: 'Importez votre CV', cover: 'Lettre de motivation', coverHint: 'Importez votre lettre de motivation', drop: 'Importez un fichier', orDrop: 'ou glissez-déposez ici', write: 'Écrire ici', change: 'Modifier le fichier', remove: 'Supprimer',
      questions: 'Questions', questionsHint: 'Merci de compléter les questions additionnelles', legal: 'Mentions légales', yes: 'Oui', no: 'Non', send: 'Envoyer', needed: 'Ce champ est requis et ne peut pas être laissé vide.', clear: 'Effacer',
    },
    questions: [
      { key: 'permit', kind: 'yesno', label: 'Êtes-vous actuellement autorisé à travailler en France sans nécessiter un parrainage ?' },
      { key: 'contract', kind: 'single', label: 'Quel type de contrat recherchez-vous ?', options: ['CDI', 'Freelance', 'Stage/Alternance'] },
      { key: 'years', kind: 'single', label: 'Combien d’années d’expérience professionnelle avez-vous ?', options: ['0 à 3 ans', '3 à 6 ans', '6 à 10 ans', '+ de 10 ans'] },
      { key: 'years_java', kind: 'single', label: 'Quelle est votre expérience sur le langage Java ?', options: ['Inférieure à 4 ans', 'Supérieure à 4 ans'] },
      { key: 'salary', kind: 'text', label: 'Quelles sont vos prétentions salariales (brut annuel) ?' },
      { key: 'notice', kind: 'text', label: 'Quelle est la durée de votre préavis ?' },
      { key: 'start', kind: 'date', label: 'À partir de quelle date êtes-vous disponible ?' },
      { key: 'city', kind: 'text', label: 'Dans quelle ville habitez-vous ?' },
      { key: 'source', kind: 'multi', label: 'Comment avez-vous entendu parler de nous ?', options: ['Notre site internet', 'LinkedIn', 'Indeed', 'Cooptation', 'Autre'] },
      { key: 'why', kind: 'longtext', label: 'Qu’est-ce qui a suscité votre intérêt dans cette offre d’emploi ?', required: false },
      { key: 'privacy', kind: 'legal', label: 'J’ai lu et j’accepte la politique de confidentialité.' },
    ],
  }),
  expect: { ...me, years: '6 à 10 ans', salary: /110[ .,\u00a0\u202f]?000/, notice: /2 ?(weeks|semaines)/i, start: '2027-03-15', city: /^Austin/, source: 'LinkedIn' },
  blank: ['permit', 'contract', 'years_java', 'why', 'privacy', 'cover_letter_file'],
  async human(page) {
    await person(page);
    await answer(page, 'Combien', '6 à 10 ans');
    await answer(page, 'Quelles sont', '110 000 USD');
    await answer(page, 'Quelle est la durée', '2 semaines');
    await answer(page, 'À partir', '03152027');
    await answer(page, 'Dans quelle ville', 'Austin');
    await answer(page, 'Comment avez-vous', 'LinkedIn');
  },
};

/** A recruiter in Latin America: Recruitee's own texts stay English, every question is Spanish, amounts are in dollars. */
const spanish = {
  name: 'Recruitee — English form with Spanish questions',
  url: 'https://acme-quito.recruitee.com/o/analista-de-datos/c/new',
  page: recruitee({
    dial: '52', title: 'Analista de datos',
    questions: [
      { key: 'contractor', kind: 'yesno', label: '¿Estás de acuerdo en ser contratado bajo la modalidad de servicios profesionales?' },
      { key: 'salary', kind: 'number', currency: 'USD', label: '¿Cuál es tu expectativa salarial anual en USD?' },
      { key: 'salary_month', kind: 'number', currency: 'USD', label: '¿Cuál es tu expectativa salarial mensual en USD?' },
      { key: 'resides', kind: 'yesno', label: '¿Resides actualmente en Quito, Ecuador?' },
      { key: 'city', kind: 'text', label: '¿En qué ciudad resides?' },
      { key: 'notice', kind: 'text', label: '¿Cuál es tu periodo de preaviso?' },
      { key: 'start', kind: 'date', label: '¿A partir de qué fecha estás disponible?' },
      { key: 'source', kind: 'multi', label: '¿Cómo te enteraste de esta vacante?', options: ['LinkedIn', 'Computrabajo', 'Sitio web', 'Referido', 'Otro'] },
      { key: 'linkedin', kind: 'text', label: 'Perfil de LinkedIn', required: false },
      { key: 'certificates', kind: 'file', label: 'Certificaciones obligatorias solicitadas para la posición', required: false },
      { key: 'data_law', kind: 'yesno', label: 'Autorizo recopilar, almacenar y utilizar mis datos personales exclusivamente con fines relacionados con este proceso de selección.' },
    ],
  }),
  expect: {
    ...me, salary: '110000', resides: 'false', city: /^Austin/, notice: /2 ?(weeks|semanas)/i, start: '2027-03-15', source: 'LinkedIn', linkedin: /linkedin\.com\/in\/jordan-testwell-example/,
    salary_month: (v) => !v || (Number(v) >= 9000 && Number(v) <= 9500), // empty, or the yearly amount divided by twelve
  },
  blank: ['contractor', 'certificates', 'data_law', 'cover_letter_file'],
  async human(page) {
    await person(page);
    await answer(page, '¿Cuál es tu expectativa salarial anual', '110000');
    await answer(page, '¿Resides', 'No');
    await answer(page, '¿En qué ciudad', 'Austin');
    await answer(page, '¿Cuál es tu periodo', '2 semanas');
    await answer(page, '¿A partir', '03152027');
    await answer(page, '¿Cómo te', 'LinkedIn');
    await answer(page, 'Perfil', 'https://www.linkedin.com/in/jordan-testwell-example');
  },
};

export default [french, spanish];
