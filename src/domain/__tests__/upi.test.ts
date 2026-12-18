import {
  handoffUri,
  mccToCategory,
  parseUpiPayload,
  payeeName,
  qrSharePayload,
  normalizeUpiId,
  friendPayment,
  payMeUri,
  cardCode,
  UPI_APPS,
  NAMED_UPI_APPS,
  upiAppLabel,
  upiAppUri,
} from '../upi';

/** A shop's printed standee: static, so no amount. */
const SHOP = 'upi://pay?pa=chaayos@okhdfc&pn=Chaayos&mc=5812&cu=INR';
/** A person: address and name, nothing else. */
const PERSON = 'upi://pay?pa=riya@okhdfc&pn=Riya%20Sharma&cu=INR';

describe('parseUpiPayload', () => {
  it('reads a shop’s code', () => {
    const p = parseUpiPayload(SHOP);
    expect(p?.pa).toBe('chaayos@okhdfc');
    expect(p?.pn).toBe('Chaayos');
    expect(p?.mcc).toBe('5812');
    expect(p?.merchant).toBe(true);
    expect(p?.amountMinor).toBeNull();
  });

  it('reads a person’s code', () => {
    const p = parseUpiPayload(PERSON);
    expect(p?.merchant).toBe(false);
    expect(p?.pn).toBe('Riya Sharma');
  });

  it('treats mc=0000 as a person, not a shop', () => {
    expect(parseUpiPayload('upi://pay?pa=ab@bank&mc=0000')?.merchant).toBe(false);
  });

  it('treats any signed code as a shop', () => {
    expect(parseUpiPayload('upi://pay?pa=ab@bank&sign=abc')?.merchant).toBe(true);
    expect(parseUpiPayload('upi://pay?pa=ab@bank&orgid=159761')?.merchant).toBe(true);
  });

  it('reads an amount as minor units', () => {
    expect(parseUpiPayload(`${PERSON}&am=850.50`)?.amountMinor).toBe(85050);
  });

  it('ignores an amount of zero', () => {
    expect(parseUpiPayload(`${PERSON}&am=0`)?.amountMinor).toBeNull();
  });

  it('reads the other apps’ schemes', () => {
    expect(parseUpiPayload('tez://upi/pay?pa=ab@bank')?.pa).toBe('ab@bank');
    expect(parseUpiPayload('phonepe://pay?pa=ab@bank')?.pa).toBe('ab@bank');
    expect(parseUpiPayload('UPI://PAY?PA=AB@BANK')?.pa).toBe('ab@bank');
  });

  it('keeps the first of a repeated key', () => {
    expect(parseUpiPayload('upi://pay?pa=ab@bank&am=10&am=99')?.amountMinor).toBe(1000);
  });

  it('refuses what isn’t a payment', () => {
    expect(parseUpiPayload('https://soberspend.taohq.org/app/connect/U-7KQ2MX')).toBeNull();
    expect(parseUpiPayload('soberspend://connect/U-7KQ2MX')).toBeNull();
    expect(parseUpiPayload('upi://pay?id=123')).toBeNull();
    expect(parseUpiPayload('upi://pay?pa=not-an-address')).toBeNull();
    expect(parseUpiPayload('upi://pay')).toBeNull();
    expect(parseUpiPayload('')).toBeNull();
  });
});

describe('payeeName', () => {
  it('uses the name when there is one', () => {
    expect(payeeName(parseUpiPayload(PERSON)!)).toBe('Riya Sharma');
  });

  it('falls back to the address', () => {
    expect(payeeName(parseUpiPayload('upi://pay?pa=riya@okhdfc')!)).toBe('riya');
  });
});

