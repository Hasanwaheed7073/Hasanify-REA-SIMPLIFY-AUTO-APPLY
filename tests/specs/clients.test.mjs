/**
 * Applying for several people: nothing of one client may ever turn up with another, whoever is chosen meanwhile.
 *
 *   node --test specs/clients.test.mjs
 */
import assert from 'node:assert/strict';
import { poll } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';

const TESTS = [];
const it = (name, fn) => TESTS.push({ name, fn });
const URL_A = 'https://jobs.example.com/acme/400781/apply', URL_B = 'https://jobs.example.com/acme/400912/apply';
const form = (more = '') => `<!doctype html><title>Data Analyst - Acme Outdoor</title><h1>Data Analyst</h1><form><label for="n">First name</label><input id="n" name="n"><label for="l">Last name</label><input id="l" name="l"><label for="e">Email</label><input id="e" name="e" type="email"><label for="cv">Resume</label><input id="cv" name="cv" type="file">${more}<button type="button" id="next">Next</button></form>`;
const FILE = { fileName: 'Priya_Test.pdf', mimeType: 'application/pdf', dataUrl: 'data:application/pdf;base64,AAAA' };
const stored = async (chrome, key) => (await chrome.storage(key))[key];
const valueOf = (tab, sel) => tab.page.$eval(sel, (e) => (e.type === 'file' ? e.files[0]?.name ?? '' : e.value));
const until = async (read, want, why) => { await poll(async () => { try { assert.deepEqual(await read(), want); return true; } catch { return false; } }, 8000); assert.deepEqual(await read(), want, why); };

/** A second client, Priya Example, with an e-mail address and a resume. Jordan is chosen afterwards. */
async function withPriya(chrome) {
  const { client: id } = await chrome.send({ type: 'hasanify:addClient', name: 'Priya Example' });
  const { profile } = await chrome.send({ type: 'hasanify:getProfile' });
  profile.personal.email = 'priya@example.com';
  await chrome.send({ type: 'hasanify:saveProfile', profile, client: id });
  await chrome.send({ type: 'hasanify:saveFile', kind: 'resume', file: FILE, client: id });
  await chrome.send({ type: 'hasanify:chooseClient', id: 'first' });
  return id;
}

it('each client has their own profile, resume, answers, applications and open questions', async (chrome) => {
  await chrome.reset();
  assert.deepEqual((await chrome.send({ type: 'hasanify:getClients' })).list, [{ id: 'first', name: 'Jordan Testwell' }], 'who applies for themselves sees nothing of clients');
  const id = await withPriya(chrome), says = async (client) => { const { profile: p } = await chrome.send({ type: 'hasanify:getProfile', client }); delete p.documents.resume?.at; return p; };
  assert.deepEqual((await chrome.send({ type: 'hasanify:getClients' })).list.map((c) => c.name), ['Jordan Testwell', 'Priya Example']);
  const before = JSON.stringify(await says('first'));
  await chrome.send(
    { type: 'hasanify:learnAnswer', client: id, question: 'What is your favourite colour?', answer: 'Green', kind: 'text', host: 'x' },
    { type: 'hasanify:addApplication', client: id, app: { url: URL_A, title: 'T', company: 'C' } },
    { type: 'hasanify:recordMissed', client: id, host: 'x', items: [{ key: 'k', question: 'Which tea?' }] },
    { type: 'hasanify:ignoreMissed', client: id, key: 'k' },
  );
  assert.equal(JSON.stringify(await says('first')), before, 'the first client was changed');
  assert.deepEqual(await Promise.all(['applications', 'missed', 'missedIgnored'].map((k) => stored(chrome, `hasanify.${k}`))), [undefined, undefined, undefined]);
  assert.equal((await says(id)).customAnswers.at(-1).answer, 'Green');
  assert.equal((await stored(chrome, `hasanify.applications@${id}`)).length, 1);
  assert.equal((await chrome.send({ type: 'hasanify:getFile', kind: 'resume', client: id })).file.fileName, FILE.fileName);
  assert.notEqual((await chrome.send({ type: 'hasanify:getFile', kind: 'resume', client: 'first' })).file.fileName, FILE.fileName);
  // One that is removed leaves nothing behind, and what still comes for them goes nowhere.
  assert.equal((await chrome.send({ type: 'hasanify:removeClient', id })).client, 'first');
  assert.deepEqual(Object.keys(await chrome.storage()).filter((k) => k.includes(id)), []);
  assert.equal((await chrome.send({ type: 'hasanify:learnAnswer', client: id, question: 'Favourite tea?', answer: 'Oolong', kind: 'text', host: 'x' })).ok, false);
  assert.equal((await chrome.send({ type: 'hasanify:removeClient', id: 'first' })).ok, false, 'the last one stays');
  assert.equal(JSON.stringify(await says('first')), before);
});

