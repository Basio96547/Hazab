/**
 * فيديو الختام خلف الورق: يُحمَّل حين يقترب الزائر من آخر الصفحة، ويعمل ما دام في الورق ثقب (stage.ts).
 * يُنزَّل كاملاً ثم يُشغَّل: Safari يرفض مقطعاً من خادم لا يرسله أجزاءً.
 */
const section = document.querySelector<HTMLElement>('[data-finale]');
const video = section?.querySelector('video');
const { connection } = navigator as Navigator & { connection?: { effectiveType?: string } };

async function load(film: HTMLVideoElement): Promise<void> {
  const answer = await fetch(film.dataset[innerWidth < innerHeight ? 'tall' : 'wide'] ?? '');
  if (!answer.ok) return;
  film.src = URL.createObjectURL(await answer.blob());
  play(film);
}

function play(film: HTMLVideoElement): void {
  // قد يمنع المتصفح التشغيل (وضع توفير الطاقة)، فتبقى صورة الليل
  if (film.src && section?.hasAttribute('data-open')) film.play().catch(() => {});
}

if (section && video && document.documentElement.classList.contains('live')) {
  section.addEventListener('powder:open', (event) => {
    section.toggleAttribute('data-open', (event as CustomEvent<boolean>).detail);
    if (section.hasAttribute('data-open')) play(video);
    else video.pause();
  });
  // شبكة 3G: تكفي صورة الليل
  if (!connection?.effectiveType?.includes('3g')) {
    const near = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      near.disconnect();
      load(video).catch(() => {});
    }, { rootMargin: '150% 0px' });
    near.observe(section);
  }
}

export {};
