/** الشريط العلوي: خلفيته عند التمرير، وقائمة الجوال، ومجموعتا الروابط على الحاسوب. */
const header = document.querySelector<HTMLElement>('body > header');
const menu = document.getElementById('menu');
const behind = document.querySelectorAll('body > :is(main, footer, aside)');

const moved = (): void => void header?.toggleAttribute('data-moved', scrollY > 40);
addEventListener('scroll', moved, { passive: true });
moved();

const isOpen = (event: Event): boolean => (event as ToggleEvent).newState === 'open';

menu?.addEventListener('toggle', (event) => {
  // ما خلف القائمة المفتوحة لا يصله مفتاح التنقل
  if (event.target === menu) for (const element of behind) element.toggleAttribute('inert', isOpen(event));
});
menu?.addEventListener('click', ({ target }) => {
  if (target instanceof Element && target.closest('a') && menu.matches(':popover-open')) menu.hidePopover();
});
matchMedia('(min-width: 72rem)').addEventListener('change', () => menu?.matches(':popover-open') && menu.hidePopover());

for (const list of document.querySelectorAll<HTMLElement>('[data-more]')) {
  list.addEventListener('toggle', (event) => {
    const button = list.previousElementSibling;
    if (!isOpen(event) || !button) return;
    const { left, right, bottom } = button.getBoundingClientRect();
    const start = getComputedStyle(list).direction === 'rtl' ? right - list.offsetWidth : left;
    list.style.top = `${bottom + 8}px`;
    list.style.left = `${Math.max(8, Math.min(start, innerWidth - list.offsetWidth - 8))}px`;
  });
}

/** في الرئيسية يُعلَّم رابط القسم الذي أمام الزائر. */
const folder = (path: string): string => path.replace(/index\.html$/, '');
const spots = new Map<Element, HTMLAnchorElement>();
for (const link of menu?.querySelectorAll<HTMLAnchorElement>('a[href*="#"]') ?? []) {
  const place = folder(link.pathname) === folder(location.pathname) && document.getElementById(link.hash.slice(1));
  if (place) spots.set(place, link);
}
const inView = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) spots.get(target)?.setAttribute('aria-current', 'true');
    else spots.get(target)?.removeAttribute('aria-current');
  }
}, { rootMargin: '-35% 0px -60%' });
for (const place of spots.keys()) inView.observe(place);

export {};
