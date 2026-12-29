/**
 * Ask the engine one question without a browser: the same understanding and
 * option-matching code the content script runs, with a plain object standing in
 * for the control.
 *
 *   ask('Are you based in Berlin?', ['Yes', 'No'])            → { text: 'No', … }
 *   ask('Desired salary', 'text', { profile, company })       → { text: '110000', … }
 *   ask('Languages', { multi: ['English', 'French'] })        → { text: 'English', … }
 *
 * An option is its text, or { text, value } when the page's own code for it matters.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROFILE } from './profile.mjs';

const require = createRequire(import.meta.url);
const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
for (const file of ['profile-schema', 'places', 'options', 'questions']) require(path.join(EXT, 'shared', `${file}.js`));

const { HasanifyQuestions: Q, HasanifyOptions: O, HasanifySchema: S } = globalThis;

export function ask(question, control = 'text', { profile = PROFILE, company = 'Acme', now = new Date(), job = {}, field = {}, ...ctx } = {}) {
  const isMulti = control && typeof control === 'object' && !Array.isArray(control);
  const list = (isMulti ? control.multi : Array.isArray(control) ? control : control === 'yesno' ? ['Yes', 'No'] : null)?.map((o) => (typeof o === 'string' ? { text: o, value: '' } : o));
  const options = list?.map((o) => o.text) ?? null;
  const kind = isMulti ? 'checkbox-group' : options ? 'select' : ['textarea', 'file', 'checkbox'].includes(control) ? control : 'text';
  const type = kind === 'text' && control !== 'text' ? control : kind;
  const f = { label: question, kind, type, options, ...field };
  const parsed = JSON.stringify(Q.read(question));
  const plan = Q.plan(f, { profile: S.mergeWithDefaults(S.DEFAULT_PROFILE, profile), company, now, job, index: () => 0, ...ctx });
  if (JSON.stringify(Q.read(question)) !== parsed) throw new Error('answering changed what the reader remembers of this question');
  const out = { status: plan.status, key: plan.key ?? '', why: plan.why ?? '', review: plan.review ?? '', reason: plan.reason ?? '', reads: plan.reads ?? 0, text: '' };
  if (plan.status !== 'answer') return out;
  if (kind === 'file') return { ...out, text: plan.answer.file?.fileName ?? '' };
  if (!options) return { ...out, text: Q.textFor(plan.answer, f) ?? '' };
  const chosen = O.choose(list, plan.answer, { multi: isMulti });
  if (!chosen) return { ...out, status: 'no-option' };
  return { ...out, text: chosen.picks.map((i) => options[i]).join(' | '), review: out.review || chosen.review || '', score: chosen.score };
}
