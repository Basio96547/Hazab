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
matchMedia('(min-width: 80rem)').addEventListener('change', () => menu?.matches(':popover-open') && menu.hidePopover());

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

export {};
