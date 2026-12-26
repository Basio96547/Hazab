/** المقاطع من مخزنها. الطلب الجزئي لازم: به يقفز الزائر داخل المقطع، ولا يعمل المقطع في Safari بلاه. */
export async function video(request: Request, env: Env): Promise<Response> {
  const { headers, method, url } = request;
  if (method !== 'GET' && method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  // موقع آخر يعرض مقاطعنا داخل صفحته. فتح الرابط نفسه مسموح
  if (headers.get('Sec-Fetch-Site') === 'cross-site' && headers.get('Sec-Fetch-Dest') !== 'document') return new Response(null, { status: 403 });

  const name = new URL(url).pathname.slice('/assets/video/'.length);
  const info = /^[\w-]+\.mp4$/.test(name) ? await env.VIDEOS.head(name) : null;
  if (!info) return new Response(null, { status: 404 });

  const answer = new Headers({
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=31536000, immutable',
    ETag: info.httpEtag,
  });
  if (headers.get('If-None-Match')?.includes(info.httpEtag)) return new Response(null, { status: 304, headers: answer });

  const part = range(headers, info);
  if (part === 'outside') {
    answer.set('Content-Range', `bytes */${info.size}`);
    return new Response(null, { status: 416, headers: answer });
  }
  answer.set('Content-Length', String(part?.length ?? info.size));
  if (part) answer.set('Content-Range', `bytes ${part.offset}-${part.offset + part.length - 1}/${info.size}`);
  const film = method === 'GET' ? await env.VIDEOS.get(name, part ? { range: part } : {}) : null;
  return new Response(film?.body ?? null, { status: part ? 206 : 200, headers: answer });
}

/** الجزء المطلوب، أو لا شيء إن طُلب المقطع كله أو كان عند المتصفح جزء من نسخة أقدم. */
function range(headers: Headers, { size, httpEtag }: R2Object): { offset: number; length: number } | 'outside' | undefined {
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(headers.get('Range') ?? '') ?? [];
  if (from === undefined || to === undefined || (!from && !to)) return undefined;
  const had = headers.get('If-Range');
  if (had && had !== httpEtag) return undefined;
  const offset = from ? Number(from) : Math.max(size - Number(to), 0);
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  return offset > end ? 'outside' : { offset, length: end - offset + 1 };
}
