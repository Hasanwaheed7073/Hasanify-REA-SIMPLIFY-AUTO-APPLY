/**
 * Limits how many Chrome instances run at once on this computer, across every
 * test process. Each slot is a lock file holding the owner's pid; a lock whose
 * owner has died is taken over.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = process.env.HASANIFY_SLOTS_DIR || path.join(os.tmpdir(), 'hasanify-test-slots');
const MAX = Math.max(1, Number(process.env.HASANIFY_SLOTS) || 4);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const alive = (pid) => {
  try { process.kill(pid, 0); return true; } catch (err) { return err.code === 'EPERM'; }
};

function tryTake(file) {
  try {
    fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
    return true;
  } catch { /* held: check the owner below */ }
  try {
    const pid = Number(fs.readFileSync(file, 'utf8'));
    const ageMs = Date.now() - fs.statSync(file).mtimeMs;
    if (pid ? !alive(pid) : ageMs > 5000) fs.rmSync(file, { force: true });
  } catch { /* released meanwhile */ }
  return false;
}

export async function acquireSlot() {
  fs.mkdirSync(DIR, { recursive: true });
  for (;;) {
    for (let i = 0; i < MAX; i++) {
      const file = path.join(DIR, `slot-${i}`);
      if (!tryTake(file)) continue;
      const release = () => { try { fs.rmSync(file, { force: true }); } catch { /* already gone */ } };
      process.once('exit', release);
      return release;
    }
    await sleep(200 + Math.random() * 200);
  }
}
