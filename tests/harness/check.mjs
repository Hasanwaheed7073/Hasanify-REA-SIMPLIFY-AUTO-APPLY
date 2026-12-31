/** Shared by the fixture suite and the command line: fill one simulated page and compare. */

const norm = (v) => (Array.isArray(v) ? v.map(String).sort().join(' | ') : v == null ? '' : String(v)).replace(/\s+/g, ' ').trim();
const matches = (want, got) => (want instanceof RegExp ? want.test(norm(got)) : typeof want === 'function' ? !!want(got) : norm(want) === norm(got));
const show = (v) => (v instanceof RegExp || typeof v === 'function' ? String(v) : JSON.stringify(v ?? ''));

/** Everything that differs from `expect`, plus anything in `blank` that got a value. */
export function compare(answers, { expect = {}, blank = [] }) {
  const problems = [];
  for (const [k, want] of Object.entries(expect)) if (!matches(want, answers[k])) problems.push(`${k}: expected ${show(want)}, got ${show(answers[k])}`);
  for (const k of blank) if (norm(answers[k])) problems.push(`${k}: must stay empty, got ${show(answers[k])}`);
  return problems;
}

/**
 * Open a fixture, press Autofill, compare what the site would submit.
 *
 * Fixture: { name, url, page|html, routes, expect, blank, profile, settings, storage,
 *            auto (wait for automatic filling instead of pressing the button),
 *            steps(tab, api) (multi-page flows; api.check(expectations) compares mid-way),
 *            human(page, tab) (fairness check: fill the page with real mouse and keyboard input) }
 *
 * `human: true` runs fx.human instead of the extension. If a person can't get a
 * page to pass, the page is broken, not the extension.
 */
export async function runFixture(chrome, fx, { keepOpen = false, human = false } = {}) {
  const page = typeof fx.page === 'function' ? await fx.page() : fx.page;
  const src = typeof page === 'string' ? { html: page } : page ?? { html: fx.html };
  const problems = [];
  const tab = await chrome.open({ url: fx.url, ...src, routes: { ...src.routes, ...fx.routes }, profile: fx.profile, settings: { ...(fx.auto ? { autoFillOnKnownATS: true } : {}), ...fx.settings }, storage: fx.storage });
  try {
    if (human) {
      if (!fx.human) throw new Error('this page has no human() check');
      await fx.human(tab.page, tab);
      return { problems: [...compare(await tab.answers(), fx), ...tab.errors], tab, answers: await tab.answers() };
    }
    if (fx.before) await fx.before(tab);
    if (fx.auto) { await tab.waitForRun(); await tab.settle({ timeout: fx.longest ?? 30000 }); } else await tab.fill();
    const check = async (spec, label = '') => { problems.push(...compare(await tab.answers(), spec).map((p) => (label ? `[${label}] ${p}` : p))); };
    if (fx.steps) await fx.steps(tab, { check, problems });
    await check(fx, fx.steps ? 'end' : '');
    const submitted = await tab.page.evaluate(() => window.__submitted ?? 0).catch(() => 0);
    if (submitted && !fx.submits) problems.push(`the form was submitted ${submitted} time(s) — filling must never submit`);
    problems.push(...tab.errors.map((e) => `page error: ${e.split('\n').slice(0, 3).join(' ⏎ ')}`));
    return { problems, tab, answers: await tab.answers() };
  } catch (err) {
    problems.push(`crashed: ${err.stack ?? err}`);
    return { problems, tab, answers: {} };
  } finally {
    if (!keepOpen) await tab.close();
  }
}
