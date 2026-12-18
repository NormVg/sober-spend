import { guessCategory, guessRepeats } from '../category-guess';
import { parseUpiPayload } from '../upi';

/** A code with just the parts a guess reads. */
const code = (pa: string, pn: string | null = null, note: string | null = null, mcc = null) => ({
  pa,
  pn,
  note,
  mcc: mcc as string | null,
});

describe('guessCategory', () => {
  it('trusts the merchant category code first', () => {
    expect(guessCategory({ ...code('x1@okaxis', 'Netflix'), mcc: '5812' })).toBe('food');
    expect(guessCategory({ ...code('x1@okaxis'), mcc: '7011' })).toBe('stay');
  });

  it('knows codes Indian counters print that the shared table leaves out', () => {
    expect(guessCategory({ ...code('x1@okaxis'), mcc: '5541' })).toBe('travel');
    expect(guessCategory({ ...code('x1@okaxis'), mcc: '4814' })).toBe('bills');
    expect(guessCategory({ ...code('x1@okaxis'), mcc: '5912' })).toBe('other');
  });

  it('falls back to the words when the code is unknown', () => {
    expect(guessCategory({ ...code('x1@okaxis', 'SWIGGY'), mcc: '1234' })).toBe('food');
  });

  it('reads the payee name', () => {
    expect(guessCategory(code('q123@ybl', 'SWIGGY'))).toBe('food');
    expect(guessCategory(code('q123@ybl', "McDonald's"))).toBe('food');
    expect(guessCategory(code('q123@ybl', 'Sharma Dhaba'))).toBe('food');
    expect(guessCategory(code('q123@ybl', 'Café Coffee Day'))).toBe('food');
  });

  it('reads the UPI ID before the @, words run together or not', () => {
    expect(guessCategory(code('swiggy.stores@axb'))).toBe('food');
    expect(guessCategory(code('zomatoorder@hdfcbank'))).toBe('food');
    expect(guessCategory(code('irctcipay@icici'))).toBe('travel');
    expect(guessCategory(code('bookmyshow.payu@hdfcbank'))).toBe('fun');
  });

  it('reads the note', () => {
    expect(guessCategory(code('q123@ybl', 'R K Enterprises', 'Mobile recharge'))).toBe('bills');
  });

  it('guesses each kind', () => {
    expect(guessCategory(code('q@ybl', 'Rapido'))).toBe('travel');
    expect(guessCategory(code('q@ybl', 'Indian Oil Petrol Pump'))).toBe('travel');
    expect(guessCategory(code('q@ybl', 'OYO Rooms'))).toBe('stay');
    expect(guessCategory(code('q@ybl', 'Green Valley PG'))).toBe('stay');
    expect(guessCategory(code('q@ybl', 'PVR Cinemas'))).toBe('fun');
    expect(guessCategory(code('q@ybl', 'Spotify India'))).toBe('fun');
    expect(guessCategory(code('q@ybl', 'Vi'))).toBe('bills');
    expect(guessCategory(code('q@ybl', 'Indane Gas Agency'))).toBe('bills');
    expect(guessCategory(code('q@ybl', 'Blinkit'))).toBe('shopping');
    expect(guessCategory(code('q@ybl', 'JioMart'))).toBe('shopping');
    expect(guessCategory(code('q@ybl', 'Jio'))).toBe('bills');
    expect(guessCategory(code('q@ybl', 'Sri Balaji Stores'))).toBe('shopping');
    expect(guessCategory(code('q@ybl', 'Apollo Pharmacy'))).toBe('other');
  });

  it('prefers a specific word over a generic shop word', () => {
    expect(guessCategory(code('q@ybl', 'Chai Point Store'))).toBe('food');
    expect(guessCategory(code('q@ybl', 'New Medical Store'))).toBe('other');
  });

  it('matches whole words only', () => {
    expect(guessCategory(code('vikram.s@okhdfc', 'Vikram Singh'))).toBeNull();
    expect(guessCategory(code('q@ybl', 'Gaspar D’Souza'))).toBeNull();
    expect(guessCategory(code('q@ybl', 'Olaf Menon'))).toBeNull();
    expect(guessCategory(code('q@ybl', 'Pgupta Traders'))).toBeNull();
    expect(guessCategory(code('q@ybl', 'Mohit Kumar', 'Vis'))).toBeNull();
    expect(guessCategory(code('q@ybl', 'Actor Studio'))).toBeNull();
  });

  it('says nothing for a person’s code', () => {
    const riya = parseUpiPayload('upi://pay?pa=riya@okhdfc&pn=Riya%20Sharma&cu=INR');
    expect(riya && guessCategory(riya)).toBeNull();
    const card = parseUpiPayload(
      'upi://pay?pa=arjun@oksbi&pn=Arjun&cu=INR&tn=Sober%20Spend%20U-AB12CD',
    );
    expect(card && guessCategory(card)).toBeNull();
  });

  it('reads a scanned shop code end to end', () => {
    const shop = parseUpiPayload('upi://pay?pa=swiggy.stores@axb&pn=SWIGGY&cu=INR');
    expect(shop && guessCategory(shop)).toBe('food');
  });
});

describe('guessRepeats', () => {
  it('takes a mandate’s own schedule first', () => {
    const monthly = parseUpiPayload(
      'upi://mandate?pa=shop@hdfc&pn=Corner%20Store&am=100.00&recur=MONTHLY',
    );
    const yearly = parseUpiPayload('upi://mandate?pa=shop@hdfc&pn=Spotify&am=100&recur=YEARLY');
    expect(monthly && guessRepeats(monthly)).toBe('month');
    expect(yearly && guessRepeats(yearly)).toBe('year');
  });

  it('knows subscription brands, as whole words', () => {
    expect(guessRepeats(code('q1@ybl', 'NETFLIX'))).toBe('month');
    expect(guessRepeats(code('q1@ybl', 'YouTube Premium'))).toBe('month');
    expect(guessRepeats(code('q1@ybl', 'Amazon Prime'))).toBe('month');
    expect(guessRepeats(code('q1@ybl', 'Prime Video'))).toBe('month');
    expect(guessRepeats(code('q1@ybl', 'cult.fit'))).toBe('month');
    expect(guessRepeats(code('q1@ybl', 'Iron Gym'))).toBe('month');
    expect(guessRepeats(code('spotify.in@icici'))).toBe('month');
    expect(guessRepeats(code('q1@ybl', null, 'ChatGPT Plus'))).toBe('month');
  });

  it('doesn’t find a brand inside a longer word or out of order', () => {
    expect(guessRepeats(code('q1@ybl', 'Gymkhana Stores'))).toBeNull();
    expect(guessRepeats(code('q1@ybl', 'Applebee Cafe'))).toBeNull();
    expect(guessRepeats(code('q1@ybl', 'YouTube'))).toBeNull();
    expect(guessRepeats(code('q1@ybl', 'Premium YouTube'))).toBeNull();
    expect(guessRepeats(code('amazon@apl', 'Amazon'))).toBeNull();
  });

  it('reads subscription-like merchant codes', () => {
    for (const mcc of ['4899', '5815', '5816', '5817', '5818', '7997'])
      expect(guessRepeats({ ...code('x1@okaxis', 'Shop'), mcc })).toBe('month');
    expect(guessRepeats({ ...code('x1@okaxis', 'Shop'), mcc: '5812' })).toBeNull();
  });

  it('says nothing for a plain shop', () => {
    expect(guessRepeats(code('q1@ybl', 'Sharma Dhaba'))).toBeNull();
  });
});
