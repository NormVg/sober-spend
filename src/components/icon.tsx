import {
  Gear,
  Edit,
  Add,
  Airplane,
  ArrowSwapHorizontal,
  BagShopping,
  Bed,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  EmptyWallet,
  Flash,
  Gallery,
  Home,
  ForkKnife,
  Google,
  Logout,
  Qr,
  Receipt2,
  Refresh,
  Scan,
  Search,
  Shapes,
  Ticket,
  Trash2,
  User,
  UserAdd,
  UserRemove,
  Users,
  X,
  Bell,
  Repeat,
} from 'reicon-react-native';

import { Colors } from '@/constants/theme';

/**
 * The app's only icon set: Reicon (reicon.dev), as SVG so iOS and Android match exactly.
 * Refer to icons by what they mean in the app, not by their artwork.
 */
const ICONS = {
  plus: Add,
  close: X,
  back: ChevronLeft,
  down: ChevronDown,
  forward: ChevronRight,
  scan: Scan,
  search: Search,
  qr: Qr,
  check: Check,
  copy: Copy,
  trash: Trash2,
  signOut: Logout,
  google: Google,
  reset: Refresh,
  settle: ArrowSwapHorizontal,
  invite: UserAdd,
  removePerson: UserRemove,
  leave: Logout,
  bell: Bell,
  repeat: Repeat,
  edit: Edit,
  settings: Gear,
  camera: Camera,
  photos: Gallery,
  wallet: EmptyWallet,
  tab: Receipt2,
  home: Home,
  person: User,
  group: Users,
  // Kinds of expense
  food: ForkKnife,
  travel: Airplane,
  stay: Bed,
  fun: Ticket,
  bills: Flash,
  shopping: BagShopping,
  other: Shapes,
};

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 22,
  color = Colors.text,
  filled = false,
}: {
  name: IconName;
  size?: number;
  color?: string;
  /** The solid weight, for active states. */
  filled?: boolean;
}) {
  const Glyph = ICONS[name];
  return <Glyph size={size} color={color} weight={filled ? 'Filled' : 'Outline'} />;
}
