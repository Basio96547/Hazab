/** عدّاد أقرب مناسبة، والأيام المتبقية لما بعدها. يتوقف حين يخرج من الشاشة. */
const card = document.querySelector<HTMLElement>('[data-countdown]');
const others = document.querySelectorAll<HTMLElement>('[data-days-to]');
const DAY = 86_400;

const secondsTo = (date: string): number => Math.max(0, Math.floor((Date.parse(date) - Date.now()) / 1000));

function show(name: string, value: number): void {
  const place = card?.querySelector<HTMLElement>(`[data-unit="${name}"]`);
  if (place) place.dataset['live'] = String(value).padStart(name === 'days' ? 1 : 2, '0');
}

function tick(date: string): void {
  const left = secondsTo(date);
  show('days', Math.floor(left / DAY));
  show('hours', Math.floor(left / 3600) % 24);
  show('minutes', Math.floor(left / 60) % 60);
  show('seconds', left % 60);
}

for (const place of others) {
  const { daysTo = '' } = place.dataset;
  // مناسبة فاتت بعد آخر بناء للموقع
  place.closest('li')?.toggleAttribute('hidden', secondsTo(daysTo) === 0);
  place.dataset['live'] = String(Math.floor(secondsTo(daysTo) / DAY));
}

const date = card?.dataset['countdown'];
if (card && date) {
  card.hidden = secondsTo(date) === 0;
  const soon = secondsTo(date) < 7 * DAY;
  card.querySelector('[data-soon]')?.toggleAttribute('hidden', !soon);
  card.querySelector('[data-early]')?.toggleAttribute('hidden', soon);

  let timer = 0;
  new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    if (!entry?.isIntersecting) return;
    tick(date);
    timer = window.setInterval(() => tick(date), 1000);
  }).observe(card);
}

export {};
