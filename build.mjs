// Only the browser files belong in the public output.
import { mkdir, copyFile, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import { Script } from 'node:vm';
import { createHash } from 'node:crypto';
await mkdir('public/assets', { recursive: true });
const bytes = async (name) => readFile('assets/' + name);
const hash = (b) => createHash('sha256').update(b).digest('hex').slice(0, 12);
let html = await readFile('adana-kosusu.html', 'utf8');
const blocks = [
  ...html.matchAll(/<script(?: src="assets\/([\w-]+\.js)\?[^"]*")?[^>]*>([\s\S]*?)<\/script>/g),
];
const parts = [];
for (const block of blocks) {
  const [tag, file, code] = block;
  if (file === 'world.js') continue;
  parts.push(file ? await bytes(file) : code);
  html = html.replace(tag, '');
}
const bundle = parts.join('\n;\n');
new Script(bundle);
const filename = 'game-' + hash(bundle) + '.js';
await writeFile('public/assets/' + filename, bundle);
html = html.replace(
  '<script src="assets/world.js',
  '<script src="assets/' + filename + '"></script><script src="assets/world.js',
);
const world = 'world-' + hash(await bytes('world.js')) + '.js';
await copyFile('assets/world.js', 'public/assets/' + world);
const gallery = (await readFile('assets/sofra.html', 'utf8')).replace(/world\.js\?v=[\w-]+/, world);
await writeFile('public/assets/sofra.html', gallery);
await copyFile('assets/transit.js', 'public/assets/transit.js');
html = html.replace(/world\.js\?v=[\w-]+/, world);
for (const name of await readdir('assets')) {
  if (['demir.jpg', 'adanaspor.jpg'].includes(name)) continue;
  if (!/^[\w-]+\.(svg|jpg|png|glb|wav|mp3|txt|css)$/.test(name)) continue;
  await copyFile('assets/' + name, 'public/assets/' + name);
}
if (
  !html.includes(filename) ||
  !html.includes(world) ||
  html.includes('data-page="quests"') ||
  !bundle.includes('window.sceneReady')
)
  throw Error('Invalid release');
await Promise.all(['index.html', 'adana-kosusu.html'].map((name) => writeFile('public/' + name, html)));
for (const old of await readdir('public/assets')) {
  if (/^(game|world)-[0-9a-f]{12}\.js$/.test(old) && old !== filename && old !== world) {
    await unlink('public/assets/' + old);
  }
}
console.log('Static release built', filename, world);
