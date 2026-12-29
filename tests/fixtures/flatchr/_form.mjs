/**
 * Flatchr, a French system: https://careers.flatchr.io/vacancy/<id>-<job>/apply/?partner=<source>, also
 * https://careers.flatchr.io/fr/company/<company>/vacancy/<id>-<job>/apply/. Seen in December 2026 on one closed job; the form was still there.
 *   - Next.js. The boxes have no label: the caption is the placeholder, and aria-labelledby points to an id that does not exist
 *   - phone: react-phone-number-input (the real library) with its native list of countries
 *   - CV: react-dropzone (the real library); once a file is there the words change to "Cliquez ici pour changer votre fichier"
 *   - the company's name stands only in the title of the page and, as a short name, in links and in one kind of address
 *
 *   flatchr({ job, employer, short, home: '' | 'FR' })
 *
 * From the real page: markup, names, captions, both libraries' behaviour. Simulated: the start country (`home`), the words of the
 * button on an open job ("Offre terminée" was all that could be seen), and nothing is ever sent.
 */
import { appPage } from '../../harness/pages.mjs';
import { choose, inLanguage, write } from '../jobylon/_tools.mjs';

const App = ({ job, employer, short, home }) => `
import React, { useState } from 'react'; import { createRoot } from 'react-dom/client';
import PhoneInput from 'react-phone-number-input'; import { useDropzone } from 'react-dropzone';
const start = { firstname: '', lastname: '', email: '', phone: '', comment: '', linkedin: '', github: '', other: '' };
function Box({ name, holder, icon, form, set }) {
  return <div className="sc-kPTPQs idGQca component-input"><div className="sc-ispOId bMJMQv mainInput"><div className="input-wrapper">{icon && <button className="input-icon-wrapper" type="button"><span className="sc-dbvQNE kJfxxs" /></button>}
    <input type="text" aria-labelledby={name + '-label'} id={name} name={name} placeholder={holder} value={form[name]} onChange={(e) => set(name, e.target.value)} /></div></div></div>;
}
function Upload({ files, onFiles }) {
  const { getRootProps, getInputProps } = useDropzone({ onDrop: (got) => got.length && onFiles(got.slice(0, 1)), accept: { 'application/pdf': ['.pdf'], 'application/msword': ['.doc'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] } });
  return <div {...getRootProps()} className="sc-fQcmUk cPMrSO"><div className="sc-dLVcNx cpGSzX"><input {...getInputProps()} />
    {files.length ? <div className="sc-dusUTO idgJIp"><span className="sc-bqlKNb kFgdjJ" /><span>{files[0].name}</span><span className="break" /><span className="changeFile">Cliquez ici pour changer votre fichier*</span></div>
      : <div className="sc-dusUTO ihkKXN"><span className="sc-bqlKNb cRRPgJ" /><span className="upload-new-file"><span>Déposez votre CV ou cliquez ici pour le télécharger*</span></span></div>}</div></div>;
}
function Form() {
  const [form, setForm] = useState(start), [files, setFiles] = useState([]), set = (k, v) => setForm((f) => ({ ...f, [k]: v ?? '' })), p = { form, set };
  window.__answers = () => ({ ...form, cv: files.map((f) => f.name).join() });
  return <form noValidate className="sc-kWqmjU cHRJOc" onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
    <div className="sc-fFDWmC jpfvFU"><div className="sc-ekhVBu cYowZV"><div className="sc-dSJDGZ dEPuVg"><Box name="firstname" holder="Prénom *" {...p} /><Box name="lastname" holder="Nom *" {...p} /></div>
      <div className="sc-jRsXiD hvhbbS"><Box name="email" holder="E-mail*" {...p} /><div className="sc-kPTPQs idGQca component-input"><div className="sc-ispOId bMJMQv mainInput"><div className="input-wrapper">
        <PhoneInput ${home ? `defaultCountry="${home}" ` : ''}placeholder="Téléphone*" value={form.phone} onChange={(v) => set('phone', v)} /></div></div></div></div></div><Upload files={files} onFiles={setFiles} /></div>
    <div className="sc-fFDWmC jpfvFU"><div className="sc-ekhVBu cYowZV"><div className="sc-cJPUEC cOVLyf component-textarea"><div className="sc-jeCNp ijQdKT"><label>Lettre de motivation *</label>
      <textarea aria-labelledby="comment-label" id="comment" name="comment" placeholder="Ajouter une lettre de motivation et toutes les informations que vous souhaitez partager." required value={form.comment} onChange={(e) => set('comment', e.target.value)} /></div></div></div>
      <div className="sc-bkAlKR jBflsh"><label>Liens utiles</label><div><Box name="linkedin" holder="Linkedin" icon {...p} /><Box name="github" holder="Github" icon {...p} /><Box name="other" holder="Autre" icon {...p} /></div></div></div>
    <div className="sc-hXaEyf dXKMmD"><div className="sc-kxtUkE eWFvJd"><div className="sc-gTRrQi eNxlBm component-button component-button"><button type="submit">Postuler</button></div></div></div></form>;
}
const Share = ['X', 'Facebook', 'LinkedIn'].map((s) => <button key={s} aria-label={'Share on ' + s} className="react-share__ShareButton" type="button"><span className="sc-idvBfp jJXpgB" /></button>);
createRoot(document.getElementById('__next')).render(<main><div className="sc-cBuMWM ehMhNM"><div className="sc-bZgIus bbItcg component-header"><div className="sc-dcrmVg component-logo"><a href="/fr/company/${short}/?partner=67" /></div></div>
  <div className="sc-syACt jzESid"><div className="sc-ivWWxv sc-hWhWUk dyNeWj XxhlE component-vacancyApply"><div className="sc-ivWWxv dyNeWj"><section><div className="sc-dmYKOh QjSby component-vacancyHeader"><header className="sc-lkltAP bqThdy">
    <div className="goBack"><div className="sc-kcuKUB ONsWF component-link"><a href="/fr/company/${short}/?partner=67">Retour aux offres</a></div><div className="sc-dRGAjo kZuVVp component-socialNetworksSharing"><p>Partager sur :</p><div>{Share}</div></div></div>
    <div><div><h1>${job}</h1><ul className="sc-frfUUU hpJKzw"><li><span className="pinIcon" /><p>Annecy, 74000</p></li><li><span className="caseIcon" /><p>CDI</p></li><li><span className="calendarIcon" /><p>04/01/2027</p></li></ul></div></div></header></div>
    <Form /></section></div></div></div><footer className="sc-eLyvvV TDIuq footer component-footer"><div><div className="sc-cOmQdQ krdYpv">Annonces gérées par</div><div className="sc-kcuKUB component-link"><a href="https://www.flatchr.io/candidate">Obtenir ses données</a></div></div></footer></div></main>);`;

