/**
 * onlyfy one (formerly Prescreen): <company>.onlyfy.jobs/application/<lang>/apply/<job id>, as seen in December 2026.
 * One page, drawn with Next.js, Radix UI and Tailwind (shadcn's components):
 *   • lists are Radix selects: a button with role=combobox, the choices in a portal at the end of the page, and a
 *     hidden <select> that only mirrors the choice
 *   • radio buttons are Radix radios: <button role="radio"> in a <label>, and a hidden <input type="radio"> beside it
 *     that nobody listens to
 *   • the site checks a box when it is left and says so (role="alert"): phone numbers must look like +49123456789,
 *     without spaces and without 00
 *   • the title of the page is always "Application Process", the heading "Apply for this job"; job and employer stand
 *     below it in plain boxes with aria-label
 *
 *   onlyfy({ lang, company, job, id, fields: [{ sec, name, label, type, options, required, placeholder, accept }] })
 *   sec: person | cv | more | finish;  types: text | email | tel | date | file | list | radio | tick
 *
 * Simulated: how a file looks once it was taken (the button "Remove file" is real), and that the upload succeeds.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const WORDS = {
  en: { h1: 'Apply for this job', open: 'Still open for applications', need: 'Required field', req: 'required', lang: 'Select language. Current language: English', code: 'EN', pick: 'Click to upload', drop: ' or drag and drop', send: 'Send application', place: 'Job location:',
    secs: { person: ['Personal info', 'Introduce yourself'], cv: ['Upload CV', 'Milestones in your life'], more: ['Additional info', 'Complete your information'], finish: ['Last step', 'Send your application'] }, bad: { tel: 'Please enter a valid phone number (e.g., +49123456789).', any: 'Please complete this required field.' }, gone: 'Remove file' },
  de: { h1: 'Einfach bewerben', open: 'Bewerbung noch möglich', need: 'Pflichtfeld', req: 'erforderlich', lang: 'Sprache auswählen. Aktuelle Sprache: Deutsch', code: 'DE', pick: 'Datei auswählen', drop: ' oder hierher ziehen', send: 'Bewerbung absenden', place: 'Standort:',
    secs: { person: ['Persönliche Angaben', 'Infos über Dich'], cv: ['Lebenslauf', 'Stationen Deines Berufswegs'], more: ['Weitere Angaben', 'Ergänze weitere Angaben'], finish: ['Letzter Schritt', 'Bewerbung absenden'] }, bad: { tel: 'Bitte gib eine gültige Telefonnummer ein (z. B. +49123456789).', any: 'Bitte fülle dieses Pflichtfeld aus.' }, gone: 'Datei entfernen' },
};

const APP = String.raw`
import { useId, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Checkbox, RadioGroup, Select } from 'radix-ui';
const { t, company, job, id, fields, host, lang } = CFG;
const state = Object.fromEntries(fields.map((f) => [f.name, '']));
const INPUT = 'flex h-10 w-full cursor-text appearance-none rounded-md border border-input bg-background px-3 py-2 text-[16px]';
const Need = () => <span className="ml-0.5"><span className="text-error-accent">*</span><span className="sr-only">{t.req}</span></span>;
const wrong = (f, v) => f.required && !v ? t.bad.any : f.type === 'tel' && v && !/^\+[1-9]\d{6,14}$/.test(v) ? t.bad.tel : '';

function Field({ f, bag }) {
  const id = useId() + '-form-item', [v, set] = [bag.values[f.name], (x) => bag.set(f.name, x)], bad = bag.touched[f.name] ? wrong(f, v) : '';
  const same = { id, 'aria-describedby': id + '-description', 'aria-invalid': bad ? 'true' : 'false', 'aria-label': f.label };
  const row = (inner, cls = 'space-y-2 pb-8') => <div className={cls}>{f.type !== 'tick' && <div className={'inline w-full text-base font-semibold leading-6 ' + (bad ? 'text-error' : '')}><label htmlFor={id}>{f.label}</label>{f.required && <Need />}</div>}{inner}
    {bad && <p id={id + '-message'} role="alert" className="text-sm font-medium text-error"><span>{bad}</span></p>}</div>;
  if (f.type === 'list') return row(<div className="relative"><Select.Root name={f.wire} value={v} onValueChange={(x) => { set(x); }} onOpenChange={(open) => { if (!open) bag.touch(f.name); }}>
    <Select.Trigger {...same} className="flex h-10 w-full items-center rounded-md border px-3 py-2 text-left"><span style={{ pointerEvents: 'none' }}><Select.Value placeholder={f.placeholder} /></span></Select.Trigger>
    <Select.Portal><Select.Content position="popper" className="z-50 max-h-96 overflow-hidden rounded-md border bg-white"><Select.Viewport>{f.options.map(([value, text]) => <Select.Item key={value} value={value} className="relative flex w-full cursor-pointer select-none items-center py-1.5 pl-8 pr-2"><Select.ItemText>{text}</Select.ItemText></Select.Item>)}</Select.Viewport></Select.Content></Select.Portal></Select.Root></div>);
  if (f.type === 'radio') return row(<RadioGroup.Root name={f.wire} value={v} onValueChange={set} className="grid gap-3">{f.options.map(([value, text]) => <label key={value} className="grid cursor-pointer appearance-none grid-cols-[24px_1fr] items-center gap-x-3 rounded-lg border px-4 py-5"><RadioGroup.Item value={value} aria-label={text} className="group aspect-square rounded-full border"><RadioGroup.Indicator className="dot" /></RadioGroup.Item>{text}</label>)}</RadioGroup.Root>);
  if (f.type === 'tick') return row(<label className="grid cursor-pointer grid-cols-[24px_1fr] gap-x-4"><Checkbox.Root {...same} name={f.wire} checked={!!v} onCheckedChange={(on) => set(on ? 'yes' : '')} className="peer shrink-0 rounded-sm border"><Checkbox.Indicator className="tick">✓</Checkbox.Indicator></Checkbox.Root><span className="text-sm">{f.label}</span></label>);
  if (f.type === 'file') return row(<div className="w-full gap-1"><label htmlFor={id} className="relative flex w-full flex-col items-center justify-center rounded-xl border border-dashed p-6"><div className="relative"><input {...same} type="file" name={f.wire} max={1} accept={f.accept} className={INPUT + ' file:border-0'} onChange={(e) => { const x = e.target.files[0]; if (x) { bag.count(f.name); set(x.name); } }} /></div>
    <div className="text-center"><div><strong className="underline">{t.pick}</strong>{t.drop}</div><div><span>{f.accept ?? 'doc, docx, pdf, rtf, odt'}</span><span>|</span><span>max. 20.00 MB</span></div></div></label>{v && <div className="file"><span>{v}</span><button type="button" aria-label={t.gone} onClick={() => set('')}>×</button></div>}</div>);
  return row(<div className="relative"><input {...same} type={f.type ?? 'text'} name={f.wire} placeholder="" required={f.required} className={INPUT} value={v} onChange={(e) => set(e.target.value)} onBlur={() => bag.touch(f.name)} /></div>, 'space-y-2 pb-0');
}

const files = {};
function Form() {
  const [values, setValues] = useState(state), [touched, setTouched] = useState({});
  Object.assign(window, { __answers: () => ({ ...values, ...files }) });
  const bag = { values, touched, set: (k, v) => setValues((o) => ({ ...o, [k]: v })), touch: (k) => setTouched((o) => ({ ...o, [k]: true })), count: (k) => { files[k + '_files'] = (files[k + '_files'] ?? 0) + 1; } };
  const send = (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; setTouched(Object.fromEntries(fields.map((f) => [f.name, true]))); };
  return <form className="space-y-6" noValidate onSubmit={send}>{['person', 'cv', 'more', 'finish'].filter((s) => fields.some((f) => f.sec === s)).map((s) => <div key={s} className="pb-8"><div className="flex flex-col space-y-1 pb-8"><div className="flex items-center"><span className="h-[6px] w-[14px] rounded-full" /><div className="text-sm font-semibold">{t.secs[s][0]}</div></div><h2 className="text-2xl font-medium text-primary">{t.secs[s][1]}</h2></div>
    <div className={s === 'person' ? 'grid grid-cols-1 gap-6 md:grid-cols-2' : ''}>{fields.filter((f) => f.sec === s).map((f) => <Field key={f.name} f={f} bag={bag} />)}</div></div>)}
    <button type="submit" aria-label={t.send} className="inline-flex items-center justify-center rounded-md">{t.send}</button></form>;
}
const Language = () => <Select.Root value={lang} onValueChange={() => { files.language_menu = 'changed'; }}><Select.Trigger aria-label={t.lang} className="flex items-center"><span>{t.code}</span></Select.Trigger><Select.Portal><Select.Content><Select.Viewport>{['de', 'en'].map((l) => <Select.Item key={l} value={l}><Select.ItemText>{l.toUpperCase()}</Select.ItemText></Select.Item>)}</Select.Viewport></Select.Content></Select.Portal></Select.Root>;
const App = () => <div className="flex min-h-screen flex-col"><main className="flex-1"><nav className="h-auto w-full"><div className="ml-auto"><Language /></div></nav>
  <div className="site-wrapper space-y-3 pt-0"><h1 className="w-full text-[32px] font-medium">{t.h1}</h1><div className="flex w-full flex-col gap-y-5 rounded-2xl border bg-white p-7"><div className="text-sm font-semibold text-success">{t.open}</div><div className="space-y-2"><div className="break-words text-lg font-semibold lg:text-2xl" aria-label={job}><a className="break-words underline" target="_blank" href={'https://' + host + '/job/' + id}>{job}</a></div><div className="text-sm text-typo-secondary" aria-label={company}>{company}</div></div><div className="truncate text-sm font-semibold" aria-label={t.place + 'Hamburg'}>Hamburg</div></div></div>
  <div className="site-wrapper"><p><span className="text-error-accent">* </span>{t.need}</p><Form /></div></main><footer><a target="_blank" href={'https://' + host + '/de/policy'}>Datenschutzhinweis</a></footer></div>;
createRoot(document.getElementById('root')).render(<App />);
`;

const CSS = `.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}body{font:15px Arial;margin:0}.site-wrapper{max-width:900px;margin:auto;padding:12px}.md\\:grid-cols-2{display:grid;grid-template-columns:1fr 1fr;gap:20px}input:not([type=radio]):not([type=checkbox]){height:36px;width:360px;box-sizing:border-box}
  button[role=combobox]{min-height:36px;min-width:260px}button[role=radio],button[role=checkbox]{width:22px;height:22px;border-radius:50%;border:1px solid #555;background:#fff;padding:0}button[data-state=checked]{background:#06c}label.grid{display:grid;grid-template-columns:24px 1fr;gap:12px;padding:8px}[role=option]{height:30px;padding:0 12px}[role=option][data-highlighted]{background:#def}`;

export const DE_SOURCE = [['77957', 'Homepage'], ['77967', 'Mitarbeiterempfehlung'], ['80589', 'Social Media'], ['77962', 'XING'], ['80594', 'LinkedIn'], ['80604', 'Zeitungen/Zeitschriften'], ['140184', 'Personaldienstleister']];
export function onlyfy({ lang = 'de', company = 'Alpenblick Logistik GmbH', job = 'Datenanalyst (m/w/d)', id = 'q7xk2m9v4tb8w1zc5h3n6p0r7y2d4f1', host = 'alpenblick-logistik.onlyfy.jobs', fields }) {
  return async () => {
    const page = await appPage(`const CFG = ${JSON.stringify({ t: WORDS[lang], company, job, id, host, lang, fields: fields.map((f) => ({ wire: f.wire ?? f.name, ...f })) })};\n${APP}`, { title: 'Application Process', head: `<meta name="description" content="Apply now"><style>${CSS}</style>`, src: '/application/_next/static/chunks/app/page-6410.js' });
    return { ...page, html: page.html.replace('<html lang="en">', `<html lang="${lang}">`) };
  };
}

/** What a person does: { name: text | choice }. Lists and radio buttons by mouse, files through the file window. */
export async function fill(page, fields, values) {
  for (const [name, value] of Object.entries(values)) {
    const f = fields.find((x) => x.name === name), at = `[name="${f.wire ?? f.name}"]`;
    if (f.type === 'file') {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
      fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      const [dialog] = await Promise.all([page.waitForFileChooser(), page.click(`label:has(${at})`)]);
      await dialog.accept([file]);
    } else if (f.type === 'list') {
      await page.click(`button[aria-label="${f.label}"]`);
      await (await page.waitForSelector(`xpath///div[@role="option"][.//span[text()="${value}"]]`)).click();
    } else if (f.type === 'radio') await (await page.waitForSelector(`xpath///label[normalize-space()="${value}"]`)).click();
    else if (f.type === 'tick') await page.click(`label:has(${at})`);
    // One click only: leaving a required box makes its complaint appear, and everything below moves down.
    else { await page.click(at); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (f.type === 'date') await page.keyboard.type(value.split('-').slice(1).join('') + value.slice(0, 4)); else if (value) await page.keyboard.type(value); await page.keyboard.press('Tab'); }
    await new Promise((r) => setTimeout(r, 120));
  }
}
