import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import season from './content/home/countdown.json';

/** ما تقبله صفحات `content/pages`. الخطأ في أي ملف منها يوقف البناء ويذكر مكانه. */
const picture = z.strictObject({ src: z.string().startsWith('/assets/'), alt: z.string().min(5), width: z.int().positive(), height: z.int().positive() });
const href = z.string().regex(/^(\/|#|https:\/\/|mailto:|tel:)/);
/** `to`: رابط، أو `whatsapp` ومعه رسالته، أو `phone`. */
const action = z.strictObject({ text: z.string(), to: z.union([z.literal('whatsapp'), z.literal('phone'), href]), message: z.string().optional() });
const stats = z.array(z.strictObject({ value: z.string(), label: z.string() }));
const card = z.strictObject({
  icon: z.string().optional(),
  title: z.string(),
  text: z.string(),
  level: z.literal(2).optional(),
  number: z.string().optional(),
  tag: z.string().optional(),
  href: href.optional(),
  more: z.string().optional(),
});

/** `question` في العنوان: سؤال يُعلن لجوجل، وجوابه ما تحته */
const part = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('head'), title: z.string(), id: z.string().optional(), label: z.string().optional(), text: z.string().optional() }),
  z.strictObject({ type: z.literal('title'), level: z.union([z.literal(2), z.literal(3)]), text: z.string(), small: z.literal(true).optional(), minor: z.literal(true).optional(), id: z.string().optional(), hidden: z.literal(true).optional(), question: z.literal(true).optional() }),
  z.strictObject({ type: z.literal('text'), text: z.string(), small: z.literal(true).optional() }),
  z.strictObject({ type: z.literal('list'), items: z.array(z.string()), ordered: z.literal(true).optional() }),
  z.strictObject({ type: z.literal('photo'), image: picture, caption: z.string().optional() }),
  z.strictObject({ type: z.literal('gallery'), items: z.array(z.strictObject({ image: picture, caption: z.string() })) }),
  z.strictObject({ type: z.literal('links'), items: z.array(z.strictObject({ title: z.string(), text: z.string(), href })) }),
  z.strictObject({ type: z.literal('questions'), items: z.array(z.strictObject({ question: z.string(), answer: z.string() })) }),
  z.strictObject({ type: z.literal('booking'), level: z.literal(3).optional(), title: z.string(), id: z.string().optional(), text: z.array(z.string()), actions: z.array(action) }),
  z.strictObject({ type: z.literal('actions'), items: z.array(action) }),
  z.strictObject({ type: z.literal('cards'), columns: z.literal(2).optional(), large: z.literal(true).optional(), items: z.array(card) }),
  z.strictObject({ type: z.literal('effects'), items: z.array(z.strictObject({ image: picture, title: z.string(), text: z.string(), tag: z.string().optional() })) }),
  z.strictObject({ type: z.literal('badges'), items: z.array(z.strictObject({ icon: z.string(), text: z.string() })) }),
  z.strictObject({ type: z.literal('notice'), text: z.array(z.string()) }),
  z.strictObject({ type: z.literal('chips'), items: z.array(z.strictObject({ tag: z.string(), name: z.string(), place: z.string().optional() })) }),
  z.strictObject({ type: z.literal('clients'), cities: z.literal(true).optional() }),
  z.strictObject({ type: z.literal('stats'), items: stats }),
  z.strictObject({ type: z.literal('videos'), items: z.array(z.string()), featured: z.string().optional() }),
  z.strictObject({ type: z.literal('shows'), items: z.array(z.union([z.strictObject({ place: z.string(), video: z.string() }), z.strictObject({ place: z.string(), text: z.string(), image: picture })])) }),
  z.strictObject({ type: z.literal('table'), caption: z.string(), head: z.array(z.string()), rows: z.array(z.array(z.string())) })
    .refine(({ head, rows }) => rows.every((row) => row.length === head.length), 'صف في الجدول لا يساوي عدد أعمدته'),
  z.strictObject({ type: z.literal('poster'), image: picture, caption: z.string(), facts: z.array(z.tuple([z.string(), z.string()])), text: z.array(z.string()) }),
  z.strictObject({ type: z.literal('areas'), items: z.array(z.strictObject({ icon: z.string(), title: z.string(), text: z.string(), cities: z.array(z.string()), href })) }),
  z.strictObject({ type: z.literal('places'), items: z.array(z.strictObject({ id: z.string(), name: z.string(), text: z.string(), map: z.string(), more: action, ask: action })) }),
  /** `city` كلمات يجد بها البحثُ المكانَ غير اسمه */
  z.strictObject({ type: z.literal('near'), title: z.string(), text: z.string(), places: z.array(z.strictObject({ name: z.string(), city: z.string(), href, at: z.tuple([z.number(), z.number()]) })) }),
  z.strictObject({
    type: z.literal('contacts'),
    items: z.array(z.strictObject({ icon: z.string(), title: z.string(), text: z.array(z.string()), links: z.array(z.strictObject({ text: z.string(), href })).optional() })),
  }),
  z.strictObject({ type: z.literal('quiz') }),
  z.strictObject({ type: z.literal('districts') }),
  z.strictObject({ type: z.literal('request') }),
  z.strictObject({ type: z.literal('reminder') }),
  z.strictObject({ type: z.literal('map'), title: z.string() }),
]);

