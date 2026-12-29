/**
 * Rippling's standard fields. Two traps: the dial code is a search box labelled only "Search" next to the
 * phone number, and choosing the resume makes the site read it and, a few seconds later, write what it
 * found over whatever is in the form by then.
 */
import { rippling } from './_form.mjs';

export default [
  rippling({ name: 'Rippling — standard application' }),
  rippling({
    name: 'Rippling — the site writes the parsed resume over the form',
    // A resume says "Austin, TX" somewhere at the top: the box then shows those words, but no place was picked.
    parse: { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone_number: '512-555-0143', location: 'Austin, TX' },
  }),
];
