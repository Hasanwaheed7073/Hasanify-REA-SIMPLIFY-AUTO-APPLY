/** npm test — runs every spec file; extra arguments go to node --test (e.g. --test-name-pattern=Lever). */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const dir = import.meta.dirname;
const specs = fs.readdirSync(path.join(dir, 'specs')).filter((f) => f.endsWith('.test.mjs')).map((f) => path.join('specs', f));
const r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', '--test-concurrency=2', ...process.argv.slice(2), ...specs], { cwd: dir, stdio: 'inherit' });
process.exit(r.status ?? 1);
