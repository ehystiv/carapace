// Packs or unpacks the texts of js/deep-text.js, which hold surprises.
// node tools/pack.mjs out file.json   |   node tools/pack.mjs in file.json
import { readFile, writeFile } from 'node:fs/promises';
const [, , way, file] = process.argv, target = new URL('../js/deep-text.js', import.meta.url);
if (way === 'in' && file) {
  const b = Buffer.from(JSON.stringify(JSON.parse(await readFile(file, 'utf8')))).toString('base64').match(/.{1,120}/g);
  await writeFile(target, `// Surprises inside. Encoded on purpose: play first, read later (tools/pack.mjs).\nconst B = [\n${b.map(x => `  '${x}',`).join('\n')}\n].join('');\nexport const DEEP = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(B), c => c.charCodeAt(0))));\n`);
} else if (way === 'out' && file) await writeFile(file, JSON.stringify((await import(target)).DEEP, null, 1));
else console.log('usage: node tools/pack.mjs in|out file.json');
