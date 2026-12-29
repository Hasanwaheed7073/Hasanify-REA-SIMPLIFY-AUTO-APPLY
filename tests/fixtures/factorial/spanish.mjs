/** Factorial for employers in Spain: another domain (.factorialhr.es), Spanish labels, and the form in a frame on the employer's own site. */
import { pickResume } from '../bamboohr/_person.mjs';
import { factorial, person } from './_form.mjs';

const questions = [
  { id: 471201, key: 'salary', kind: 'text', label: '¿Cuáles son tus expectativas salariales?' },
  { id: 471202, key: 'start', kind: 'text', label: '¿Cuándo podrías incorporarte?' },
  { id: 471203, key: 'source', kind: 'radio', label: '¿Cómo has conocido esta oferta?', options: ['LinkedIn', 'Infojobs', 'Nuestra web', 'Un amigo o conocido', 'Otros'] },
  { id: 471204, key: 'permit', kind: 'radio', label: '¿Tienes permiso de trabajo en España?', options: ['Sí', 'No'] },
];
const cfg = { company: 'ACME JARDIN', title: 'Analista de Datos', lang: 'es', photo: true, questions, side: ['Indefinido', 'Jornada completa', 'Paterna, VC, España'] };
const me = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone_prefix: '+1', phone: '5125550143', cv: 'Jordan_Testwell_Resume.pdf' };
const human = async (p, tab, where = p) => {
  await person(where, { first_name: 'Jordan', last_name: 'Testwell', phone_prefix: 'Estados Unidos', phone: '5125550143', email: 'jordan.testwell@example.com', personal_url: 'https://jordan.example.com', aq_471201: '110000 USD', aq_471202: '15/03/2027', aq_471203: 'LinkedIn' }, p);
  await pickResume(where, '#cv');
};
const answers = { ...me, personal_url: /^https:\/\/(?:jordan|portfolio)\.example\.com/, salary: /110[,.]?000/, start: /2027/, source: 'LinkedIn' };
const blank = ['photo', 'permit', 'terms', 'pool'];

export default [{
  name: 'Factorial — Spanish form on .factorialhr.es: every standard box, employer and job title',
  url: 'https://acme-jardin.factorialhr.es/apply/analista-de-datos-291871',
  page: factorial(cfg), expect: answers, blank, human,
  async steps(tab, { problems }) {
    const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
    if (!/^acme jardin$/i.test(info.company) || info.ats !== 'Factorial') problems.push(`the page is read as ${JSON.stringify(info)}`);
  },
}, {
  name: 'Factorial — starts by itself on .factorialhr.es like on .factorialhr.com',
  url: 'https://acme-jardin.factorialhr.es/apply/analista-de-datos-291871',
  page: factorial(cfg), auto: true, expect: me, blank, human,
}, {
  name: 'Factorial — the form in a frame (/embed/apply/…) on the employer\'s own site',
  url: 'https://www.acme-jardin.example/trabaja-con-nosotros',
  page: '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Trabaja con nosotros | Acme Jardin</title></head><body><h1>Trabaja con nosotros</h1><iframe id="factorial" title="Ofertas de empleo" style="width:900px;height:1500px;border:0" src="https://acme-jardin.factorialhr.es/embed/apply/analista-de-datos-291871"></iframe></body></html>',
  routes: { 'https://acme-jardin.factorialhr.es/embed/apply/analista-de-datos-291871': factorial({ ...cfg, embed: true }) },
  expect: answers, blank,
  human: async (p, tab) => human(p, tab, await (await p.$('iframe')).contentFrame()),
}];
