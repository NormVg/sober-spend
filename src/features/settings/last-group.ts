import { storeField } from '@/stores/field';
import { useSettingsStore } from '@/stores/settings';

/** The group you last added an expense to, offered first next time. Device-only. */
export const lastGroupSetting = storeField(useSettingsStore, 'lastGroupId');

export const useLastGroupId = () => useSettingsStore((s) => s.lastGroupId);
