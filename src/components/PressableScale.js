import React, { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { haptic as haptics } from '../utils/haptics';

// Botón que se hunde un 3 % al tocarlo (120 ms, en el hilo de interfaz).
// La respuesta llega al apoyar el dedo; la acción, al levantarlo.
//  - style:          aspecto visual (fondo, borde, padding). Es lo que se escala.
//  - containerStyle: ubicación en el layout (ancho, márgenes).
//  - haptic:         'selection' | 'light' | 'success' para confirmar un cambio con vibración.
export default function PressableScale({
    children,
    style,
    containerStyle,
    onPress,
    haptic,
    disabled,
    scaleTo = 0.97,
    ...rest
}) {
    const [pressed, setPressed] = useState(false);
    const reduced = useReducedMotion();

    return (
        <Pressable
            {...rest}
            style={containerStyle}
            disabled={disabled}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            onPress={(e) => {
                if (haptic && haptics[haptic]) haptics[haptic]();
                onPress?.(e);
            }}
            pressRetentionOffset={16}
            accessibilityRole={rest.accessibilityRole || 'button'}
            accessibilityState={{ disabled: !!disabled, ...rest.accessibilityState }}
        >
            <Animated.View
                style={[
                    style,
                    styles.transition,
                    { transform: [{ scale: pressed && !reduced ? scaleTo : 1 }] },
                    pressed && reduced && styles.pressedReduced,
                ]}
            >
                {children}
            </Animated.View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    transition: {
        transitionProperty: ['transform', 'opacity'],
        transitionDuration: '120ms',
        transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
    },
    // Con "reducir movimiento" activado no hay escala: solo un leve cambio de opacidad.
    pressedReduced: {
        opacity: 0.85,
    },
});
