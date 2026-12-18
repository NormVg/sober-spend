import { storeField } from '@/stores/field';
import { useSettingsStore } from '@/stores/settings';

import { CURRENCIES } from './currencies';

export { CURRENCIES, type CurrencyCode } from './currencies';

/** One currency for the whole app, chosen by the user on this device. */
export const currencySetting = storeField(useSettingsStore, 'currency');

export const useCurrencySetting = () => useSettingsStore((s) => s.currency);

export const useCurrency = () => CURRENCIES[useCurrencySetting()];
