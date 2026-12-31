# Tests

The real extension, loaded in real Chrome, on simulated job-board pages. Nothing here uses the network, except the tools in `live/`.

```
cd tests
npm install
npm test                                              everything
FIXTURES=lever,ashby node --test specs/ats.test.mjs   only some pages
node harness/cli.mjs fixtures/lever/apply.mjs --diag --answers --shot out.png
HASANIFY_SLOTS=10 node harness/all.mjs out.json --workers 8                     every page, several at once; --failed out.json repeats the ones that failed
```

Chrome 137 or newer must be installed (set `CHROME_PATH` if it isn't found). At most 4 Chrome windows run at once on the computer; other runs wait their turn (`HASANIFY_SLOTS` changes that).

## Pages (`fixtures/<job board>/<variant>.mjs`)

```js
import { htmlPage, appPage } from '../../harness/pages.mjs';
export default {                       // or an array of these
  name: 'Lever — standard application',
  url: 'https://jobs.lever.co/acme/1a2b/apply',   // the board's real hostname: hostname rules must apply
  page: htmlPage(`<form>…</form>`),    // or  () => appPage(`import React from 'react'; …`)  (JSX, bundled)
  routes: { '/search': (req, url) => ({ body: '[…]', type: 'application/json' }) },  // answers to the page's own requests
  expect: { email: 'jordan.testwell@example.com', phone: /555.?0143/ },   // what the SITE must end up with
  blank: ['essay', 'honeypot'],        // must stay empty
  profile: {}, settings: {},           // optional overrides of harness/profile.mjs
  steps: async (tab, { check, problems }) => { … },   // optional: multi-page flows
  human: async (page) => { … },        // fairness check, see rule 5
};
```

Rules for a useful page:

1. **Copy the structure of the real page, not its content.** Same tags, nesting, classes, ids, `data-*`/ARIA attributes and the same behaviour (what opens a menu, what event the site listens to, what re-renders). Invented company, invented job.
2. **Assert what the site would send**, through `window.__answers()`, not what is visible in the box. React pages keep their state in React, so a value the site never noticed fails.
3. **Expect what a careful human assistant would enter** for the made-up applicant in `harness/profile.mjs`. If the profile doesn't hold the answer, or it is a legal statement, a consent or an essay, it goes in `blank`.
4. Keep the awkward parts: hidden duplicate inputs, honeypots, late rendering, portals, shadow roots, iframes. They are the point.
5. **Prove the page is fair.** For any custom control write `human(page)`: real clicks and typing through Puppeteer that make `expect` pass. Run it with `node harness/cli.mjs <file> --human`. If a person can't pass the page, the page is broken, not the extension.

`tab` (see `harness/browser.mjs`): `tab.page` is a Puppeteer page (its clicks and typing are trusted, like a real user's), `tab.fill()`, `tab.settle()`, `tab.waitForRun()`, `tab.answers()`, `tab.summary()`, `tab.diagnostics()`, `tab.engine((engine, …args) => …)`.

## Looking at a real page (`live/`)

`node live/check.mjs <url> [--click "Apply"] [--resume] [--shot out.png] [--dom out.html]` opens a public application page, blocks every request that could send data, fills it with the made-up applicant and prints what happened. It never submits, logs in, creates an account or touches a CAPTCHA. Use it sparingly.

`node live/questions.mjs out.json` collects published application questions; `node live/measure.mjs in.json out.json` shows what the extension answers.
