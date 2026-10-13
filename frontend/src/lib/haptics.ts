/**
 * Feedback haptique discret pour une sensation d'application mobile native.
 * Fonctionne sur Android Chrome et les navigateurs mobiles compatibles Web Vibration API.
 */
export function haptic(pattern: number | number[] = 15): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // Non supporté silencieusement (ex: desktop)
  }
}
