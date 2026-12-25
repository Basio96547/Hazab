import type { APIRoute } from 'astro';
import { company } from '../lib/company';
import { posts } from '../lib/pages';
import { file, link, xml } from '../lib/xml';

/** يوم بصيغة RSS، من أوله بتوقيت الرياض */
const stamp = (date: string): string => `${new Date(`${date}T00:00:00Z`).toUTCString().slice(0, 16)} 00:00:00 +0300`;

export const GET: APIRoute = async () => {
  const list = await posts();
  const latest = list.map(({ page }) => page.updated).sort().at(-1) ?? '';
  return file(`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>مدونة ${xml(company.name)}</title>
<link>${link('/blog/')}</link>
<atom:link href="${link('/rss.xml')}" rel="self" type="application/rss+xml" />
<description>أدلة عملية عن تصاريح الألعاب النارية والمؤثرات البصرية والأسعار في السعودية</description>
<language>ar-SA</language>
<lastBuildDate>${stamp(latest)}</lastBuildDate>
${list.map(({ path, page }) => `<item><title>${xml(page.title)}</title><link>${link(path)}</link><guid isPermaLink="true">${link(path)}</guid><description>${xml(page.description)}</description><pubDate>${stamp(page.published ?? page.updated)}</pubDate></item>`).join('\n')}
</channel></rss>`);
};
