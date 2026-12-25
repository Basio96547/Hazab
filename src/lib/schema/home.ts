import { company } from '../company';
import { plain } from '../text';
import { video } from '../videos';
import { companyId, organization, photo, services, url } from './company';
import about from '../../content/home/about.json';
import districts from '../../content/home/districts.json';
import faq from '../../content/home/faq.json';
import gallery from '../../content/home/gallery.json';
import page from '../../content/home/page.json';
import preparation from '../../content/home/preparation.json';
import serviceCards from '../../content/home/services.json';
import videos from '../../content/home/videos.json';
import why from '../../content/home/why.json';

type Album = typeof gallery | typeof preparation;

const album = (id: string, name: string, description: string, { items }: Album): object => ({
  '@type': 'ImageGallery',
  '@id': url(`/#${id}`),
  name,
  description,
  url: url('/'),
  publisher: companyId,
  image: items.map(({ image, title, caption }) => photo({ ...image, alt: caption }, { name: title })),
});

const places = districts.areas.flatMap(({ items }) => items.map(({ id, name, href }) => ({ name, path: href ?? `/#${id}` })));
const pictures = [about.photo, ...serviceCards.items.map(({ image }) => image), ...videos.items.map((slug) => video(slug).image)];
/** كل صور الشركة في الرئيسية، لخريطة الموقع */
export const homePictures = [why.photo, ...gallery.items.map(({ image }) => image), ...preparation.items.map(({ image }) => image), ...pictures];

/** البيانات المنظمة للرئيسية، وكلها من النصوص الظاهرة في الصفحة نفسها. */
export const homeSchema = (): object[] => [
  {
    '@type': 'WebSite',
    ...company.site,
    url: url('/'),
    inLanguage: ['ar-SA', 'en'],
    publisher: companyId,
  },
  {
    '@type': 'WebPage',
    '@id': url('/#webpage'),
    name: page.title,
    description: page.summary,
    url: url('/'),
    inLanguage: 'ar-SA',
    dateModified: page.updated,
    keywords: page.keywords,
    mainEntity: companyId,
    about: page.about.map((name) => ({ '@type': 'Thing', name })),
    primaryImageOfPage: photo({ ...why.photo, alt: page.imageCaption }),
  },
  { '@graph': [organization(places), ...services()] },
  {
    '@type': 'FAQPage',
    mainEntity: faq.items.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: plain(answer) },
    })),
  },
  {
    '@type': 'ItemList',
    name: page.clientsName,
    description: page.clientsText,
    numberOfItems: page.clients.length,
    itemListElement: page.clients.map(({ type, name, city, description }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: { '@type': type, name, description, address: { '@type': 'PostalAddress', addressLocality: city, addressCountry: 'SA' } },
    })),
  },
  album('image-gallery', page.galleryName, page.galleryText, gallery),
  album('prep-gallery', page.preparationName, page.preparationText, preparation),
  { '@graph': pictures.map((picture) => photo(picture)) },
];
