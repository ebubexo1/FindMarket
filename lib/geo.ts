/**
 * Small geodesy helpers used by in-app walking navigation.
 *
 * The phone's GPS gives a position, not a route. These functions turn two
 * positions into the three things a shopper actually needs: how far, which
 * direction, and when they have arrived.
 */

export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

export function normalizeDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Great-circle distance in metres. */
export function haversineMeters(
  fromLatitude: number,
  fromLongitude: number,
  toLatitude: number,
  toLongitude: number,
): number {
  const earthRadius = 6_371_000;
  const dLat = toRadians(toLatitude - fromLatitude);
  const dLng = toRadians(toLongitude - fromLongitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(fromLatitude)) *
      Math.cos(toRadians(toLatitude)) *
      Math.sin(dLng / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Initial bearing from the first point to the second, 0° = north. */
export function bearingDegrees(
  fromLatitude: number,
  fromLongitude: number,
  toLatitude: number,
  toLongitude: number,
): number {
  const fromLat = toRadians(fromLatitude);
  const toLat = toRadians(toLatitude);
  const dLng = toRadians(toLongitude - fromLongitude);

  const y = Math.sin(dLng) * Math.cos(toLat);
  const x =
    Math.cos(fromLat) * Math.sin(toLat) -
    Math.sin(fromLat) * Math.cos(toLat) * Math.cos(dLng);

  return normalizeDegrees(toDegrees(Math.atan2(y, x)));
}

const COMPASS_POINTS = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
];

export function compassPoint(degrees: number): string {
  const index = Math.round(normalizeDegrees(degrees) / 45) % COMPASS_POINTS.length;
  return COMPASS_POINTS[index] ?? "north";
}

/**
 * Describe the turn needed when the phone's compass heading is known.
 * A negative relative angle means the stall is to the left.
 */
export function turnInstruction(bearing: number, heading: number): string {
  const relative = ((bearing - heading + 540) % 360) - 180;
  const magnitude = Math.abs(relative);

  if (magnitude < 12) return "Straight ahead";
  if (magnitude < 40) return relative > 0 ? "Bear slightly right" : "Bear slightly left";
  if (magnitude < 115) return relative > 0 ? "Turn right" : "Turn left";
  return "Turn around";
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(0, Math.round(meters))} m`;
  const kilometres = meters / 1000;
  return `${kilometres.toFixed(kilometres < 10 ? 1 : 0)} km`;
}

/** Walking time at a relaxed 1.35 m/s. */
export function formatEta(meters: number): string {
  const minutes = Math.max(1, Math.round(meters / 1.35 / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Round a distance up to a readable radar range. */
export function niceRange(meters: number): number {
  const steps = [50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000];
  for (const step of steps) {
    if (meters <= step) return step;
  }
  return Math.ceil(meters / 10_000) * 10_000;
}

/** Point on a circle where 0° is up and 90° is right. */
export function polarPoint(
  centerX: number,
  centerY: number,
  radius: number,
  angleDegrees: number,
): { x: number; y: number } {
  const radians = toRadians(angleDegrees - 90);
  return {
    x: centerX + radius * Math.cos(radians),
    y: centerY + radius * Math.sin(radians),
  };
}
