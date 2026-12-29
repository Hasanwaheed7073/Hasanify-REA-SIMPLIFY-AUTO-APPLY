/**
 * Cegid Talentsoft, the career sites of many French employers:
 * https://<company>-recrute.talent-soft.com/mon-compte/candidature/spontanee.aspx?LCID=1036 (also -recrutement, -careers, -career, join-<company>)
 * ASP.NET WebForms, as seen on two employers in December 2026:
 *   - the header has its own sign-in form ("Identifiant (email, …)", "Mot de passe"), always open for visitors
 *   - below it ONE <form id="aspnetForm"> holds the search box for jobs and the quick application form
 *   - every label is followed by a <br>; the star of required questions is only drawn by the style sheet
 *   - the file box is transparent, on top of a drawn one ("Parcourir | …") that takes over the name of the file
 *
 *   talentsoft({ title, employer, more: [{ key, label, type: 'text' | 'select' | 'radio' | 'date' | 'textarea', options }] })
 *
 * From the real pages: markup, names, captions, both forms, the list of professions (shortened), the three buttons.
 * From memory, not seen: the questions of the longer form ("Envoyer et compléter" leads to it) that `more` is used for.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { choose, inLanguage, select, write } from '../jobylon/_tools.mjs';

const P = 'ctl00$ctl00$corpsRoot$corps$', id = (n) => n.replaceAll('$', '_');
export const at = (n) => `[name="${P}fastApply$${n}"]`;
const row = (label, name, control) => `<div><label for="${id(name)}" class="ts-fast-apply__field-label">${label}</label><br>${control}<span class="ts-fast-apply__error ts-fast-apply__error--border" style="display:none">Ce champ est obligatoire</span></div>`;
const text = (label, key, max = 50) => row(label, `${P}fastApply$${key}`, `<input name="${P}fastApply$${key}" type="text" maxlength="${max}" id="${id(`${P}fastApply$${key}`)}">`);
const MORE = {
  text: (q) => text(q.label, q.key, 100),
  date: (q) => text(q.label, q.key, 10).replace('<input ', '<input placeholder="jj/mm/aaaa" '),
  textarea: (q) => row(q.label, `${P}fastApply$${q.key}`, `<textarea name="${P}fastApply$${q.key}" id="${id(`${P}fastApply$${q.key}`)}" rows="6" cols="50"></textarea>`),
  select: (q) => row(q.label, `${P}fastApply$${q.key}`, `<select name="${P}fastApply$${q.key}" id="${id(`${P}fastApply$${q.key}`)}"><option value="0">Veuillez sélectionner une valeur</option>${q.options.map((o, i) => `<option value="${1300 + i}">${o}</option>`).join('')}</select>`),
  radio: (q) => `<fieldset><legend class="ts-fast-apply__field-label">${q.label}</legend>${q.options.map((o, i) => `<span class="radio"><input type="radio" name="${P}fastApply$${q.key}" id="${id(`${P}fastApply$${q.key}`)}_${i}" value="${i + 1}"><label for="${id(`${P}fastApply$${q.key}`)}_${i}">${o}</label></span>`).join('')}</fieldset>`,
};
const SEARCH = `<div id="div_moteur" class="ts-search-engine-form"><div id="moteur"><a id="ancremoteur" name="ancremoteur"></a><fieldset class="fieldset_sansborder"><legend class="ts-search-engine-form__title masquer">Moteur de recherche d'offres d'emploi</legend><div class="ts-search-engine-form__content contentMoteur">
<div id="Critere_Keywords" class="left"><label for="ctl00_ctl00_moteurRapideOffre_ctl00_OfferCriteria_Keywords" class="keyword clearfix"><span class="gras">Mots clés</span><span class="exemple">(ex : ingénieur commercial Paris)</span><input name="ctl00$ctl00$moteurRapideOffre$ctl00$OfferCriteria_Keywords" type="text" maxlength="100" size="40" id="ctl00_ctl00_moteurRapideOffre_ctl00_OfferCriteria_Keywords"></label></div>
<div id="Critere_Contract" class="left"><label for="ctl00_ctl00_moteurRapideOffre_ctl00_EngineCriteriaCollection_Contract" class="ts-form-group"><span class="gras">Contrat</span><select id="ctl00_ctl00_moteurRapideOffre_ctl00_EngineCriteriaCollection_Contract" name="ctl00$ctl00$moteurRapideOffre$ctl00$EngineCriteriaCollection$Contract"><option value="0">Veuillez sélectionner une valeur</option><option value="559">CDI (4)</option><option value="561">Stage (9)</option></select></label></div>
<div class="recherche"><input type="submit" name="ctl00$ctl00$moteurRapideOffre$BT_recherche" value="Lancer ma recherche" id="ctl00_ctl00_moteurRapideOffre_BT_recherche" class="ts-button ts-button--success btnrecherche"></div></div></fieldset></div></div>`;
const SIGN_IN = `<div class="ts-auth-panel" id="espacecandidat"><div class="ts-auth-panel__container espace_nonlogue" id="espace_nonlogue"><h2 class="ts-auth-panel__title titreh1"><span class="masquer">Connexion</span> Espace candidat</h2><h3 class="masquer" id="h3Title">J'ai déjà un espace candidat</h3><div class="ts-login-form connexion" id="PanelConnection">
<form action="/Account/Login" method="post" novalidate="novalidate"><fieldset class="ts-login-form__title masquer"><legend>Connexion à l'espace candidat</legend></fieldset><div class="ts-login-form__controls connexiondiv"><input name="__RequestVerificationToken" type="hidden" value="x">
<div class="ts-login-form__form-group ts-form-group"><label for="Login" title="Identifiant (email, de type exemple@exemple.fr)">Identifiant (email, de type exemple@exemple.fr)</label><br><input id="Login" name="Login" type="text" value=""></div><div class="ts-login-form__form-group ts-form-group"><label class="labelForRequired" for="Password">Mot de passe</label><br><input id="Password" name="Password" type="password"></div></div>
<div class="ts-login-form__cta connexiondiv"><span class="checkbox"><input id="StayConnected" name="StayConnected" type="checkbox" value="true"></span><label for="StayConnected" id="lblCbConnecte">Rester connecté</label><a class="ts-link" id="lnkSendPwd" href="/mon-compte/retrouver-mon-mot-de-passe.aspx">Mot de passe perdu</a><input type="submit" class="ts-button btnConnexion" id="btnConnexion" value="Se connecter"></div></form></div>
<div class="ts-create-account" id="creation"><h3><a class="ts-create-account__link ts-link" id="lnkCreerCompte" href="/my-account/log-in.aspx?titletype=dashboard">Je me crée un espace candidat</a></h3></div></div></div>`;
const JOBS = [['Data', ['Analyste de données', 'Ingénieur·e données']], ['Secrétariat', ['Assistant·e support', 'Assistant·e opérationnel·le']], ['Management', ['Management']]];

const CSS = `body{font:14px Arial;margin:0}#contener{width:900px;margin:0 auto}.masquer{position:absolute;left:-9999px}.ts-auth-panel__container,.connexiondiv,.contentMoteur{display:flex;gap:12px;align-items:end}.ts-login-form__form-group label{display:inline-block;width:170px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#menu_site_carriere{display:flex;gap:30px;list-style:none}.contentMoteur{background:#333;color:#fff;padding:20px}.keyword,.ts-form-group{display:flex;flex-direction:column}.ts-fast-apply-content{display:flex;flex-wrap:wrap;gap:16px}.ts-fast-apply-content__block{width:430px;border:1px solid #ddd;padding:12px}fieldset{border:0}.ts-fast-apply__field-label:after{content:" *"}input[type=text],select{height:30px;width:320px}.contentMoteur input[type=text],.contentMoteur select{width:200px}.ts-fast-upload{position:relative}.ts-fast-upload__input{position:absolute;opacity:0;width:390px;height:34px;z-index:2}.ts-fast-upload__input-label{display:block;width:390px;height:34px;border:1px solid #aaa}.ts-fast-upload__input-label:before{content:"Parcourir";background:#eee;padding:8px;display:inline-block;margin-right:12px}`;
const SCRIPT = `
const $ = (s) => document.querySelector(s), file = $('.ts-fast-upload__input');
file.addEventListener('change', () => { $('.ts-fast-upload__input-label').textContent = file.files[0]?.name ?? '...'; });
window.__answers = () => {
  const out = { Login: $('#Login')?.value ?? '', Keywords: $('[name$="OfferCriteria_Keywords"]').value, cv: file.files[0]?.name ?? '' };
  for (const el of document.getElementById('aspnetForm').elements) {
    const key = /fastApply\\$(\\w+)$/.exec(el.name)?.[1];
    if (!key || el.type === 'hidden') continue;
    if (el.type === 'radio') { out[key] ??= ''; if (el.checked) out[key] = el.labels[0].textContent; } else out[key] = el.localName === 'select' ? (el.value === '0' ? '' : el.selectedOptions[0].text) : el.value;
  }
  return out;
};`;

export function talentsoft({ title = 'Déposer une candidature spontanée', employer = 'Société Valmorin', more = [] } = {}) {
  return inLanguage(htmlPage(`<div id="pageLoader" class="loading-container" style="display:none"><div class="ts-loader"></div></div><div id="ctl00_ctl00_divContent" class="no-js-hook StructureMenuBas Logo Bandeau"><div id="global" class="ts-container"><div id="contener"><div id="header" class="ts-header"><a id="ancrehaut" name="ancrehaut"></a><div class="ts-header-row is-1">
<div class="ts-header__logo" id="logo"><div class="logo__title masquer">Site carrière ${employer} : toutes nos offres d'emploi</div><a class="logo__link" id="lnkLogo" title="${employer} site d'emploi - Retour accueil" href="/accueil.aspx?LCID=1036"></a></div><div class="ts-header__social-media" id="NewDivMenuSocial"><h2 class="titreh1">Suivez nous</h2><ul><li id="LI_Social"><a class="a2a_button_linkedin_company" href="https://www.linkedin.com/company/example"><span class="a2a_label">LinkedIn</span></a></li></ul></div>
${SIGN_IN}</div><ul class="ts-menu__navigation" id="menu_site_carriere"><li id="liAccueil"><a href="/accueil.aspx?LCID=1036" id="lnkAccueil">Accueil</a></li><li id="liSpontanee"><a href="/mon-compte/mon-fichier-cv.aspx#ancrecontenu" id="lnkSpontanee">Déposer une candidature spontanée</a></li><li id="liAlerte"><a href="/mon-compte/mon-abonnement.aspx#ancrecontenu" id="lnkAlerte">Ma recherche, mon alerte</a></li></ul>
<div class="ts-breadcrumbs" id="filariane"><p class="ts-breadcrumbs__container">Vous êtes ici : <a href="/accueil.aspx" class="ts-breadcrumbs__link">Accueil</a> › <span class="ts-breadcrumbs__item">Candidature rapide</span></p></div></div><div id="wrapper" class="ts-body"><div id="colD" class="ts-content">
<form name="aspnetForm" method="post" action="./spontanee.aspx?LCID=1036" id="aspnetForm" enctype="multipart/form-data" novalidate="novalidate"><div><input type="hidden" name="__EVENTTARGET" id="__EVENTTARGET" value=""><input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="K5"></div>${SEARCH}<a id="ancrecontenu" name="ancrecontenu"></a>
<div id="titrepages"><h1 class="ts-title ts-title--primary">${title}</h1></div><div id="contenu"><div id="contenu2" class="ts-fast-apply formulaire"><span class="ts-fast-apply__lbl-mandatory mandatoryFieldLabel">: Champs obligatoires</span><div id="ctl00_ctl00_corpsRoot_corps_GlobalPanel" class="ts-fast-apply-content">
<div class="ts-fast-apply-content__block"><div class="ts-fast-apply-content-resume"><fieldset><legend>Documents</legend><div class="ts-fast-upload"><p id="CheckCv" class="ts-fast-upload__title">Enregistrer mon CV</p><input type="file" name="${P}FastApplyUploadFile$fileUpload" id="${id(P)}FastApplyUploadFile_fileUpload" class="ts-fast-upload__input Upload"><label for="${id(P)}FastApplyUploadFile_fileUpload" class="ts-fast-upload__input-label">...</label><p class="ts-fast-upload__note italique"><span>Note : la taille des fichiers joints est limitée à 1000 Ko.</span></p></div></fieldset></div></div>
<div class="ts-fast-apply-content__block"><div id="${id(P)}panelFastApply" class="ts-fast-apply-content-candidate"><fieldset><legend>Informations personnelles</legend><div class="ts-fast-apply-content__sub-block ts-fast-apply-content__sub-block--personal-info">
${text('Nom', 'textboxName')}${text('Prénom', 'textboxFirstName')}${text('Adresse e-mail', 'textboxEmail', 255)}${row('Profil', `${P}fastApply$ddlProfile`, `<select name="${P}fastApply$ddlProfile" id="${id(P)}fastApply_ddlProfile">${JOBS.map(([g, all], i) => `<optgroup label="${g}">${all.map((t, n) => `<option value="${3000 + i * 10 + n}"${t === 'Assistant·e support' ? ' selected="selected"' : ''}>${t}</option>`).join('')}</optgroup>`).join('')}</select>`)}${more.map((q) => MORE[q.type](q)).join('')}</div></fieldset></div></div>
<div><div id="conditionTitle" class="ts-general-condition__title"><h2 class="styleh2">Politique de confidentialité</h2></div><p>${employer} traite vos données pour gérer les candidatures.</p><div id="btenregistrercandidat" class="ts-fast-apply-content-buttons"><input type="submit" name="${P}ctl04" value="Annuler" class="ts-button btnCancel"><input type="submit" name="${P}ctl05" value="Envoyer" class="ts-button ts-button--primary btnMoyen"><input type="submit" name="${P}bt_EnvoyerCompleter" value="Envoyer et compléter" id="${id(P)}bt_EnvoyerCompleter" class="ts-button ts-button--success btnGrand"></div></div></div></div></div></form></div></div>
<div id="footer" class="ts-footer"><ul class="ts-footer__menu" id="menu_footer"><li><a id="lnkMention" href="/mention-legale.aspx">Mentions légales</a></li></ul></div></div></div></div><script>${SCRIPT}</script>`, { title: '', head: `<style>${CSS}</style>` }), 'fr');
}

export const ME = { textboxName: 'Testwell', textboxFirstName: 'Jordan', textboxEmail: 'jordan.testwell@example.com' };
export const cv = (page) => choose(page, () => page.click('.ts-fast-upload__input'));
export async function person(page) { for (const [k, v] of Object.entries(ME)) await write(page, at(k), v); await cv(page); }
export async function answer(page, q, value) {
  if (q.type === 'select') await select(page, at(q.key), value);
  else if (q.type === 'radio') await page.click(`#${id(`${P}fastApply$${q.key}`)}_${q.options.indexOf(value)}`);
  else await write(page, at(q.key), value);
}
