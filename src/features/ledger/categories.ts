import type { Category } from '@/domain/types';

import type { IconName } from '@/components/icon';

/**
 * Each kind of expense has a color tag and an icon, so a list can be scanned by kind at a
 * glance. Colors are chosen to sit together on the dark page and to stay clear of the
 * money colors (mint = owed to you, coral = you owe).
 */
export const CATEGORY_META: Record<Category, { label: string; color: string; icon: IconName }> = {
  food: { label: 'Food', color: '#FFB36B', icon: 'food' },
  travel: { label: 'Travel', color: '#7FB2FF', icon: 'travel' },
  stay: { label: 'Stay', color: '#B9A0FF', icon: 'stay' },
  fun: { label: 'Fun', color: '#FF8FC8', icon: 'fun' },
  bills: { label: 'Bills', color: '#F2D46B', icon: 'bills' },
  shopping: { label: 'Shopping', color: '#6FD8E6', icon: 'shopping' },
  other: { label: 'Other', color: '#B6A6AD', icon: 'other' },
};

/** A translucent tint of a tag color, for the tile behind its icon. */
export function tint(hex: string, alpha = 0.16) {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}
