import { matchesQuery } from '../search';

describe('matchesQuery', () => {
  it('matches everything when empty', () => expect(matchesQuery('Saul Goodman', '  ')).toBe(true));
  it('ignores case', () => expect(matchesQuery('Saul Goodman', 'saul')).toBe(true));
  it('ignores accents', () => expect(matchesQuery('Zoë Kapoor', 'zoe')).toBe(true));
  it('matches words in any order', () =>
    expect(matchesQuery('Vismay Garg', 'garg vis')).toBe(true));
  it('needs every word', () => expect(matchesQuery('Vismay Garg', 'vismay saul')).toBe(false));
});
