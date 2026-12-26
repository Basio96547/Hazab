import { company } from '../company';
import { partsOf, posts, type Page, type Part } from '../pages';
import type { Picture } from '../pictures';
import { plain } from '../text';
import { file, video } from '../videos';
import { districts } from '../districts';
import { companyId, organization, photo, place, url } from './company';

const brand = { ...companyId, '@type': 'Organization', name: company.name, url: url('/'), logo: { '@type': 'ImageObject', url: url('/assets/img/brand/logo.jpg') } };
const thing = (name: string): object => ({ '@type': 'Thing', name });

/** صور الشركة في الصفحة. ملصق الجهة الحكومية ليس من تصويرها. */
export function pictures(page: Page): Picture[] {
  const inside = partsOf(page).flatMap((part): Picture[] => {
    switch (part.type) {
      case 'photo': return [part.image];
      case 'gallery': case 'effects': return part.items.map(({ image }) => image);
      case 'videos': return part.items.map((slug) => video(slug).image);
      case 'shows': return part.items.map((item) => ('video' in item ? video(item.video).image : item.image));
      default: return [];
    }
  });
  const all = [...(page.photo ? [page.photo] : []), ...(page.video ? [video(page.video).image] : []), ...inside];
  return all.filter(({ src }, index) => all.findIndex((other) => other.src === src) === index);
}

function clip(slug: string, path: string): object {
  const item = video(slug);
  return {
    '@type': 'VideoObject',
    '@id': url(`${path}#video-${slug}`),
    name: item.title,
    description: item.text,
    uploadDate: `${item.date}T00:00:00+03:00`,
    duration: `PT${item.seconds}S`,
    thumbnailUrl: url(item.image.src),
    contentUrl: url(file(item)),
    encodingFormat: 'video/mp4',
    width: item.width,
    height: item.height,
    isFamilyFriendly: true,
    inLanguage: 'ar',
    publisher: companyId,
    ...((item.city ?? item.place) && { contentLocation: { '@type': 'Place', name: item.city ?? item.place } }),
  };
}

const post = (path: string, { title, shortTitle = title, summary, description, photo: lead, cover, published, updated, section, keywords }: Page & { section?: string }): object => ({
  '@type': 'BlogPosting',
  '@id': url(`${path}#article`),
  headline: shortTitle,
  description: summary ?? description,
  url: url(path),
  mainEntityOfPage: { '@type': 'WebPage', '@id': url(path) },
  image: url((lead ?? cover).src),
  datePublished: published,
  dateModified: updated,
  inLanguage: 'ar-SA',
  ...(keywords && { keywords }),
  ...(section && { articleSection: section }),
  author: brand,
  publisher: brand,
});

/** أسئلة المقال عناوين معلَّمة فيه، وجواب كل سؤال ما تحته حتى العنوان التالي. */
function headings(parts: Part[]): { question: string; answer: string }[] {
  return parts.flatMap((part, index) => {
    if (part.type !== 'title' || !part.question) return [];
    const rest = parts.slice(index + 1);
    const end = rest.findIndex(({ type }) => type === 'title' || type === 'booking');
    const answer = rest.slice(0, end < 0 ? undefined : end).flatMap((under) => (under.type === 'text' ? [under.text] : under.type === 'list' ? under.items : []));
    return answer.length ? [{ question: part.text, answer: answer.join(' ') }] : [];
  });
}

/** البيانات المنظمة لصفحة داخلية: من نصوصها الظاهرة، ومعها ما في `facts` وحده. */
export async function pageSchema(path: string, page: Page): Promise<object[]> {
  const { title, shortTitle = title, description, summary, trail, name, updated, published, keywords, about, area, facts = [], refs = {}, kind = 'WebPage', lang } = page;
  const parts = partsOf(page);
  const asked = parts.flatMap((part) => (part.type === 'questions' ? part.items : []));
  const questions = asked.length || !page.article ? asked : headings(parts);
  const steps = [{ name: lang ? 'Home' : 'الرئيسية', href: '/' }, ...trail, { name, href: path }];
  const images = pictures(page);
  const main = {
    '@type': kind,
    '@id': url(`${path}#webpage`),
    name: shortTitle,
    description: summary ?? description,
    url: url(path),
    inLanguage: lang ?? 'ar-SA',
    ...(published && { datePublished: published }),
    dateModified: updated,
    isPartOf: { '@type': 'WebSite', ...(lang ? { name: company.english.name, alternateName: company.name } : { name: company.site.name }), url: url('/') },
    publisher: companyId,
    ...(keywords && { keywords }),
    ...(about && { about: about.map(thing) }),
    ...((kind === 'AboutPage' || kind === 'ContactPage') && { mainEntity: companyId }),
    ...(kind === 'ContactPage' && { about: companyId }),
    ...(page.photo && { primaryImageOfPage: photo(page.photo, { lang }) }),
    ...(page.video && { mainEntity: { '@id': url(`${path}#video-${page.video}`) } }),
    ...Object.fromEntries(Object.entries(refs).map(([property, id]) => [property, { '@id': url(path + id) }])),
    ...(area && { speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.lead'] } }),
  };
  return [
    { '@type': 'BreadcrumbList', itemListElement: steps.map(({ name: step, href }, index) => ({ '@type': 'ListItem', position: index + 1, name: step, item: url(href) })) },
    { '@graph': [area || kind === 'AboutPage' ? {
      ...organization([], lang),
      ...(area && { areaServed: [...area, ...(parts.some(({ type }) => type === 'districts') ? districts.map(place) : [])] }),
      contactPoint: { '@type': 'ContactPoint', telephone: company.phone, email: company.email, contactType: 'customer service', areaServed: 'SA', availableLanguage: ['ar', 'en'] },
    } : brand] },
    page.article ? post(path, page) : main,
    ...facts.map((fact) => (fact['@type'] === 'Service' && !fact['provider'] ? { ...fact, provider: companyId } : fact)),
    ...(page.video ? [clip(page.video, path)] : []),
    ...(path === '/blog/'
      ? [{ '@type': 'Blog', '@id': url('/blog/#blog'), name: shortTitle, description, url: url(path), inLanguage: 'ar-SA', publisher: companyId, blogPost: (await posts()).map((item) => post(item.path, item.page)) }]
      : []),
    ...(questions.length
      ? [{ '@type': 'FAQPage', mainEntity: questions.map(({ question, answer }) => ({ '@type': 'Question', name: plain(question), acceptedAnswer: { '@type': 'Answer', text: plain(answer) } })) }]
      : []),
    ...(images.length ? [{ '@graph': images.map((image) => photo(image, { lang })) }] : []),
  ];
}
