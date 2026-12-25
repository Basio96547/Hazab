/**
 * بحث فوري في قائمة ظاهرة أصلاً: يتجاهل الهمزات والتشكيل والفرق بين التاء والهاء، ويخفي المجموعة
 * الخالية. `data-finder` يجمع الحقل والقائمة، وكل عنصر فيها كلماته في `data-words`، وفي `<template>`
 * ما يُقال حين لا يوجد شيء، وفي `data-count` كم بقي.
 */
const simple = (text: string): string =>
  text.normalize('NFKD').toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();

for (const finder of document.querySelectorAll<HTMLElement>('[data-finder]')) {
  const input = finder.querySelector('input');
  const none = finder.querySelector<HTMLTemplateElement>('template');
  const note = none?.content.firstElementChild;
  const count = finder.querySelector('[data-count]');
  const jump = finder.querySelector<HTMLElement>('[data-jump]');
  const groups = finder.querySelectorAll<HTMLElement>('[data-group]');
  const items = [...finder.querySelectorAll<HTMLElement>('[data-words]')].map((item) => ({ item, words: simple(item.dataset['words'] ?? '') }));

  input?.addEventListener('input', () => {
    const wanted = simple(input.value);
    for (const { item, words } of items) item.hidden = !words.includes(wanted);
    for (const group of groups) group.hidden = !group.querySelector('[data-words]:not([hidden])');
    const found = items.filter(({ item }) => !item.hidden).length;
    if (count) count.textContent = wanted && `${found} من ${items.length}`;
    // روابط القفز تشير إلى عناوين قد يخفيها البحث
    if (jump) jump.hidden = wanted !== '';
    if (found) note?.remove();
    else if (note) none?.after(note);
  });
}

export {};
