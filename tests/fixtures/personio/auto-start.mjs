import { personio, person } from './_form.mjs';

/**
 * "Fill automatically on known job boards" (on by default): the same form on
 * Personio's two addresses, <company>.jobs.personio.de and <company>.jobs.personio.com.
 */
const on = (domain) => ({
  name: `Personio — the form at ${domain} is filled without pressing the button`,
  url: `https://acme-outdoor.${domain}/job/2518327/apply?language=en`,
  auto: true,
  page: personio({ fields: [{ name: 'first_name', label: 'First', required: true }, { name: 'last_name', label: 'Last', required: true }, { name: 'email', label: 'Email', required: true }], documents: [] }),
  expect: { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com' },
  human: (page) => person(page, { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com' }, null),
});

export default [on('jobs.personio.de'), on('jobs.personio.com')];
