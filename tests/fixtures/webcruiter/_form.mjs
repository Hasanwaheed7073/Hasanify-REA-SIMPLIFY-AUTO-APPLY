/**
 * Webcruiter (Talentech), used by Norwegian hospitals, municipalities and state bodies. An advertisement
 * https://<customer number>.webcruiter.no/Main2/Recruit/Public/<id> leads to https://candidate.webcruiter.com/cv?advertid=<id>, which first
 * asks for the e-mail address on /nb-no/Account/spalogin. Seen in December 2026, looked at only: everything behind that page needs an account.
 *   - an address that is known gets a password box; an unknown one gets boxes for name and mobile number (the page itself says so)
 *   - the job is the visible <h1>, the employer the <h2> under it; a hidden <h1> "Logg inn" stands before both. The title only says "Jobbsøkerportal - Webcruiter"
 *
 *   start({ job, employer })            the page that asks for the e-mail address
 *   cv({ job, employer, form })         the application itself
 *
 * From the real page: markup, captions, hidden blocks and names of the start page. Assumed: what the boxes for name and mobile number are called.
 * From memory: everything about the application form (cv): its sections, captions and choices are ordinary Norwegian ones, its markup is that of the start page.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { inLanguage } from '../jobylon/_tools.mjs';

const CSS = `body{font:15px "Open Sans",Arial;margin:0;background:#f0f0f3}.navbar{background:#24253f;color:#fff;padding:14px 60px;display:flex;justify-content:space-between}.panel{background:#fff;max-width:700px;margin:20px auto;padding:24px 90px}.text-center{text-align:center}
.form-group{margin:0 0 14px}.form-group label{display:block;font-weight:600}.form-control{width:100%;height:36px;box-sizing:border-box;border:1px solid #999;padding:4px 10px;font:inherit}textarea.form-control{height:110px}.btn{display:inline-block;padding:9px 20px;border:1px solid #24253f;background:#fff;cursor:pointer}.btn-save{background:#24253f;color:#fff}.text-right{text-align:right}.alert{background:#e4eef8;padding:14px}h2.h3,h1{font-weight:400}.radio label{font-weight:400}`;
const page = (body, script) => inLanguage(htmlPage(`<nav class="navbar"><a class="navbar-brand" href="/nb-no/Home/alladverts" aria-label="Webcruiter"></a><ul class="nav" role="menubar" style="list-style:none;margin:0;display:flex;gap:20px"><li><a role="button" aria-label="Velg språk" tabindex="0">NB</a></li><li><a title="Hjelp" aria-label="Hjelp" role="button" tabindex="0">?</a></li></ul></nav>
<div class="company-adverts-logo-container" role="banner"></div><div id="loadingModal" class="we-loader" tabindex="-1" role="dialog" style="display:none"><div class="we-loader-content"><h1 class="we-font-16 text-heavy mt">Siden laster...</h1></div></div>
<div class="container-fluid body-content"><div id="sub-menu"><div class="pt"><a href="#">Tilbake</a></div></div><main id="main-content"><div id="application"><div id="notification"></div><header id="top"></header><div id="content"><div class="wrapper-md">${body}</div></div></div></main>
<footer class="text-center"><a href="/userinfo#termsAndConditions">Bruksvilkår</a> <a href="/userinfo#asWebcruiter">Tilgjengelighetserklæring Webcruiter</a><div>© 2026 - WebCruiter 2026.8.48</div></footer></div><script>${script}</script>`, { title: 'Jobbsøkerportal - Webcruiter', head: `<style>${CSS}</style>` }), 'nb-NO');
const top = (job, employer, ref) => `<div class="text-center"><i class="fwe fwe-logo" aria-hidden="true"></i><hr></div><div style="display:none"><h1 class="heading-heavy">Logg inn</h1></div>
<div><div class="text-center" id="companyLogo"></div><div class="text-center"><h1 class="mv-sm wordbreak" aria-hidden="false">${job}</h1><div class="mv-sm"><h2 class="h3" aria-hidden="false">${employer}</h2><h2 class="h3" aria-hidden="false">${employer}</h2></div><div class="small dib text-left">Referansenr.: <span>${ref}</span><div><i class="fa fa-clock-o mr" aria-hidden="true"></i><span>05.01.2027</span></div></div></div></div>`;
const why = 'Hvorfor må jeg oppgi e-postadresse?';

export const start = ({ job = 'Dataanalytiker', employer = 'Fjordlys Energi KF', ref = 5229190417 } = {}) => () => page(`<div class="panel advert-template-login"><div class="panel-body">${top(job, employer, ref)}
<form id="start-form" autocomplete="on"><div class="row"><div class="form-group col-sm-12 mb"><label for="Start_Email">Oppgi e-postadressen din</label><input ontameenabled="True" returnurl="/cv?advertid=${ref}" title="Jobbsøkerportal" aria-required="true" autocomplete="on" class="form-control new-class" id="Start_Email" maxlength="" name="Start.Email" type="email" value=""><span class="field-validation-valid"></span></div></div>
<div class="row"><div class="col-sm-12 mb-lg"><a role="button" tabindex="0" id="why"><b class="text-blue">${why}</b></a></div></div><div class="row" id="because" style="display:none"><div class="alert alert-info clearfix"><b>${why}</b><a role="button" tabindex="0"><b>Lukk</b></a><div class="mt-lg pull-left">Vi sjekker om du har en profil fra før.</div></div></div>
<div id="new" style="display:none"><div class="form-group"><label for="Start_FirstName">Fornavn</label><input class="form-control" id="Start_FirstName" name="Start.FirstName" type="text" aria-required="true"></div><div class="form-group"><label for="Start_LastName">Etternavn</label><input class="form-control" id="Start_LastName" name="Start.LastName" type="text" aria-required="true"></div><div class="form-group"><label for="Start_Mobile">Mobilnummer</label><input class="form-control" id="Start_Mobile" name="Start.Mobile" type="tel" aria-required="true"></div></div>
<div class="row"><div class="col-sm-12 mb-lg">Lag din egen profil og CV, og søk etter <a href="/nb-no/Home/alladverts" class="text-bold">ledige stillinger.</a></div></div>
<div class="form-group text-right mb0"><button type="button" id="start-next-button" class="btn btn-save start-next-button" tabindex="0"> Fortsett <i class="fa fa-arrow-right" aria-hidden="true"></i></button></div>
<div class="row" style="display:none"><div class="alert alert-info clearfix"><b>Er dette riktig e-postadresse?</b></div><a id="start-another-mail-button" class="btn btn-link start-next-button" tabindex="0">Vil du forsøke en annen e-post? </a><a id="start-continue-button" class="btn btn-save start-next-button" tabindex="0"> Fortsett </a></div></form></div></div>`, `
const $ = (id) => document.getElementById(id);
$('why').onclick = () => { $('because').style.display = ''; };
$('start-next-button').onclick = () => { if ($('Start_Email').validity.valid && $('Start_Email').value) setTimeout(() => { $('new').style.display = ''; }, 300); };
window.__answers = () => Object.fromEntries([...new FormData($('start-form'))].map(([k, v]) => [k.replace('Start.', ''), v]));`);

// ── The application, from memory ────────────────────────────────────────────

export const text = (name, label, { type = 'text', hint = '' } = {}) => `<div class="form-group"><label for="${name.replace('.', '_')}">${label}</label><input class="form-control" id="${name.replace('.', '_')}" name="${name}" type="${type}"${hint ? ` placeholder="${hint}"` : ''}></div>`;
export const area = (name, label) => `<div class="form-group"><label for="${name.replace('.', '_')}">${label}</label><textarea class="form-control" id="${name.replace('.', '_')}" name="${name}"></textarea></div>`;
export const list = (name, label, options, first = 'Velg') => `<div class="form-group"><label for="${name.replace('.', '_')}">${label}</label><select class="form-control" id="${name.replace('.', '_')}" name="${name}"><option value="">${first}</option>${options.map((o, i) => `<option value="${i + 1}">${o}</option>`).join('')}</select></div>`;
export const tick = (name, label) => `<div class="checkbox"><label><input type="checkbox" name="${name}" value="true"> ${label}</label></div>`;
export const section = (heading, inside) => `<section class="panel"><h2>${heading}</h2>${inside}</section>`;
export const cv = ({ job = 'Dataanalytiker', employer = 'Fjordlys Energi KF', ref = 5229190417, form }) => () => page(`<div class="panel">${top(job, employer, ref)}</div><form id="cv-form">${form}<div class="panel text-right"><button type="button" class="btn">Lagre</button> <button type="submit" class="btn btn-save">Send søknad</button></div></form>`, `
window.__answers = () => { const out = {}; for (const e of document.getElementById('cv-form').elements) if (e.name) out[e.name.replace(/^.*\\./, '')] = e.type === 'checkbox' ? (e.checked ? 'ticked' : '') : e.localName === 'select' ? (e.value ? e.selectedOptions[0].text : '') : e.value; return out; };`);
