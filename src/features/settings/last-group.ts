import { createPersistedValue, usePersistedValue } from '@/lib/kv-store';

/** The group you last added an expense to, offered first next time. Device-only. */
export const lastGroupSetting = createPersistedValue<string | null>('expense:last-group:v1', null);

export const useLastGroupId = () => usePersistedValue(lastGroupSetting);
