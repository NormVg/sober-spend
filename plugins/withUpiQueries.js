// Android 11+ (API 30) hides other installed apps unless you declare them in
// <queries>. We list installed UPI apps natively and check which of them can
// receive a shared QR image, so each UPI scheme and package is declared here —
// otherwise the query resolves to nothing and those apps look absent.
const { withAndroidManifest } = require('expo/config-plugins');

// Each UPI app's private scheme + its package name (package helps resolution
// and lets us target the exact app with the shared QR image).
const UPI_SCHEMES = ['upi', 'tez', 'phonepe', 'paytmmp', 'bhim', 'gpay'];
const UPI_PACKAGES = [
  'com.google.android.apps.nbu.paisa.user', // Google Pay
  'com.phonepe.app', // PhonePe
  'net.one97.paytm', // Paytm
  'in.org.npci.upiapp', // BHIM
  'in.amazon.mShop.android.shopping', // Amazon Pay
  'money.super.payments', // super.money
  'com.naviapp', // Navi
  'indwin.c3.shareapp', // slice
  'com.dreamplug.androidapp', // CRED
  'com.mobikwik_new', // MobiKwik
];

module.exports = function withUpiQueries(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const queries = (manifest.queries ??= [{}])[0];

    const schemeIntents = UPI_SCHEMES.map((scheme) => ({
      action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
      data: [{ $: { 'android:scheme': scheme } }],
    }));
    const packageEntries = UPI_PACKAGES.map((p) => ({ $: { 'android:name': p } }));

    queries.intent = [...(queries.intent ?? []), ...schemeIntents];
    queries.package = [...(queries.package ?? []), ...packageEntries];
    return mod;
  });
};
