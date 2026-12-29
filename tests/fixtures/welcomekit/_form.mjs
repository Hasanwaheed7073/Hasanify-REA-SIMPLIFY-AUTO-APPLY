/**
 * Welcome Kit (Welcome to the Jungle): career sites at https://<company>.welcomekit.co/jobs/<slug>, on which "Postuler" /
 * "Apply Now" opens a window with an iframe of https://www.welcomekit.co/candidates/new?o=<org>&j=<job>&language=<fr|en|…>.
 *
 * From the real pages: every tag, class, name, id, label and heading of the form (a Rails form, English and French), its
 * hidden boxes, the country list (no label of its own, "France" chosen), the consent box, the link and script that open the
 * window (candidates-form-loader.js), the page's title and its JobPosting block. The site's own scripts only disable the button on submit. "Cursus scolaire" and
 * "Expériences pro" are fields the site has words for; how they look is a guess (text areas like the other long answers).
 * Left out: reCAPTCHA, the height messages of the iframe. Shortened: the country list. Company, job and questions: invented.
 */
import { htmlPage } from '../../harness/pages.mjs';

const WORDS = {
  fr: { heading: (j, c) => `Candidature pour <strong>${j}</strong> chez <strong>${c}</strong>`, general: 'Informations générales', first: 'Prénom', last: 'Nom', position: 'Poste actuel', example: 'Ex: CEO @WTTJ, Dev full stack, etc.', email: 'Email', phone: 'Téléphone', address: 'Adresse', street: 'Rue', zip: 'Code postal', city: 'Ville',
    picture: 'Photo de profil', profile: 'Votre profil', resume: 'CV', pdf: (n) => `Format autorisé : PDF. Poids maximum : ${n} Mo.`, educations: 'Cursus scolaire', positions: 'Expériences pro', web: 'Votre présence sur Internet', site: 'Site web', linkedin: 'Linkedin', cover: 'Lettre de motivation', why: 'Expliquez-nous pourquoi vous souhaitez nous rejoindre !',
    questions: 'Quelques questions...', consent: (c) => `J'accepte que mes données soient traitées par ${c} pour le compte du recruteur dans le cadre de ma candidature`, more: 'En savoir plus sur mes données et mes droits', submit: 'Je valide ma candidature ›', required: 'requis' },
  en: { heading: (j, c) => `Application for <strong>${j}</strong> at <strong>${c}</strong>`, general: 'General information', first: 'First name', last: 'Last name', position: 'Current position', example: 'Ex: CEO @WTTJ, Full-stack developer, etc.', email: 'Email', phone: 'Phone', address: 'Address', street: 'Street', zip: 'ZIP code', city: 'City',
    picture: 'Profile picture', profile: 'Your profile', resume: 'Resume/CV', pdf: (n) => `Required format: PDF. Maximum size: ${n} MB`, educations: 'Educational Background', positions: 'Employment History', web: 'Your web presence', site: 'Website', linkedin: 'LinkedIn', cover: 'Cover letter', why: 'Tell us why you want to join our team!',
    questions: 'A few questions...', consent: (c) => `I consent to my data being processed by ${c} on behalf of the recruiter in the context of my application.`, more: 'Know more about my personal data and my related rights', submit: 'Apply ›', required: 'required' },
};
const COUNTRIES = [['AF', 'Afghanistan'], ['CA', 'Canada'], ['FR', 'France'], ['DE', 'Germany'], ['IE', 'Ireland'], ['ES', 'Spain'], ['GB', 'United Kingdom'], ['US', 'United States'], ['UM', 'United States Minor Outlying Islands'], ['VI', 'Virgin Islands, U.S.']];

