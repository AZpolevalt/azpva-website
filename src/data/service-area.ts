export type AreaKind = 'City' | 'AdministrativeArea';

export type ServiceAreaPlace = {
  name: string;
  kind: AreaKind;
};

/** The facility city. Included in structured data, not in the “athletes travel from” sentence. */
export const homeCity: ServiceAreaPlace = { name: 'Queen Creek', kind: 'City' };

/**
 * Places within about 50 miles of 23238 S. Via Del Arroyo.
 * Driving miles were measured from the facility to each place’s mapped center
 * (Peoria uses city hall, 50.5 miles; straight-line to that point is 40 miles).
 */
export const surroundingCities: ServiceAreaPlace[] = [
  { name: 'Gilbert', kind: 'City' },
  { name: 'Mesa', kind: 'City' },
  { name: 'Chandler', kind: 'City' },
  { name: 'San Tan Valley', kind: 'City' },
  { name: 'Apache Junction', kind: 'City' },
  { name: 'Gold Canyon', kind: 'City' },
  { name: 'Florence', kind: 'City' },
  { name: 'Sun Lakes', kind: 'City' },
  { name: 'Tempe', kind: 'City' },
  { name: 'Ahwatukee', kind: 'AdministrativeArea' },
  { name: 'Phoenix', kind: 'City' },
  { name: 'Scottsdale', kind: 'City' },
  { name: 'Fountain Hills', kind: 'City' },
  { name: 'Maricopa', kind: 'City' },
  { name: 'Casa Grande', kind: 'City' },
  { name: 'Coolidge', kind: 'City' },
  { name: 'Paradise Valley', kind: 'City' },
  { name: 'Glendale', kind: 'City' },
  { name: 'Peoria', kind: 'City' },
];

const arizona = { '@type': 'State', name: 'Arizona' };

export function serviceAreaLine() {
  const names = surroundingCities.map((city) => city.name);
  const last = names[names.length - 1];
  const rest = names.slice(0, -1).join(', ');
  return `Athletes train with us from across the East Valley and greater Phoenix, including ${rest}, and ${last}.`;
}

export function areaServedNodes() {
  return [homeCity, ...surroundingCities].map((place) => {
    if (place.name === 'Ahwatukee') {
      return {
        '@type': 'AdministrativeArea',
        name: 'Ahwatukee',
        containedInPlace: {
          '@type': 'City',
          name: 'Phoenix',
          containedInPlace: arizona,
        },
      };
    }
    return {
      '@type': 'City',
      name: place.name,
      containedInPlace: arizona,
    };
  });
}
