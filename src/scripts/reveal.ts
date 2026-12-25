/** الوصول إلى قسم من رابطه: يُفتح الطيّ الذي هو فيه، ويقف الزائر عنده فوراً لا بعد تمرير طويل. */
const root = document.documentElement;

function target(): HTMLElement | null {
  try {
    return document.getElementById(decodeURIComponent(location.hash.slice(1)));
  } catch {
    return null; // رابط مكسور الترميز
  }
}
function land(): void {
  target()?.scrollIntoView({ behavior: 'instant' });
}
function open(): boolean {
  let closed = false;
  for (let fold = target()?.closest('details'); fold; fold = fold.parentElement?.closest('details')) {
    closed ||= !fold.open;
    fold.open = true;
  }
  return closed;
}
addEventListener('hashchange', () => open() && land());
// رابط القسم نفسه مرة ثانية لا يغيّر العنوان، والزائر قد يكون أغلق الطيّ
addEventListener('click', ({ target: clicked }) => {
  const link = clicked instanceof Element && clicked.closest('a');
  if (link && link.hash && link.href === location.href && open()) land();
});

open();
if (location.hash) land();
// بعد التحميل تستقر الأماكن. ومن بدأ يتصفح لا يُعاد إلى القسم
let moved = false;
const stop = new AbortController();
for (const sign of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(sign, () => (moved = true), { passive: true, signal: stop.signal });
const ready = (): void => {
  stop.abort();
  if (location.hash && !moved) land();
  root.classList.add('ready');
};
if (document.readyState === 'complete') ready();
else addEventListener('load', ready, { once: true });

export {};
