import { Image } from 'expo-image';

const SOURCES = {
  /** The chai glass and coin alone, on nothing: the in-app logo. */
  mark: require('@/assets/images/logo-mark.png'),
  /** The app icon: the chai glass and coin on its maroon tile, corners rounded. */
  tile: require('@/assets/images/logo-tile.png'),
};

/**
 * The Sober Spend logo: a rupee dropping into a cutting chai. `mark` (the default) has no
 * background, so it sits on the page; `tile` carries its own maroon background for the app
 * icon and splash. Decorative by default; pass `label` when it stands alone.
 */
export function Logo({
  size = 32,
  variant = 'mark',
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
