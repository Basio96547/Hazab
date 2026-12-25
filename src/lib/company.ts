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
