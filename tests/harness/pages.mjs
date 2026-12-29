/**
 * Building blocks for simulated application pages.
 *
 * Every page should expose window.__answers(): the state the SITE would send,
 * keyed by question. For plain HTML forms the native form data is used when it
 * is missing. React pages keep their state in React, exactly like the real
 * sites, so a value that only shows in the box but never reached the site's
 * state fails the test.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

const TESTS = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(os.tmpdir(), 'hasanify-test-bundles');

/** Bundle JSX (may import react, react-dom/client, react-select, or anything installed in tests/). */
export async function bundle(source) {
  const key = crypto.createHash('sha256').update(source).update(fs.readFileSync(path.join(TESTS, 'package-lock.json'))).digest('hex').slice(0, 24);
  const file = path.join(CACHE, `${key}.js`);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  const out = await esbuild.build({
    stdin: { contents: source, resolveDir: TESTS, loader: 'jsx' }, bundle: true, write: false, format: 'iife', minify: true,
    jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', global: 'window' }, loader: { '.css': 'empty' }, logLevel: 'silent',
  });
  fs.mkdirSync(CACHE, { recursive: true });
  const tmp = `${file}.${process.pid}`;
  fs.writeFileSync(tmp, out.outputFiles[0].text);
  fs.renameSync(tmp, file);
  return out.outputFiles[0].text;
}

/** A document whose body is rendered by a bundled script. */
export async function appPage(source, { title = 'Senior Data Analyst at Acme', head = '', body = '<div id="root"></div>', src = '/__app.js' } = {}) {
  const js = await bundle(source);
  return {
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>${head}</head><body>${body}<script src="${src}"></script></body></html>`,
    routes: { [src]: { body: js, type: 'text/javascript' } },
  };
}

/** A plain HTML document. Submitting is recorded in window.__submitted, never sent. */
export function htmlPage(body, { title = 'Senior Data Analyst at Acme', head = '' } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>${head}
<script>addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });</script></head><body>${body}</body></html>`;
}

const lib = (file) => fs.readFileSync(path.join(TESTS, 'node_modules', file), 'utf8');
/** Style sheets of real libraries, for `head`. */
export const styles = (...files) => `<style>${files.map(lib).join('\n').replace(/@charset[^;]*;|<\/style/gi, '')}</style>`;
/** A page that loads real libraries from node_modules the classic way: styles, scripts, then its own code. */
export function libPage({ css = [], scripts = [], body, js = '', head = '', title = 'Senior Data Analyst at Acme' }) {
  return {
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>${styles(...css)}${head}</head><body style="font:14px sans-serif">${body}${scripts.map((f) => `<script src="/lib/${f}"></script>`).join('')}<script>${js}</script></body></html>`,
    routes: Object.fromEntries(scripts.map((f) => [`/lib/${f}`, { body: lib(f), type: 'text/javascript' }])),
  };
}
