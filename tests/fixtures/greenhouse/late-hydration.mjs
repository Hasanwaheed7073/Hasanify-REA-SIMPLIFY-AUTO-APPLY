/**
 * A slow connection. The server sends the finished form, the scripts follow
 * seconds later, and then React throws the server's document away (error #418
 * on the real board, every time) and builds a new one. Anything typed before
 * that moment is gone, so an assistant that starts by itself has to notice.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import esbuild from 'esbuild';
import { bundle } from '../../harness/pages.mjs';
import { BASICS, FINGERPRINT, HEAD, basics, choose, services, sleep, upload, write } from './_board.mjs';

const cfg = { job: 'Senior Data Analyst', board: 'acme', location: 'required', eeoc: true, questions: [
  { key: 'linkedin', id: 44000001, label: 'LinkedIn Profile', type: 'text' },
  { key: 'sponsorship', id: 44000002, label: 'Will you now or in the future require sponsorship for employment visa status?', required: true, options: ['Yes', 'No'] },
] };

/** The form as the server renders it. */
async function serverHtml() {
  const out = await esbuild.build({
    stdin: { contents: `import { renderToString } from 'react-dom/server'; import { App } from './fixtures/greenhouse/_board.jsx'; module.exports = renderToString(<App cfg={${JSON.stringify(cfg)}} />);`, resolveDir: path.resolve(import.meta.dirname, '../..'), loader: 'jsx' },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
  });
  const m = { exports: '' };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, createRequire(import.meta.url));
  return m.exports;
}

const ready = (page) => page.waitForFunction(() => document.documentElement.dataset.live === 'yes', { timeout: 15000 });

export default {
  name: 'Greenhouse — scripts arrive late and React rebuilds the page',
  url: 'https://job-boards.greenhouse.io/acme/jobs/5550107001',
  auto: true,
  page: async () => ({
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Job Application for Senior Data Analyst at Acme</title>${HEAD}
      <script>addEventListener('load', () => setTimeout(() => { const s = document.createElement('script'); s.src = '/__app.js'; document.body.append(s); }, 3500));</script></head><body><div id="root">${await serverHtml()}</div></body></html>`,
    routes: { '/__app.js': { type: 'text/javascript', body: await bundle(`
      import { mount } from './fixtures/greenhouse/_board.jsx'; // ${FINGERPRINT}
      const old = document.documentElement, html = old.cloneNode(false), head = old.querySelector('head').cloneNode(true), body = document.createElement('body');
      head.querySelectorAll('script').forEach((s) => s.remove());
      body.innerHTML = '<div id="root"></div>';
      html.append(head, body);
      html.dataset.live = 'yes';
      document.removeChild(old);
      document.append(html);
      mount(${JSON.stringify(cfg)});`) } },
  }),
  routes: services(),
  expect: {
    ...BASICS, location: 'Austin, Texas, United States', resume: 'Jordan_Testwell_Resume.pdf', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', sponsorship: 'No',
    gender: 'Female', hispanic_ethnicity: 'No', race: 'Asian', veteran_status: 'I am not a protected veteran', disability_status: 'No, I do not have a disability and have not had one in the past',
  },
  steps: async (tab, { problems }) => {
    await ready(tab.page);
    await sleep(5000);
    await tab.settle();
    const files = await tab.page.evaluate(() => window.__uploads ?? []);
    if (files.length !== 1) problems.push(`the site received ${files.length} uploads: ${files.join(', ')}`);
  },
  human: async (page, tab) => {
    await tab.chrome.reset(); // `auto` lets the extension start by itself here too: switch that off and load the page again
    await page.reload();
    await ready(page);
    await basics(page);
    await choose(page, 'candidate-location', 'Austin, Texas, United States', 'Austin');
    await upload(page, 'resume');
    await write(page, '44000001', 'https://www.linkedin.com/in/jordan-testwell-example');
    await choose(page, '44000002', 'No');
    await choose(page, 'gender', 'Female');
    await choose(page, 'hispanic_ethnicity', 'No');
    await choose(page, 'race', 'Asian');
    await choose(page, 'veteran_status', 'I am not a protected veteran');
    await choose(page, 'disability_status', 'No, I do not have a disability and have not had one in the past');
  },
};
