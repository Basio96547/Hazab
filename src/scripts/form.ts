/**
 * نموذجا صفحة التواصل. `data-save` عنوان الحفظ، و`data-chat` أول رسالة واتساب إن كان النموذج يفتحه:
 * سطورها من الحقول التي عليها `data-line`.
 */
import { phone } from '../lib/phone';
import { count } from './count';

const text = (field: HTMLInputElement | HTMLTextAreaElement): string => (field.type === 'tel' ? phone(field.value) : null) ?? field.value.trim();

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-save]')) {
  const status = form.querySelector<HTMLElement>('[role="status"]');
  const button = form.querySelector('button');
  const { save = '', chat, done = '' } = form.dataset;
  const number = form.querySelector<HTMLInputElement>('[type="tel"]');
  /** سبب الرفض تحت الحقل نفسه: الصفحة تصعد إليه، وسطر الحالة يبقى تحت الشاشة */
  const wrong = number?.nextElementSibling?.matches('[data-wrong]') ? number.nextElementSibling : null;
  let busy = false;

  const say = (message: string, link?: string, failed = false): void => {
    if (!status) return;
    status.toggleAttribute('data-wrong', failed);
    status.textContent = message;
    if (!link) return;
    // متصفح سناب أو انستقرام قد يمنع الفتح التلقائي، فالرابط يبقى تحت الرسالة
    const open = Object.assign(document.createElement('a'), { href: link, target: '_blank', rel: 'noopener nofollow', textContent: 'افتح واتساب' });
    status.append(document.createElement('br'), open);
  };
  const post = async (): Promise<string | undefined> => {
    try {
      const reply = await fetch(save, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        keepalive: true, // يكتمل وإن انتقل الجوال إلى تطبيق واتساب
      });
      const body = (await reply.json().catch(() => ({}))) as { error?: string };
      return reply.ok ? undefined : (body.error ?? 'تعذّر الحفظ في الموقع');
    } catch {
      return 'تعذّر الاتصال بالموقع';
    }
  };

  number?.addEventListener('input', () => {
    number.ariaInvalid = null;
    wrong?.toggleAttribute('hidden', true);
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    if (number && !phone(number.value)) {
      if (wrong) wrong.toggleAttribute('hidden', false);
      else say('رقم الجوال غير صالح', undefined, true);
      number.ariaInvalid = 'true';
      number.focus();
      return;
    }
    let link: string | undefined;
    if (chat) {
      const lines = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-line]')].filter((field) => text(field)).map((field) => `${field.dataset['line']}: ${text(field)}`);
      link = `${form.action}?text=${encodeURIComponent([chat, ...lines].join('\n'))}`;
      // داخل ضغطة الزائر نفسها، وإلا منعه Safari كنافذة منبثقة
      open(link, '_blank', 'noopener');
      count('whatsapp_click');
    }
    // لا `disabled`: يُسقط التركيز عن الزر فيضيع مكان من يستعمل لوحة المفاتيح
    busy = true;
    button?.setAttribute('aria-disabled', 'true');
    say('جاري الإرسال...', link);
    const problem = await post();
    say(problem ? `${problem.replace(/[.،\s]+$/, '')}. ${chat ? 'أرسل طلبك من واتساب ويوصلنا.' : 'حاول مرة أخرى.'}` : done, link, Boolean(problem));
    if (!problem) form.reset();
    busy = false;
    button?.removeAttribute('aria-disabled');
  });
}
