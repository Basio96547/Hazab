import company from '../src/content/company.json' with { type: 'json' };
import { phone } from '../src/lib/phone.ts';

interface Field {
  name: string;
  column: string;
  label: string;
  min?: number;
  max: number;
}

const FORMS: Record<string, { table: string; subject: string; fields: Field[] }> = {
  '/api/callback': {
    table: 'callback_requests',
    subject: 'طلب جديد من',
    fields: [
      { name: 'name', column: 'name', label: 'الاسم', min: 2, max: 60 },
      { name: 'occasion', column: 'occasion', label: 'المناسبة', max: 100 },
      { name: 'preferredDate', column: 'preferred_date', label: 'التاريخ', max: 40 },
      { name: 'message', column: 'message', label: 'التفاصيل', max: 500 },
    ],
  },
  '/api/subscribe': { table: 'subscribers', subject: 'مشترك جديد في تنبيه الموسم', fields: [] },
};
/** طلبات الشبكة الواحدة في 24 ساعة */
const LIMIT = 5;

const answer = (status: number, error?: string): Response =>
  Response.json(error ? { error } : { ok: true }, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

/** يحفظ النموذج في قاعدة البيانات، ويرسله إلى بريد الفريق. */
export async function form(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const kind = FORMS[url.pathname];
  if (!kind) return answer(404, 'العنوان غير موجود');
  if (request.method !== 'POST') return answer(405, 'الطلب بالنموذج فقط');
  // المتصفح يكتب من أي موقع خرج الطلب، ولا يستطيع موقع آخر تزويره
  if (request.headers.get('Origin') !== url.origin) return answer(403, 'طلب مرفوض');

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return answer(400, 'طلب غير صالح');
  const read = (name: string): string => {
    const value = (body as Record<string, unknown>)[name];
    // النموذج يرسل السطر الجديد حرفين، والمتصفح يعدّه في حدّ الخانة حرفاً
    return typeof value === 'string' ? value.replaceAll('\r\n', '\n').trim() : '';
  };

  // خانة مخفية لا يملؤها إلا برنامج
  if (read('website')) return answer(400, 'طلب مرفوض');
  const number = phone(read('phone'));
  if (!number) return answer(400, 'رقم الجوال غير صالح');
  const fields = kind.fields.map((field) => ({ ...field, value: read(field.name) }));
  const wrong = fields.find(({ value, min = 0, max }) => value.length < min || value.length > max);
  if (wrong) return answer(400, `تأكد من خانة ${wrong.label}`);

  const from = await network(request, env);
  const columns = ['ip_hash', 'phone', ...fields.map(({ column }) => column)];
  const values = [from, number, ...fields.map(({ value }) => value || null)];
  let saved = false;
  try {
    // المشترك من قبل يرى الجواب نفسه، فلا يكشف النموذج من في القائمة
    if (kind.table === 'subscribers' && (await env.DB.prepare('SELECT 1 FROM subscribers WHERE phone = ?').bind(number).first())) return answer(201);
    // العدّ والحفظ جملة واحدة، فلا تتجاوز الحدّ طلبات تصل معاً
    const row = await env.DB.prepare(
      `INSERT INTO ${kind.table} (${columns.join(', ')}) SELECT ${columns.map((_, index) => `?${index + 1}`).join(', ')}
       WHERE (SELECT COUNT(*) FROM ${kind.table} WHERE ip_hash = ?1 AND created_at > datetime('now', '-1 day')) < ${LIMIT} RETURNING id`,
    )
      .bind(...values)
      .first();
    if (!row) return answer(429, 'وصلتنا منك طلبات كثيرة اليوم');
    saved = true;
  } catch (error) {
    console.error('save', kind.table, error);
  }
  // يُرسل ولو تعطّلت قاعدة البيانات، فلا يضيع الطلب
  ctx.waitUntil(mail(env, `${kind.subject} ${fields[0]?.value ?? ''}`, number, fields));
  return saved ? answer(201) : answer(500, 'تعذّر الحفظ في الموقع');
}

async function mail(env: Env, title: string, number: string, fields: { label: string; value: string }[]): Promise<void> {
  const text = [
    ...fields.filter(({ value }) => value).map(({ label, value }) => `${label}: ${value}`),
    `الجوال: ${number}`,
    `واتساب العميل: https://wa.me/${number.replace('+', '')}`,
  ].join('\n');
  const html = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('\n', '<br>');
  try {
    await env.EMAIL.send({
      to: company.email,
      from: { email: 'requests@saudi-fireworks.com', name: 'موقع هضاب' },
      // سطر جديد داخل العنوان يرفض الرسالة كلها
      subject: title.replace(/[\s\p{Cc}]+/gu, ' ').trim(),
      text,
      html: `<div dir="rtl" style="font-size:16px;line-height:1.8">${html}</div>`,
    });
  } catch (error) {
    console.error('mail', error);
  }
}

/** بصمة شبكة الزائر لعدّ طلباتها، ولا يُحفظ عنوانها. بلا عنوان أو بلا سر لا يُعدّ الطلب، ويُحفظ. */
async function network(request: Request, env: Env): Promise<string | null> {
  const address = request.headers.get('CF-Connecting-IP');
  if (!address || !env.IP_HASH_SECRET) return null;
  const bytes = (text: string) => new TextEncoder().encode(text);
  const key = await crypto.subtle.importKey('raw', bytes(env.IP_HASH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes(household(address)))).toHex().slice(0, 32);
}

/** عنوان IPv6 يتبدّل نصفه الثاني في الجهاز نفسه، فيُعدّ البيت بنصفه الأول. */
function household(address: string): string {
  if (!address.includes(':')) return address;
  const [start = '', end] = address.split('::');
  const groups = start.split(':');
  const rest = end === undefined ? [] : end.split(':');
  return [...groups, ...Array<string>(Math.max(8 - groups.length - rest.length, 0)).fill('0'), ...rest].slice(0, 4).join(':');
}
