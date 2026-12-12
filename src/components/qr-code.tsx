import createQr from 'qrcode-generator';
import { useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

/** Renders `value` as a QR code. Dark modules on a light field so any camera can read it. */
export function QRCode({
  value,
  size,
  fg,
  bg,
}: {
  value: string;
  size: number;
  fg: string;
  bg: string;
}) {
  const { path, count } = useMemo(() => {
    const qr = createQr(0, 'M');
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
    return { path: d, count: n + 4 }; // 2-module quiet zone on each side
  }, [value]);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${count} ${count}`} accessibilityLabel="QR code">
      <Rect width={count} height={count} fill={bg} />
      <Path d={path} fill={fg} />
    </Svg>
  );
}
