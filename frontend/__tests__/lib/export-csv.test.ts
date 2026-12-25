import { buildCsvContent, downloadCsv, sanitiseFilename } from '../../lib/export-csv';

describe('buildCsvContent', () => {
  it('returns header row when items is empty', () => {
    expect(buildCsvContent([])).toBe('Name,Category,Status,Notes,Latitude,Longitude');
  });

  it('renders a done item correctly', () => {
    const csv = buildCsvContent([
      { name: 'British Museum', category: 'museum', completed: true, notes: null, lat: 51.5194, lng: -0.127 },
    ]);
    expect(csv).toBe(
      'Name,Category,Status,Notes,Latitude,Longitude\r\nBritish Museum,museum,Done,,51.5194,-0.127',
    );
  });

  it('renders a to-do item correctly', () => {
    const csv = buildCsvContent([
      { name: 'Hyde Park', category: 'park', completed: false, notes: 'Go in summer', lat: null, lng: null },
    ]);
    expect(csv).toBe('Name,Category,Status,Notes,Latitude,Longitude\r\nHyde Park,park,To do,Go in summer,,');
  });

  it('wraps names with commas in quotes', () => {
    const csv = buildCsvContent([
      { name: 'Cake, Sugar & Spice', category: null, completed: false, notes: null, lat: null, lng: null },
    ]);
    const rows = csv.split('\r\n');
    expect(rows[1]).toMatch(/^"Cake, Sugar & Spice",,To do,,,$/);
  });

  it('escapes double quotes inside cell values', () => {
    const csv = buildCsvContent([
      { name: 'The "Best" Pub', category: null, completed: false, notes: null, lat: null, lng: null },
    ]);
    const rows = csv.split('\r\n');
    expect(rows[1]).toMatch(/^"The ""Best"" Pub"/);
  });

  it('handles null category and notes', () => {
    const csv = buildCsvContent([
      { name: 'Place', category: null, completed: false, notes: null, lat: null, lng: null },
    ]);
    expect(csv).toBe('Name,Category,Status,Notes,Latitude,Longitude\r\nPlace,,To do,,,');
  });

  it('renders multiple rows in order', () => {
    const csv = buildCsvContent([
      { name: 'A', category: null, completed: false, notes: null, lat: null, lng: null },
      { name: 'B', category: null, completed: true, notes: null, lat: null, lng: null },
    ]);
    const rows = csv.split('\r\n');
    expect(rows).toHaveLength(3);
    expect(rows[1]).toMatch(/^A,/);
    expect(rows[2]).toMatch(/^B,/);
  });
});

describe('sanitiseFilename', () => {
  it('lowercases and replaces spaces with hyphens', () => {
    expect(sanitiseFilename('My London List')).toBe('my-london-list');
  });

  it('collapses consecutive non-alphanum to a single hyphen', () => {
    expect(sanitiseFilename('Museums & Parks!')).toBe('museums-parks');
  });

  it('strips leading and trailing hyphens', () => {
    expect(sanitiseFilename('  Trip  ')).toBe('trip');
  });

  it('falls back to "list" for an empty string', () => {
    expect(sanitiseFilename('')).toBe('list');
  });

  it('falls back to "list" for a string of only special chars', () => {
    expect(sanitiseFilename('---')).toBe('list');
  });
});

describe('downloadCsv', () => {
  it('creates a temporary link, clicks it and cleans up', () => {
    const createObjectURL = jest.fn().mockReturnValue('blob:test');
    const revokeObjectURL = jest.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadCsv('my-list.csv', 'a,b');

    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');
    expect(document.querySelector('a[download]')).toBeNull();
    click.mockRestore();
  });
});
