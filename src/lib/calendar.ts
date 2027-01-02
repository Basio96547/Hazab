/** أيام المناسبات في ثلاث سنوات من يوم البناء، ويقرؤها قفل الموسم أيضاً (scripts/check-season-freeze.mjs). الأعياد من تقويم أم القرى في المنصة نفسها، فلا تُكتب باليد ولا تنتهي. */
import season from '../content/home/countdown.json' with { type: 'json' };
import { DAY, type Dates } from './season.ts';

const ummAlQura = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });

function hijri(date: Date): { year: number; month: number; day: number } {
  const parts = ummAlQura.formatToParts(date);
  const part = (name: string): number => Number(parts.find(({ type }) => type === name)?.value);
  return { year: part('year'), month: part('month'), day: part('day') };
}

// يوم الرياض يسبق التوقيت العالمي بثلاث ساعات
export const datesFrom = (start: number): Dates => Array.from({ length: 3 * 366 }, (_, index) => new Date((Math.floor((start + DAY / 8) / DAY) + index) * DAY)).flatMap((date) => {
  const lunar = hijri(date);
  const solar = { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  return season.occasions.flatMap((occasion): Dates => {
    const on = occasion.hijri ? lunar : solar;
    return on.month === occasion.month && on.day === occasion.day ? [[occasion.key, date.toISOString().slice(0, 10), on.year]] : [];
  });
});

export const dates: Dates = datesFrom(Date.now());
