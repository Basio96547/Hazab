/** يُعلَّم في الفهرس القسم الذي يقرأه الزائر: آخر عنوان صعد فوق ثلث الشاشة. */
const links = [...document.querySelectorAll<HTMLAnchorElement>('nav[aria-labelledby="contents"] a')];
const parts = links.map((link) => ({ link, title: document.getElementById(link.hash.slice(1)) }));
let waiting = false;

function mark(): void {
  waiting = false;
  const now = parts.findLast(({ title }) => title && title.getBoundingClientRect().top <= innerHeight * 0.3);
  for (const { link } of parts) {
    if (link === now?.link) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}
const queue = (): void => {
  if (!waiting) requestAnimationFrame(mark);
  waiting = true;
};
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue, { passive: true });
queue();

export {};
