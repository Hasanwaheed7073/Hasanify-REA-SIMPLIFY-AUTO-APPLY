/** The made-up applicant's resume as a real file, for pages where a person picks it in the file window. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';

const dir = path.join(os.tmpdir(), 'hasanify-test-resume');
fs.mkdirSync(dir, { recursive: true });
export const RESUME_FILE = path.join(dir, RESUME.fileName);
if (!fs.existsSync(RESUME_FILE)) fs.writeFileSync(RESUME_FILE, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
