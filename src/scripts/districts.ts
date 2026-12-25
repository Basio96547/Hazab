/** بحث الأحياء: يطابق الاسم مع تجاهل الهمزات والتشكيل، ويخفي الجهة الخالية. */
const input = document.querySelector<HTMLInputElement>('[data-district-search]');
const none = document.querySelector<HTMLElement>('[data-district-none]');
const areas = [...document.querySelectorAll<HTMLElement>('[data-district-area]')];

const simple = (text: string): string =>
  text.normalize('NFKD').replace(/[\u064B-\u065F\u0640\u0654\u0655]/g, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

input?.addEventListener('input', () => {
  const wanted = simple(input.value);
  let found = 0;
  for (const area of areas) {
    let inArea = 0;
    for (const place of area.querySelectorAll<HTMLElement>('[data-district]')) {
      place.hidden = !simple(place.dataset['district'] ?? '').includes(wanted);
      if (!place.hidden) inArea += 1;
    }
    area.hidden = inArea === 0;
    found += inArea;
  }
  if (none) none.hidden = found > 0;
});

export {};
