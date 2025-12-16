const { mkRecurrence, formatDate, parseSmartTokens } = require('../cli');

describe('mkRecurrence', () => {
  test('maps daily to 🔁 1d', () => {
    expect(mkRecurrence('daily')).toBe('🔁 1d');
    expect(mkRecurrence('day')).toBe('🔁 1d');
  });

  test('maps weekly to 🔁 1w', () => {
    expect(mkRecurrence('weekly')).toBe('🔁 1w');
    expect(mkRecurrence('week')).toBe('🔁 1w');
  });

  test('maps ISO style intervals', () => {
    expect(mkRecurrence('2w')).toBe('🔁 2w');
    expect(mkRecurrence('3d')).toBe('🔁 3d');
    expect(mkRecurrence('1M')).toBe('🔁 1M');
    expect(mkRecurrence('5y')).toBe('🔁 5y');
  });

  test('defaults to prefixing unknown', () => {
    expect(mkRecurrence('foobar')).toBe('🔁 foobar');
  });
});

describe('formatDate', () => {
  test('formats a Date object as YYYY-MM-DD', () => {
    const dt = new Date('2024-06-01T12:00:00Z');
    expect(formatDate(dt)).toBe('2024-06-01');
  });
});

describe('parseSmartTokens', () => {
  test('parses priority via !n syntax', () => {
    const { priority } = parseSmartTokens(['!2']);
    expect(priority).toBe('🔺2');
  });

  test('parses due date via ^ prefix', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const val = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth()+1).padStart(2,'0')}-${String(tomorrow.getDate()).padStart(2,'0')}`;
    const result = parseSmartTokens([`^${val}`]);
    expect(result.due).toBe(val);
  });

  test('parses start date via ~ prefix', () => {
    const dt = '2024-05-10';
    const result = parseSmartTokens([`~${dt}`]);
    expect(result.start).toBe('2024-05-10');
  });

  test('parses recurrence via * prefix', () => {
    expect(parseSmartTokens(['*weekly']).repeat).toBe('🔁 1w');
    expect(parseSmartTokens(['*2w']).repeat).toBe('🔁 2w');
  });

  test('parses tags and location', () => {
    const res = parseSmartTokens(['#home', '@office']);
    expect(res.tags).toContain('#home');
    expect(res.location).toBe('📍 office');
  });

  test('parses key:value syntax fallback', () => {
    const tokens = ['due:2024-06-15', 'repeat:monthly', 'tag:urgent,work', 'priority:3', 'list:inbox', 'location:HQ'];
    const res = parseSmartTokens(tokens);
    expect(res.due).toBe('2024-06-15');
    expect(res.repeat).toBe('🔁 1M');
    expect(res.tags).toEqual(expect.arrayContaining(['#urgent', '#work']));
    expect(res.priority).toBe('🔺3');
    expect(res.list).toBe('inbox');
    expect(res.location).toBe('📍 HQ');
  });

  test('accumulates text parts for unknown tokens', () => {
    const res = parseSmartTokens(['Buy', 'milk', 'this', 'morning']);
    expect(res.textParts).toEqual(['Buy', 'milk', 'this', 'morning']);
  });

  test('parses mixed tokens correctly', () => {
    const tokens = ['Plan', 'event', '^2024-07-01', '*monthly', '!1', '#work', '@home', 'list:projects'];
    const res = parseSmartTokens(tokens);
    expect(res.textParts).toEqual(['Plan', 'event']);
    expect(res.due).toBe('2024-07-01');
    expect(res.repeat).toBe('🔁 1M');
    expect(res.priority).toBe('🔺1');
    expect(res.tags).toEqual(['#work']);
    expect(res.location).toBe('📍 home');
    expect(res.list).toBe('projects');
  });
});
