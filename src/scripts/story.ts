/** تشغيل «الحالة»: تتقدم مع امتلاء شريطها، وتقف ما دام الإصبع عليها، وتُغلق بعد آخرها أو بالسحب إلى أسفل. */
const box = document.querySelector<HTMLDialogElement>('#story');
const nudge = document.querySelector<HTMLElement>('[data-story-nudge]');

if (box) {
  const slides = [...box.querySelectorAll('figure')];
  const bars = [...box.querySelectorAll('.bars i')];
  const frame = box.querySelector<HTMLElement>('[data-story-frame]');
  const key = box.dataset['story'] ?? '';
  let current = 0;

  const watched = (): void => {
    document.documentElement.classList.add('watched');
    if (nudge) nudge.hidden = true;
    try {
      localStorage.setItem(key, '1');
    } catch {
      // تصفح خاص بلا تخزين: يعود التنبيه في الزيارة القادمة فقط
    }
  };
  /** أسباب الوقوف الآن: صورة لم تصل، أو إصبع عليها، أو تبويب مخفي */
  const holds = new Set<string>();
  const hold = (reason: string, on: boolean): void => {
    holds[on ? 'add' : 'delete'](reason);
    box.toggleAttribute('data-hold', holds.size > 0);
  };

  const show = (index: number): void => {
    current = index;
    slides.forEach((slide, at) => slide.toggleAttribute('data-now', at === index));
    bars.forEach((bar, at) => {
      bar.toggleAttribute('data-done', at < index);
      bar.toggleAttribute('data-now', at === index);
    });
    const image = slides[index]?.querySelector<HTMLImageElement>('img:last-child');
    // الشريط ينتظر وصول الصورة، والتي بعدها تُطلب من الآن
    hold('photo', image?.complete === false);
    for (const end of ['load', 'error']) image?.addEventListener(end, () => current === index && hold('photo', false), { once: true });
    for (const next of slides[index + 1]?.querySelectorAll('img') ?? []) next.loading = 'eager';
  };
  const move = (by: number, close: boolean): void => {
    if (slides[current + by]) show(current + by);
    else if (by > 0 && close) box.close();
  };

  for (const opener of document.querySelectorAll('[data-story-open]')) {
    opener.addEventListener('click', () => {
      const { left, top, width, height } = opener.getBoundingClientRect();
      box.style.setProperty('--dx', `${left + width / 2 - innerWidth / 2}px`);
      box.style.setProperty('--dy', `${top + height / 2 - innerHeight / 2}px`);
      show(0);
      box.showModal();
      watched();
    });
  }
  nudge?.querySelector('[data-story-dismiss]')?.addEventListener('click', watched);
  if (nudge && !document.documentElement.classList.contains('watched')) window.setTimeout(() => (nudge.hidden = document.documentElement.classList.contains('watched')), 1200);

  bars.forEach((bar) => bar.addEventListener('animationend', () => move(1, true)));
  box.addEventListener('click', ({ target }) => {
    if (!(target instanceof Element)) return;
    const step = target.closest<HTMLElement>('[data-story-step]')?.dataset['storyStep'];
    if (step) move(Number(step), false);
    else if (target === box || target.closest('[data-story-close]')) box.close();
  });
  box.addEventListener('keydown', ({ key: pressed }) => {
    const next = getComputedStyle(box).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    if (pressed.startsWith('Arrow')) move(pressed === next ? 1 : pressed === 'ArrowLeft' || pressed === 'ArrowRight' ? -1 : 0, false);
  });
  document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));

  let from: { x: number; y: number; at: number } | undefined;
  frame?.addEventListener('pointerdown', ({ target, clientX: x, clientY: y, timeStamp: at }) => {
    if (target instanceof Element && target.closest('button')) return;
    from = { x, y, at };
    hold('finger', true);
  });
  addEventListener('pointermove', ({ clientY }) => {
    const pull = from ? clientY - from.y : 0;
    if (pull > 8) box.style.setProperty('--pull', String(pull));
    box.toggleAttribute('data-pulled', pull > 8);
  });
  const release = (event: PointerEvent): void => {
    if (!from) return;
    box.removeAttribute('data-pulled');
    const { x, y, at } = from;
    from = undefined;
    hold('finger', false);
    if (event.clientY - y > 80) box.close();
    else if (event.type === 'pointerup' && event.timeStamp - at < 260 && Math.hypot(event.clientX - x, event.clientY - y) < 12) {
      const { left, width } = frame?.getBoundingClientRect() ?? { left: 0, width: 1 };
      const across = (event.clientX - left) / width;
      move((getComputedStyle(box).direction === 'rtl' ? 1 - across : across) < 1 / 3 ? -1 : 1, true);
    }
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
}

export {};
