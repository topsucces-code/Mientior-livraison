import * as Haptics from 'expo-haptics';

/**
 * Utilitaire pour le feedback haptique avec différents niveaux d'intensité
 */
export class HapticFeedback {
  /**
   * Feedback léger pour les interactions simples (touches de catégories, boutons)
   */
  static light() {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }

  /**
   * Feedback moyen pour les interactions importantes (sélection de service, navigation)
   */
  static medium() {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }

  /**
   * Feedback fort pour les actions critiques (confirmation, erreurs)
   */
  static heavy() {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }

  /**
   * Feedback de succès pour les actions réussies
   */
  static success() {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }

  /**
   * Feedback d'avertissement
   */
  static warning() {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }

  /**
   * Feedback d'erreur
   */
  static error() {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }

  /**
   * Feedback de sélection pour les éléments de liste
   */
  static selection() {
    try {
      Haptics.selectionAsync();
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }
}

/**
 * Hooks pour utiliser le haptic feedback dans les composants
 */
export const useHapticFeedback = () => {
  return {
    light: HapticFeedback.light,
    medium: HapticFeedback.medium,
    heavy: HapticFeedback.heavy,
    success: HapticFeedback.success,
    warning: HapticFeedback.warning,
    error: HapticFeedback.error,
    selection: HapticFeedback.selection,
  };
};
