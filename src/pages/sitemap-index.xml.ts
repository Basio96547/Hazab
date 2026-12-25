import type { APIRoute } from 'astro';
import { file, link } from '../lib/xml';

export const GET: APIRoute = () =>
  file(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${link('/sitemap-0.xml')}</loc></sitemap></sitemapindex>`);
