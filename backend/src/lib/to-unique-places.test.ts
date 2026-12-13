import { toUniquePlaces } from './to-unique-places';

describe('toUniquePlaces', () => {
  it('deduplicates places by osm_id, keeping the first occurrence', () => {
    const places = [
      { osm_id: 'a', name: 'First A' },
      { osm_id: 'b', name: 'First B' },
      { osm_id: 'a', name: 'Second A' },
    ];

    expect(toUniquePlaces(places, 10)).toEqual([
      { osm_id: 'a', name: 'First A' },
      { osm_id: 'b', name: 'First B' },
    ]);
  });

  it('stops once the cap is reached', () => {
    const places = [{ osm_id: 'a' }, { osm_id: 'b' }, { osm_id: 'c' }];

    expect(toUniquePlaces(places, 2)).toEqual([{ osm_id: 'a' }, { osm_id: 'b' }]);
  });

  it('returns an empty array for no places', () => {
    expect(toUniquePlaces([], 10)).toEqual([]);
  });
});
