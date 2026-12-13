// Which install and notification steps apply to this device. iPadOS reports
// itself as a Mac, so a touch screen tells the two apart.
export type Device = "ios" | "android" | "desktop";

export function detectDevice(
  userAgent: string,
  maxTouchPoints: number,
): Device {
  if (/iPhone|iPad|iPod/.test(userAgent)) return "ios";
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) return "ios";
  if (/Android/.test(userAgent)) return "android";
  return "desktop";
}

export function currentDevice(): Device {
  return detectDevice(navigator.userAgent, navigator.maxTouchPoints ?? 0);
}
