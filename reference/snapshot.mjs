/**
 * صورة الموقع من الخارج: ما يراه الزائر وجوجل في كل صفحة، لا الكود الذي يصنعه.
 *
 *   node reference/snapshot.mjs take https://saudi-fireworks.com          يكتب old-site.json
 *   node reference/snapshot.mjs compare http://localhost:4321 [/مسار/ …]  يقارن به ويفشل عند أي فرق
 */
import { readFile, writeFile } from 'node:fs/promises';
import { read } from './read.mjs';

const FILE = new URL('./old-site.json', import.meta.url);
const LINKS = new URL('./old-links.txt', import.meta.url);
const [mode, base, ...only] = process.argv.slice(2);
if (!['take', 'compare'].includes(mode) || !base) {
  console.error('الاستعمال: snapshot.mjs take|compare <عنوان الموقع> [مسارات]');
  process.exit(2);
}
const origin = new URL(base).origin;

async function each(items, job, width = 6) {
  const out = [];
  const queue = items.entries();
  await Promise.all(Array.from({ length: width }, async () => {
    for (const [i, item] of queue) out[i] = await job(item);
  }));
  return out;
}
const page = async (path) => {
  const res = await fetch(origin + path, { redirect: 'manual' });
  return { path, status: res.status, ...(res.status === 200 ? read(await res.text(), origin) : {}) };
};
const oldLink = async (path) => {
  const res = await fetch(origin + path, { redirect: 'manual' });
  await res.body?.cancel();
  return { path, status: res.status, to: (res.headers.get('location') ?? '').replace(origin, '') || null };
};

async function take() {
  const map = await (await fetch(`${origin}/sitemap-0.xml`)).text();
  const paths = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((p) => p.endsWith('/'));
  const old = (await readFile(LINKS, 'utf8')).split('\n').filter(Boolean);
  const site = { origin, taken: new Date().toISOString(), pages: await each([...new Set(paths)], page), oldLinks: await each(old, oldLink) };
  await writeFile(FILE, `${JSON.stringify(site, null, 1)}\n`);
  console.log(`${site.pages.length} صفحة و${site.oldLinks.length} رابطاً قديماً`);
}

/** الجمل التي لا توجد في الصفحة الأخرى، بلا نظر إلى المسافات ولا إلى مكان انقسام السطور. */
const tight = (text) => text.replace(/\s/g, '');
function missing(from, there) {
  const all = there.map(tight).join('');
  return [...new Set(from.filter((sentence) => !all.includes(tight(sentence))))];
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** كل ما اختلف بين الصفحتين، والترتيب مهم في العناوين وحدها. */
function differences(was, now) {
  if (was.status !== now.status) return [['الحالة', [was.status], [now.status]]];
  const found = [];
  for (const key of ['title', 'description', 'canonical', 'robots']) if (was[key] !== now[key]) found.push([key, [was[key]], [now[key]]]);
  for (const key of ['languages', 'h1', 'h2', 'types', 'links', 'images', 'text']) {
    const lost = key === 'text' ? missing(was.text, now.text) : was[key].filter((x) => !now[key].includes(x));
    const added = key === 'text' ? missing(now.text, was.text) : now[key].filter((x) => !was[key].includes(x));
    if (lost.length || added.length) found.push([key, lost, added]);
    else if (key === 'h2' && !same(was.h2, now.h2)) found.push(['ترتيب h2', was.h2, now.h2]);
  }
  return found;
}

async function compare() {
  const site = JSON.parse(await readFile(FILE, 'utf8'));
  const pages = site.pages.filter(({ path }) => !only.length || only.includes(path));
  const links = only.length ? [] : site.oldLinks;
  const now = await each(pages, ({ path }) => page(path));
  const nowLinks = await each(links, ({ path }) => oldLink(path));
  let bad = 0;
  const print = (path, what, lost, added) => {
    bad += 1;
    console.log(`\n${path} — ${what}`);
    lost.forEach((x) => console.log(`  − ${x}`));
    added.forEach((x) => console.log(`  + ${x}`));
  };
  pages.forEach((was, i) => differences(was, now[i]).forEach(([what, lost, added]) => print(was.path, what, lost, added)));
  links.forEach((was, i) => {
    if (!same(was, nowLinks[i])) print(was.path, 'رابط قديم', [`${was.status} ${was.to}`], [`${nowLinks[i].status} ${nowLinks[i].to}`]);
  });
  console.log(bad ? `\n${bad} فرقاً` : `لا فرق: ${pages.length} صفحة و${links.length} رابطاً قديماً`);
  process.exitCode = bad ? 1 : 0;
}

await (mode === 'take' ? take() : compare());
