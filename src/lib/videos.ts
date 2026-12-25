import list from '../content/videos.json';
import type { Picture } from './pictures';

export interface Video {
  slug: string;
  title: string;
  /** ما يظهر في المقطع */
  text: string;
  /** يُكتب تحت المقطع */
  place?: string;
  /** لجوجل وحده، حين يكون المكان في العنوان أصلاً */
  city?: string;
  /** يوم نشره في الموقع، لا يوم العرض */
  date: string;
  month: string;
  seconds: number;
  /** مقاس المقطع نفسه، وصورة غلافه قد تكون أصغر */
  width: number;
  height: number;
  image: Picture;
}
export const videos: Video[] = list;

export function video(slug: string): Video {
  const found = videos.find((item) => item.slug === slug);
  if (!found) throw new Error(`لا مقطع باسم ${slug}`);
  return found;
}
export const file = ({ slug }: Video): string => `/assets/video/${slug}.mp4`;
export const page = ({ slug }: Video): string => `/projects/video/${slug}/`;
export const length = ({ seconds }: Video): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
