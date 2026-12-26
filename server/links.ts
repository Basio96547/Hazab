import districts from '../src/content/home/districts.json' with { type: 'json' };
import regions from '../src/content/home/regions.json' with { type: 'json' };

const cities = regions.items.map(({ href }) => href).filter((path) => path !== '/');

/** كلمات في أسماء أماكن كثيرة، فلا يُعرف بها حي وحدها */
const COMMON = new Set(['wadi', 'وادي', 'world', 'وورلد', 'center', 'مركز', 'ملك', 'عبدالله', 'مالي', 'dhahrat', 'ظهره']);

/** كلمات الاسم بلا «ال» والتشكيل وشكل الهمزة، فتلتقي طرق كتابته كلها. */
const words = (name: string): string[] =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ة', 'ه')
    .replaceAll('ى', 'ي')
    .split(/[^\p{L}]+/u)
    .map((word) => word.replace(/^(?:ال|al)(?=.{3})/, ''))
    .filter((word) => word.length > 2 && word !== 'riyadh' && word !== 'رياض');

const places = districts.areas
  .flatMap(({ items }) => items)
  .map(({ id, name }) => {
    const slug = id.replace('branch-', '');
    return { slug, id, words: new Set([...words(slug), ...words(name)]) };
  });

/** الحي الذي يشترك مع المكتوب في أكثر كلمات اسمه، ومنها كلمة تخصّه. */
function district(typed: string): (typeof places)[number] | undefined {
  const asked = new Set(words(typed));
  const shared = places.map((place) => ({ place, common: [...place.words].filter((word) => asked.has(word)) }));
  return shared.filter(({ common }) => common.some((word) => !COMMON.has(word))).sort((a, b) => b.common.length - a.common.length)[0]?.place;
}

/**
 * وجهة عنوان لم يعد موجوداً، لما لا تكفيه قائمة `old-links.json`: أحياء الرياض بكل طرق كتابتها،
 * وما كان تحت صفحة مدينة، وبقية النسخة الإنجليزية القديمة.
 */
export async function moved(url: URL, env: Env): Promise<string | undefined> {
  const { pathname } = url;
  if (pathname.startsWith('/riyadh/')) {
    let typed = pathname.slice('/riyadh/'.length);
    try {
      typed = decodeURIComponent(typed);
    } catch {
      return '/'; // ترميز مقطوع في الرابط
    }
    const place = district(typed);
    if (!place) return '/';
    const own = `/riyadh/${place.slug}/`;
    const page = await env.ASSETS.fetch(new URL(own, url));
    return page.ok ? own : `/#${place.id}`;
  }
  if (pathname.startsWith('/en/')) return pathname.startsWith('/en/riyadh/') ? '/en/#regions' : '/en/';
  if (pathname.startsWith('/mustalahat-alab-nariyah/')) return '/blog/';
  return cities.find((city) => pathname.startsWith(city));
}
