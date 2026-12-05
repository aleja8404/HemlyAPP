import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Easing,
    Image,
    StatusBar,
    ScrollView,
    Pressable,
    useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from '../../components/Icon';
import PressableScale from '../../components/PressableScale';
import { Colors } from '../../constants/Colors';
import { Fonts, Radius, Shadow, Space } from '../../constants/Theme';

// Pantalla de bienvenida: diseño "Bienvenida / Elegir rol" aprobado en Stitch
// (proyecto Hemly 2.0 — Minimal). Se elige un rol y luego se continúa.

const ROLES = [
    {
        id: 'seamstress',
        icon: 'cut',
        title: 'Soy modista',
        desc: 'Gestiona clientes, medidas, pagos y moldes',
    },
    {
        id: 'customer',
        icon: 'person',
        title: 'Soy cliente',
        desc: 'Encuentra modistas cerca y sigue tus pedidos',
    },
];

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

const RoleCard = ({ role, selected, onPress }) => (
    <PressableScale
        haptic="selection"
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${role.title}. ${role.desc}`}
        style={[styles.card, selected ? styles.cardSelected : styles.cardIdle]}
    >
        <View style={[styles.iconWrap, selected ? styles.iconWrapSelected : styles.iconWrapIdle]}>
            <Icon name={role.icon} size={20} color={Colors.primary} />
        </View>
        <View style={styles.cardText}>
            <Text style={styles.cardTitle}>{role.title}</Text>
            <Text style={styles.cardDesc}>{role.desc}</Text>
        </View>
        <Icon
            name="chevron-forward"
            size={20}
            color={selected ? Colors.primary : Colors.textMuted}
        />
    </PressableScale>
);

const RoleSelectionScreen = ({ navigation }) => {
    const [role, setRole] = useState('seamstress');
    const { height } = useWindowDimensions();
    const illustrationSize = height < 700 ? 150 : 192;

    const fade = useRef(new Animated.Value(0)).current;
    const rise = useRef(new Animated.Value(16)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fade, { toValue: 1, duration: 380, easing: EASE_OUT, useNativeDriver: true }),
            Animated.timing(rise, { toValue: 0, duration: 380, easing: EASE_OUT, useNativeDriver: true }),
        ]).start();
    }, []);

    const goLogin = () => navigation.navigate('Login', { role });

    return (
        <SafeAreaView style={styles.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                bounces={false}
            >
                <Animated.View style={{ opacity: fade, transform: [{ translateY: rise }] }}>
                    <View style={styles.hero}>
                        <Image
                            source={require('../../../assets/illustrations/maniqui-taller.png')}
                            style={{ width: illustrationSize, height: illustrationSize }}
                            resizeMode="contain"
                            accessibilityIgnoresInvertColors
                            accessible={false}
                        />
                        <Text style={styles.brand}>Hemly</Text>
                        <Text style={styles.title} accessibilityRole="header">
                            Tu taller, más cerca
                        </Text>
                        <Text style={styles.subtitle}>¿Cómo quieres usar Hemly?</Text>
                    </View>

                    <View style={styles.cards}>
                        {ROLES.map((r) => (
                            <RoleCard
                                key={r.id}
                                role={r}
                                selected={role === r.id}
                                onPress={() => {
                                    setRole(r.id);
                                    navigation.navigate('Login', { role: r.id });
                                }}
                            />
                        ))}
                    </View>

                    <View style={styles.footer}>
                        <PressableScale
                            haptic="light"
                            onPress={goLogin}
                            accessibilityRole="button"
                            containerStyle={styles.ctaContainer}
                            style={styles.cta}
                        >
                            <Text style={styles.ctaText}>Continuar</Text>
                        </PressableScale>

                        <View style={styles.loginRow}>
                            <Text style={styles.loginText}>¿Ya tienes cuenta?</Text>
                            <Pressable onPress={goLogin} accessibilityRole="link" hitSlop={10}>
                                <Text style={styles.loginLink}>Inicia sesión</Text>
                            </Pressable>
                        </View>
                    </View>
                </Animated.View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: Colors.surface,
    },
    scroll: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: Space.screen,
        paddingVertical: 32,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
    },

    hero: {
        alignItems: 'center',
    },
    brand: {
        ...Fonts.bold,
        marginTop: 12,
        fontSize: 17,
        letterSpacing: -0.2,
        color: Colors.primary,
    },
    title: {
        ...Fonts.extrabold,
        marginTop: 8,
        fontSize: 32,
        lineHeight: 38,
        letterSpacing: -0.9,
        color: Colors.primary,
        textAlign: 'center',
    },
    subtitle: {
        ...Fonts.regular,
        marginTop: 8,
        fontSize: 16,
        lineHeight: 24,
        color: Colors.textSecondary,
        textAlign: 'center',
    },

    cards: {
        marginTop: 32,
        gap: 16,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        padding: 20,
        borderRadius: Radius.card,
        borderWidth: 2,
    },
    cardSelected: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primarySoft,
    },
    cardIdle: {
        borderColor: 'transparent',
        backgroundColor: Colors.surface,
        ...Shadow.soft,
    },
    iconWrap: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconWrapSelected: {
        backgroundColor: Colors.primaryMuted,
    },
    iconWrapIdle: {
        backgroundColor: Colors.surfaceMuted,
    },
    cardText: {
        flex: 1,
        minWidth: 0,
    },
    cardTitle: {
        ...Fonts.bold,
        fontSize: 16,
        lineHeight: 22,
        color: Colors.primary,
    },
    cardDesc: {
        ...Fonts.regular,
        marginTop: 2,
        fontSize: 14,
        lineHeight: 20,
        color: Colors.textSecondary,
    },

    footer: {
        marginTop: 40,
        alignItems: 'center',
        gap: 20,
    },
    ctaContainer: {
        alignSelf: 'stretch',
    },
    cta: {
        height: 56,
        borderRadius: Radius.pill,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadow.float,
    },
    ctaText: {
        ...Fonts.semibold,
        fontSize: 16,
        color: '#FFFFFF',
    },
    loginRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    loginText: {
        ...Fonts.regular,
        fontSize: 14,
        color: Colors.textSecondary,
    },
    loginLink: {
        ...Fonts.semibold,
        fontSize: 14,
        color: Colors.accent,
    },
});

export default RoleSelectionScreen;