describe('handoffUri', () => {
  it('hands a shop’s signed code over untouched', () => {
    const signed = 'upi://pay?pa=shop@okhdfc&mc=5411&sign=abcdef&orgid=159761';
    const p = parseUpiPayload(signed)!;
    expect(handoffUri(p, 90000)).toBe(signed);
  });

  it('fills the amount into an unsigned shop code that had none', () => {
    expect(handoffUri(parseUpiPayload(SHOP)!, 90000)).toBe(`${SHOP}&am=900.00`);
  });

  it('leaves a shop’s own amount alone', () => {
    const withAmount = `${SHOP}&am=120.00`;
    expect(handoffUri(parseUpiPayload(withAmount)!, 90000)).toBe(withAmount);
  });

  it('normalises a shop’s scheme so any app can take it', () => {
    const tez = 'tez://upi/pay?pa=shop@okhdfc&mc=5411';
    expect(handoffUri(parseUpiPayload(tez)!)).toBe('upi://pay?pa=shop@okhdfc&mc=5411');
  });

  it('builds a person’s link clean, without an amount typed here', () => {
    expect(handoffUri(parseUpiPayload(PERSON)!, 85000)).toBe(
      'upi://pay?pa=riya@okhdfc&pn=Riya%20Sharma&cu=INR',
    );
  });

  it('keeps an amount the person’s own code asked for', () => {
    expect(handoffUri(parseUpiPayload(`${PERSON}&am=850.00`)!)).toBe(
      'upi://pay?pa=riya@okhdfc&pn=Riya%20Sharma&cu=INR&am=850.00',
    );
  });

  it('leaves the @ in a VPA readable', () => {
    expect(handoffUri(parseUpiPayload(PERSON)!)).toContain('pa=riya@okhdfc');
  });
});

describe('upiAppUri', () => {
  it('puts the same parameters behind one app’s own scheme', () => {
    const p = parseUpiPayload(SHOP)!;
    expect(upiAppUri('gpay', p, 90000)).toBe(
      'tez://upi/pay?pa=chaayos@okhdfc&pn=Chaayos&mc=5812&cu=INR&am=900.00',
    );
    expect(upiAppUri('phonepe', p, 90000)).toMatch(/^phonepe:\/\/pay\?pa=chaayos@okhdfc&/);
    expect(upiAppUri('paytm', p, 90000)).toMatch(/^paytmmp:\/\/pay\?pa=chaayos@okhdfc&/);
  });

  it('leaves “any” as the link the phone resolves', () => {
    const p = parseUpiPayload(PERSON)!;
    expect(upiAppUri('any', p, 85000)).toBe(handoffUri(p, 85000));
  });

  it('keeps a person’s link free of a typed amount behind every scheme', () => {
    const p = parseUpiPayload(PERSON)!;
    expect(upiAppUri('gpay', p, 85000)).toBe(
      'tez://upi/pay?pa=riya@okhdfc&pn=Riya%20Sharma&cu=INR',
    );
  });

  it('keeps a signed shop code’s parameters untouched', () => {
    const signed = 'upi://pay?pa=shop@okhdfc&mc=5411&sign=abcdef&orgid=159761';
    expect(upiAppUri('phonepe', parseUpiPayload(signed)!, 90000)).toBe(
      'phonepe://pay?pa=shop@okhdfc&mc=5411&sign=abcdef&orgid=159761',
    );
  });

  it('names every app in the picker', () => {
    for (const app of UPI_APPS) expect(upiAppLabel(app.id)).toBe(app.label);
  });
});

describe('qrSharePayload', () => {
  it('sets the typed amount for a person', () => {
    expect(qrSharePayload(parseUpiPayload(PERSON)!, 85000)).toBe(`${PERSON}&am=850.00`);
  });

  it('sets the typed amount for a shop', () => {
    expect(qrSharePayload(parseUpiPayload(SHOP)!, 85000)).toBe(`${SHOP}&am=850.00`);
  });

  it('replaces an amount the code already carried', () => {
    expect(qrSharePayload(parseUpiPayload(`${SHOP}&am=120.00`)!, 90000)).toBe(`${SHOP}&am=900.00`);
  });

  it('leaves a signed code exactly as scanned', () => {
    const signed = 'upi://pay?pa=shop@okhdfc&mc=5411&sign=abcdef&orgid=159761';
    expect(qrSharePayload(parseUpiPayload(signed)!, 90000)).toBe(signed);
  });

  it('lowercases an uppercase scheme, as printed QRs sometimes shout', () => {
    const loud = 'UPI://pay?pa=shop@okhdfc&mc=5411';
    expect(qrSharePayload(parseUpiPayload(loud)!, 500)).toBe(
      'upi://pay?pa=shop@okhdfc&mc=5411&am=5.00&cu=INR',
    );
  });

  it('drops a shop’s amount when none was typed', () => {
    expect(qrSharePayload(parseUpiPayload(`${SHOP}&am=850.00`)!)).toBe(SHOP);
  });
});

