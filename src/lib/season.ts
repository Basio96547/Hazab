/** المناسبات القادمة. يقرؤها البناء والمتصفح معاً، فلا يفوت العدّاد يومٌ إن تأخر النشر. */
import season from '../content/home/countdown.json' with { type: 'json' };

/** مناسبة ويومها وسنتها بتقويمها. يحسبها البناء (calendar.ts) وتحملها الصفحة. */
export type Dates = [key: string, day: string, year: number][];
export type Occasion = (typeof season.occasions)[number] & { date: string };
export const DAY = 86_400_000;

/** أقرب أربع مناسبات، والأولى في العدّاد. المناسبة قادمة حتى ينتهي يومها، و`focus` مناسبة الصفحة تتقدم على الأقرب. */
export function upcoming(dates: Dates, focus: string | undefined): { first: Occasion | undefined; next: Occasion[] } {
  const coming = dates.flatMap(([key, start, year]) => {
    const occasion = season.occasions.find((one) => one.key === key);
    const date = `${start}T00:00:00+03:00`;
    return occasion && Date.parse(date) + DAY > Date.now() ? [{ ...occasion, name: occasion.name.replace('{year}', String(year)), date }] : [];
  });
  return { first: coming.find(({ key }) => key === focus) ?? coming[0], next: coming.slice(0, 4) };
}
export const daysTo = (date: string): number => Math.max(0, Math.floor((Date.parse(date) - Date.now()) / DAY));
export const day = (date: string): string =>
  new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { dateStyle: 'long', timeZone: 'Asia/Riyadh' }).format(new Date(date));
export const booking = (name: string): string => `مرحباً، أرغب بحجز عرض ألعاب نارية بمناسبة ${name}`;
