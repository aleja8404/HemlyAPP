import React from 'react';
import { View, TextInput, StyleSheet, Pressable, Platform } from 'react-native';
import Icon from './Icon';
import { Colors } from '../constants/Colors';
import { Fonts, Radius } from '../constants/Theme';

// Buscador tipo píldora (estilo Airbnb) para ir dentro de ScreenHeader.
export default function HeaderSearch({ value, onChangeText, placeholder, label }) {
    return (
        <View style={styles.box}>
            <Icon name="search" size={20} color={Colors.textMuted} />
            <TextInput
                accessibilityLabel={label || placeholder}
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor={Colors.textMuted}
                value={value}
                onChangeText={onChangeText}
                returnKeyType="search"
            />
            {!!value && (
                <Pressable
                    onPress={() => onChangeText('')}
                    accessibilityRole="button"
                    accessibilityLabel="Borrar búsqueda"
                    hitSlop={12}
                >
                    <Icon name="close-circle" size={20} color={Colors.textMuted} />
                </Pressable>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    box: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surfaceMuted,
        borderRadius: Radius.pill,
        paddingHorizontal: 18,
        height: 52,
    },
    input: {
        flex: 1,
        marginLeft: 10,
        fontSize: 15,
        ...Fonts.regular,
        color: Colors.text,
        height: '100%',
        ...Platform.select({ web: { outlineStyle: 'none' } }),
    },
});
