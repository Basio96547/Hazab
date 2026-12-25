/**
 * زر EN في صفحة لا نسخة إنجليزية لها: تترجمها أداة Google في مكانها، وتبقى بقية الصفحات مترجمة حتى يعيدها
 * الزائر إلى العربية. الأداة تقرأ اختياره من `googtrans`، ولا يُحمَّل منها شيء قبل أن يختار.
 */
interface Google {
  translate: { TranslateElement: new (options: object, place: string) => unknown };
}
const page = window as unknown as { google?: Google; translatorReady?: () => void };
const button = document.querySelector<HTMLButtonElement>('[data-translate]');
const translated = /googtrans=(?:\/|%2F)ar(?:\/|%2F)en/i.test(document.cookie);

function load(): void {
  const place = Object.assign(document.createElement('div'), { id: 'translator' });
  const script = Object.assign(document.createElement('script'), { src: 'https://translate.google.com/translate_a/element.js?cb=translatorReady', async: true });
  page.translatorReady = () => {
    if (page.google) new page.google.translate.TranslateElement({ pageLanguage: 'ar', includedLanguages: 'en', autoDisplay: false }, place.id);
    // الاختيار المحفوظ لا يكفي الأداة أحياناً، فتُختار اللغة من قائمتها أيضاً
    for (const wait of [800, 2500]) window.setTimeout(choose, wait);
  };
  document.body.append(place, script);
}
function choose(): void {
  const list = document.querySelector<HTMLSelectElement>('.goog-te-combo');
  if (!list || list.value === 'en') return;
  list.value = 'en';
  list.dispatchEvent(new Event('change', { bubbles: true }));
}

button?.addEventListener('click', () => {
  // قد تحفظ الأداة الاختيار باسم النطاق أيضاً، فيُمحى الاثنان
  if (translated) for (const domain of ['', `;domain=${location.hostname}`]) document.cookie = `googtrans=;path=/;max-age=0${domain}`;
  else document.cookie = `googtrans=/ar/en;path=/;max-age=${365 * 86_400}`;
  location.reload();
});

if (button && translated) {
  const [text, name] = [button.dataset['back'] ?? '', button.dataset['backName'] ?? ''];
  button.firstElementChild?.replaceChildren(text);
  button.lang = 'ar';
  button.ariaLabel = name;
  load();
}

export {};
