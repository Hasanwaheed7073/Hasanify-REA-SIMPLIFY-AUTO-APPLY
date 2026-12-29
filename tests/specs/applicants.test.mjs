/** The same understanding for other applicants: see applicants.data.mjs. */
import test from 'node:test';
import { PROFILE, withOverrides } from '../harness/profile.mjs';
import { checkRow, runRows } from '../harness/rows.mjs';
import { APPLICANTS, SAID } from './applicants.data.mjs';

for (const [who, { profile, rows, blank, job }] of Object.entries(APPLICANTS)) {
  const applicant = blank ? profile : withOverrides(PROFILE, profile);
  test(who, (t) => runRows(t, rows, { profile: applicant, job }));
}

// One detail of the profile in many wordings, the same few questions each time.
for (const [what, { put, asks, said }] of Object.entries(SAID)) {
  test(what, async (t) => {
    for (const [words, ...expected] of said) {
      const profile = withOverrides(PROFILE, put(...[words].flat()));
      await t.test([words].flat().map((w) => `"${w}"`).join(', '), async (t2) => {
        for (const [i, [question, control, more]] of asks.entries()) {
          if (expected[i] === undefined) continue;
          await t2.test(question.slice(0, 90), () => { checkRow([question, control, expected[i], more], { profile }); });
        }
      });
    }
  });
}
