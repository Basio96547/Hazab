/** معاينة صور المعرض وتصفيتها. */
const box = document.querySelector<HTMLDialogElement>('#lightbox');
const image = new Image();
const caption = box?.querySelector('figcaption');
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
}

for (const photo of document.querySelectorAll<HTMLElement>('[data-photo]')) {
  photo.addEventListener('click', () => {
    const track = photo.closest('[data-track]');
    photos = [...(track?.querySelectorAll<HTMLElement>('figure:not([hidden]) [data-photo]') ?? [photo])];
    show(photos.indexOf(photo));
    box?.showModal();
  });
}

box?.addEventListener('click', ({ target }) => {
  if (!(target instanceof HTMLElement)) return;
  const move = target.dataset['move'];
  if (move) show(current + Number(move));
  else if (target !== image && target !== caption) box.close();
});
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
      }
      track?.scrollTo({ left: 0, behavior: 'instant' });
    });
  }
}

export {};
