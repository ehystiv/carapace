// Prepare the published copy: node tools/build.mjs <folder> <version>
// Browsers keep each file for 10 minutes. The version in every address stops them from mixing old and new files.
import { cpSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const [out = '_site', version = 'dev'] = process.argv.slice(2), root = fileURLToPath(new URL('..', import.meta.url));
if (!/^\w+$/.test(version)) throw new Error('bad version');
mkdirSync(out, { recursive: true });
for (const x of ['index.html', 'privacy.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'fonts', 'img', 'vendor']) cpSync(join(root, x), join(out, x), { recursive: true });
const edit = (file, f) => { const a = readFileSync(file, 'utf8'), b = f(a); if (a !== b) writeFileSync(file, b); return a !== b; };
// Libraries in vendor/ change rarely and keep a plain address, the same everywhere.
const stamp = x => x.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.\.?\/(?!.*vendor\/)[^'"]+\.js)\2/g, `$1$2$3?v=${version}$2`);
for (const f of readdirSync(join(out, 'js'), { recursive: true })) if (f.endsWith('.js')) edit(join(out, 'js', f), stamp);
if (!edit(join(out, 'index.html'), x => x.replace(/(["'])((?:css|js)\/[\w/]+\.(?:css|js))\1/g, `$1$2?v=${version}$1`))) throw new Error('index.html has no files to stamp');
// Each file also says inside which version it is: the page and the offline copy use it to refuse a mixed set.
if (!edit(join(out, 'js/main.js'), x => x.replace("BUILD = 'dev'", `BUILD = '${version}'`))) throw new Error('main.js has no version to fill');
for (const d of ['css', 'js']) for (const f of readdirSync(join(out, d), { recursive: true })) if (/\.(css|js)$/.test(f)) edit(join(out, d, f), x => x + (d === 'css' ? `\n:root { --build: "${version}"; }\n` : `\n// build ${version}\n`));
// The offline copy holds every file under the address the page asks for.
const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && !/^(sw\.js|index\.html|preview\.jpg|.*\.(txt|LICENSE))$/.test(f.name)).map(f => join(f.parentPath, f.name).slice(join(out).length + 1).split(sep).join('/'));
const list = ['./', ...files.map(f => './' + f + (/^(css|js)\//.test(f) ? '?v=' + version : ''))].sort();
if (!edit(join(out, 'sw.js'), x => x.replace("VERSION = 'dev', FILES = []", `VERSION = '${version}', FILES = ${JSON.stringify(list)}`))) throw new Error('sw.js has no list to fill');
