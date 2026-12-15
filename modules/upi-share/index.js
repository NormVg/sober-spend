import { requireOptionalNativeModule } from 'expo-modules-core';

// null inside Expo Go (no custom native code there) — needs a dev/APK build.
export default requireOptionalNativeModule('UpiShare');
