// Prepare the published copy: node tools/build.mjs <folder> <version>
// Browsers keep each file for 10 minutes. The version in every address stops them from mixing old and new files.
import { cpSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const [out = '_site', version = 'dev'] = process.argv.slice(2), root = fileURLToPath(new URL('..', import.meta.url));
if (!/^\w+$/.test(version)) throw new Error('bad version');
mkdirSync(out, { recursive: true });
for (const x of ['index.html', 'privacy.html', 'css', 'js', 'fonts', 'img', 'vendor']) cpSync(join(root, x), join(out, x), { recursive: true });
const edit = (file, f) => { const a = readFileSync(file, 'utf8'), b = f(a); if (a !== b) writeFileSync(file, b); return a !== b; };
// Libraries in vendor/ change rarely and keep a plain address, the same everywhere.
const stamp = x => x.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.\.?\/(?!.*vendor\/)[^'"]+\.js)\2/g, `$1$2$3?v=${version}$2`);
for (const f of readdirSync(join(out, 'js'), { recursive: true })) if (f.endsWith('.js')) edit(join(out, 'js', f), stamp);
if (!edit(join(out, 'index.html'), x => x.replace(/(["'])((?:css|js)\/[\w/]+\.(?:css|js))\1/g, `$1$2?v=${version}$1`))) throw new Error('index.html has no files to stamp');
