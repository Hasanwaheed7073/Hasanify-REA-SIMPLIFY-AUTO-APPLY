/**
 * "Save for later" in the real side panel, for one job after the other in the same tab. Afterwards the list of applications has to hold every one
 * of them: the panel answered "Saved for later" each time. Used for the systems whose addresses or headings make two jobs look like one.
 * A person tells the jobs apart by what the page says, see human().
 */
const LIST = 'hasanify.applications';

/**
 * @param {{ url: string, title: string, company: string, html: string }[]} jobs
 * @param {object} [more] what else these pages ask the server for
 */
export const savedForLater = (name, jobs, more = {}) => ({
  name, url: jobs[0].url,
  // Two addresses may differ behind the question mark only: the page is chosen by the whole address.
  routes: { ...more, ...Object.fromEntries(jobs.map(({ url }) => [url.split('?')[0], (_request, at) => jobs.find((j) => j.url === at.href)?.html ?? null])) },
  async steps(tab, { problems }) {
    const said = [];
    for (const [i, { url }] of jobs.entries()) {
      if (i) { await tab.page.goto(url, { waitUntil: 'load' }); await tab.waitForEngine(); }
      const panel = await tab.chrome.sidePanel(tab);
      said.push(await panel.evaluate(async () => { // the button answers as soon as the panel knows the page
        const at = (id) => document.getElementById(id);
        at('accSave').open = true;
        for (let n = 0; n < 40 && !/saved|list/i.test(at('saveNote').textContent); n++) { at('saveLater').click(); await new Promise((r) => setTimeout(r, 150)); }
        return at('saveNote').textContent;
      }));
      await panel.close();
    }
    const kept = (await tab.chrome.storage(LIST))[LIST] ?? [];
    for (const [i, { url, title, company }] of jobs.entries()) {
      if (!kept.some((a) => a.url === url)) problems.push(`"${title}" at ${company}: the side panel said "${said[i]}", but the list only holds ${JSON.stringify(kept.map((a) => [a.title, a.company, a.url.replace(/^https:\/\//, '')]))}`);
    }
  },
  async human(page) {
    for (const [i, { url, title, company }] of jobs.entries()) {
      if (i) await page.goto(url, { waitUntil: 'load' });
      const words = await page.evaluate(() => document.body.innerText);
      if (!words.includes(title) || !words.includes(company)) throw new Error(`the page doesn't say whose job it is: ${url}`);
    }
  },
});
