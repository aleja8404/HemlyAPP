import React, { useEffect, useState } from 'react';
import { StyleSheet, Platform, View } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withDelay,
    Easing,
    useReducedMotion,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as SplashScreen from 'expo-splash-screen';
import { Colors } from '../constants/Colors';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

// Igual que imageWidth en el plugin expo-splash-screen de app.config.js:
// la animación arranca exactamente donde termina la pantalla nativa.
const LOGO_SIZE = 200;
// Tiempo mínimo en pantalla, para que la animación se vea completa aunque la sesión cargue rápido.
const MIN_VISIBLE_MS = 1500;

const logo = require('../../assets/splash-logo.png');

/**
 * Entrada de la app: el logo, un hilo fucsia que se cose debajo y el lema.
 * Tapa la carga de la sesión y se desvanece cuando `ready` es true.
 */
export default function IntroSplash({ ready, onFinish }) {
    const reduced = useReducedMotion();
    // En iOS/Android la pantalla nativa ya mostró el logo quieto: arrancamos desde ahí.
    // En web no hay pantalla nativa, así que el logo aparece.
    const startsVisible = Platform.OS !== 'web';

    const logoOpacity = useSharedValue(startsVisible ? 1 : 0);
    const logoScale = useSharedValue(startsVisible || reduced ? 1 : 0.94);
    const thread = useSharedValue(0);
    const tagline = useSharedValue(0);
    const overlay = useSharedValue(1);
    const [minElapsed, setMinElapsed] = useState(false);

    useEffect(() => {
        if (!startsVisible) {
            logoOpacity.set(withTiming(1, { duration: 450, easing: EASE_OUT }));
            logoScale.set(withTiming(1, { duration: 450, easing: EASE_OUT }));
        }
        thread.set(withDelay(250, withTiming(1, { duration: 650, easing: EASE_IN_OUT })));
        tagline.set(withDelay(600, withTiming(1, { duration: 400, easing: EASE_OUT })));

        const timer = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!ready || !minElapsed) return;
        overlay.set(withTiming(0, { duration: 320, easing: EASE_OUT }, (finished) => {
            if (finished) scheduleOnRN(onFinish);
        }));
        if (!reduced) {
            logoScale.set(withTiming(1.04, { duration: 320, easing: EASE_OUT }));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, minElapsed]);

    const overlayStyle = useAnimatedStyle(() => ({ opacity: overlay.get() }));

    const logoStyle = useAnimatedStyle(() => ({
        opacity: logoOpacity.get(),
        transform: [{ scale: logoScale.get() }],
    }));

    // El hilo se "cose" de izquierda a derecha; con movimiento reducido solo aparece.
    const threadStyle = useAnimatedStyle(() => (
        reduced
            ? { opacity: thread.get() }
            : { transform: [{ scaleX: thread.get() }] }
    ));

    const taglineStyle = useAnimatedStyle(() => ({
        opacity: tagline.get(),
        transform: [{ translateY: reduced ? 0 : (1 - tagline.get()) * 6 }],
    }));

    return (
        <Animated.View
            style={[StyleSheet.absoluteFill, styles.container, overlayStyle]}
            pointerEvents="none"
            accessibilityLabel="Hemly"
            onLayout={() => { SplashScreen.hideAsync().catch(() => {}); }}
        >
            <Animated.Image source={logo} style={[styles.logo, logoStyle]} resizeMode="contain" />
            <View style={styles.below}>
                <Animated.View style={[styles.thread, threadStyle]} />
                <Animated.Text style={[styles.tagline, taglineStyle]}>
                    Tu taller, siempre a mano
                </Animated.Text>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.brandNavy,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
    },
    logo: {
        width: LOGO_SIZE,
        height: LOGO_SIZE,
    },
    // Debajo del logo, sin empujarlo: el logo queda en el centro exacto, como en la pantalla nativa.
    below: {
        position: 'absolute',
        top: '50%',
        marginTop: LOGO_SIZE / 2 + 8,
        alignItems: 'center',
    },
    thread: {
        width: 96,
        height: 2,
        borderRadius: 1,
        backgroundColor: Colors.accent,
        transformOrigin: 'left',
        marginBottom: 16,
    },
    tagline: {
        fontStyle: 'italic',
        fontSize: 18,
        color: 'rgba(255, 255, 255, 0.82)',
        letterSpacing: 0.2,
    },
});
