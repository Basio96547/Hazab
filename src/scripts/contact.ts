/** الزران العائمان يختفيان ما دام في الشاشة زر حجز من الصفحة نفسها. */
const buttons = document.querySelector('[data-contact]');
const shown = new Set<Element>();
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) shown[isIntersecting ? 'add' : 'delete'](target);
  buttons?.toggleAttribute('data-away', shown.size > 0);
}, { threshold: 0.35 });
for (const place of document.querySelectorAll('[data-booking]')) observer.observe(place);

export {};
