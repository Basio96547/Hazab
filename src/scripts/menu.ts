/** الشريط العلوي: خلفيته عند التمرير، وقائمة الجوال، ومجموعتا الروابط على الحاسوب. */
const header = document.querySelector<HTMLElement>('body > header');
const menu = document.getElementById('menu');
const behind = document.querySelectorAll('body > :is(main, footer, aside)');

const moved = (): void => void header?.toggleAttribute('data-moved', scrollY > 40);
addEventListener('scroll', moved, { passive: true });
moved();

/** متصفح بلا popover (آيفون قبل iOS 17): يقوم الصنف open مقامه، ويصل الحدث نفسه إلى ما بعده. */
const old = !('popover' in HTMLElement.prototype);
const lists = document.querySelectorAll<HTMLElement>('[popover]');
const isShown = (list: HTMLElement): boolean => list.matches(old ? '.open' : ':popover-open');
const isOpen = (event: Event): boolean => (event as ToggleEvent).newState === 'open';

function close(list: HTMLElement): void {
  if (!isShown(list)) return;
  if (old) turn(list, false);
  else list.hidePopover();
}
function turn(list: HTMLElement, open: boolean): void {
  list.classList.toggle('open', open);
  document.querySelector(`[popovertarget="${list.id}"]`)?.setAttribute('aria-expanded', String(open));
  list.dispatchEvent(Object.assign(new Event('toggle'), { newState: open ? 'open' : 'closed' }));
}
if (old) {
  addEventListener('click', ({ target }) => {
    if (!(target instanceof Element)) return;
    const wanted = target.closest('[popovertarget]')?.getAttribute('popovertarget');
    for (const list of lists) {
      if (list.id === wanted) turn(list, !isShown(list));
      else if (!list.contains(target)) close(list);
    }
  });
  addEventListener('keydown', ({ key }) => key === 'Escape' && lists.forEach(close));
}

menu?.addEventListener('toggle', (event) => {
  // ما خلف القائمة المفتوحة لا يصله مفتاح التنقل
  if (event.target === menu) for (const element of behind) element.toggleAttribute('inert', isOpen(event));
});
menu?.addEventListener('click', ({ target }) => target instanceof Element && target.closest('a') && close(menu));
matchMedia('(min-width: 72rem)').addEventListener('change', () => menu && close(menu));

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

/** في الرئيسية يُعلَّم رابط القسم الذي أمام الزائر. وصفحة معلَّمة في القائمة يكفيها اسمها. */
const folder = (path: string): string => path.replace(/index\.html$/, '');
const marked = menu?.querySelector('[aria-current="true"]');
const spots = new Map<Element, HTMLAnchorElement[]>();
for (const link of menu?.querySelectorAll<HTMLAnchorElement>('a[href*="#"]') ?? []) {
  const place = folder(link.pathname) === folder(location.pathname) && document.getElementById(link.hash.slice(1));
  if (place && !marked) spots.set(place, [...(spots.get(place) ?? []), link]);
}
const inView = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    for (const link of spots.get(target) ?? []) {
      if (isIntersecting) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }
}, { rootMargin: '-35% 0px -60%' });
for (const place of spots.keys()) inView.observe(place);

export {};
