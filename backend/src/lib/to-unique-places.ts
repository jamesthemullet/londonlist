export function toUniquePlaces<Place extends { osm_id: string }>(places: Place[], cap: number): Place[] {
  const seen = new Set<string>();
  const result: Place[] = [];

  for (const place of places) {
    if (seen.has(place.osm_id)) continue;
    seen.add(place.osm_id);
    result.push(place);
    if (result.length >= cap) break;
  }

  return result;
}
