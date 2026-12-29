/**
 * A location box that searches a list of towns by name only and writes each of them in full: "town, county, state, country",
 * the way OpenStreetMap's search writes places. Several towns share a name, and the state of the wrong one stands behind its county.
 * Not a copy of one board: found while testing Traffit, whose real list writes "Austin, undefined, Oregon" (see ../traffit).
 */
import { htmlPage } from '../../harness/pages.mjs';

const TOWNS = [
  'Austin, Mower County, Minnesota, United States', 'Austin, Lonoke County, Arkansas, United States', 'Austin, Travis County, Texas, United States', 'Austintown, Mahoning County, Ohio, United States',
  'Salem, Marion County, Oregon, United States', 'Salem, Roanoke County, Virginia, United States', 'Salem, Essex County, Massachusetts, United States', 'Salem, Tamil Nadu, India',
  'Boston, Suffolk County, Massachusetts, United States', 'Dallas, Dallas County, Texas, United States', 'Marblehead, Essex County, Massachusetts, United States',
];

const page = () => ({
  html: htmlPage(`<main style="width:480px"><h1>Senior Data Analyst</h1><p>Remote, United States</p><form>
  <p><label for="fn">First name</label> <input id="fn" name="first"></p><p><label for="ln">Last name</label> <input id="ln" name="last"></p>
  <p><label for="em">Email</label> <input id="em" name="email" type="email"></p>
  <div style="position:relative"><label for="loc">Current location (city) *</label>
    <input id="loc" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="towns" autocomplete="off" required placeholder="Start typing a city" style="width:420px">
    <ul id="towns" role="listbox" hidden style="position:absolute;margin:0;padding:0;list-style:none;border:1px solid #999;background:#fff;width:420px"></ul></div>
  <button type="submit">Submit application</button></form></main>
<script>
  const box = document.getElementById('loc'), list = document.getElementById('towns');
  let chosen = '', timer = 0, turn = 0;
  const show = (open) => { list.hidden = !open; box.setAttribute('aria-expanded', String(open)); };
  box.addEventListener('input', () => {
    chosen = ''; clearTimeout(timer);
    const words = box.value.trim(), mine = ++turn;
    if (words.length < 2) return show(false);
    timer = setTimeout(async () => {
      const found = await (await fetch('/api/towns?name=' + encodeURIComponent(words))).json();
      if (mine !== turn) return;
      list.replaceChildren(...(found.length ? found : ['No places found']).map((t) => { const li = document.createElement('li'); li.textContent = t; if (found.length) li.setAttribute('role', 'option'); else li.className = 'empty'; return li; }));
      show(true);
    }, 250);
  });
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => { const li = e.target.closest('[role=option]'); if (li) { chosen = box.value = li.textContent; turn++; show(false); } });
  box.addEventListener('blur', () => { turn++; clearTimeout(timer); show(false); if (!chosen) box.value = ''; }); // only a town from the list counts
  window.__answers = () => ({ ...Object.fromEntries(new FormData(document.forms[0])), location: chosen });
</script>`, { title: 'Senior Data Analyst - Acme Analytics' }),
  routes: {
    '/api/towns': (req) => {
      const name = (new URL(req.url()).searchParams.get('name') ?? '').toLowerCase();
      return { type: 'application/json', body: JSON.stringify(TOWNS.filter((t) => t.split(',')[0].toLowerCase().startsWith(name))) };
    },
  },
});

/** @param {string} shown  The part of the list a person looks for. */
const live = (name, nr, town, right, profile) => ({
  name: `Places with their county — ${name}`,
  url: `https://careers.acme.example/apply/${nr}`,
  page, profile,
  expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', location: right },
  async human(p) {
    await p.type('#fn', 'Jordan'); await p.type('#ln', 'Testwell'); await p.type('#em', 'jordan.testwell@example.com');
    await p.type('#loc', town, { delay: 40 });
    const row = await p.waitForSelector(`xpath///li[@role="option"][.="${right}"]`, { visible: true });
    await row.click();
  },
});

export default [
  live('Austin in Texas, not the one in Minnesota', 91, 'Austin', 'Austin, Travis County, Texas, United States'),
  live('Salem in Massachusetts, not the one in Oregon', 92, 'Salem', 'Salem, Essex County, Massachusetts, United States', { personal: { address: { line1: '12 Example Street', line2: '', city: 'Salem', state: 'Massachusetts', postalCode: '01970', country: 'United States' } } }),
];
