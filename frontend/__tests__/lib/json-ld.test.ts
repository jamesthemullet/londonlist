import { safeJsonLd, schemaTypeForCategory } from '../../lib/json-ld';

describe('schemaTypeForCategory', () => {
  it('maps known categories to their Schema.org type', () => {
    expect(schemaTypeForCategory('museum')).toBe('Museum');
    expect(schemaTypeForCategory('restaurant')).toBe('Restaurant');
    expect(schemaTypeForCategory('cafe')).toBe('CafeOrCoffeeShop');
    expect(schemaTypeForCategory('bar')).toBe('BarOrPub');
    expect(schemaTypeForCategory('park')).toBe('Park');
    expect(schemaTypeForCategory('hotel')).toBe('Hotel');
    expect(schemaTypeForCategory('theatre')).toBe('PerformingArtsTheater');
    expect(schemaTypeForCategory('cinema')).toBe('MovieTheater');
    expect(schemaTypeForCategory('gallery')).toBe('ArtGallery');
    expect(schemaTypeForCategory('library')).toBe('Library');
  });

  it('is case-insensitive', () => {
    expect(schemaTypeForCategory('Museum')).toBe('Museum');
    expect(schemaTypeForCategory('RESTAURANT')).toBe('Restaurant');
  });

  it('falls back to TouristAttraction for unknown categories', () => {
    expect(schemaTypeForCategory('waterfall')).toBe('TouristAttraction');
    expect(schemaTypeForCategory('market')).toBe('TouristAttraction');
  });

  it('returns TouristAttraction when category is null', () => {
    expect(schemaTypeForCategory(null)).toBe('TouristAttraction');
  });
});

describe('safeJsonLd', () => {
  it('serialises a plain object as valid JSON', () => {
    const result = safeJsonLd({ '@type': 'WebSite', name: 'London List' });
    expect(JSON.parse(result)).toEqual({ '@type': 'WebSite', name: 'London List' });
  });

  it('escapes < so a </script> sequence cannot break out of a script tag', () => {
    const result = safeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(result).not.toContain('</script>');
    expect(result).toContain('\\u003c/script\\u003e');
    // Still valid JSON after escaping
    expect(JSON.parse(result).name).toBe('</script><script>alert(1)</script>');
  });

  it('escapes > and & as well', () => {
    const result = safeJsonLd({ name: 'A > B & C < D' });
    expect(result).not.toMatch(/[<>&]/);
    expect(JSON.parse(result).name).toBe('A > B & C < D');
  });

  it('handles nested objects and arrays', () => {
    const data = {
      '@type': 'ItemList',
      items: [{ name: 'Café <test>', position: 1 }],
    };
    const result = safeJsonLd(data);
    expect(result).not.toContain('<');
    const parsed = JSON.parse(result);
    expect(parsed.items[0].name).toBe('Café <test>');
  });
});
