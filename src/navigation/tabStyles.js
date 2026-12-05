import React from 'react';
import { Platform, View, Text, StyleSheet } from 'react-native';
import Icon from '../components/Icon';
import { Colors } from '../constants/Colors';
import { Fonts, Shadow } from '../constants/Theme';

// Barra de pestañas Hemly Minimal: blanca, íconos outline, la activa en azul marino
// con un punto fucsia debajo. Sin animación a propósito: se cambia de pestaña muchas veces al día.

function TabIcon({ name, focused, color }) {
    return (
        <View style={styles.iconWrap}>
            <Icon name={name} size={23} color={color} strokeWidth={focused ? 2 : 1.75} />
        </View>
    );
}

function TabLabel({ focused, color, children }) {
    return (
        <View style={styles.labelWrap}>
            <Text style={[focused ? Fonts.semibold : Fonts.medium, styles.label, { color }]}>
                {children}
            </Text>
            <View style={[styles.dot, { opacity: focused ? 1 : 0 }]} />
        </View>
    );
}

// Opciones comunes para ambos navegadores de pestañas.
// `insets` viene de useSafeAreaInsets(); `iconFor(routeName)` devuelve el nombre del ícono.
export function tabScreenOptions({ insets, iconFor }) {
    // En Android con botones virtuales los íconos deben quedar por encima.
    const bottomPadding = Platform.OS === 'ios'
        ? Math.max(insets.bottom, 20)
        : Platform.OS === 'web'
            ? Math.max(insets.bottom, 10)
            : (insets.bottom > 20 ? insets.bottom + 8 : 40);

    return ({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarIcon: ({ focused, color }) => (
            <TabIcon name={iconFor(route.name)} focused={focused} color={color} />
        ),
        tabBarLabel: ({ focused, color, children }) => (
            <TabLabel focused={focused} color={color}>{children}</TabLabel>
        ),
        tabBarStyle: {
            height: 74 + bottomPadding,
            paddingBottom: bottomPadding,
            paddingTop: 10,
            borderTopWidth: 0,
            backgroundColor: Colors.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            ...Shadow.float,
        },
    });
}

const styles = StyleSheet.create({
    iconWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 30,
    },
    labelWrap: {
        alignItems: 'center',
    },
    label: {
        fontSize: 11,
        marginTop: 2,
    },
    dot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        backgroundColor: Colors.accent,
        marginTop: 4,
    },
});
