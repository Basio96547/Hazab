import company from '../content/company.json';
import navigation from '../content/navigation.json';

export { company };

/** رابط واتساب، ومعه رسالة جاهزة إن وُجدت. */
export function whatsapp(message?: string): string {
  const base = `https://wa.me/${company.phone.replace('+', '')}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** كلمات القائمة والتذييل بلغة الصفحة. */
export const words = (lang?: 'en') => navigation[lang ?? 'ar'];

/** سمات رابط محادثة: نافذة جديدة فلا يضيع الموقع على من يفتحه من حاسوب، ورسالة جاهزة دائماً. */
export const chat = (message = words().hello) => ({ href: whatsapp(message), target: '_blank', rel: 'noopener nofollow' });
