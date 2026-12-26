import list from '../content/districts.json';

interface Place { slug: string; name: string; href?: string; text: string[]; km: number; lat: number; lon: number }

/** الصفحة التي فيها بطاقات الأحياء كلها */
export const HOME = '/projects/riyadh/';
export const areas: { title: string; items: Place[] }[] = list.areas;
export const districts = areas.flatMap(({ items }) => items);
/** المعالم التي لها صفحات */
export const landmarks = districts.filter(({ href }) => href);
