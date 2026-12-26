import { calm } from './calm';

/**
 * ما تحت أول الشاشة يظهر حين يدخلها، ويعود إلى الخفاء بعد خروجه كله، فتتكرر الحركة كلما رجع الزائر.
 * ما كان ظاهراً عند الفتح لا يُخفى أبداً. `each`: بطاقات متجاورة تتوالى. `lines`: أسطر العنوان تتوالى.
 */
const waiting = [...document.querySelectorAll<HTMLElement>('[data-appear]')].filter(
  (element) => !calm && element.getBoundingClientRect().top > innerHeight,
);

const enter = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting, intersectionRatio, intersectionRect } of entries) {
    // قسم أطول من الشاشة قد لا يبلغ النسبة أبداً، فيكفيه ربع الشاشة. ولهذا النسب الصغيرة تحت
    if (isIntersecting && (intersectionRatio >= 0.12 || intersectionRect.height > innerHeight / 4)) target.classList.replace('waits', 'shows');
  }
}, { rootMargin: '0px 0px -8%', threshold: [0, 0.01, 0.02, 0.04, 0.06, 0.08, 0.12] });

const leave = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) if (!isIntersecting) target.classList.replace('shows', 'waits');
});

for (const element of waiting) {
  element.classList.add('waits');
  if (element.dataset['appear'] === 'each') element.style.setProperty('--i', String(Math.min(5, [...(element.parentElement?.children ?? [])].indexOf(element))));
  enter.observe(element);
  leave.observe(element);
}
