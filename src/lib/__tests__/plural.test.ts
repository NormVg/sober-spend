import { joinNames, peopleCount } from '../plural';

describe('peopleCount', () => {
  it('keeps one person singular', () => expect(peopleCount(1)).toBe('1 person'));
  it('counts two people', () => expect(peopleCount(2)).toBe('2 people'));
  it('counts none', () => expect(peopleCount(0)).toBe('0 people'));
});

describe('joinNames', () => {
  it('is empty with no names', () => expect(joinNames([])).toBe(''));
  it('leaves one name alone', () => expect(joinNames(['You'])).toBe('You'));
  it('joins two', () => expect(joinNames(['You', 'Aman'])).toBe('You and Aman'));
  it('joins three', () => expect(joinNames(['You', 'Aman', 'Riya'])).toBe('You, Aman and Riya'));
  it('folds the rest into a count', () =>
    expect(joinNames(['You', 'Aman', 'Riya', 'Kabir', 'Meera'])).toBe('You, Aman and 3 others'));
});
