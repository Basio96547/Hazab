import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import home from '../content/home/page.json';
import { company } from '../lib/company';
import { pathOf } from '../lib/pages';
import type { Picture } from '../lib/pictures';
import { homePictures } from '../lib/schema/home';
import { pictures } from '../lib/schema/page';
import { file as clip, video } from '../lib/videos';
import { file, link, xml } from '../lib/xml';

const entry = (path: string, updated: string, images: Picture[], slug?: string): string => {
  const sources = [...new Set(images.map(({ src }) => src))];
  return `<url><loc>${link(path)}</loc><lastmod>${updated}</lastmod>${sources.map((src) => `<image:image><image:loc>${link(src)}</image:loc></image:image>`).join('')}${slug ? movie(slug) : ''}</url>`;
};
function movie(slug: string): string {
  const item = video(slug);
  return `<video:video><video:thumbnail_loc>${link(item.image.src)}</video:thumbnail_loc><video:title>${xml(item.title)}</video:title><video:description>${xml(item.text)}</video:description><video:content_loc>${link(clip(item))}</video:content_loc><video:duration>${item.seconds}</video:duration><video:publication_date>${item.date}T00:00:00+03:00</video:publication_date><video:family_friendly>yes</video:family_friendly><video:uploader info="${link('/')}">${xml(company.name)}</video:uploader></video:video>`;
}

/** كل صفحة مرة واحدة، وصور الشركة فيها، والمقطع في صفحته وحدها. */
export const GET: APIRoute = async () => {
  const pages = await getCollection('pages');
  return file(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${[entry('/', home.updated, homePictures), ...pages.map(({ id, data }) => entry(pathOf(id), data.updated, pictures(data), data.video)).sort()].join('\n')}
</urlset>`);
};
