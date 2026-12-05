import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import Icon from './Icon';
import { Colors } from '../constants/Colors';
import { Space, Type, Shadow } from '../constants/Theme';
import PressableScale from './PressableScale';

/**
 * Cabecera común de las pantallas principales (estilo Hemly Minimal):
 * fondo blanco, título grande en azul marino, acción principal en un círculo fucsia
 * y espacio opcional (children) para buscador o filtros.
 * La pantalla que la usa NO debe aplicar el borde superior del SafeAreaView:
 * la cabecera deja el espacio con el inset real.
 */
export default function ScreenHeader({ title, subtitle, action, secondaryAction, children }) {
    const insets = useSafeAreaInsets();
    const focused = useIsFocused();

    return (
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
            {focused && <StatusBar style="dark" />}
            <View style={styles.row}>
                <View style={{ flex: 1 }}>
                    <Text style={Type.display} accessibilityRole="header">{title}</Text>
                    {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                </View>
                {secondaryAction && (
                    <PressableScale
                        style={styles.ghostButton}
                        onPress={secondaryAction.onPress}
                        accessibilityLabel={secondaryAction.label}
                        hitSlop={6}
                        scaleTo={0.92}
                    >
                        <Icon name={secondaryAction.icon} size={20} color={Colors.primary} />
                    </PressableScale>
                )}
                {action && (
                    <PressableScale
                        style={styles.actionButton}
                        onPress={action.onPress}
                        accessibilityLabel={action.label}
                        hitSlop={6}
                        scaleTo={0.92}
                    >
                        <Icon name={action.icon || 'add'} size={22} color={Colors.onPrimary} strokeWidth={2} />
                    </PressableScale>
                )}
            </View>
            {children ? <View style={styles.extra}>{children}</View> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: Space.screen,
        paddingBottom: 16,
        backgroundColor: Colors.background,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    subtitle: {
        ...Type.bodySm,
        marginTop: 4,
    },
    actionButton: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: Colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 12,
        ...Shadow.float,
    },
    ghostButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 12,
    },
    extra: {
        marginTop: 20,
    },
});
