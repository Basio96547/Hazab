/** القائمة تُغلق بعد اختيار رابط، والمجموعة المفتوحة تُغلق بالضغط خارجها أو بـEsc. */
const menu = document.getElementById('menu');

function closeGroups(except?: Element | null): void {
  for (const group of menu?.querySelectorAll<HTMLDetailsElement>('details[open]') ?? []) {
    if (group !== except) group.open = false;
  }
}

menu?.addEventListener('click', ({ target }) => {
  if (!(target instanceof Element) || !target.closest('a')) return;
  closeGroups();
  if (menu.matches(':popover-open')) menu.hidePopover();
});
document.addEventListener('click', ({ target }) => {
  closeGroups(target instanceof Element ? target.closest('details') : null);
});
document.addEventListener('keydown', ({ key }) => {
  if (key === 'Escape') closeGroups();
});

export {};
