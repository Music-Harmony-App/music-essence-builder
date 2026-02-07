/**
 * Haptic feedback utility using the Vibration API
 * Provides tactile feedback for button presses and actions
 */

type HapticType = 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'selection';

const hapticPatterns: Record<HapticType, number | number[]> = {
  light: 10,
  medium: 20,
  heavy: 30,
  success: [10, 50, 20],
  error: [50, 30, 50],
  selection: 5,
};

/**
 * Check if vibration is supported
 */
export const isHapticSupported = (): boolean => {
  return 'vibrate' in navigator;
};

/**
 * Trigger haptic feedback
 * @param type - The type of haptic feedback
 */
export const triggerHaptic = (type: HapticType = 'light'): void => {
  if (!isHapticSupported()) return;
  
  try {
    const pattern = hapticPatterns[type];
    navigator.vibrate(pattern);
  } catch (error) {
    // Silently fail if vibration is not available
    console.debug('Haptic feedback not available:', error);
  }
};

/**
 * Trigger haptic on button press
 */
export const hapticPress = (): void => triggerHaptic('light');

/**
 * Trigger haptic on successful action
 */
export const hapticSuccess = (): void => triggerHaptic('success');

/**
 * Trigger haptic on error
 */
export const hapticError = (): void => triggerHaptic('error');

/**
 * Trigger haptic on selection change
 */
export const hapticSelection = (): void => triggerHaptic('selection');

/**
 * React hook for haptic feedback
 */
export const useHaptic = () => {
  return {
    trigger: triggerHaptic,
    press: hapticPress,
    success: hapticSuccess,
    error: hapticError,
    selection: hapticSelection,
    isSupported: isHapticSupported(),
  };
};
