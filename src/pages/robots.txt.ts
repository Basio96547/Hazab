import type { APIRoute } from 'astro';
import { url } from '../lib/schema/company';

/** كل الزواحف مسموحة، ومنها زواحف الذكاء الاصطناعي. نقاط `/api/` ليست صفحات. */
export const GET: APIRoute = () => new Response(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${url('/sitemap-index.xml')}\n`);
