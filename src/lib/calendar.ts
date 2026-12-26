/** أيام المناسبات في ثلاث سنوات من يوم البناء. الأعياد من تقويم أم القرى في المنصة نفسها، فلا تُكتب باليد ولا تنتهي. */
import season from '../content/home/countdown.json';
import { DAY, type Dates } from './season';

const ummAlQura = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });

function hijri(date: Date): { year: number; month: number; day: number } {
  const parts = ummAlQura.formatToParts(date);
  const part = (name: string): number => Number(parts.find(({ type }) => type === name)?.value);
  return { year: part('year'), month: part('month'), day: part('day') };
}

const now = new Date();
// يوم الرياض يسبق التوقيت العالمي بثلاث ساعات
const today = Math.floor((now.getTime() + DAY / 8) / DAY);

export const dates: Dates = Array.from({ length: 3 * 366 }, (_, index) => new Date((today + index) * DAY)).flatMap((date) => {
  const lunar = hijri(date);
  const solar = { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  return season.occasions.flatMap((occasion): Dates => {
    const on = occasion.hijri ? lunar : solar;
    return on.month === occasion.month && on.day === occasion.day ? [[occasion.key, date.toISOString().slice(0, 10), on.year]] : [];
  });
});
