/**
 * For pages with several steps: the applicant does something that brings up new
 * fields, and the extension must have looked at THEM before we compare.
 *
 * tab.waitForRun() alone returns at once when an earlier fill already counted,
 * and tab.settle() returns when the page was quiet BEFORE the new fields came,
 * so on a busy computer the answers would be read too early. (Also used by the
 * SuccessFactors, Phenom and Cornerstone pages.)
 */
const QUIET = { quiet: 1600, timeout: 40000 }; // longer than the extension's own longest pause (1.5 s)

export async function act(tab, doIt) {
  const runs = async () => (await tab.engine(() => globalThis.__probe?.runs ?? 0)).reduce((sum, n) => sum + n, 0);
  await tab.settle(QUIET);
  const before = await runs();
  await doIt();
  await tab.waitForRun({ after: before }).catch(() => {}); // nothing it wants to fill is a result too
  await tab.settle(QUIET);
}
