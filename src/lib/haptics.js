/**
 * Native Haptic Feedback Engine
 * Feature-detected and gated for Android browsers only so iOS/desktop never block or throw.
 */

function triggerVibrate(pattern) {
  if (typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  const ua = navigator.userAgent || '';
  if (!/android/i.test(ua)) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore restricted/background tab vibration errors
  }
}

export const haptic = {
  // Light tap for bottom nav tab switches and icon clicks
  light: () => triggerVibrate(10),

  // Medium feedback for drawer toggles, modals, and dropdowns
  medium: () => triggerVibrate(22),

  // Heavy feedback for key settings toggles or dev mode actions
  heavy: () => triggerVibrate(35),

  // Multi-step pulse cadence for successful copy / contact form send
  success: () => triggerVibrate([10, 30, 15]),

  // Double pulse for warning or cancel actions
  warning: () => triggerVibrate([20, 40, 20]),

  // Rapid pulse for errors or failed auth
  error: () => triggerVibrate([40, 60, 40, 60, 50]),
};

export default haptic;
