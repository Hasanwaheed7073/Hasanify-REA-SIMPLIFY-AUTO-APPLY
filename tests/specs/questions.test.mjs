/**
 * Does the engine understand what employers ask, and leave alone what it can't
 * know? One test per row of questions.data.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ask } from '../harness/ask.mjs';
import { runRows } from '../harness/rows.mjs';
import { TABLE, UPLOAD_BOXES } from './questions.data.mjs';

const today = { iso: '2026-12-29', 'MM/DD/YY': '12/29/26', 'MM/DD/YYYY': '12/29/2026' };
const expand = (v) => (v === '@today' ? today.iso : typeof v === 'string' && v.startsWith('@today:') ? today[v.slice(7)] : v);

test('a box that reads the resume to fill the form is told from one that takes it', async (t) => {
  for (const [label, above, reads] of UPLOAD_BOXES) {
    await t.test(`${label}${above ? ` · ${above.split('\n').at(-1)}` : ''}`.slice(0, 140), () => {
      const plan = ask(label, 'file', { field: { above } });
      assert.deepEqual([plan.key, plan.reads ?? 0], ['documents.resume', reads]);
    });
  }
});

for (const [group, rows] of Object.entries(TABLE)) test(group, (t) => runRows(t, rows, { expand }));
