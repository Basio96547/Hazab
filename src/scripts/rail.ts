const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** مهلة كل تقدّم، وما ينتظره بعد أن يلمس الزائر الشريط */
const PAUSE = 2600;
const AFTER_TOUCH = 7000;

/** شريط أفقي: أزراره وخط تقدّمه وتقدّمه وحده. السحب والمحاذاة من المتصفح نفسه. */
class ScrollRail extends HTMLElement {
  #track: HTMLElement | null = null;
  #timer = 0;
  #until = 0;
  /** أسباب الوقوف الآن. فارغة: يتقدم */
  readonly #holds = new Set(['away']);

  connectedCallback(): void {
    const track = (this.#track = this.querySelector<HTMLElement>('[data-track]'));
    if (!track) return;
    track.addEventListener('scroll', () => this.#refresh(), { passive: true });
    new ResizeObserver(() => this.#refresh()).observe(track);
    // إخفاء بطاقات بالتصفية يغيّر الطول بلا تغيير في مقاس الشريط
    new MutationObserver(() => this.#refresh()).observe(track, { subtree: true, attributeFilter: ['hidden'] });

    const seen = new IntersectionObserver((entries) => {
      for (const { target, intersectionRatio } of entries) target.toggleAttribute('data-seen', intersectionRatio >= 0.6);
      track.toggleAttribute('data-ready', true);
    }, { root: track, threshold: [0, 0.6, 1] });
    for (const card of track.children) seen.observe(card);

    for (const button of this.querySelectorAll<HTMLButtonElement>('[data-step]')) {
      button.addEventListener('click', () => {
        if (button.ariaDisabled === 'true') return;
        this.#touched();
        this.#go(Number(button.dataset['step']));
      });
    }
    this.#playAlone(track);
  }

  #playAlone(track: HTMLElement): void {
    const play = this.querySelector<HTMLButtonElement>('[data-play]');
    if (!play) return;
    play.hidden = still;
    if (still) return;
    play.addEventListener('click', () => {
      const stopped = play.ariaPressed !== 'true';
      play.ariaPressed = String(stopped);
      this.#until = 0;
      this.#hold('button', stopped);
    });
    track.addEventListener('pointerdown', () => this.#touched(), { passive: true });
    this.addEventListener('pointerenter', ({ pointerType }) => pointerType === 'mouse' && this.#hold('mouse', true));
    this.addEventListener('pointerleave', () => this.#hold('mouse', false));
    this.addEventListener('focusin', ({ target }) => target instanceof Element && target.matches(':focus-visible') && this.#hold('focus', true));
    this.addEventListener('focusout', ({ relatedTarget }) => this.contains(relatedTarget as Node | null) || this.#hold('focus', false));
    document.addEventListener('visibilitychange', () => this.#hold('hidden', document.hidden));
    new IntersectionObserver(([entry]) => this.#hold('away', !entry?.isIntersecting), { threshold: 0.35 }).observe(this);
  }

  #hold(reason: string, on: boolean): void {
    this.#holds[on ? 'add' : 'delete'](reason);
    this.#count();
  }

  #touched(): void {
    this.#until = Date.now() + AFTER_TOUCH;
    this.#count();
  }

  #count(): void {
    clearTimeout(this.#timer);
    this.removeAttribute('data-counting');
    if (this.#holds.size) return;
    const wait = Math.max(PAUSE, this.#until - Date.now());
    this.style.setProperty('--wait', `${wait}ms`);
    // قراءة المقاس بين حذف السمة وإعادتها تبدأ الحلقة من أولها
    void this.offsetWidth;
    this.toggleAttribute('data-counting', true);
    this.#timer = window.setTimeout(() => {
      const { at, rest } = this.#place;
      if (at > rest - 8) this.#track?.scrollTo({ left: 0 });
      else this.#go(1);
      this.#count();
    }, wait);
  }

  get #place(): { at: number; rest: number } {
    const { scrollLeft = 0, scrollWidth = 0, clientWidth = 0 } = this.#track ?? {};
    return { at: Math.abs(scrollLeft), rest: scrollWidth - clientWidth };
  }

  #go(by: number): void {
    const track = this.#track;
    const card = track?.querySelector<HTMLElement>(':scope > :not([hidden])');
    if (!track || !card) return;
    const { direction, columnGap } = getComputedStyle(track);
    track.scrollBy({ left: by * (direction === 'rtl' ? -1 : 1) * (card.offsetWidth + parseFloat(columnGap)) });
  }

  #refresh(): void {
    const controls = this.querySelector<HTMLElement>('[data-controls]');
    const thumb = this.querySelector<HTMLElement>('[data-thumb]');
    if (!this.#track || !controls || !thumb) return;
    const { scrollWidth, clientWidth } = this.#track;
    const { at, rest } = this.#place;
    controls.hidden = rest < 8;
    thumb.style.inlineSize = `${(clientWidth / scrollWidth) * 100}%`;
    thumb.style.insetInlineStart = `${(Math.min(at, rest) / scrollWidth) * 100}%`;
    for (const button of this.querySelectorAll<HTMLElement>('[data-step]')) {
      button.ariaDisabled = String(button.dataset['step'] === '1' ? at > rest - 8 : at < 8);
    }
  }
}

customElements.define('scroll-rail', ScrollRail);