it('another client is chosen in the middle of an application: it goes on for the first, a new one is for the other', async (chrome) => {
  await chrome.reset();
  const id = await withPriya(chrome), first = await chrome.open({ url: URL_A, html: form(), keep: true, routes: { 'https://jobs.example.com/acme/400781/more': form('<label for="q">What is your favourite colour?</label><input id="q" name="q">') } });
  await first.fill();
  assert.equal(await valueOf(first, '#n'), 'Jordan');
  await chrome.send({ type: 'hasanify:chooseClient', id });
  await first.page.goto('https://jobs.example.com/acme/400781/more', { waitUntil: 'load' }); // the next step
  await first.waitForEngine();
  await first.fill();
  await until(async () => [await valueOf(first, '#n'), await valueOf(first, '#e')], ['Jordan', 'jordan.testwell@example.com'], 'the next step was filled for somebody else');
  await first.page.type('#q', 'Purple'); await first.page.click('#next');
  assert.equal((await chrome.send({ type: 'hasanify:getClients', tabId: first.tabId })).here, 'first');

  const other = await chrome.open({ url: URL_B, html: form(), keep: true });
  await other.fill();
  assert.deepEqual([await valueOf(other, '#n'), await valueOf(other, '#e'), await valueOf(other, '#cv')], ['Priya', 'priya@example.com', FILE.fileName]);
  assert.equal((await chrome.send({ type: 'hasanify:getClients', tabId: other.tabId })).here, null);
  assert.deepEqual((await stored(chrome, `hasanify.profile@${id}`)).customAnswers, [], 'an answer from Jordan’s form was kept for Priya');

  // The same tab, another job: that one is for who is chosen now.
  await first.serve({ [URL_B]: { body: form(), type: 'text/html; charset=utf-8' } });
  await first.page.goto(URL_B, { waitUntil: 'load' });
  await first.waitForEngine();
  await first.fill();
  await until(() => valueOf(first, '#n'), 'Priya');
  await first.close(); await other.close();
});

it('a form that is open but not filled yet is for the client who is chosen when it is filled', async (chrome) => {
  await chrome.reset({ settings: { autofillOnLoad: false } });
  const id = await withPriya(chrome), tab = await chrome.open({ url: URL_A, html: form(), keep: true });
  await chrome.send({ type: 'hasanify:chooseClient', id });
  await until(async () => (await tab.engine((e) => e.getProfile()?.personal.firstName ?? 'Priya'))[0], 'Priya');
  await tab.fill();
  assert.deepEqual([await valueOf(tab, '#n'), await valueOf(tab, '#cv')], ['Priya', FILE.fileName]);
  await tab.close();
});

it('side panel: beside a form of one client it shows that client; elsewhere, and after starting over, the chosen one', async (chrome) => {
  await chrome.reset();
  const id = await withPriya(chrome), tab = await chrome.open({ url: URL_A, html: form(), keep: true });
  await tab.fill();
  const panel = await chrome.sidePanel(tab), about = async () => { const t = await panel.$eval('#viewQuick', (e) => e.textContent); return [t.includes('jordan.testwell@example.com'), t.includes('priya@example.com')]; };
  await until(about, [true, false]);
  await panel.select('#clients select', id);
  await until(() => panel.$eval('.client-note', (e) => (e.hidden ? '' : e.textContent.slice(0, 42))), 'This form was started for Jordan Testwell.');
  assert.deepEqual(await about(), [true, false], 'the details of Priya stand beside the form of Jordan');
  const other = await chrome.open({ url: URL_B, html: form(), keep: true });
  await other.page.bringToFront();
  await until(about, [false, true]);
  await tab.page.bringToFront();
  await until(about, [true, false]);
  await panel.evaluate(() => [...document.querySelectorAll('.client-note button')].find((b) => b.textContent.startsWith('Start over')).click());
  await until(about, [false, true]);
  await tab.waitForEngine();
  await tab.fill();
  assert.equal(await valueOf(tab, '#n'), 'Priya');
  assert.deepEqual(panel.errors, []);
  await panel.close(); await tab.close(); await other.close();
});

