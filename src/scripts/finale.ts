import { calm } from './calm';

/** فيديو الختام: لا يُحمَّل إلا حين يقترب الزائر منه، ولا لمن قلّل الحركة أو وفّر البيانات. */
const video = document.querySelector<HTMLVideoElement>('video[data-finale]');

if (video && !calm) {
  new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) {
        video.pause();
        return;
      }
      if (!video.src) video.src = video.dataset[innerWidth < innerHeight ? 'tall' : 'wide'] ?? '';
      // قد يمنع المتصفح التشغيل (وضع توفير الطاقة)، فتبقى الصورة الساكنة خلفه
      video.play().catch(() => {});
    },
    { rootMargin: '40% 0px' },
  ).observe(video);
}
