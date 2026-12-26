/** عدّاد أقرب مناسبة، والأيام المتبقية لما بعدها. يتوقف حين يخرج من الشاشة. */
import { booking, day, daysTo, upcoming, type Dates, type Occasion } from '../lib/season';

const card = document.querySelector<HTMLElement>('[data-countdown]');
const items = card?.parentElement?.querySelectorAll<HTMLAnchorElement>('[data-date]:not([data-countdown])') ?? [];
const { first, next } = upcoming(JSON.parse(card?.dataset['dates'] ?? '[]') as Dates, card?.dataset['countdown']);

function put(within: ParentNode, texts: Record<string, string>): void {
  for (const [name, text] of Object.entries(texts)) for (const place of within.querySelectorAll(`[data-put="${name}"]`)) place.textContent = text;
}
const live = (place: Element | null, value: string): void => void place?.setAttribute('data-live', value);

/** مرّت مناسبة بعد آخر بناء للموقع: تحل محلها التي بعدها. */
function replace(box: HTMLElement, { emoji, name, date, note, href, hijri, leadNote: lead }: Occasion): void {
  put(box, { emoji, name, note, lead, date: day(date) });
  box.querySelector('[data-put="approximate"]')?.toggleAttribute('hidden', !hijri);
  const [chat, details] = box.querySelectorAll('a');
  if (chat) chat.href = chat.href.replace(/text=.*/, `text=${encodeURIComponent(booking(name))}`);
  if (details) details.href = href;
}

function tick(box: HTMLElement, { date, name }: Occasion): void {
  const left = Math.max(0, Date.parse(date) - Date.now());
  const two = (value: number): string => String(Math.floor(value)).padStart(2, '0');
  const units = { days: String(daysTo(date)), hours: two((left / 3_600_000) % 24), minutes: two((left / 60_000) % 60), seconds: two((left / 1000) % 60) };
  for (const [unit, value] of Object.entries(units)) live(box.querySelector(`[data-unit="${unit}"]`), value);
  if (left > 0) return;
  // اليوم نفسه: تهنئة مكان الوصف، ولا تنبيه حجز
  put(box, { note: `اليوم مناسبة ${name} — كل عام وأنتم بخير 🎆` });
  box.querySelector('.lead')?.setAttribute('hidden', '');
}

if (card && !first) card.closest('section')?.remove();
if (card && first) {
  if (first.date !== card.dataset['date']) replace(card, first);
  items.forEach((item, index) => {
    const event = next[index];
    item.closest('li')?.toggleAttribute('hidden', !event);
    if (!event) return;
    if (event.date !== item.dataset['date']) {
      item.href = event.href;
      put(item, { emoji: event.emoji, name: event.name });
    }
    if (event === first) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
    live(item.querySelector('[data-live]'), String(daysTo(event.date)));
  });

  const days = daysTo(first.date);
  card.querySelector('.lead')?.toggleAttribute('hidden', days >= first.leadDays);
  card.querySelector('[data-soon]')?.toggleAttribute('hidden', days >= 7);
  card.querySelector('[data-put="lead"]')?.toggleAttribute('hidden', days < 7);

  let timer = 0;
  let seen = false;
  const run = (): void => {
    clearInterval(timer);
    if (!seen || document.hidden) return;
    tick(card, first);
    timer = window.setInterval(() => tick(card, first), 1000);
  };
  tick(card, first);
  document.addEventListener('visibilitychange', run);
  new IntersectionObserver((entries) => {
    seen = entries.at(-1)?.isIntersecting ?? false;
    run();
  }).observe(card);
}
