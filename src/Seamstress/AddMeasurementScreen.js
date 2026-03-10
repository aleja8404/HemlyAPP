import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Colors } from '../constants/Colors';
import { MeasurementService } from '../services/MeasurementService';
import { ClientService } from '../services/ClientService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker'; // Note: might need to install this or use a simple modal if not available, sticking to basic for now to avoid install if possible, but Picker is standard. 
// Actually standard Picker is deprecated in RN core. I'll use a simple modal selection or a dropdown if I can, or just a simple input for Client ID if passed, but better to select client.
// For simplicity in this iteration without adding more libs, I'll assume we navigate here FROM a client or select one via a simple list overlay if needed.
// Let's implement a simple "Select Client" view inside this screen if not provided.

const MEASUREMENT_FIELDS = [
    { key: 'busto', label: 'Busto' },
    { key: 'cintura', label: 'Cintura' },
    { key: 'cadera', label: 'Cadera' },
    { key: 'espalda', label: 'Ancho Espalda' },
    { key: 'talleDelantero', label: 'Talle Delantero' },
    { key: 'talleEspalda', label: 'Talle Espalda' },
    { key: 'largoManga', label: 'Largo Manga' },
    { key: 'largoTotal', label: 'Largo Total' },
    { key: 'cuello', label: 'Cuello' },
    { key: 'puno', label: 'Puño' },
];

const AddMeasurementScreen = ({ navigation, route }) => {
    const [clients, setClients] = useState([]);
    const [selectedClientId, setSelectedClientId] = useState(route.params?.clientId || null);
    const [values, setValues] = useState({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadClients();
    }, []);

    const loadClients = async () => {
        const data = await ClientService.getClients();
        setClients(data);
        // If no client selected and only one exists, select it
        if (!selectedClientId && data.length === 1) {
            setSelectedClientId(data[0].id);
        }
    };

    const handleSave = async () => {
        if (!selectedClientId) {
            Alert.alert('Error', 'Debes seleccionar un cliente');
            return;
        }

        // Check if at least one measurement is entered
        if (Object.keys(values).length === 0) {
            Alert.alert('Error', 'Ingresa al menos una medida');
            return;
        }

        setSaving(true);
        try {
            await MeasurementService.addMeasurement({
                clientId: selectedClientId,
                values,
                name: 'Toma de medidas' // Could be customisable
            });
            if (route.params?.onGoBack) {
                route.params.onGoBack();
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Error', 'No se pudo guardar');
        } finally {
            setSaving(false);
        }
    };

    const handleChange = (key, text) => {
        setValues(prev => ({ ...prev, [key]: text }));
    };

    const getClientName = () => {
        const c = clients.find(c => c.id === selectedClientId);
        return c ? c.name : 'Seleccionar Cliente';
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Registrar Medidas</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.section}>
                        <Text style={styles.label}>Cliente</Text>
                        {/* Simple Client Selection - Logic: If many clients, using a picker is complex without library. 
                 For now, we display a list if not selected, or the name if selected.
             */}
                        <TouchableOpacity
                            style={styles.clientSelector}
                            onPress={() => {
                                // For MVP, if not passed, we might need a better selector. 
                                // But let's cycle through them or show a simple alert sheet if few.
                                if (clients.length > 0) {
                                    Alert.alert(
                                        'Seleccionar Cliente',
                                        'Elige un cliente de la lista',
                                        clients.map(c => ({
                                            text: c.name,
                                            onPress: () => setSelectedClientId(c.id)
                                        })),
                                        { cancelable: true }
                                    );
                                } else {
                                    Alert.alert('Info', 'No hay clientes registrados. Agrega uno primero.');
                                    navigation.navigate('Clients');
                                }
                            }}
                        >
                            <Text style={styles.clientSelectorText}>{getClientName()}</Text>
                            <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.grid}>
                        {MEASUREMENT_FIELDS.map((field) => (
                            <View key={field.key} style={styles.fieldContainer}>
                                <Text style={styles.fieldLabel}>{field.label}</Text>
                                <TextInput
                                    style={styles.input}
                                    keyboardType="numeric"
                                    placeholder="cm"
                                    value={values[field.key] || ''}
                                    onChangeText={(text) => handleChange(field.key, text)}
                                />
                            </View>
                        ))}
                    </View>

                    <TouchableOpacity
                        style={[styles.saveButton, saving && styles.disabledButton]}
                        onPress={handleSave}
                        disabled={saving}
                    >
                        <Text style={styles.saveButtonText}>{saving ? 'Guardando...' : 'Guardar Medidas'}</Text>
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
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    content: {
        padding: 20,
    },
    section: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 8,
    },
    clientSelector: {
        backgroundColor: Colors.surface,
        padding: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.border,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    clientSelectorText: {
        fontSize: 16,
        color: Colors.primary,
        fontWeight: '500',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    fieldContainer: {
        width: '48%',
        marginBottom: 16,
    },
    fieldLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 6,
    },
    input: {
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        padding: 10,
        fontSize: 16,
        color: Colors.text,
    },
    saveButton: {
        backgroundColor: Colors.primary,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 40,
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

export default AddMeasurementScreen;
