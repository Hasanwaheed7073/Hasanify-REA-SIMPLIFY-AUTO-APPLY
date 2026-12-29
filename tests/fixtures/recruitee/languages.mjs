import { answer, person, recruitee } from './_app.mjs';

const me = { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', phone: '+15125550143', cv: 'Jordan_Testwell_Resume.pdf' };

/** The page follows the company's language. Name, e-mail and phone carry autocomplete attributes; everything else only has its label. */
const german = {
  name: 'Recruitee — German form',
  url: 'https://acme-berlin.recruitee.com/o/data-analyst-mwd/c/new',
  page: recruitee({
    lang: 'de', dial: '49', title: 'Data Analyst (m/w/d)',
    sms: 'Ich bin damit einverstanden, dass ich für diesen und alle anderen Jobs von Acme per SMS kontaktiert werde.',
    t: {
      info: 'Meine Daten', infoHint: 'Bitte geben Sie Ihre Kontaktdaten an', name: 'Vor- und Nachname', email: 'E-Mail-Adresse', emailHint: 'Ihre E-Mail-Adresse', phone: 'Telefonnummer', phoneHint: 'Telefonnummer', code: 'Ländervorwahl auswählen',
      cv: 'Lebenslauf', cvHint: 'Laden Sie Ihren Lebenslauf hoch', cover: 'Anschreiben', coverHint: 'Laden Sie Ihr Anschreiben hoch', drop: 'Datei hochladen', orDrop: 'oder hier ablegen', write: 'Stattdessen hier schreiben', change: 'Datei ändern', remove: 'Entfernen',
      questions: 'Fragen', questionsHint: 'Bitte beantworten Sie die zusätzlichen Fragen', legal: 'Rechtliche Vereinbarungen', yes: 'Ja', no: 'Nein', send: 'Senden', needed: 'Dieses Feld ist erforderlich und darf nicht leer gelassen werden.', clear: 'Löschen',
    },
    questions: [
      { key: 'notice', kind: 'text', label: 'Verfügbarkeit / Kündigungsfrist' },
      { key: 'salary', kind: 'text', label: 'Gehaltsvorstellung (brutto pro Jahr)' },
      { key: 'start', kind: 'date', label: 'Frühestmöglicher Eintrittstermin' },
      { key: 'permit', kind: 'yesno', label: 'Hast du eine gültige Arbeitserlaubnis für Deutschland?' },
      { key: 'lives', kind: 'yesno', label: 'Wohnst du aktuell in Deutschland?' },
      { key: 'source', kind: 'multi', label: 'Wie bist du auf uns aufmerksam geworden?', options: ['Unsere Website', 'LinkedIn', 'StepStone', 'Empfehlung', 'Sonstiges'] },
      { key: 'education', kind: 'single', label: 'Was ist dein höchster Bildungsabschluss?', options: ['Abitur / Fachabitur', 'Abgeschlossene Berufsausbildung', 'Bachelor', 'Master', 'Promotion'] },
      { key: 'sap', kind: 'text', label: 'Wie viele Jahre Erfahrung hast du mit SAP?' },
      { key: 'referrer', kind: 'text', label: 'Wurdest du von einer Person aus unserem Team empfohlen? Falls ja, bitte den Namen angeben', required: false },
      { key: 'record', kind: 'yesno', label: 'Dürfen wir unsere Gespräche mit dir mitschreiben lassen?' },
      { key: 'privacy', kind: 'legal', label: 'Ich habe die Datenschutzerklärung gelesen und stimme zu.' },
    ],
  }),
  expect: { ...me, notice: /2 ?(weeks|wochen)/i, salary: /110[.,]?000/, start: '2027-03-15', lives: 'false', source: 'LinkedIn', education: 'Master' },
  blank: ['permit', 'sap', 'referrer', 'record', 'privacy', 'sms_consent', 'cover_letter_file'],
  async human(page) {
    await person(page);
    await answer(page, 'Verfügbarkeit', '2 Wochen');
    await answer(page, 'Gehaltsvorstellung', '110.000 USD');
    await answer(page, 'Frühestmöglicher', '03152027');
    await answer(page, 'Wohnst du', 'Nein');
    await answer(page, 'Wie bist du', 'LinkedIn');
    await answer(page, 'Was ist dein', 'Master');
  },
};

const dutch = {
  name: 'Recruitee — Dutch form',
  url: 'https://acme-utrecht.recruitee.com/o/data-analist/c/new',
  page: recruitee({
    lang: 'nl', dial: '31', title: 'Data-analist',
    t: {
      info: 'Mijn gegevens', infoHint: 'Vul onderstaande gegevens in', name: 'Volledige naam', email: 'E-mailadres', emailHint: 'Jouw e-mailadres', phone: 'Telefoonnummer', phoneHint: 'Jouw telefoonnummer', code: 'Selecteer landcode',
      cv: 'CV', cvHint: 'Upload je cv', cover: 'Motivatiebrief', coverHint: 'Upload je motivatiebrief', drop: 'Upload een bestand', orDrop: 'of sleep het hierheen', write: 'Schrijf het hier', change: 'Bestand wijzigen', remove: 'Verwijderen',
      questions: 'Vragen', questionsHint: 'Beantwoord de aanvullende vragen', legal: 'Juridische overeenkomsten', yes: 'Ja', no: 'Nee', send: 'Verzenden', needed: 'Dit veld is verplicht en mag niet leeg zijn.', clear: 'Wissen',
    },
    questions: [
      { key: 'source', kind: 'multi', label: 'Hoe ben je bij ons terecht gekomen? ', options: ['Indeed', 'LinkedIn', 'Google', 'Studentenvereniging', 'Anders'] },
      { key: 'lives', kind: 'yesno', label: 'Ben je momenteel woonachtig in Nederland?' },
      { key: 'permit', kind: 'yesno', label: 'Ben je gerechtigd om in Nederland te werken en beschik je, indien van toepassing, over een geldige werkvergunning?' },
      { key: 'city', kind: 'text', label: 'In welke stad woon je?' },
      { key: 'notice', kind: 'text', label: 'Wat is je opzegtermijn?' },
      { key: 'salary', kind: 'text', label: 'Wat is je salarisindicatie (bruto per jaar)?' },
      { key: 'start', kind: 'date', label: 'Per wanneer ben je beschikbaar?' },
      { key: 'dutch', kind: 'multi', label: 'Welk niveau Nederlands beheers je?', options: ['Moedertaal', 'C2', 'C1', 'B2', 'B1', 'A2', 'A1'], required: false },
      { key: 'privacy', kind: 'legal', label: 'Ik ga akkoord met het privacybeleid.' },
    ],
  }),
  expect: { ...me, source: 'LinkedIn', lives: 'false', city: /^Austin/, notice: /2 ?(weeks|weken)/i, salary: /110[.,]?000/, start: '2027-03-15' },
  blank: ['permit', 'dutch', 'privacy', 'cover_letter_file'],
  async human(page) {
    await person(page);
    await answer(page, 'Hoe ben je', 'LinkedIn');
    await answer(page, 'Ben je momenteel', 'Nee');
    await answer(page, 'In welke stad', 'Austin');
    await answer(page, 'Wat is je opzeg', '2 weken');
    await answer(page, 'Wat is je salaris', '110.000 USD');
    await answer(page, 'Per wanneer', '03152027');
  },
};

export default [german, dutch];
