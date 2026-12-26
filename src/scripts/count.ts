/** إحصاءات جوجل، وضغطات التواصل. على الموقع الحقيقي وحده: نسخة المتابعة والتجربة لا تدخلان أرقام الزوار. */
const CONTACT = { 'https://wa.me/': 'whatsapp_click', 'tel:': 'phone_click', 'mailto:': 'email_click' };
const real = location.hostname === 'saudi-fireworks.com';
const events: object[] = [];

export function count(event: string): void {
  if (real) events.push({ event, page_path: location.pathname });
}

if (real) {
  Object.assign(window, { dataLayer: events });
  events.push({ event: 'gtm.js', 'gtm.start': Date.now() });
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtm.js?id=GTM-KDZWWLM6' }));
  document.addEventListener('click', ({ target }) => {
    const { href = '' } = (target instanceof Element && target.closest('a')) || {};
    for (const [start, event] of Object.entries(CONTACT)) if (href.startsWith(start)) count(event);
  });
}
