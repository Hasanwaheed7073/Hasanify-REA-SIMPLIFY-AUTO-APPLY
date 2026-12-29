import fs from 'node:fs';
import path from 'node:path';

/** Every file below `dir` with this ending, as "folder/file.js". Hidden folders, packages and what `skip` names are left out: they may change while we look. */
export function filesIn(dir, ending, skip = []) {
  const out = [];
  const walk = (at) => {
    for (const e of fs.readdirSync(path.join(dir, at), { withFileTypes: true })) {
      const name = at ? `${at}/${e.name}` : e.name;
      if (e.name.startsWith('.') || e.name === 'node_modules' || skip.includes(name)) continue;
      if (e.isDirectory()) walk(name); else if (e.name.endsWith(ending)) out.push(name);
    }
  };
  walk('');
  return out.sort();
}