it('dashboard: add a client, write their profile, go back, remove them', async (chrome) => {
  await chrome.reset();
  await chrome.send({ type: 'hasanify:getProfile' });
  const page = await chrome.screen('options/options.html'), ready = () => poll(() => page.evaluate(() => document.body?.dataset.ready === '').catch(() => false));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await ready();
  const name = () => page.$eval('[data-path="personal.firstName"]', (e) => e.value).catch(() => null), chosen = () => page.$eval('#clientList', (e) => e.selectedOptions[0]?.textContent).catch(() => null);
  assert.equal(await page.$eval('#clientRemove', (e) => e.hidden), true);
  await page.click('#clientAdd'); await page.type('#clientName', 'Priya Example'); await page.keyboard.press('Enter');
  await until(name, 'Priya'); await until(chosen, 'Priya Example'); await ready();
  await page.type('[data-path="personal.email"]', 'priya@example.com');
  await page.select('#clientList', 'first'); // in the same moment: it is still stored, and with her
  await until(name, 'Jordan'); await ready();
  const { list } = await chrome.send({ type: 'hasanify:getClients' }), [, { id }] = list;
  assert.deepEqual([(await stored(chrome, `hasanify.profile@${id}`)).personal.email, (await stored(chrome, 'hasanify.profile')).personal.email], ['priya@example.com', 'jordan.testwell@example.com']);
  await page.select('#clientList', id);
  await until(name, 'Priya'); await ready();
  await page.click('#clientRemove');
  await until(name, 'Jordan');
  assert.deepEqual((await chrome.send({ type: 'hasanify:getClients' })).list.length, 1);
  assert.deepEqual(page.errors, []);
  await page.close();
});

it('popup: hidden for one person; with several, it switches who is filled in', async (chrome) => {
  await chrome.reset({ settings: { autofillOnLoad: false } });
  const tab = await chrome.open({ url: URL_A, html: form(), keep: true });
  let popup = await chrome.popup(tab);
  assert.equal(await popup.$eval('#clients', (e) => e.checkVisibility()), false);
  await popup.close();
  const id = await withPriya(chrome);
  popup = await chrome.popup(tab);
  await until(() => popup.$eval('#clients', (e) => e.checkVisibility()), true);
  await popup.select('#clients select', id);
  await until(() => popup.$eval('#profileCard', (e) => e.textContent.includes('Missing')).catch(() => false), true);
  await until(() => popup.$eval('#clients select', (e) => e.selectedOptions[0]?.textContent).catch(() => ''), 'Priya Example');
  await poll(() => popup.click('#fill').then(() => true, () => false)); // it draws itself anew
  await until(() => valueOf(tab, '#n'), 'Priya');
  await popup.close().catch(() => {}); await tab.close();
});

it('a talk with the AI about one client is not shown for another', async (chrome) => {
  await chrome.reset();
  const id = await withPriya(chrome), tab = await chrome.open({ url: URL_A, html: form(), keep: true });
  await chrome.send({ type: 'hasanify:chatNote', tabId: tab.tabId, client: 'first', text: 'Hello', note: 'Copied' });
  const talk = async (client) => (await chrome.send({ type: 'hasanify:chatGet', tabId: tab.tabId, client })).chat?.messages.length ?? 0;
  assert.deepEqual([await talk('first'), await talk(id)], [2, 0]);
  await chrome.send({ type: 'hasanify:chatClear', tabId: tab.tabId, client: id });
  assert.equal(await talk('first'), 2);
  await tab.close();
});

lanes('clients', TESTS.map(({ name, fn }) => ({ name, run: fn })));
