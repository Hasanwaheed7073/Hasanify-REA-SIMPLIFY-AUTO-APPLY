/**
 * Several short lists below each other, drawn by Tom Select over plain `<select>`s. Its lists open with the focus alone, and one that
 * was searched opens once more 300 ms after the last letter: by then the next question is being answered. No question may ever hold
 * the answer to another one, not even for a moment.
 */
import { formOf, RIGHT } from '../../harness/lists.mjs';

const watched = async (keys) => {
  const page = await formOf('tom select', keys);
  return { ...page, html: page.html.replace('</body>', `<script>window.__had = []; document.addEventListener('change', (e) => { const s = e.target; if (s.localName === 'select') window.__had.push([s.closest('[data-q]').dataset.q, s.selectedOptions[0]?.textContent.trim() ?? '']); }, true);</script></body>`) };
};
export default [
  ['source', 'sponsor', 'relocate', 'gender', 'notice'],
  ['sponsor', 'veteran', 'relocate', 'gender', 'degree'],
].map((keys) => ({
  name: `Tom Select: ${keys.join(', ')}`,
  url: 'https://careers.example.com/apply',
  page: () => watched(keys),
  expect: Object.fromEntries(keys.map((k) => [k, RIGHT[k]])),
  async steps(tab, { problems }) {
    const had = await tab.page.evaluate(() => window.__had);
    for (const [q, text] of had) if (text && text !== RIGHT[q]) problems.push(`${q} held "${text}" for a moment`);
    if (!had.length) problems.push('the page saw no change at all: this check checks nothing');
  },
}));
