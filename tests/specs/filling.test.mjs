/**
 * One control at a time: is the answer really taken, and how long does it take?
 *
 *   node --test specs/filling.test.mjs
 *   ONLY=workday node --test specs/filling.test.mjs
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launch, sleep } from '../harness/browser.mjs';
import { controlTests } from '../harness/control.mjs';
import { CONTROLS } from './filling.data.mjs';

controlTests(CONTROLS);

/** A box that offers towns `late` ms after the last key. "front": it draws them in the next frame, and there is none behind another tab. */
const towns = (id, label, late) => `<p><label for="${id}">${label}</label> <input id="${id}" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-l"></p><div id="${id}-l" role="listbox" hidden style="width:260px"></div>
  <script>{ const box = document.getElementById('${id}'), list = document.getElementById('${id}-l'); let timer;
    const draw = () => { if (${late === 'front'} && !window.front) return; list.innerHTML = ['Austin, TX, USA', 'Austin, MN, USA'].map((t) => '<div role="option">' + t + '</div>').join(''); list.hidden = false; box.setAttribute('aria-expanded', true); for (const o of list.children) o.onclick = () => { box.value = window.${id} = o.textContent; list.hidden = true; box.setAttribute('aria-expanded', false); }; };
    box.oninput = () => { window.${id} = ''; clearTimeout(timer); timer = setTimeout(draw, ${Number(late) || 0}); }; }</script>`;
const name = 'behind another tab, where every timer takes a second: a list has its time, and is tried again in front';
test(name, { skip: !!process.env.ONLY && !new RegExp(process.env.ONLY, 'i').test(name) }, async () => {
  const chrome = await launch();
  try {
    const tab = await chrome.open({ url: 'https://careers.example.com/apply', html: `<!doctype html><title>Apply</title><form><p><label for="first">First name</label> <input id="first"></p>${towns('here', 'Current location', 1000)}${towns('there', 'Where are you based?', 'front')}</form>` });
    const [{ realm }] = await tab.realms(), got = () => tab.page.evaluate(() => [window.here ?? '', window.there ?? '']);
    // Five times as fast as it really is: a second takes 200 ms, and the towns come after five seconds.
    await realm.evaluate(() => { const real = globalThis.setTimeout, clock = performance.now.bind(performance), start = clock(); performance.now = () => start + (clock() - start) * 5; globalThis.setTimeout = (fn, ms) => real(fn, Math.max(ms || 0, 1000) / 5);
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); globalThis.__front = () => { globalThis.setTimeout = real; delete document.hidden; }; });
    await tab.fill({ timeout: 55000 });
    assert.deepEqual(await got(), ['Austin, TX, USA', '']);
    await tab.page.evaluate(() => { window.front = true; });
    await realm.evaluate(() => { globalThis.__front(); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(500);
    await tab.settle();
    assert.deepEqual(await got(), ['Austin, TX, USA', 'Austin, TX, USA']);
  } finally { await chrome.close(); }
});
