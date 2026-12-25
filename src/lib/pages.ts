import { getCollection, type CollectionEntry } from 'astro:content';

export type Page = CollectionEntry<'pages'>['data'];
export type Section = Extract<Page['sections'][number], { blocks: unknown }>;
export type Part = Section['blocks'][number]['parts'][number];
export type PartOf<Type extends Part['type']> = Extract<Part, { type: Type }>;

export const pathOf = (id: string): string => `/${id}/`;

/** عناوين الدليل لفهرسه. */
export const contents = (page: Page): { id: string; text: string }[] =>
  partsOf(page).flatMap((part) => {
    if (part.type === 'title' && part.level === 2 && part.id && !part.hidden) return [{ id: part.id, text: part.text }];
    return part.type === 'booking' && part.id ? [{ id: part.id, text: part.title }] : [];
  });

export const partsOf = ({ sections }: Page): Part[] =>
  sections.flatMap((section) => ('blocks' in section ? section.blocks.flatMap(({ parts }) => parts) : []));

/** مقالات المدونة، الأحدث أولاً. */
export async function posts(): Promise<{ path: string; page: Page }[]> {
  const entries = await getCollection('pages', ({ data }) => data.article === true);
  return entries
    .map(({ id, data }) => ({ path: pathOf(id), page: data }))
    .sort((a, b) => (b.page.published ?? '').localeCompare(a.page.published ?? ''));
}
