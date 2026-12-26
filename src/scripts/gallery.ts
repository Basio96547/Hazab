/** معاينة صور المعرض وتصفيتها. */
import { calm } from './calm';

const box = document.querySelector<HTMLDialogElement>('#lightbox');
const image = new Image();
const caption = box?.querySelector('figcaption');
const count = box?.querySelector('[data-count]');
let photos: HTMLElement[] = [];
let current = 0;

function show(index: number): void {
  const photo = photos.at(index % photos.length);
  if (!photo || !caption) return;
  current = photos.indexOf(photo);
  image.src = photo.dataset['photo'] ?? '';
  image.alt = photo.querySelector('img')?.alt ?? '';
  caption.textContent = photo.dataset['caption'] ?? '';
  caption.before(image);
  if (count) count.textContent = `${current + 1} / ${photos.length}`;
}

for (const photo of document.querySelectorAll<HTMLElement>('[data-photo]')) {
  photo.addEventListener('click', () => {
    photos = [...document.querySelectorAll<HTMLElement>('figure:not([hidden]) [data-photo]')];
    show(photos.indexOf(photo));
    box?.showModal();
  });
}

box?.addEventListener('click', ({ target }) => {
  if (!(target instanceof HTMLElement)) return;
  const move = target.dataset['move'];
  if (move) show(current + Number(move));
  else if (target !== image && target !== caption && !count?.parentElement?.contains(target)) box.close();
});
/** أين وقع الإصبع، وإصبعان تكبير لا سحب. السحب يميناً يأتي بالتالية، فهي عن يسار الصفحة العربية. */
let from: Touch | undefined;
box?.addEventListener('touchstart', ({ touches }) => (from = touches.length === 1 ? touches[0] : undefined), { passive: true });
box?.addEventListener('touchend', ({ changedTouches: [to] }) => {
  if (!from || !to) return;
  const across = to.clientX - from.clientX;
  if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(to.clientY - from.clientY)) show(current + Math.sign(across));
}, { passive: true });
box?.addEventListener('keydown', ({ key }) => {
  if (key === 'ArrowRight') show(current - 1);
  if (key === 'ArrowLeft') show(current + 1);
});

for (const group of document.querySelectorAll<HTMLElement>('[data-filters]')) {
  const track = group.parentElement?.querySelector<HTMLElement>('[data-track]');
  const buttons = group.querySelectorAll<HTMLButtonElement>('[data-filter]');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const wanted = button.dataset['filter'];
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      for (const figure of track?.querySelectorAll<HTMLElement>('figure') ?? []) {
        figure.hidden = wanted !== 'all' && figure.dataset['category'] !== wanted;
        if (!figure.hidden && !calm) figure.animate({ opacity: [0, 1], translate: ['0 16px', '0 0'], scale: [0.95, 1] }, { duration: 500, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      }
      track?.scrollTo({ left: 0, behavior: 'instant' });
    });
  }
}
