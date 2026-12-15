export type InstalledUpiApp = {
  packageName: string;
  label: string;
  /** PNG icon, base64 without a data-URI prefix. */
  icon: string;
};

type UpiShareModule = {
  /** Every installed Android app that can handle a UPI payment link. */
  listUpiApps: () => Promise<InstalledUpiApp[]>;
  /**
   * Sends a payment QR PNG straight into one UPI app (`ACTION_SEND image/png`
   * targeted at its package). Rejects with `NO_IMAGE_HANDLER` when that app
   * cannot receive a shared image.
   */
  shareQrToApp: (pngBase64: string, packageName: string) => Promise<boolean>;
};

/** Null where the native module is not linked (Expo Go, iOS, web). */
declare const UpiShare: UpiShareModule | null;

export default UpiShare;
