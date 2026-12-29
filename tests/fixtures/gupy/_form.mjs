/**
 * Gupy, the most used applicant tracking system of Brazil: jobs at https://<company>.gupy.io/jobs/<id>, the account and the
 * applicant's data at https://login.gupy.io/candidates/... Seen in December 2026 (looked at only): one job page and the page
 * "create your new account". The application itself needs that account.
 *   - every box: a label outside, then an MUI text field without its own label; lists are react-select without a search box
 *     (the <input role="combobox"> in them is a dummy that takes no text); the values live in React
 *   - og:site_name of a job page holds the JOB's name, the title says "Job Page | <job>"; the employer is only in the host name
 *
 *   gupy({ heading, fields, button, lang, title })   fields: { id, label, type: 'text' | 'area' | 'list' | 'radio' | 'tick', options, value, hint, placeholder }
 *
 * From the real pages: the markup of boxes and lists, the page for a new account, the job page's title and meta tags.
 * From memory: which questions an application asks in Portuguese, their wording, and the mask "dd/mm/aaaa".
 */
import { appPage } from '../../harness/pages.mjs';
import { inLanguage } from '../jobylon/_tools.mjs';

const APP = String.raw`
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import Select from 'react-select';
const { heading, fields, button } = window.__page;
const cx = (...s) => s.join(' ');
function Box({ f, value, set }) {
  const props = { id: f.id, name: f.id, autoComplete: f.auto ?? 'off', placeholder: f.placeholder ?? '', value, onChange: (e) => set(e.target.value), className: 'MuiInputBase-input MuiOutlinedInput-input css-1ns40or' };
  return <div className="MuiFormControl-root MuiTextField-root css-1ge8ikp"><div className="MuiInputBase-root MuiOutlinedInput-root MuiInputBase-colorPrimary MuiInputBase-formControl css-1ozjz73">{f.type === 'area' ? <textarea rows={4} {...props} /> : <input type="text" inputMode={f.numeric ? 'numeric' : undefined} {...props} />}<div aria-hidden="true" className="MuiOutlinedInput-notchedOutline"><span><span aria-hidden="true" className="notranslate">{'\u200b'}</span></span></div></div></div>;
}
function Field({ f, value, set }) {
  if (f.type === 'list') return <div className="sc-klVQfs eqbMtI"><span className="sc-bypJrT eBWMej"><label id={'label-' + f.id} htmlFor={f.id} className="sc-cPiKLX cqIzXk">{f.label}</label></span><Select inputId={f.id} aria-labelledby={'label-' + f.id} isSearchable={false} placeholder={f.placeholder ?? 'Selecione'} options={f.options.map((o) => ({ value: o, label: o }))} value={value ? { value, label: value } : null} onChange={(o) => set(o?.value ?? '')} formatOptionLabel={(o) => <div className="sc-uVWWZ llsGmb">{o.label}</div>} /></div>;
  if (f.type === 'radio') return <div className="MuiFormControl-root" role="radiogroup" aria-labelledby={'label-' + f.id}><div id={'label-' + f.id} className="MuiFormLabel-root css-1f1wc46">{f.label}</div>{f.options.map((o, i) => <label key={o} className="MuiFormControlLabel-root"><span className="MuiButtonBase-root MuiRadio-root"><input className="PrivateSwitchBase-input" type="radio" name={f.id} value={i} checked={value === o} onChange={() => set(o)} /></span><span className="MuiTypography-root MuiFormControlLabel-label">{o}</span></label>)}</div>;
  if (f.type === 'tick') return <label className="MuiFormControlLabel-root"><span className="MuiButtonBase-root MuiCheckbox-root"><input className="PrivateSwitchBase-input" type="checkbox" name={f.id} checked={value === 'marcado'} onChange={(e) => set(e.target.checked ? 'marcado' : '')} /></span><span className="MuiTypography-root MuiFormControlLabel-label">{f.label}</span></label>;
  return <div className="sc-dSyUdK lagzUa"><div className="MuiFormControl-root MuiFormControl-fullWidth css-17qa0m8" id={f.id + '-form-control'}><label className="MuiFormLabel-root MuiFormLabel-colorText css-1f1wc46" id={f.id + '-label'} htmlFor={f.id}>{f.label}</label><Box f={f} value={value} set={set} /></div>{f.hint && <div type="hint" id={f.id + 'Tip'} className="sc-hCPjZK bfdXZq">{f.hint}</div>}</div>;
}
function App() {
  const [state, setState] = useState(() => Object.fromEntries(fields.map((f) => [f.id, f.value ?? ''])));
  window.__answers = () => state;
  return <div className="candidate-app theme-indigo"><a href="#main-content" className="css-1qq5zsz">{document.documentElement.lang === 'en' ? 'Skip to main content' : 'Pular para o conteúdo principal'}</a><div id="main-content" className="sc-jiDjCn cjihtJ"><h1 className="sc-iHGNWf diwYlf">{heading}</h1>
    {fields.map((f) => <Field key={f.id} f={f} value={state[f.id]} set={(v) => setState((s) => ({ ...s, [f.id]: v }))} />)}
    <button className="MuiButtonBase-root MuiButton-root MuiButton-contained MuiButton-containedSecondary" type="button" name="continueButton">{button}</button>
    <div className="sc-OIPhM gQQcYx"><p className="MuiTypography-root MuiTypography-body-small">Powered by Gupy</p></div></div></div>;
}
createRoot(document.getElementById('candidates-root')).render(<App />);`;
const CSS = '*{box-sizing:border-box}body{font:16px Inter,sans-serif;margin:0}.sc-jiDjCn{width:560px;margin:30px auto}.sc-dSyUdK,.sc-klVQfs,.MuiFormControl-root[role=radiogroup]{margin:0 0 18px}.MuiFormLabel-root,.sc-cPiKLX{display:block;margin-bottom:4px;color:#27262a}.MuiOutlinedInput-root{position:relative;display:flex}.MuiOutlinedInput-input{width:100%;padding:10px 14px;border:0;font:inherit;background:none}.MuiOutlinedInput-notchedOutline{position:absolute;inset:0;border:1px solid #8a8a94;border-radius:8px;pointer-events:none}.MuiFormControlLabel-root{display:flex;align-items:center;gap:8px;margin:6px 0;cursor:pointer}.MuiRadio-root,.MuiCheckbox-root{position:relative;width:24px;height:24px;border:2px solid #555;border-radius:50%}.MuiCheckbox-root{border-radius:4px}.PrivateSwitchBase-input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit}button{padding:10px 20px}';

export const gupy = ({ heading, fields, button = 'Continuar', lang = 'pt-BR', title = 'Gupy' }) => async () => inLanguage(await appPage(APP, { title, head: `<style>${CSS}</style><script>window.__page = ${JSON.stringify({ heading, fields, button }).replace(/</g, '\\u003c')}</script>`, body: '<div id="candidates-root"></div>' }), lang);

/** Choose from one of the lists as a person does. */
export async function pick(page, id, text) {
  await page.click(`div[class*="-control"]:has([id="${id}"])`);
  const row = await page.waitForFunction((t) => [...document.querySelectorAll('[role="option"]')].find((o) => o.textContent.trim() === t), { timeout: 3000 }, text);
  await row.asElement().click();
}
export const tap = async (page, id, text) => (await page.waitForFunction((n, t) => [...document.querySelectorAll(`input[name="${n}"]`)].find((r) => r.closest('label').textContent.trim() === t), { timeout: 3000 }, id, text)).asElement().click();
