/** أزرار الشريط الأفقي وخط تقدّمه. السحب والمحاذاة من المتصفح نفسه. */
class ScrollRail extends HTMLElement {
  connectedCallback(): void {
    const track = this.querySelector<HTMLElement>('[data-track]');
    const controls = this.querySelector<HTMLElement>('[data-controls]');
    const thumb = this.querySelector<HTMLElement>('[data-thumb]');
    const buttons = this.querySelectorAll<HTMLButtonElement>('[data-step]');
    if (!track || !controls || !thumb) return;

    const refresh = (): void => {
      const { scrollWidth, clientWidth } = track;
      const rest = scrollWidth - clientWidth;
      const at = Math.min(Math.abs(track.scrollLeft), rest);
      controls.hidden = rest < 8;
      thumb.style.inlineSize = `${(clientWidth / scrollWidth) * 100}%`;
      thumb.style.insetInlineStart = `${(at / scrollWidth) * 100}%`;
      for (const button of buttons) {
        const end = button.dataset['step'] === '1' ? at > rest - 8 : at < 8;
        button.setAttribute('aria-disabled', String(end));
      }
    };

    for (const button of buttons) {
      button.addEventListener('click', () => {
        const toward = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
        track.scrollBy({ left: Number(button.dataset['step']) * toward * track.clientWidth * 0.8 });
      });
    }
    track.addEventListener('scroll', refresh, { passive: true });
    new ResizeObserver(refresh).observe(track);
    // إخفاء بطاقات بالتصفية يغيّر الطول بلا تغيير في مقاس الشريط
    new MutationObserver(refresh).observe(track, { subtree: true, attributeFilter: ['hidden'] });
  }
}

customElements.define('scroll-rail', ScrollRail);

export {};
