const mockDisk = new Map<string, string>();

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => mockDisk.get(key) ?? null,
    setItemSync: (key: string, value: string) => mockDisk.set(key, value),
    removeItemSync: (key: string) => mockDisk.delete(key),
  },
}));

/** A fresh app launch: the modules load again and read whatever is on disk. */
function relaunch() {
  jest.resetModules();
}

/** Loads a module as the app would, from the current module registry. */
const load = {
  settings: () => jest.requireActual<typeof import('../settings')>('../settings'),
  connect: () => jest.requireActual<typeof import('../connect')>('../connect'),
  currency: () =>
    jest.requireActual<typeof import('@/features/settings/currency')>(
      '@/features/settings/currency',
    ),
};

const saved = (key: string) => JSON.parse(mockDisk.get(key) ?? 'null') as unknown;
const save = (key: string, value: unknown) => mockDisk.set(key, JSON.stringify(value));

beforeEach(() => {
  mockDisk.clear();
  relaunch();
});

describe('settings store', () => {
  it('starts from the defaults on a new install', () => {
    const { useSettingsStore } = load.settings();
    expect(useSettingsStore.getState()).toEqual({
      currency: 'INR',
      upiApp: 'gpay', // jest-expo runs as iOS
      upiAppPackage: null,
      lastGroupId: null,
    });
  });

  it('moves the old per-value keys into the new store on first launch', () => {
    save('settings:currency:v1', 'USD');
    save('settings:upi-app:v1', 'phonepe');
    save('settings:upi-app-package:v1', { packageName: 'com.phonepe.app', label: 'PhonePe' });
    save('expense:last-group:v1', 'g_123');

    const { useSettingsStore } = load.settings();
    const expected = {
      currency: 'USD',
      upiApp: 'phonepe',
      upiAppPackage: { packageName: 'com.phonepe.app', label: 'PhonePe' },
      lastGroupId: 'g_123',
    };
    // Hydrated synchronously: the first render already has the saved values.
    expect(useSettingsStore.persist.hasHydrated()).toBe(true);
    expect(useSettingsStore.getState()).toEqual(expected);
    expect(saved('store:settings:v1')).toEqual({ state: expected, version: 1 });
    // The old keys stay, as a fallback.
    expect(saved('settings:currency:v1')).toBe('USD');
  });

  it('prefers the new store over the old keys once it exists', () => {
    save('settings:currency:v1', 'USD');
    load.settings().useSettingsStore.setState({ currency: 'INR' });

    relaunch();
    const { useSettingsStore } = load.settings();
    expect(useSettingsStore.getState().currency).toBe('INR');
  });

  it('keeps a change across launches through the setting helpers', () => {
    const { currencySetting } = load.currency();
    const { useSettingsStore: store } = load.settings();
    const listener = jest.fn();
    currencySetting.subscribe(listener);
    currencySetting.set('USD');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(currencySetting.get()).toBe('USD');
    // Only its own value wakes it.
    store.setState({ lastGroupId: 'g_1' });
    expect(listener).toHaveBeenCalledTimes(1);

    relaunch();
    const { useSettingsStore } = load.settings();
    expect(useSettingsStore.getState()).toMatchObject({ currency: 'USD', lastGroupId: 'g_1' });
  });

  it('falls back to defaults for values it does not recognise', () => {
    save('settings:currency:v1', 'EUR');
    mockDisk.set('settings:upi-app:v1', 'not json');
    save('store:settings:v1', { state: { currency: 'GBP', lastGroupId: 42 }, version: 1 });
    const { useSettingsStore } = load.settings();
    expect(useSettingsStore.getState()).toMatchObject({
      currency: 'INR',
      upiApp: 'gpay',
      lastGroupId: null,
    });
  });

  it('migrates an older stored version', () => {
    save('settings:upi-app:v1', 'paytm');
    save('store:settings:v1', { state: { currency: 'USD' }, version: 0 });
    const { useSettingsStore } = load.settings();
    expect(useSettingsStore.getState()).toMatchObject({ currency: 'USD', upiApp: 'paytm' });
    expect(saved('store:settings:v1')).toMatchObject({ version: 1 });
  });
});

describe('connect store', () => {
  it('moves a pending join code from the old key, and clears it for good', () => {
    save('connect:pending:v1', 'U-ABC123');
    const first = load.connect();
    expect(first.useConnectStore.getState().pending).toBe('U-ABC123');

    first.useConnectStore.setState({ pending: null });
    relaunch();
    const { useConnectStore } = load.connect();
    expect(useConnectStore.getState().pending).toBeNull();
  });
});