export function form({ lang = 'fr', company, job, questions = [], texts = [] }) {
  const w = WORDS[lang], star = ` <abbr title="${w.required}">*</abbr>`;
  const box = (name, id, label, { type = 'text', required = true, cls = 'string', holder = '' } = {}) => `<div class="form-group ${cls} ${required ? 'required' : 'optional'} candidate_${id.replace('profile_attributes', 'profile')}">${label ? `<label class="control-label ${cls} ${required ? 'required' : 'optional'}" for="candidate_${id}">${label}${required ? star : ''}</label>` : ''}<div class="form-control-wrapper">
    <input class="form-control ${cls} ${required ? 'required' : 'optional'}"${required ? ' required="required" aria-required="true"' : ''}${holder ? ` placeholder="${holder}"` : ''} type="${type}" name="candidate${name}" id="candidate_${id}"${type === 'file' && !/image/.test(id) ? ' accept="application/pdf"' : ''}></div>`;
  const own = (key, label, more) => box(`[profile_attributes][${key}]`, `profile_attributes_${key}`, label, more) + '</div>';
  const long = (name, id, label, required = true, cls = 'medium') => `<div class="form-group text ${required ? 'required' : 'optional'} candidate_${id}"><label class="control-label text ${required ? 'required' : 'optional'}" for="candidate_${id}">${label}${required ? star : ''}</label><div class="form-control-wrapper"><textarea class="form-control text ${required ? 'required' : 'optional'} textarea-${cls}"${required ? ' required="required" aria-required="true"' : ''} name="candidate${name}" id="candidate_${id}"></textarea></div></div>`;
  const hidden = (key, value) => `<div class="form-group hidden candidate_${key}"><div class="form-control-wrapper"><input class="form-control hidden" value="${value}" autocomplete="off" type="hidden" name="candidate[${key}]" id="candidate_${key}"></div></div>`;
  const file = (key, label, mb, required) => `${box(`[${key}]`, key, label, { type: 'file', cls: 'file', required })}<p class="help-block">${w.pdf(mb)}</p></div><input autocomplete="off" type="hidden" name="candidate[${key}_cache]" id="candidate_${key}_cache">`;
  const block = (title, inner, id = '') => `<div class="block"><h2>${title}</h2><div class="form-inputs"${id ? ` id="${id}"` : ''}>${inner}</div></div>`;
  return htmlPage(`<div class="container"><div class="candidate-modal"><header class="modal-header"><h1 class="modal-title">${w.heading(job, company)}</h1></header>
<form class="simple_form new_candidate" id="new_candidate" enctype="multipart/form-data" action="/candidates?j=ACME_1a2B3c4&amp;language=${lang}&amp;o=Qw3rTy1" accept-charset="UTF-8" method="post"><input type="hidden" name="authenticity_token" value="k3P6xldnjLpv" autocomplete="off">
${block(w.general, `${hidden('referrer', '')}${hidden('origin', 'website:careers:acme')}${hidden('origin_details', 'acme')}<div class="grid with-2-columns with-gutter-xs">
  <div class="col">${own('firstname', w.first)}</div><div class="col">${own('lastname', w.last)}</div><div class="col col-full">${own('subtitle', w.position, { holder: w.example })}</div>
  <div class="col">${own('email', w.email, { type: 'email', cls: 'email' })}</div><div class="col">${own('phone', w.phone, { type: 'tel', cls: 'tel' })}</div>
  <div class="col col-full"><div class="form-group address"><label>${w.address}</label><div class="grid with-3-columns with-gutter-xs">
    <div class="col col-full">${own('address', '', { required: false, holder: w.street })}</div><div class="col">${own('zip_code', '', { required: false, holder: w.zip })}</div><div class="col">${own('city', '', { required: false, holder: w.city })}</div>
    <div class="col"><div class="form-group select optional candidate_profile_country_code"><div class="form-control-wrapper"><select class="form-control select optional country_code" name="candidate[profile_attributes][country_code]" id="candidate_profile_attributes_country_code">${COUNTRIES.map(([v, t]) => `<option${v === 'FR' ? ' selected="selected"' : ''} value="${v}">${t}</option>`).join('\n')}</select></div></div></div></div></div></div>
  <div class="col col-full">${own('image', w.picture, { type: 'file', cls: 'file', required: false })}</div></div>`)}
${block(w.profile, `${file('resume', w.resume, 5, true)}${file('portfolio', 'Portfolio', 10, false)}${texts.map((k) => long(`[profile_attributes][${k}]`, `profile_attributes_${k}`, w[k], false)).join('')}`)}
${block(w.web, own('media_website', w.site, { required: false, holder: 'http://www.moi.com' }) + own('media_linkedin', w.linkedin, { required: false, holder: 'https://fr.linkedin.com/pub/moi/' }) + own('media_twitter', 'Twitter', { required: false, holder: 'https://twitter.com/moi' }))}
${block(w.cover, long('[cover_letter]', 'cover_letter', w.why, true, 'big'), 'application-cover-letter')}
${questions.length ? block(w.questions, questions.map((q, i) => `<div class="form-group hidden candidate_answers[${i}][question]"><div class="form-control-wrapper"><input class="form-control hidden" value="${q}" autocomplete="off" type="hidden" name="candidate[answers[${i}][question]]" id="candidate_answers[${i}][question]"></div></div>${long(`[answers[${i}][answer]]`, `answers[${i}][answer]`, q)}`).join('\n'), 'application-questions') : ''}
<div class="block transparent"><div class="form-consent"><div class="form-group checkbox-input"><label for="candidate_consent"><input name="candidate[consent]" type="hidden" value="0" autocomplete="off"><input type="checkbox" value="1" name="candidate[consent]" id="candidate_consent"><div class="icheckbox"></div>
${w.consent(company)}</label></div><p><a target="_blank" href="https://www.welcometothejungle.com/fr/">${w.more}</a></p></div></div>
<div class="block transparent"><input type="submit" name="commit" value="${w.submit}" class="btn btn-default btn btn-primary btn-lg" data-disable-with="${w.submit}"></div></form></div></div>
<script>document.getElementById('new_candidate').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1; });
window.__answers = () => { const out = {}; for (const [k, v] of new FormData(document.getElementById('new_candidate'))) if (!/token|referrer|origin|_cache|question\\]/.test(k)) { const key = k.replace('candidate', '').replace('profile_attributes', '').replace(/[\\[\\]]+/g, ' ').trim().replace(/^answers (\\d) answer$/, 'answer$1'); out[key] = v instanceof File ? v.name : v; } return out; };</script>`,
  { title: 'WelcomeKit', head: '<style>body{font:14px sans-serif;width:900px;margin:0 auto} .grid{display:flex;flex-wrap:wrap;gap:8px} .col{width:47%} .col-full{width:97%} .with-3-columns .col:not(.col-full){width:31%} .form-group{margin:8px 0} .form-control{width:95%;height:30px} textarea.form-control{height:80px} .hidden{display:none}</style>' }).replace('<html lang="en">', `<html lang="${lang}">`);
}

