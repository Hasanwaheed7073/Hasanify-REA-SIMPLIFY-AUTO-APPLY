/** What a person does on Welcome Kit's form (p: the page or the iframe, page: where the keyboard is). */
import { pickResume } from '../bamboohr/_person.mjs';

export const at = (k) => `#candidate_${k.startsWith('answers') || ['resume', 'cover_letter', 'consent'].includes(k) ? k.replace(/[[\]]/g, '\\$&') : `profile_attributes_${k}`}`;
export const type = async (p, k, text) => { await p.click(at(k)); await p.keyboard.type(text); };
export const retype = async (p, k, text) => { await p.click(at(k)); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text); };
export const visible = async (p) => { const [, link] = await p.$$('.btn-job-apply'); await link.click(); };
export const byHand = { firstname: 'Jordan', lastname: 'Testwell', subtitle: 'Senior Data Analyst', email: 'jordan.testwell@example.com', phone: '5125550143', address: '1200 Barton Springs Rd', zip_code: '78704', city: 'Austin', media_website: 'https://jordan.example.com', media_linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', media_twitter: 'https://x.com/jordan_testwell_ex' };
export async function fillByHand(p, page, words = byHand) {
  await p.waitForSelector('#new_candidate');
  for (const [k, v] of Object.entries(words)) await type({ click: (s) => p.click(s), keyboard: page.keyboard }, k, v);
  await p.select(at('country_code'), 'US');
  await pickResume(p, at('resume'));
}
