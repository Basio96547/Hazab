import company from '../content/company.json';

export { company };

/** رابط واتساب، ومعه رسالة جاهزة إن وُجدت. */
export function whatsapp(message?: string): string {
  const base = `https://wa.me/${company.phone.replace('+', '')}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const address = `${company.address.street}، ${company.address.city} ${company.address.postalCode}، ${company.address.country}`;
