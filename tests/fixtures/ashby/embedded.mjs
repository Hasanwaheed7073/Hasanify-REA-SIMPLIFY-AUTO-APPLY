import { htmlPage } from '../../harness/pages.mjs';
import { ashby, system, withoutExtension } from './_form.mjs';

/**
 * The form inside a company's own careers page: Ashby's embed script puts an
 * iframe from jobs.ashbyhq.com into <div id="ashby_embed"> and stretches it to
 * the height of its content. The rest of the page belongs to the company: its
 * newsletter and search boxes are not part of the application.
 */
const JOB = 'https://jobs.ashbyhq.com/acme/3f6c1d52-8a0e-4c57-9b1e-52d0c1a7e6f4/application';
const form = ashby({
  name: 'form', url: JOB, embed: true,
  questions: [
    system('name', { type: 'text', title: 'Full Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
    system('email', { type: 'email', title: 'Email', want: 'jordan.testwell@example.com' }),
    { key: 'phone', type: 'phone', title: 'Phone', want: /512.?555.?0143/, enter: '512-555-0143' },
    system('location', { type: 'location', title: 'Location', want: 'Austin, Texas, United States' }),
    system('resume', { type: 'file', title: 'Resume', want: 'Jordan_Testwell_Resume.pdf' }),
    { key: 'website', type: 'url', title: 'Website or portfolio', required: false, want: /^https:\/\/(jordan|portfolio)\.example\.com/, enter: 'https://portfolio.example.com/jordan' },
    { key: 'why', type: 'longtext', title: 'Why do you want to work at Acme?' },
  ],
});

const careers = htmlPage(`
  <header><a href="/">Acme</a><form role="search" action="/search"><input type="search" name="site_search" placeholder="Search" aria-label="Search this site"></form></header>
  <main><h1>Careers at Acme</h1><p>Come and build tidy dashboards with us.</p><div id="ashby_embed"></div></main>
  <footer><form action="/newsletter"><label for="nl">Stay in the loop</label><input id="nl" type="email" name="newsletter_email" placeholder="Your email address"><button>Subscribe</button></form></footer>
  <script>
    // jobs.ashbyhq.com/acme/embed, shortened
    addEventListener('load', () => {
      const f = document.createElement('iframe');
      const set = { id: 'ashby_embed_iframe', src: '${JOB}?embed=js', title: 'Ashby Job Board', width: '100%', height: '2200', frameborder: '0', scrolling: 'no' };
      for (const [k, v] of Object.entries(set)) f.setAttribute(k, v);
      document.getElementById('ashby_embed').append(f);
    });
  </script>`, { title: 'Careers | Acme' });

const embedded = (name, rest) => ({
  ...form, name, url: 'https://www.acme.example/careers?ashby_jid=3f6c1d52-8a0e-4c57-9b1e-52d0c1a7e6f4',
  page: async () => { const inner = await form.page(); return { html: careers, routes: { [JOB]: { body: inner.html, delay: 300 }, ...inner.routes } }; },
  blank: [...form.blank, 'site_search', 'newsletter_email'],
  // The button is pressed once the applicant sees the form.
  before: async (tab) => { const frame = await (await tab.page.waitForSelector('#ashby_embed_iframe')).contentFrame(); await frame.waitForSelector('#_systemfield_name'); },
  human: async (page, tab) => { if (rest?.auto) await withoutExtension(page, tab); const frame = await (await page.waitForSelector('#ashby_embed_iframe')).contentFrame(); await frame.waitForSelector('#_systemfield_name'); await form.human(frame); },
  ...rest,
});

export default [
  embedded('Ashby — embedded in a company page'),
  embedded('Ashby — embedded in a company page, filled automatically', { auto: true }),
];
