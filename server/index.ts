import { form } from './forms.ts';
import { moved } from './links.ts';
import { video } from './video.ts';

/** يصل هنا ما ليس صفحة ولا ملفاً: Cloudflare تعطي الباقي بنفسها (`cloudflare.config.ts`). */
export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);

    // مكان شبكة الزائر على مستوى المدينة، بلا حفظ. الترتيب في متصفحه
    if (url.pathname === '/api/near') {
      const { latitude, longitude } = request.cf ?? {};
      return Response.json(latitude && longitude ? { lat: Number(latitude), lng: Number(longitude) } : {}, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (url.pathname.startsWith('/api/')) return form(request, env, ctx);
    if (url.pathname.startsWith('/assets/video/')) return video(request, env);
    // ملف توثيق جوجل بعنوانه الكامل، بلا تحويل
    if (/^\/google[\da-f]{16}\.html$/.test(url.pathname)) return env.ASSETS.fetch(new URL(url.pathname.replace('.html', ''), url));

    const now = await moved(url, env);
    if (now) return Response.redirect(new URL(now, url).href, 301);

    const page = await env.ASSETS.fetch(new URL('/404', url));
    return new Response(page.body, { status: 404, headers: page.headers });
  },
} satisfies ExportedHandler<Env>;
