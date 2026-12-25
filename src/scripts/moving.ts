/** كل حركة متكررة تقف حين تخرج من الشاشة، وتعود حين يرجع إليها الزائر. */
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (target instanceof HTMLElement) target.dataset['moving'] = isIntersecting ? 'on' : 'off';
  }
});
for (const element of document.querySelectorAll<HTMLElement>('[data-moving]')) {
  observer.observe(element);
  // شريط بلا زر إيقاف: لمسة توقفه ولمسة تكمله، والفأرة توقفه بالمرور
  if (element.tabIndex === 0) element.addEventListener('pointerup', ({ pointerType }) => void (pointerType === 'mouse' || element.toggleAttribute('data-held')));
}

export {};