const CSS = `body{font:14px Arial;margin:0}main{width:900px;margin:0 auto}input,textarea,select{padding:8px}.input-wrapper{display:flex;margin:6px 0}.input-wrapper>input,.PhoneInputInput{flex:1;width:300px}.PhoneInput{display:flex;align-items:center;width:340px}.PhoneInputCountry{position:relative;display:flex;align-items:center;margin-right:8px;width:34px;height:30px}.PhoneInputCountrySelect{position:absolute;top:0;left:0;height:100%;width:100%;z-index:1;border:0;opacity:0;cursor:pointer}.PhoneInputCountryIcon{width:24px;height:16px;background:#ccc}.PhoneInputCountryIcon svg{width:24px;height:16px}.cPMrSO{border:2px dashed #999;padding:20px;width:320px;cursor:pointer}textarea{width:420px;height:120px}.component-socialNetworksSharing div{display:flex}.idgJIp span{display:block}`;
const FLAGS = Object.fromEntries(['US', 'FR'].map((c) => [`https://purecatamphetamine.github.io/country-flag-icons/3x2/${c}.svg`, { body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"/>', type: 'image/svg+xml' }]));
export const flatchr = ({ job = 'Data Analyst', employer = 'Atelier Brumaire', short = 'atelierbrumaire', home = '' } = {}) => async () => {
  const page = await appPage(App({ job, employer, short, home }), { title: `${job} - ${employer} | Nos offres d'emploi`, head: `<style>${CSS}</style>`, body: '<div id="__next"></div>' });
  return inLanguage({ ...page, routes: { ...page.routes, ...FLAGS } }, 'fr');
};

export const ME = { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', github: 'https://github.com/jordan-testwell-example' };
export const LETTER = (v) => (v ?? '').startsWith('Dear Hiring Team,');
export async function person(page) {
  for (const k of ['firstname', 'lastname', 'email', 'linkedin', 'github']) await write(page, `#${k}`, ME[k]);
  await write(page, '.PhoneInputInput', '+15125550143');
  await write(page, '#comment', 'Dear Hiring Team, I would love to help your team.');
}
export const cv = (page) => choose(page, () => page.click('.cPMrSO'));