const pages = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/pages' }),
  schema: z.strictObject({
    title: z.string(),
    description: z.string(),
    /** صورة المشاركة في واتساب ومواقع التواصل */
    cover: picture,
    lang: z.literal('en').optional(),
    /** مسار التنقل بين الرئيسية وهذه الصفحة، ثم اسمها فيه */
    trail: z.array(z.strictObject({ name: z.string(), href })),
    name: z.string(),
    label: z.string().optional(),
    heading: z.string(),
    lead: z.array(z.string()),
    where: z.string().optional(),
    actions: z.array(action).optional(),
    stats: stats.optional(),
    photo: picture.optional(),
    /** مشهد البارود في `scenes.json` */
    art: z.string(),
    /** مقطع الصفحة من `videos.json` */
    video: z.string().optional(),
    article: z.literal(true).optional(),
    /** خاصية في البيانات المنظمة تشير إلى عنصر في الصفحة نفسها بمعرّفه */
    refs: z.partialRecord(z.enum(['mainEntity', 'about', 'primaryImageOfPage']), z.string().startsWith('#')).optional(),
    /** جملة الصفحة تحت الشعار في التذييل */
    footer: z.string().optional(),
    sections: z.array(z.union([
      z.strictObject({ id: z.string().optional(), blocks: z.array(z.strictObject({ id: z.string().optional(), rule: z.literal(true).optional(), center: z.literal(true).optional(), parts: z.array(part) })) }),
      z.strictObject({ countdown: z.string().refine((key) => season.occasions.some((occasion) => occasion.key === key), 'لا مناسبة بهذا الاسم في countdown.json'), label: z.string(), title: z.string(), text: z.string() }),
    ])),
    updated: z.iso.date(),
    published: z.iso.date().optional(),
    /** لجوجل: ما لا يُفهم من نص الصفحة نفسها */
    kind: z.enum(['AboutPage', 'ContactPage', 'CollectionPage']).optional(),
    shortTitle: z.string().optional(),
    summary: z.string().optional(),
    keywords: z.string().optional(),
    about: z.array(z.string()).optional(),
    area: z.array(z.record(z.string(), z.unknown())).optional(),
    facts: z.array(z.looseObject({ '@type': z.string() })).optional(),
  })
    .refine(({ article, published }) => !article || published, 'مقال بلا تاريخ نشر')
    .refine(({ published, updated }) => !published || published <= updated, 'تاريخ التعديل قبل تاريخ النشر'),
});

export const collections = { pages };
