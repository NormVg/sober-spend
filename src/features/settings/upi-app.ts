import { storeField } from '@/stores/field';
import { useSettingsStore } from '@/stores/settings';

export type { UpiAppPackageRef } from '@/stores/settings';

/**
 * Which app a scanned payment opens in, remembered once picked. The default is Android's own
 * chooser (`any`) there, and Google Pay on iOS (see `@/stores/settings`).
 */
export const upiAppSetting = storeField(useSettingsStore, 'upiApp');

export const useUpiApp = () => useSettingsStore((s) => s.upiApp);

/** An installed Android UPI app chosen to receive the payment QR image directly. */
export const upiAppPackageSetting = storeField(useSettingsStore, 'upiAppPackage');

export const useUpiAppPackage = () => useSettingsStore((s) => s.upiAppPackage);