describe('mccToCategory', () => {
  it('knows the everyday kinds of shop', () => {
    expect(mccToCategory('5812')).toBe('food');
    expect(mccToCategory('5411')).toBe('food');
    expect(mccToCategory('4121')).toBe('travel');
    expect(mccToCategory('7011')).toBe('stay');
    expect(mccToCategory('4900')).toBe('bills');
    expect(mccToCategory('5651')).toBe('shopping');
  });

  it('says nothing when it doesn’t know', () => {
    expect(mccToCategory('1234')).toBeNull();
    expect(mccToCategory(null)).toBeNull();
  });
});

describe('normalizeUpiId', () => {
  it('tidies a UPI ID', () => {
    expect(normalizeUpiId('  Riya.Sharma@OkHDFC ')).toBe('riya.sharma@okhdfc');
  });

  it('refuses what isn’t one', () => {
    expect(normalizeUpiId('riya')).toBeNull();
    expect(normalizeUpiId('riya@')).toBeNull();
    expect(normalizeUpiId('@okhdfc')).toBeNull();
    expect(normalizeUpiId('')).toBeNull();
  });
});

describe('friendPayment', () => {
  it('pays a friend’s UPI ID with the amount on it', () => {
    const p = friendPayment('riya@okhdfc', 'Riya Sharma', 60000);
    expect(p.raw).toBe('upi://pay?pa=riya@okhdfc&pn=Riya%20Sharma&am=600.00&cu=INR');
    expect(p.merchant).toBe(false);
    expect(parseUpiPayload(p.raw)?.amountMinor).toBe(60000);
  });

  it('opens a named app with the amount filled in', () => {
    expect(upiAppUri('gpay', friendPayment('riya@okhdfc', 'Riya', 60000))).toBe(
      'tez://upi/pay?pa=riya@okhdfc&pn=Riya&cu=INR&am=600.00',
    );
  });
});

describe('payMeUri', () => {
  it('is a plain person’s code any UPI app reads', () => {
    const uri = payMeUri('riya@okhdfc', 'Riya Sharma');
    expect(uri).toBe('upi://pay?pa=riya@okhdfc&pn=Riya%20Sharma&cu=INR');
    const p = parseUpiPayload(uri);
    expect(p?.pa).toBe('riya@okhdfc');
    expect(p?.merchant).toBe(false);
    expect(p?.amountMinor).toBeNull();
  });
});

describe('card QR: one code to pay or to split', () => {
  const uri = payMeUri('riya@okhdfc', 'Riya Sharma', 'U-D24N97');

  it('is a plain person’s payment for UPI apps, with the code in the note', () => {
    expect(uri).toBe(
      'upi://pay?pa=riya@okhdfc&pn=Riya%20Sharma&cu=INR&tn=Sober%20Spend%20U-D24N97',
    );
    const p = parseUpiPayload(uri);
    expect(p?.pa).toBe('riya@okhdfc');
    expect(p?.merchant).toBe(false);
    expect(p?.amountMinor).toBeNull();
  });

  it('gives Sober Spend the friend code', () => {
    expect(cardCode(uri)).toBe('U-D24N97');
    expect(cardCode('UPI://PAY?pa=riya@okhdfc&tn=sober%20spend%20u-d24n97')).toBe('U-D24N97');
  });

  it('ignores every other payment code', () => {
    expect(cardCode('upi://pay?pa=shop@ybl&pn=Shop&tn=Order%20U-D24N97')).toBeNull();
    expect(cardCode('upi://pay?pa=shop@ybl&pn=Shop')).toBeNull();
    expect(cardCode('upi://pay?pa=x@y&tn=Sober%20Spend%20G-FLAT4B')).toBeNull();
    expect(cardCode('https://soberspend.taohq.org/app/connect/U-D24N97')).toBeNull();
  });
});

