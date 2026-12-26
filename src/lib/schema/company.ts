import { company } from '../company';
import { HOME, type districts } from '../districts';
import type { Picture } from '../pictures';

export const url = (path: string): string => new URL(path, 'https://saudi-fireworks.com').href;
export const companyId = { '@id': url('/#organization') };

const riyadh = { '@type': 'City', name: company.address.city, containedInPlace: { '@type': 'AdministrativeArea', name: company.address.region } };
const kingdom = { '@type': 'Country', name: company.address.country };
const service = (name: string, rest: object = {}) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, ...rest } });
const point = { '@type': 'GeoCoordinates', latitude: company.location.latitude, longitude: company.location.longitude };

/** حي أو معلم في الرياض، ورابطه صفحته أو بطاقته. */
export const place = ({ slug, name, href }: (typeof districts)[number]): object => ({ '@type': 'Place', name, url: url(href ?? `${HOME}#${slug}`), containedInPlace: { '@type': 'City', name: company.address.city } });

/** الشركة نفسها. الأماكن ما له بطاقة في الصفحة. الاسم المسجل عربي في اللغتين. */
export function organization(places: typeof districts, lang?: 'en'): object {
  return {
    '@type': ['Organization', 'LocalBusiness'],
    ...companyId,
    name: company.name,
    alternateName: company.alternateName,
    legalName: company.name,
    ...(lang ? { description: company.english.description } : { description: company.description, disambiguatingDescription: company.disambiguatingDescription, slogan: company.slogan }),
    url: url('/'),
    logo: url('/assets/img/brand/logo.jpg'),
    image: ['16x9', '4x3', '1x1'].map((shape) => url(`/assets/img/brand/hazab-${shape}.jpg`)),
    telephone: company.phone,
    email: company.email,
    foundingDate: company.founded,
    priceRange: '$$',
    numberOfEmployees: { '@type': 'QuantitativeValue', value: company.employees },
    taxID: company.registration,
    identifier: { '@type': 'PropertyValue', name: 'السجل التجاري', value: company.registration },
    sameAs: [...company.social, company.sister, company.location.map],
    openingHoursSpecification: [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '00:00',
      closes: '23:59',
    }],
    address: {
      '@type': 'PostalAddress',
      streetAddress: company.address.street,
      addressLocality: company.address.city,
      addressRegion: company.address.region,
      postalCode: company.address.postalCode,
      addressCountry: 'SA',
    },
    geo: point,
    hasMap: company.location.map,
    serviceArea: { '@type': 'GeoCircle', geoMidpoint: point, geoRadius: '80000' },
    areaServed: [
      riyadh,
      ...places.map(place),
      kingdom,
    ],
    knowsAbout: company.topics,
    makesOffer: company.offers.map(({ name, description }) => service(name, { description })),
  };
}

export function services(): object[] {
  return company.services.map(({ name, type, description, catalog }) => ({
    '@type': 'Service',
    name,
    serviceType: type,
    description,
    provider: companyId,
    areaServed: [riyadh, kingdom],
    ...(catalog && {
      '@id': url('/#service-fireworks-company'),
      hasOfferCatalog: { '@type': 'OfferCatalog', name: `خدمات ${company.name}`, itemListElement: catalog.map((item) => service(item)) },
    }),
  }));
}

/** صورة من تصوير الشركة، بصاحبها وحقوقها. */
export function photo({ src, alt, width, height }: Picture, { name, lang }: { name?: string; lang?: 'en' | undefined } = {}): object {
  const owner = lang ? company.english.name : company.name;
  return {
    '@type': 'ImageObject',
    url: url(src),
    contentUrl: url(src),
    ...(name && { name }),
    caption: alt,
    width,
    height,
    creator: { '@type': 'Organization', ...companyId, name: owner },
    creditText: owner,
    copyrightNotice: `© ${owner}`,
    license: url('/terms/'),
    acquireLicensePage: url('/contact/'),
  };
}
