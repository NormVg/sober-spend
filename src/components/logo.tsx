import { Image } from 'expo-image';

const SOURCES = {
  /** The app icon: the chai glass and coin on its maroon tile, corners rounded. */
  tile: require('@/assets/images/logo-tile.png'),
  /** The chai glass and coin alone, on nothing, for light or busy backgrounds. */
  mark: require('@/assets/images/logo-mark.png'),
};

/**
 * The Sober Spend logo: a rupee dropping into a cutting chai. `tile` (the default) carries its
 * own maroon background, so it reads on our dark ink; `mark` has none. Decorative by default,
 * since it sits beside the wordmark; pass `label` when it stands alone.
 */
export function Logo({
  size = 32,
  variant = 'tile',
  label,
}: {
  size?: number;
  variant?: keyof typeof SOURCES;
  label?: string;
}) {
  return (
    <Image
      source={SOURCES[variant]}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessible={Boolean(label)}
      accessibilityLabel={label}
      accessibilityIgnoresInvertColors
    />
  );
}