/** The career site: the job, and the link that opens the window with the form. */
export function careerSite({ company, job, place, apply = 'Postuler' }) {
  const link = `<a class="btn btn-primary btn-job-apply btn-lg" data-job-reference="ACME_1a2B3c4" data-job-name="${job}" data-organization-reference="Qw3rTy1" href="#">${apply}</a>`;
  return htmlPage(`<div class="main-container"><div class="sticky-header" style="display:none"><ul class="sticky-header-left"><li class="sticky-header-title">${job}</li></ul><ul class="sticky-header-right"><li class="sticky-header-apply">${link}</li></ul></div>
<header class="job-header"><h1 class="job-header-title animated fadeIn"><p>${job}</p></h1><h2 class="job-header-subtitle animated fadeIn">${company} recrute !</h2><ul class="job-header-details"><li>CDI</li><li>${place}</li></ul></header>
<div class="main-content job-content"><div class="block block-job-text"><h3>Descriptif du poste</h3><p>Vous construisez les tableaux de bord de l'équipe.</p></div><div class="block block-job-text block-job-apply"><div class="block-actions">${link}</div></div></div></div>
<footer class="main-footer"><p>Made with ❤ by <a class="inline-link" href="https://www.welcometothejungle.com">Welcome to the Jungle</a></p></footer>
<script>const open = (e) => { e.preventDefault(); if (!document.querySelector('.job-modal-overlay')) {
  document.body.insertAdjacentHTML('beforeend', '<div class="job-modal-overlay"><div class="job-modal-container"><a href="#" class="job-modal-close"></a><div class="job-modal-title">Formulaire de candidature</div><div class="job-modal-content"><div id="welcomeKitForm"></div></div></div></div>');
  const el = document.createElement('iframe'); el.id = 'welcomeKitIframe'; el.src = 'https://www.welcomekit.co/candidates/new?o=Qw3rTy1&j=ACME_1a2B3c4&origin=website:careers:acme&origin_details=acme&language=fr&'; el.width = '100%'; el.height = 1900; el.frameBorder = 0; el.tabIndex = 0; el.title = 'WelcomeKit.co'; document.getElementById('welcomeKitForm').append(el); }
  document.body.classList.toggle('show-job-modal'); };
for (const a of document.querySelectorAll('.btn-job-apply')) a.addEventListener('click', open);</script>`,
  { title: `${job} chez ${company} : offre`, head: `<script type="application/ld+json">${JSON.stringify({ '@context': 'http://schema.org', '@type': 'JobPosting', baseSalary: '', datePosted: '2026-12-01T10:49:35+02:00', title: job, description: 'Vous construisez les tableaux de bord.', employmentType: 'FULL_TIME', hiringOrganization: { '@type': 'Organization', name: company }, jobLocation: [{ '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: place, postalCode: '', streetAddress: '', addressCountry: 'FR' } }] })}</script>` + '<style>.job-modal-overlay{display:none} .show-job-modal .job-modal-overlay{display:block;position:absolute;inset:0;background:#fff;height:2000px}</style>' }).replace('<html lang="en">', '<html lang="fr">');
}
