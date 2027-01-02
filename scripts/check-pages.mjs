/** يفحص الصفحات المبنية: العنوان والوصف وcanonical، وكل صورة ورابط وقسم يُشار إليه، والبيانات المنظمة. أي مشكلة توقف النشر. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';

const root = 'dist';
const pages = readdirSync(root, { recursive: true }).filter((file) => file.endsWith('.html') && !file.startsWith('google'));
const problems = [];
const site = 'https://saudi-fireworks.com';

/** ملفات صُنعت لمحركات البحث ولا رابط إليها في الصفحات، فلا يُلاحظ غيابها: منها ملفا توثيق جوجل ومفتاح IndexNow */
const CRAWL = ['robots.txt', 'sitemap-index.xml', 'sitemap-0.xml', 'rss.xml', 'llms.txt', 'llms-full.txt', 'ai-index.txt', '8f4a2c6d9e1b3f7a.txt', 'google7846c6d85e1342e8.html', 'googleb5f255513109b8ba.html'];
for (const file of CRAWL) if (!existsSync(join(root, file))) problems.push(`${file}: ملف لمحركات البحث غير موجود`);

/** قرارات المالك في النصوص: الترخيص لا يُنسب إلى الدفاع المدني (التصريح لكل عرض منه)، والجهات العسكرية «جهات حكومية» بلا اسم */
const BANNED = [
  /(?:مرخص[\u0600-\u06FF]*|(?<!أمان )معتمد(?:ة|ه|ون|ين)?) (?:من (?:قبل )?|لدى )(?:المديرية العامة ل|مديرية )?ا?لدفاع المدني|ترخيص الدفاع المدني|licen[sc]ed by (?:the )?(?:Saudi |General Directorate of )?Civil Defen[cs]e/i,
  /عسكري|قاعدة الملك خالد|\bmilitary\b|\bair ?base\b/i,
];
// التشكيل والتطويل وعلامات الاتجاه الخفية والمسافة غير المنكسرة تُخفي العبارة عن المطابقة
const plain = (text) => text.replace(/[\u064B-\u0652\u0670\u0640\u061C\u200B-\u200F\u2066-\u2069]/g, '').replace(/(?:&nbsp;|&#160;|\s)+/g, ' ');
const banned = (file, text) => {
  const clean = plain(text);
  for (const rule of BANNED) if (rule.test(clean)) problems.push(`${file}: عبارة ممنوعة: ${rule.exec(clean)[0]}`);
};
for (const file of CRAWL.filter((name) => name.endsWith('.txt') && existsSync(join(root, name)))) banned(file, readFileSync(join(root, file), 'utf8'));
/** معرّفات كل صفحة، وما يشير إليها من غيرها */
const places = new Map();
const pointers = [];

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

  if (!/<title>[^<]{10,}<\/title>/.test(html)) bad('بلا عنوان');
  banned(file, html.replace(/<[^>]+>/g, ''));
  banned(file, html);
  if (count(/<h1[\s>]/g) !== 1) bad(`عدد h1 = ${count(/<h1[\s>]/g)}`);
  if (count(/<meta name="description" content="[^"]+/g) !== 1) bad('بلا وصف');
  const alone = file === '404.html';
  const own = `${site}/${file.replaceAll('\\', '/').replace(/index\.html$/, '')}`;
  if (count(/<link rel="canonical"/g) !== (alone ? 0 : 1) || (!alone && !html.includes(`<link rel="canonical" href="${own}"`))) bad('canonical');
  if (alone !== html.includes('content="noindex')) bad('حالة الفهرسة');
  if (/undefined|\[object Object\]|NaN/.test(html)) bad('قيمة ناقصة ظهرت في الصفحة');

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  places.set(own, ids);
  const repeated = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (repeated.length) bad(`معرّف مكرر: ${[...new Set(repeated)].join('، ')}`);

  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(json);

  for (const [, href] of html.matchAll(/<a[^>]*\shref="([^"]*)"/g)) {
    if (!href) bad('رابط فارغ');
    else if (/^[/#]|^https:\/\/saudi-fireworks\.com/.test(href)) pointers.push({ file, href, to: new URL(href.replaceAll('&amp;', '&'), own) });
  }
  for (const [tag] of html.matchAll(/<img\s[^>]*>/g)) if (!/\salt[=\s>]/.test(tag) || !/\ssrc="[^"]/.test(tag)) bad(`صورة بلا وصف أو بلا ملف: ${tag.slice(0, 90)}`);

  const sources = [
    ...[...html.matchAll(/\s(?:src|poster|data-photo|data-wide|data-tall)="(\/[^"]+)"/g)].map((match) => match[1]),
    ...[...html.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((match) => match[1].split(',').map((part) => part.trim().split(' ')[0])),
    ...[...html.matchAll(/"https:\/\/saudi-fireworks\.com(\/assets\/[^"]+)"/g)].map((match) => match[1]),
    ...[...html.matchAll(/<link[^>]+href="(\/[^"]+\.\w+)"/g)].map((match) => match[1]),
  ];
  for (const [tag, source] of html.matchAll(/<img\s[^>]*?src="(\/[^"]+)"[^>]*>/g)) {
    const [width, height] = ['width', 'height'].map((side) => Number(tag.match(new RegExp(`\\s${side}="(\\d+)"`))?.[1]));
    if (!width || !existsSync(join(root, source)) || !tag.includes('srcset')) continue;
    const real = await sizeOf(source);
    if (real.width !== width || real.height !== height) bad(`مقاس ${source} في الصفحة ${width}×${height}، والملف ${real.width}×${real.height}`);
  }

  // المتصفح يأخذ أول قيمة ويترك الثانية بلا تنبيه
  for (const [tag, name] of html.matchAll(/<\w+(?:\s[\w:-]+(?:="[^"]*")?)*?\s([\w:-]+)="[^"]*"(?:\s[\w:-]+(?:="[^"]*")?)*?\s\1="[^"]*"/g)) bad(`سمة مكررة ${name}: ${tag.slice(0, 80)}`);

  // المقاطع كبيرة على المستودع، ولها مخزنها على الموقع
  for (const source of new Set(sources)) if (!source.startsWith('/assets/video/') && !existsSync(join(root, source))) bad(`ملف مفقود: ${source}`);

  for (const [, code] of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) if (code.includes('/assets/')) bad('مسار ملف داخل سكربت، ضعه في سمة على العنصر');
}

// رابط قديم يخفي صفحة موجودة، أو يوصل إلى غير موجودة
for (const [from, to] of readFileSync(join(root, '_redirects'), 'utf8').trim().split('\n').map((line) => line.split(' '))) {
  if (places.has(site + from)) problems.push(`_redirects: ${from} صفحة موجودة`);
  pointers.push({ file: '_redirects', href: to, to: new URL(to, site) });
}

for (const { file, href, to } of pointers) {
  const ids = places.get(to.origin + to.pathname);
  if (!ids && !existsSync(join(root, to.pathname))) problems.push(`${file}: رابط إلى صفحة غير موجودة: ${href}`);
  else if (ids && to.hash && !ids.includes(decodeURIComponent(to.hash.slice(1)))) problems.push(`${file}: رابط إلى قسم غير موجود: ${href}`);
}

for (const file of readdirSync(join(root, '_astro')).filter((name) => name.endsWith('.css'))) {
  const css = readFileSync(join(root, '_astro', file), 'utf8');
  for (const [, source] of css.matchAll(/url\(["']?(\/[^"')]+)/g)) if (!existsSync(join(root, source))) problems.push(`${file}: ملف مفقود: ${source}`);
}

problems.forEach((problem) => console.log(problem));
console.log(`${pages.length} صفحة، ${pointers.length} رابطاً، ${problems.length} مشكلة`);
process.exitCode = problems.length ? 1 : 0;
