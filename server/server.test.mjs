import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { createTestServer } from '@cloudflare/test-server';
import { bindings } from 'cf/config';
import { form } from './forms.ts';

const SITE = 'https://saudi-fireworks.com';
const file = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const server = createTestServer({ workers: [{ projectDir: './', envOverrides: { IP_HASH_SECRET: bindings.text('test') } }] });
let env;

before(async () => {
  await server.listen();
  env = await server.getWorker('hazab').getEnv();
  const tables = file('schema.sql').replace(/^--.*$/gm, '').split(';').filter((line) => line.trim());
  await env.DB.batch(tables.map((line) => env.DB.prepare(line)));
  await env.VIDEOS.put('film.mp4', '0123456789');
});
after(() => server.close());

const open = (path, init) => server.fetch(new URL(path, SITE), { redirect: 'manual', ...init });
const filled = (name, body, { origin = SITE, address = '203.0.113.7' } = {}) => [
  `/api/${name}`,
  { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': address }, body: JSON.stringify(body) },
];
const send = (...form) => open(...filled(...form));
const rows = async (table) => (await env.DB.prepare(`SELECT * FROM ${table} ORDER BY id`).all()).results;
/** إلى أين يوصل العنوان: مساره بعد التحويل، أو رقم الحالة */
const goes = async (path) => {
  const reply = await open(path);
  return reply.status === 301 ? decodeURI(new URL(reply.headers.get('location'), SITE).href).replace(SITE, '') : reply.status;
};

test('الطلب يُحفظ كما كُتب، والرقم بصيغة واحدة', async () => {
  const reply = await send('callback', { name: ' سالم ', phone: '٠٥٥ ١٢٣ ٤٥٦٧', occasion: 'عرس', preferredDate: '1 مارس', message: 'قاعة\r\nhttps://maps.google.com/x', website: '' });
  assert.deepEqual([reply.status, await reply.json()], [201, { ok: true }]);
  const [{ ip_hash, created_at, ...row }] = await rows('callback_requests');
  assert.deepEqual(row, { id: 1, name: 'سالم', phone: '+966551234567', occasion: 'عرس', preferred_date: '1 مارس', message: 'قاعة\nhttps://maps.google.com/x', status: 'new' });
  assert.match(ip_hash, /^[0-9a-f]{32}$/);
  assert.ok(created_at);
});

test('الطلب الناقص أو الخاطئ لا يُحفظ', async () => {
  const good = { name: 'سالم', phone: '0551234567' };
  const from = { address: '203.0.113.8' };
  const before = (await rows('callback_requests')).length;
  for (const bad of [{ name: 'س' }, { name: ['سالم'] }, { phone: 'abc' }, { phone: undefined }, { message: 'م'.repeat(501) }, { website: 'x' }]) {
    const reply = await send('callback', { ...good, ...bad }, from);
    assert.equal(reply.status, 400, JSON.stringify(bad));
    assert.ok((await reply.json()).error);
  }
  assert.equal((await send('callback', null, from)).status, 400);
  assert.equal((await send('callback', good, { ...from, origin: 'https://example.com' })).status, 403);
  assert.equal((await open('/api/callback')).status, 405);
  assert.equal((await send('other', good)).status, 404);
  assert.equal((await rows('callback_requests')).length, before);
});

test('خمسة طلبات في اليوم من الشبكة الواحدة، ولو وصلت معاً', async () => {
  // جهاز IPv6 يبدّل نصف عنوانه الثاني، فيُعدّ شبكة واحدة
  const replies = await Promise.all(Array.from({ length: 8 }, (_, i) => send('callback', { name: 'سالم', phone: '0551234567' }, { address: `2001:db8:1::${i}` })));
  assert.deepEqual(replies.map(({ status }) => status).sort(), [201, 201, 201, 201, 201, 429, 429, 429]);
  assert.equal((await send('callback', { name: 'سالم', phone: '0551234567' }, { address: '2001:db8:2::1' })).status, 201);
});

test('المشترك من قبل يرى الجواب نفسه، ولا يتكرر', async () => {
  const [first, again] = [await send('subscribe', { phone: '0551234567' }), await send('subscribe', { phone: '+966 55 123 4567' })];
  assert.deepEqual([first.status, await first.text()], [again.status, await again.text()]);
  assert.equal((await rows('subscribers')).length, 1);
});

test('الطلب يصل البريد، ولو تعطّلت قاعدة البيانات', async () => {
  for (const DB of [undefined, env.DB]) {
    const sent = [];
    const work = [];
    const [path, init] = filled('callback', { name: 'سالم\n<b>', phone: '0551234567', message: 'أ & ب' });
    const reply = await form(new Request(SITE + path, init), { DB, EMAIL: { send: async (mail) => sent.push(mail) } }, { waitUntil: (task) => work.push(task) });
    await Promise.all(work);
    assert.equal(reply.status, DB ? 201 : 500);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].subject, 'طلب جديد من سالم <b>');
    assert.match(sent[0].html, /سالم<br>&lt;b><br>التفاصيل: أ &amp; ب<br>الجوال: \+966551234567<br>واتساب العميل: https:\/\/wa\.me\/966551234567</);
  }
});

