import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// Vibraciones breves. En web no existen: se ignoran sin error.
// Regla: una por evento con significado (elegir, confirmar), nunca como única señal.
const run = (fn) => {
    if (Platform.OS === 'web') return;
    fn().catch(() => {});
};

export const haptic = {
    selection: () => run(() => Haptics.selectionAsync()),
    light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
    success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
    error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
