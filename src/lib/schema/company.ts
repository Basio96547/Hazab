import { company } from '../company';
import type { Picture } from '../pictures';

export const url = (path: string): string => new URL(path, 'https://saudi-fireworks.com').href;
export const companyId = { '@id': url('/#organization') };

const riyadh = { '@type': 'City', name: company.address.city, containedInPlace: { '@type': 'AdministrativeArea', name: company.address.region } };
const kingdom = { '@type': 'Country', name: company.address.country };
const service = (name: string, rest: object = {}) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, ...rest } });
const point = { '@type': 'GeoCoordinates', latitude: company.location.latitude, longitude: company.location.longitude };

/** الشركة نفسها. الأماكن أحياء الرياض التي لها بطاقة في الرئيسية. */
export function organization(places: { name: string; path: string }[]): object {
  return {
    '@type': ['Organization', 'LocalBusiness'],
    ...companyId,
    name: company.name,
    alternateName: company.alternateName,
    legalName: company.name,
    description: company.description,
    disambiguatingDescription: company.disambiguatingDescription,
    slogan: company.slogan,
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
    sameAs: [...company.social.map(({ href }) => href), company.sister, company.location.map],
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
      ...places.map(({ name, path }) => ({ '@type': 'Place', name, url: url(path), containedInPlace: { '@type': 'City', name: company.address.city } })),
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
export function photo({ src, alt, width, height }: Picture, name?: string): object {
  return {
    '@type': 'ImageObject',
    url: url(src),
    contentUrl: url(src),
    ...(name && { name }),
    caption: alt,
    width,
    height,
    creator: { '@type': 'Organization', ...companyId, name: company.name },
    creditText: company.name,
    copyrightNotice: `© ${company.name}`,
    license: url('/terms/'),
    acquireLicensePage: url('/contact/'),
  };
}
