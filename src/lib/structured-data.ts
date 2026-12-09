import type { CollectionEntry } from 'astro:content';
import { areaServedNodes } from '../data/service-area';

export const SITE = 'https://arizonapolevaultacademy.com';
export const PHONE = '+1-480-766-6017';
export const DEFAULT_SHARE_IMAGE = `${SITE}/images/og-default.jpg`;

const PRICE_RE = /([^$·|]+?)\$(\d+(?:\.\d{2})?)/g;

const REGION_CODES: Record<string, string> = {
  arizona: 'AZ',
  nevada: 'NV',
};

export const azpvaAddress = {
  '@type': 'PostalAddress',
  streetAddress: '23238 S. Via Del Arroyo',
  addressLocality: 'Queen Creek',
  addressRegion: 'AZ',
  postalCode: '85142',
  addressCountry: 'US',
};

export const azpvaGeo = {
  '@type': 'GeoCoordinates',
  latitude: 33.23649,
  longitude: -111.67448,
};

export function locationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SportsActivityLocation',
    '@id': `${SITE}/#location`,
    name: 'Arizona Pole Vault Academy',
    url: `${SITE}/`,
    telephone: PHONE,
    image: DEFAULT_SHARE_IMAGE,
    logo: `${SITE}/images/azpva-logo.png`,
    address: azpvaAddress,
    geo: azpvaGeo,
    sameAs: [
      'https://www.facebook.com/ArizonaPoleVaultAcademy/',
      'https://www.youtube.com/azpva',
      'https://www.instagram.com/azpva/',
    ],
    areaServed: areaServedNodes(),
  };
}

export function azpvaPlace() {
  return {
    '@type': 'Place',
    name: 'Arizona Pole Vault Academy',
    address: azpvaAddress,
    geo: azpvaGeo,
  };
}

export function placeForLocation(location?: string) {
  if (!location || /arizona pole vault academy|queen creek|\bazpva\b/i.test(location)) {
    return azpvaPlace();
  }
  const [locality, regionRaw] = location.split(',').map((part) => part.trim());
  const region = regionRaw ? (REGION_CODES[regionRaw.toLowerCase()] ?? regionRaw) : undefined;
  return {
    '@type': 'Place',
    name: location,
    address: {
      '@type': 'PostalAddress',
      addressLocality: locality,
      ...(region ? { addressRegion: region } : {}),
      addressCountry: 'US',
    },
  };
}

export function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function formatLongDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function offersFromPrice(
  price: string | undefined,
  urls: { commuter?: string; overnighter?: string; register?: string },
) {
  if (!price) return undefined;
  const offers: Record<string, unknown>[] = [];
  for (const match of price.matchAll(PRICE_RE)) {
    const name = match[1].replace(/^[\s·|]+|[\s·|]+$/g, '').trim();
    if (!name) continue;
    const offer: Record<string, unknown> = {
      '@type': 'Offer',
      name,
      price: match[2],
      priceCurrency: 'USD',
    };
    const lower = name.toLowerCase();
    const url = lower.includes('commuter')
      ? urls.commuter
      : lower.includes('overnighter')
        ? urls.overnighter
        : urls.register;
    if (url) offer.url = url;
    offers.push(offer);
  }
  if (offers.length === 1) offers[0].description = price;
  return offers.length ? offers : undefined;
}

function hasConfirmedDates(status: string, dates: string) {
  if (status !== 'open' && status !== 'full') return false;
  if (/\bTBD\b/i.test(dates)) return false;
  return true;
}

function eventNode(input: {
  name: string;
  description: string;
  startDate: string;
  endDate?: string;
  url: string;
  location: ReturnType<typeof placeForLocation>;
  offers?: Record<string, unknown>[];
  image: string;
}) {
  return {
    '@type': 'Event',
    name: input.name,
    description: input.description,
    startDate: input.startDate,
    ...(input.endDate ? { endDate: input.endDate } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: input.location,
    organizer: {
      '@type': 'Organization',
      name: 'Arizona Pole Vault Academy',
      url: `${SITE}/`,
      telephone: PHONE,
    },
    url: input.url,
    image: input.image,
    ...(input.offers ? { offers: input.offers } : {}),
  };
}

export function campJsonLd(camp: CollectionEntry<'camps'>, pageUrl: string, image = DEFAULT_SHARE_IMAGE) {
  if (!hasConfirmedDates(camp.data.status, camp.data.dates)) return null;
  const startDate = isoDate(camp.data.startDate);
  const endDate = camp.data.endDate ? isoDate(camp.data.endDate) : undefined;
  return {
    '@context': 'https://schema.org',
    ...eventNode({
      name: camp.data.title,
      description: camp.data.summary,
      startDate,
      endDate: endDate && endDate !== startDate ? endDate : undefined,
      url: pageUrl,
      location: azpvaPlace(),
      offers: offersFromPrice(camp.data.price, {
        commuter: camp.data.registerCommuterUrl,
        overnighter: camp.data.registerOvernighterUrl,
        register: camp.data.registerUrl,
      }),
      image,
    }),
  };
}

export function eventJsonLd(event: CollectionEntry<'events'>, pageUrl: string, image = DEFAULT_SHARE_IMAGE) {
  if (!hasConfirmedDates(event.data.status, event.data.dates)) return null;
  const location = placeForLocation(event.data.location);
  const offers = offersFromPrice(event.data.price, { register: event.data.registerUrl });
  const sessions = event.data.sessionDates;
  if (sessions?.length) {
    return {
      '@context': 'https://schema.org',
      '@graph': sessions.map((date) =>
        eventNode({
          name: `${event.data.title} — ${formatLongDate(date)}`,
          description: event.data.summary,
          startDate: date,
          url: pageUrl,
          location,
          offers,
          image,
        }),
      ),
    };
  }
  const startDate = isoDate(event.data.startDate);
  const endDate = event.data.endDate ? isoDate(event.data.endDate) : undefined;
  return {
    '@context': 'https://schema.org',
    ...eventNode({
      name: event.data.title,
      description: event.data.summary,
      startDate,
      endDate: endDate && endDate !== startDate ? endDate : undefined,
      url: pageUrl,
      location,
      offers,
      image,
    }),
  };
}