test('كل عنوان قديم يوصل إلى صفحة موجودة', async () => {
  for (const old of file('old-links.txt').trim().split('\n')) {
    const to = await goes(old);
    assert.equal((await open(to)).status, 200, `${old} ← ${to}`);
  }
});

test('الأحياء بطرق كتابتها، وما كان تحت صفحة مدينة', async () => {
  const places = {
    '/riyadh/alab-naria-al-yasmin/': '/projects/riyadh/#al-yasmin',
    '/riyadh/narjis': '/projects/riyadh/#al-narjis',
    '/riyadh/حي-النرجس/': '/projects/riyadh/#al-narjis',
    '/riyadh/الدرعية/': '/riyadh/diriyah-bujairi/',
    '/riyadh/boulevard-world-riyadh/': '/riyadh/boulevard-world/',
    '/riyadh/kafd/index.html': '/riyadh/kafd/',
    '/riyadh/king-fahd/': '/',
    '/riyadh/%D8/': '/',
    '/jeddah/north/': '/jeddah/',
    '/arar/old-page.html': '/arar/',
    '/en/blog/x/': '/en/',
    '/makkah/': '/mecca/',
    '/weddings': '/weddings/',
    '/clients/?utm_source=x': '/projects/?utm_source=x',
  };
  for (const [old, now] of Object.entries(places)) assert.equal(await goes(old), now, old);
});

test('الصفحة وصفحة الخطأ بترويسات الحماية', async () => {
  for (const [path, status] of [['/', 200], ['/kafd-x/', 404], ['/404', 404], ['/404.html', 404]]) {
    const reply = await open(path);
    assert.equal(reply.status, status, path);
    assert.match(reply.headers.get('content-security-policy'), /frame-ancestors 'none'/, path);
    assert.match(await reply.text(), /<h1/, path);
  }
  const { headers } = await open('/assets/fonts/misans-bold.woff2');
  assert.equal(headers.get('cache-control'), 'public, max-age=31536000, immutable');
});

test('ملفات التوثيق بعنوانها الكامل بلا تحويل', async () => {
  for (const name of ['google7846c6d85e1342e8.html', 'googleb5f255513109b8ba.html', '8f4a2c6d9e1b3f7a.txt']) {
    const reply = await open(`/${name}`);
    assert.deepEqual([reply.status, (await reply.text()).trim()], [200, file(`../public/${name}`).trim()], name);
  }
  assert.equal(await goes('/google.html'), 404);
});

test('المقطع كاملاً وجزءاً منه، ولا يُعرض في موقع آخر', async () => {
  const film = async (headers, method = 'GET') => {
    const reply = await open('/assets/video/film.mp4', { method, headers });
    return [reply.status, reply.headers.get('content-range'), await reply.text()];
  };
  const { headers } = await open('/assets/video/film.mp4');
  assert.deepEqual([headers.get('content-type'), headers.get('accept-ranges'), headers.get('content-length')], ['video/mp4', 'bytes', '10']);
  const tag = headers.get('etag');
  assert.deepEqual(await film({}), [200, null, '0123456789']);
  assert.deepEqual(await film({}, 'HEAD'), [200, null, '']);
  assert.deepEqual(await film({ Range: 'bytes=0-1' }), [206, 'bytes 0-1/10', '01']);
  assert.deepEqual(await film({ Range: 'bytes=7-' }), [206, 'bytes 7-9/10', '789']);
  assert.deepEqual(await film({ Range: 'bytes=-3' }), [206, 'bytes 7-9/10', '789']);
  assert.deepEqual(await film({ Range: 'bytes=5-99' }), [206, 'bytes 5-9/10', '56789']);
  assert.deepEqual(await film({ Range: 'bytes=10-' }), [416, 'bytes */10', '']);
  assert.deepEqual(await film({ Range: 'bytes=0-1', 'If-Range': '"old"' }), [200, null, '0123456789']);
  assert.deepEqual(await film({ 'If-None-Match': tag }), [304, null, '']);
  assert.equal((await film({ 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Dest': 'video' }))[0], 403);
  assert.equal((await film({ 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Dest': 'document' }))[0], 200);
  for (const name of ['none.mp4', 'film.txt', 'a/film.mp4']) assert.equal((await open(`/assets/video/${name}`)).status, 404, name);
});
