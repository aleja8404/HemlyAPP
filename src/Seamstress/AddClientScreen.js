import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { Alert } from '../utils/Alert';
import { Colors } from '../constants/Colors';
import { ClientService } from '../services/ClientService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';

const AddClientScreen = ({ navigation, route }) => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        if (!name.trim()) {
            Alert.alert('Campo Requerido', 'Por favor ingresa el nombre del cliente.');
            return;
        }

        setSaving(true);
        try {
            await ClientService.addClient({
                name: name.trim(),
                phone: phone.trim(),
                email: email.trim(),
                address: address.trim(),
                notes: notes.trim(),
            });

            if (route.params?.onGoBack) {
                route.params.onGoBack();
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Error', 'No se pudo guardar el cliente. Intenta nuevamente.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
            >
                <View style={styles.header}>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Nuevo Cliente</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Nombre Completo *</Text>
                        <TextInput accessibilityLabel="María Gómez"
                            style={styles.input}
                            value={name}
                            onChangeText={setName}
                            placeholder="Ej. María Gómez"
                            placeholderTextColor={Colors.textMuted}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Teléfono</Text>
                        <TextInput accessibilityLabel="300 123 4567"
                            style={styles.input}
                            value={phone}
                            onChangeText={setPhone}
                            placeholder="Ej. 300 123 4567"
                            placeholderTextColor={Colors.textMuted}
                            keyboardType="phone-pad"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Email</Text>
                        <TextInput accessibilityLabel="maria@email.com"
                            style={styles.input}
                            value={email}
                            onChangeText={setEmail}
                            placeholder="Ej. maria@email.com"
                            placeholderTextColor={Colors.textMuted}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Dirección / Ciudad</Text>
                        <TextInput accessibilityLabel="Calle 100 # 15-20, Bogotá"
                            style={styles.input}
                            value={address}
                            onChangeText={setAddress}
                            placeholder="Ej. Calle 100 # 15-20, Bogotá"
                            placeholderTextColor={Colors.textMuted}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Notas y Medidas Especiales</Text>
                        <TextInput accessibilityLabel="Preferencias, tipo de prendas, medidas, etc."
                            style={[styles.input, styles.textArea]}
                            value={notes}
                            onChangeText={setNotes}
                            placeholder="Preferencias, tipo de prendas, medidas, etc."
                            placeholderTextColor={Colors.textMuted}
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                        />
                    </View>

                    <TouchableOpacity
                        style={[styles.saveButton, saving && styles.disabledButton]}
                        onPress={handleSave}
                        disabled={saving}
                        activeOpacity={0.85}
                    >
                        {saving ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Text style={styles.saveButtonText}>Guardar Cliente</Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {

        fontWeight: '700',
        fontSize: 18,

        color: Colors.text,
    },
    content: {
        padding: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 8,
    },
    input: {
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: Colors.text,
    },
    textArea: {
        height: 100,
    },
    saveButton: {
        backgroundColor: Colors.primary,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 20,
    },
    disabledButton: {
        opacity: 0.7,
    },
    saveButtonText: {
        color: Colors.surface,
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default AddClientScreen;
