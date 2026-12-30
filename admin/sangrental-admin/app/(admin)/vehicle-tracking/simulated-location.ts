// Các vùng mô phỏng nhỏ ở phía trong đất liền Đà Nẵng, tránh vùng biển ven bờ.
const areas: [number, number][] = [
  [16.0544, 108.1950],
  [16.0450, 108.1850],
  [16.0350, 108.1950],
  [16.0650, 108.1850],
  [16.0220, 108.1900],
  [16.0500, 108.1750],
];

export function simulatedLocation(id: string): [number, number] {
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  const [latitude, longitude] = areas[hash % areas.length];
  const latitudeOffset = (((hash >>> 4) % 2001) / 1000 - 1) * 0.001;
  const longitudeOffset = (((hash >>> 15) % 2001) / 1000 - 1) * 0.001;
  return [latitude + latitudeOffset, longitude + longitudeOffset];
}
