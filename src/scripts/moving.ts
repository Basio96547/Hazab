/** كل حركة متكررة تقف حين تخرج من الشاشة، وتعود حين يرجع إليها الزائر. */
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (target instanceof HTMLElement) target.dataset['moving'] = isIntersecting ? 'on' : 'off';
  }
});
for (const element of document.querySelectorAll('[data-moving]')) observer.observe(element);

export {};
