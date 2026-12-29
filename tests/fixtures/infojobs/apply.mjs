/** InfoJobs in Spanish: names of the fields from its public documentation, captions from memory (see _form.mjs). */
import { select, sleep, write } from '../jobylon/_tools.mjs';
import { area, infojobs, list, radios, section, text, tick } from './_form.mjs';

const url = 'https://www.infojobs.net/candidate/application/analista-de-datos/of-i7c1e4a90b2';
const DAY = 'dd/mm/aaaa', LETTER = 'Dear Hiring Team,';
const LANDS = ['Alemania', 'España', 'Estados Unidos', 'Francia', 'Italia', 'México', 'Portugal', 'Reino Unido'];
const STUDIES = ['Sin estudios', 'Educación Secundaria Obligatoria', 'Bachillerato', 'Ciclo Formativo Grado Superior', 'Grado', 'Máster', 'Doctorado'];
const person = section('Datos personales', text('name', 'Nombre') + text('surname1', 'Primer apellido') + text('surname2', 'Segundo apellido') + list('gender', 'Género', ['Hombre', 'Mujer']) + text('birthDay', 'Fecha de nacimiento', { hint: DAY }) + text('nationalIdentityCard', 'DNI / NIE / Pasaporte') + list('country', 'País', LANDS) + text('cityName', 'Población') + text('zipCode', 'Código postal') + text('mobilePhone', 'Teléfono móvil', { type: 'tel' }));
const job = section('Experiencia profesional', text('company', 'Empresa') + text('job', 'Puesto') + text('startingDate', 'Fecha de inicio', { hint: DAY }) + text('finishingDate', 'Fecha de fin', { hint: DAY }) + tick('onCourse', 'Actualmente trabajo aquí'));
const school = section('Estudios', list('educationLevelCode', 'Nivel de estudios', STUDIES) + text('courseName', 'Especialidad') + text('institutionName', 'Centro'));
// The first question with its answers is the documentation's own example. In "a similar post" is a matter of judgement: blank is fine, too few years are not.
const questions = section('Preguntas de la empresa', radios('q1', '¿Cuántos años de experiencia tienes en un cargo similar al ofertado?', ['Más de 5 años', 'Más de 3 años', 'Más de 1 año', 'Menos de 1 año', 'No he trabajado nunca en un cargo similar'])
  + text('q2', '¿Cuándo podrías incorporarte?') + text('q3', '¿Cuáles son tus expectativas salariales?') + radios('q4', '¿Tienes permiso de trabajo en España?', ['Sí', 'No']) + list('q5', '¿Cómo has conocido esta oferta?', ['InfoJobs', 'LinkedIn', 'Web de la empresa', 'Otros'])) + area('coverLetter', 'Carta de presentación');

const ME = { name: 'Jordan', surname1: 'Testwell', gender: 'Mujer', country: 'Estados Unidos', cityName: 'Austin', zipCode: '78704', mobilePhone: /^(?:\+?1)?5125550143$/ };
const details = async (page) => { for (const k of ['name', 'surname1', 'cityName', 'zipCode']) await write(page, `#${k}`, ME[k]); await write(page, '#mobilePhone', '+15125550143'); await select(page, '#gender', 'Mujer'); await select(page, '#country', 'Estados'); };
const edit = async (page) => { await write(page, '#name', 'Jo'); await write(page, '#zipCode', ''); await select(page, '#country', 'Portugal'); };
const MINE = { name: 'Jo', cityName: 'Austin', country: 'Portugal' };

export default [{
  name: 'InfoJobs — personal data in Spanish: the second surname, date of birth and identity number stay empty',
  url, page: infojobs({ form: person }), expect: ME, blank: ['surname2', 'birthDay', 'nationalIdentityCard'], human: details,
}, {
  name: 'InfoJobs — a job and a school under "Experiencia profesional" and "Estudios"',
  url, page: infojobs({ form: job + school }),
  expect: { company: 'Northwind Analytics', job: 'Senior Data Analyst', startingDate: /^(?:0?1\/)?0?3\/2021$/, onCourse: 'ticked', educationLevelCode: 'Máster', courseName: 'Statistics', institutionName: 'University of Texas at Austin' }, blank: ['finishingDate'],
  async human(page) { await write(page, '#company', 'Northwind Analytics'); await write(page, '#job', 'Senior Data Analyst'); await write(page, '#startingDate', '01/03/2021'); await page.click('[name="onCourse"]'); await select(page, '#educationLevelCode', 'Máster'); await write(page, '#courseName', 'Statistics'); await write(page, '#institutionName', 'University of Texas at Austin'); },
}, {
  name: 'InfoJobs — questions of the employer; the work permit is left',
  url, page: infojobs({ form: questions }),
  expect: { q1: (v) => !v || v === 'Más de 5 años', q2: '15/03/2027', q3: (v) => !v || /110[ .,]?000/.test(v), q5: 'LinkedIn', coverLetter: (v) => (v ?? '').startsWith(LETTER) }, blank: ['q4'],
  async human(page) { await page.click('[name="q1"]'); await write(page, '#q2', '15/03/2027'); await select(page, '#q5', 'LinkedIn'); await write(page, '#coverLetter', LETTER); },
}, {
  name: 'InfoJobs — changed and cleared answers stay that way, also after pressing Autofill again',
  url, page: infojobs({ form: person }), expect: MINE, blank: ['zipCode', 'surname2', 'birthDay'],
  async steps(tab, { check }) {
    await check({ expect: { name: 'Jordan', zipCode: '78704', country: 'Estados Unidos' } }, 'filled');
    await edit(tab.page); await sleep(10500); await tab.settle();
    await check({ expect: MINE, blank: ['zipCode'] }, 'after the re-checks');
    await tab.fill();
  },
  human: async (page) => { await details(page); await edit(page); },
}];
