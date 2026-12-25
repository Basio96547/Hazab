/** رابط إلى قسم داخل طيّ مغلق يفتح الطيّ أولاً. */
function reveal(): void {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target) return;
  let closed = false;
  for (let fold = target.closest('details'); fold; fold = fold.parentElement?.closest('details') ?? null) {
    closed ||= !fold.open;
    fold.open = true;
  }
  if (closed) target.scrollIntoView({ behavior: 'instant' });
}
addEventListener('hashchange', reveal);
reveal();

export {};
