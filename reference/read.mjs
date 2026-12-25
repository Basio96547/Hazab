/** يقرأ من HTML الصفحة ما يهم المقارنة. */
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
const decode = (s) => s
  .replace(/&#(x?)([\da-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10)))
  .replace(/&(amp|lt|gt|quot|nbsp);/g, (_, n) => ENTITIES[n]);
const squeeze = (s) => s.replace(/\s+/g, ' ').trim();
const strip = (html) => squeeze(decode(html.replace(/<[^>]+>/g, '')));
const attribute = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return m ? decode(m[1] ?? m[2]) : null;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
const inside = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'gi'))].map((m) => m[1]);
const unique = (list) => [...new Set(list)];

const INLINE = 'a|b|bdi|br|em|i|span|strong|time';

/**
 * الجمل كما تُقرأ: كل ما بين وسمين من وسوم الكتل جملة. الزينة (رموز وأرقام ترتيب) لا تُحسب.
 */
function sentences(html) {
  return html
    .replace(/\s+/g, ' ')
    .replace(/<br\b[^>]*>/gi, ' ')
    .replace(new RegExp(`</?(?:${INLINE})\\b[^>]*>`, 'gi'), '')
    .split(/<[^>]+>/)
    .map((part) => squeeze(decode(part).replace(/[▶⊕▾▼×+]/g, ' ')))
    .filter((part) => /[\p{L}\d]/u.test(part) && !/^0?\d$/.test(part));
}

function types(html) {
  const found = new Set();
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      [value['@type']].flat().filter(Boolean).forEach((type) => found.add(type));
      Object.values(value).forEach(walk);
    }
  };
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) walk(JSON.parse(m[1]));
  return [...found].sort();
}

export function read(html, origin) {
  // canonical يحمل النطاق الحقيقي دائماً، والروابط الداخلية نسبية أو به
  const local = (url) => (url ?? '').replace(origin, '').replace('https://saudi-fireworks.com', '') || '/';
  const meta = (key) => {
    const tag = tags(html, 'meta').find((t) => attribute(t, 'name') === key);
    return tag ? attribute(tag, 'content') : null;
  };
  const link = (rel) => tags(html, 'link').filter((t) => attribute(t, 'rel') === rel);
  const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|template|noscript)\b[\s\S]*?<\/\1>/gi, '');
  const main = inside(body, 'main')[0] ?? body;
  return {
    title: strip(inside(html, 'title')[0] ?? ''),
    description: meta('description'),
    robots: meta('robots'),
    canonical: local(link('canonical').map((t) => attribute(t, 'href'))[0]),
    languages: link('alternate').filter((t) => attribute(t, 'hreflang')).map((t) => `${attribute(t, 'hreflang')} ${local(attribute(t, 'href'))}`),
    h1: inside(main, 'h1').map(strip),
    h2: inside(main, 'h2').map(strip),
    types: types(html),
    images: tags(main, 'img').map((t) => attribute(t, 'alt')).filter(Boolean),
    links: unique(tags(main, 'a').map((t) => attribute(t, 'href') ?? '').filter((h) => /^\/|^https:\/\/saudi-fireworks\.com/.test(h)).map(local)).sort(),
    text: sentences(main),
    labels: ['aria-label', 'placeholder'].flatMap((name) => (main.match(/<[a-z][^>]*>/gi) ?? []).map((t) => attribute(t, name))).filter(Boolean),
  };
}