describe('UPI_APPS', () => {
  const clean = 'upi://pay?pa=riya@okhdfc&pn=Riya%20Sharma&cu=INR';

  it('lists the named apps in the order the picker shows them', () => {
    expect(UPI_APPS.map((app) => app.id)).toEqual([
      'gpay',
      'phonepe',
      'paytm',
      'supermoney',
      'navi',
      'slice',
      'cred',
      'amazonpay',
      'mobikwik',
      'bhim',
      'any',
    ]);
  });

  it('gives every named app a label, a mark and its own package', () => {
    for (const app of NAMED_UPI_APPS) {
      expect(upiAppLabel(app.id)).toBe(app.label);
      expect(app.mark.length).toBeGreaterThan(0);
      expect(app.packageName).toMatch(/^[a-z0-9_.]+$/i);
    }
    expect(new Set(NAMED_UPI_APPS.map((a) => a.packageName)).size).toBe(NAMED_UPI_APPS.length);
  });

  it('aims a link at the apps whose payment scheme is known', () => {
    const p = parseUpiPayload(PERSON)!;
    expect(upiAppUri('gpay', p)).toBe(clean.replace('upi://pay', 'tez://upi/pay'));
    expect(upiAppUri('phonepe', p)).toBe(clean.replace('upi://pay', 'phonepe://pay'));
    expect(upiAppUri('paytm', p)).toBe(clean.replace('upi://pay', 'paytmmp://pay'));
  });

  it('never invents a scheme: other apps get the plain upi link', () => {
    const p = parseUpiPayload(PERSON)!;
    for (const app of UPI_APPS.filter((a) => a.scheme === null || a.id === 'any')) {
      expect(upiAppUri(app.id, p)).toBe(clean);
    }
  });
});

describe('UPI AutoPay mandates', () => {
  const MANDATE =
    'upi://mandate?pa=netflix@hdfcbank&pn=Netflix&mc=4899&tr=TR123&am=649.00&amrule=EXACT&recur=MONTHLY&validitystart=01012027&validityend=01012030&cu=INR&sign=ABC%3D%3D';

  it('reads a mandate: who, how much and how often', () => {
    const p = parseUpiPayload(MANDATE);
    expect(p).toMatchObject({
      pa: 'netflix@hdfcbank',
      pn: 'Netflix',
      amountMinor: 64900,
      mcc: '4899',
      mandate: true,
      merchant: true,
      recur: 'month',
    });
  });

  it('takes the ceiling when there’s no fixed amount', () => {
    const p = parseUpiPayload('upi://mandate?pa=gym@icici&pn=Gym&mam=1500.00&recur=YEARLY');
    expect(p?.amountMinor).toBe(150000);
    expect(p?.recur).toBe('year');
  });

  it('leaves the schedule out when it isn’t monthly or yearly', () => {
    expect(parseUpiPayload('upi://mandate?pa=a1@icici&am=10&recur=WEEKLY')?.recur).toBeNull();
    expect(parseUpiPayload('upi://mandate?pa=a1@icici&am=10')?.recur).toBeNull();
  });

  it('refuses a mandate without a valid payee', () => {
    expect(parseUpiPayload('upi://mandate?pn=Netflix&am=649')).toBeNull();
  });

  it('is handed over exactly as scanned, never as a payment', () => {
    const p = parseUpiPayload(MANDATE);
    if (!p) throw new Error('expected a mandate');
    expect(handoffUri(p, 99900)).toBe(MANDATE);
    expect(upiAppUri('gpay', p, 99900)).toBe(MANDATE);
    expect(upiAppUri('phonepe', p)).toBe(MANDATE);
    expect(qrSharePayload(p, 99900)).toBe(MANDATE);
  });

  it('leaves payment codes as they were', () => {
    expect(parseUpiPayload(SHOP)?.mandate).toBeUndefined();
  });
});
