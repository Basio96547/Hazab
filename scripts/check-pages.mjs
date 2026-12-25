/** يفحص الصفحات المبنية: عنوان واحد، ووصف، وcanonical، وصور موجودة لها وصف، وبيانات منظمة سليمة. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';

const root = 'dist';
const pages = readdirSync(root, { recursive: true }).filter((file) => file.endsWith('.html'));
const problems = [];
const waiting = new Set();

/** المقاس المكتوب يختار منه المتصفح النسخة التي ينزّلها، فلا بد أن يطابق الملف. الشعارات مقاسها مقاس عرضها. */
const sizes = new Map();
const sizeOf = async (source) => {
  if (!sizes.has(source)) sizes.set(source, await imageMetadata(readFileSync(join(root, source)), source));
  return sizes.get(source);
};

for (const file of pages) {
  const html = readFileSync(join(root, file), 'utf8');
  const bad = (text) => problems.push(`${file}: ${text}`);
  const count = (pattern) => (html.match(pattern) ?? []).length;

  if (count(/<h1[\s>]/g) !== 1) bad(`عدد h1 = ${count(/<h1[\s>]/g)}`);
  if (count(/<meta name="description" content="[^"]+/g) !== 1) bad('بلا وصف');
  const alone = file === '404.html';
  if (count(/<link rel="canonical"/g) !== (alone ? 0 : 1)) bad('canonical');
  if (alone !== html.includes('content="noindex')) bad('حالة الفهرسة');
  if (/undefined|\[object Object\]|NaN/.test(html)) bad('قيمة ناقصة ظهرت في الصفحة');

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const repeated = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (repeated.length) bad(`معرّف مكرر: ${[...new Set(repeated)].join('، ')}`);

  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(json);

  for (const [, target] of html.matchAll(/\shref="#([^"]+)"/g)) if (!ids.includes(target)) bad(`رابط إلى قسم غير موجود: #${target}`);

  const sources = [
    ...[...html.matchAll(/\s(?:src|poster|data-photo|data-wide|data-tall)="(\/[^"]+)"/g)].map((match) => match[1]),
    ...[...html.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((match) => match[1].split(',').map((part) => part.trim().split(' ')[0])),
    ...[...html.matchAll(/<link[^>]+href="(\/[^"]+\.\w+)"/g)].map((match) => match[1]),
  ];
  for (const [tag, source] of html.matchAll(/<img\s[^>]*?src="(\/[^"]+)"[^>]*>/g)) {
    const [width, height] = ['width', 'height'].map((side) => Number(tag.match(new RegExp(`\\s${side}="(\\d+)"`))?.[1]));
    if (!width || !existsSync(join(root, source)) || !tag.includes('srcset')) continue;
    const real = await sizeOf(source);
    if (real.width !== width || real.height !== height) bad(`مقاس ${source} في الصفحة ${width}×${height}، والملف ${real.width}×${real.height}`);
  }

  // المقاطع كبيرة على المستودع، ولها مخزنها على الموقع
  for (const source of new Set(sources)) if (!source.startsWith('/assets/video/') && !existsSync(join(root, source))) bad(`ملف مفقود: ${source}`);

  for (const [, code] of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) if (code.includes('/assets/')) bad('مسار ملف داخل سكربت، ضعه في سمة على العنصر');

  for (const [, href] of html.matchAll(/<a[^>]+href="(\/[^"#?]*)/g)) {
    if (!existsSync(join(root, href, 'index.html')) && !existsSync(join(root, href.slice(1) || 'index.html'))) waiting.add(href);
  }
}

for (const file of readdirSync(join(root, '_astro')).filter((name) => name.endsWith('.css'))) {
  const css = readFileSync(join(root, '_astro', file), 'utf8');
  for (const [, source] of css.matchAll(/url\(["']?(\/[^"')]+)/g)) if (!existsSync(join(root, source))) problems.push(`${file}: ملف مفقود: ${source}`);
}

problems.forEach((problem) => console.log(problem));
console.log(`${pages.length} صفحة، ${problems.length} مشكلة، و${waiting.size} رابطاً ينتظر صفحته`);
process.exitCode = problems.length ? 1 : 0;
