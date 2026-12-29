/**
 * What an AI writes, shown in the side panel and put into a form: both come from one reading, so an employer never
 * gets asterisks, and never anything else than what the panel shows. No browser.
 *
 *   node --test specs/markdown.test.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';

const REPO = process.env.HASANIFY_EXT_DIR ?? path.resolve(import.meta.dirname, '..', '..');
await import(pathToFileURL(path.join(REPO, 'sidepanel', 'markdown.js')));
const { html, plain } = globalThis.HasanifyMarkdown;

/** What a reader sees of it: numbers and dots in front of the points, one line for each block. */
const seen = (text) => html(text).replace(/<li value="(\d+)">/g, '\n$1. ').replace(/<li>/g, '\n• ').replace(/<br>|<\/(?:p|h4|pre|tr|blockquote|ol|ul)>/g, '\n').replace(/<\/t[dh]><t[dh]>/g, ' | ').replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').split('\n').map((t) => t.trim()).filter(Boolean).join('\n');

const REPLIES = [
  ['bold and dots', '**Dear Hiring Team,**\n\nThree things I would bring:\n\n- **SQL** every day since 2018\n- forecasting models for retail', 'Dear Hiring Team,\n\nThree things I would bring:\n\n• SQL every day since 2018\n• forecasting models for retail'],
  ['numbers, a heading, code', 'Here are three reasons:\n\n1. **Impact**: I built the forecasting model.\n2. **Fit**: I know `SQL` and Python.\n\n### Closing\n* I would love to help.', 'Here are three reasons:\n\n1. Impact: I built the forecasting model.\n2. Fit: I know SQL and Python.\n\nClosing\n\n• I would love to help.'],
  ['details below each point', '1. First reason\n   - a detail\n2. Second reason\n   - a detail\n3. Third reason', '1. First reason\n  • a detail\n2. Second reason\n  • a detail\n3. Third reason'],
  ['details that aren’t indented', '1. Your SQL work\n- eight years\n2. Your dashboards\n- Tableau', '1. Your SQL work\n• eight years\n2. Your dashboards\n• Tableau'],
  ['a text below each point', '1. **SQL**\n\nEight years of it.\n\n2. **Tableau**\n\nSince 2021.', '1. SQL\n\nEight years of it.\n\n2. Tableau\n\nSince 2021.'],
  ['every point is called 1', '1. One\n1. Two\n1. Three', '1. One\n2. Two\n3. Three'],
  ['a point that goes on in the next line', '- One\n  and more of it\n- Two', '• One\n  and more of it\n• Two'],
  ['slanted, struck out, both', '*italic* _too_ **bold *and* more** ~~gone~~ ***both***', 'italic too bold and more gone both'],
  ['a link says where it leads', 'See [my work](https://github.com/jtestwell) and [https://acme.example](https://acme.example).', 'See my work (https://github.com/jtestwell) and https://acme.example.'],
  ['a table', '| Skill | Years |\n|---|:--:|\n| **SQL** | 8 |\n| Tableau | 5 |', 'Skill | Years\nSQL | 8\nTableau | 5'],
  ['a quotation and a line', '> We ship **weekly**.\n> And test.\n\n---\n\nThat fits.', 'We ship weekly.\nAnd test.\n\nThat fits.'],
  ['code stays as it is', '```sql\nSELECT * FROM a WHERE b = "*x*";\n```\n\nThat is all.', 'SELECT * FROM a WHERE b = "*x*";\n\nThat is all.'],
  ['a mark that is meant as a letter', 'About \\$90k, 2 \\* 3, \\_name\\_', 'About $90k, 2 * 3, _name_'],
  ['the whole reply in a block', '```\nI use Tableau every day.\n```', 'I use Tableau every day.'],
  ['the whole reply in quotes', '"I use Tableau every day."', 'I use Tableau every day.'],
  ['… curly ones', '“I use Tableau every day.”', 'I use Tableau every day.'],
];
/** Nothing in here is a mark. */
const AS_IS = [
  '"Numbers first" was my motto at Northwind, and colleagues called me "the translator"',
  '“Measure twice” is how I work. My last manager put it as “Jordan finishes things”',
  'I worked with 5 * 3 * 2 matrices, first_name and last_name_id, C# and F#.', '#hashtag, ~5% more, a*b*c, 2 ** 3', '[Company name], I am in.', 'Dear Hiring Team,\nI would love to help.\n\nJordan Testwell', 'It’s 7 - 5 = 2', 'https://github.com/a_b_c/d_e',
  '**not closed', '2018. That was the year.', 'Tom & Jerry <tom@example.com> said: "x" < y',
];

describe('what an AI writes', () => {
  for (const [name, text, want] of REPLIES) test(name, () => {
    assert.equal(plain(text), want);
    assert.equal(seen(text), want.split('\n').map((t) => t.trim()).filter(Boolean).join('\n'), 'the panel shows the same');
  });
  for (const text of AS_IS) test(`as it is: ${text.slice(0, 40).replace(/\n/g, ' ')}`, () => { assert.equal(plain(text), text); assert.equal(seen(text), text.split('\n').filter(Boolean).join('\n')); });
  test('what looks like a web page stays text: no pictures, no scripts, nothing to click', () => {
    const evil = html('<img src=x onerror="alert(1)"><script>alert(1)</script> [click](javascript:alert(1)) ![pic](https://evil.example/p.png) <a href="https://evil.example">x</a>\n\n`<b>code</b>`\n\n```\n<i>\n```\n- <u>\n\n| <s> | "</td>" |\n|---|---|\n| <u> | x |\n\n[a"b](https://evil.example/"onclick="x)');
    assert.doesNotMatch(evil, /<(?:img|script|a|u|s)\b|onclick="x|<i>\n/i);
    assert.match(evil, /&lt;img src=x/);
  });
  test('a long reply full of marks is read at once', () => {
    const long = `${'**bold** and `code` and text '.repeat(4000)}\n${'*'.repeat(20000)}\n${'`'.repeat(20001)}\n${'_a '.repeat(5000)}\n${'[a'.repeat(5000)}\n${'** a'.repeat(5000)}`, t = performance.now();
    html(long); plain(long);
    assert.ok(performance.now() - t < 1500, `${Math.round(performance.now() - t)} ms`);
  });
  test('nothing at all', () => { for (const v of ['', null, undefined, '\n\n']) { assert.equal(plain(v), ''); assert.equal(html(v), ''); } });
});
