import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Alert } from '../utils/Alert';
import { Colors } from '../constants/Colors';
import { MeasurementService } from '../services/MeasurementService';
import { ClientService } from '../services/ClientService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';

const GARMENT_TYPES = [
    {
        id: 'Vestido',
        label: '👗 Vestido',
        fields: [
            { key: 'busto', label: 'Busto' },
            { key: 'cintura', label: 'Cintura' },
            { key: 'cadera', label: 'Cadera' },
            { key: 'largoTotal', label: 'Largo Total' },
            { key: 'talleDelantero', label: 'Talle Delantero' },
            { key: 'talleEspalda', label: 'Talle Espalda' },
            { key: 'espalda', label: 'Ancho Espalda' },
            { key: 'largoManga', label: 'Largo Manga' },
        ]
    },
    {
        id: 'Pantalón / Falda',
        label: '👖 Pantalón / Falda',
        fields: [
            { key: 'cintura', label: 'Cintura' },
            { key: 'cadera', label: 'Cadera' },
            { key: 'largoPantalon', label: 'Largo Pantalón / Falda' },
            { key: 'tiro', label: 'Tiro' },
            { key: 'muslo', label: 'Contorno Muslo' },
            { key: 'bota', label: 'Ancho Bota' },
        ]
    },
    {
        id: 'Blusa / Camisa',
        label: '👔 Blusa / Camisa',
        fields: [
            { key: 'busto', label: 'Busto' },
            { key: 'cintura', label: 'Cintura' },
            { key: 'espalda', label: 'Ancho Espalda' },
            { key: 'largoTorso', label: 'Largo Torso' },
            { key: 'largoManga', label: 'Largo Manga' },
            { key: 'cuello', label: 'Contorno Cuello' },
            { key: 'puno', label: 'Contorno Puño' },
        ]
    },
    {
        id: 'Chaqueta / Saco',
        label: '🧥 Chaqueta / Saco',
        fields: [
            { key: 'busto', label: 'Busto / Torso' },
            { key: 'cintura', label: 'Cintura' },
            { key: 'espalda', label: 'Ancho Espalda' },
            { key: 'hombro', label: 'Largo Hombro' },
            { key: 'largoManga', label: 'Largo Manga' },
            { key: 'largoChaqueta', label: 'Largo Chaqueta' },
            { key: 'sisa', label: 'Contorno Sisa' },
        ]
    },
    {
        id: 'Arreglo General',
        label: '✂️ Arreglo General',
        fields: [
            { key: 'largoAjuste', label: 'Largo a Ajustar' },
            { key: 'anchoAjuste', label: 'Ancho a Ajustar' },
            { key: 'cintura', label: 'Cintura' },
            { key: 'ruedo', label: 'Ruedo / Dobladillo' },
        ]
    }
];

const AddMeasurementScreen = ({ navigation, route }) => {
    const [clients, setClients] = useState([]);
    const [selectedClientId, setSelectedClientId] = useState(route.params?.clientId || null);
    const [selectedGarment, setSelectedGarment] = useState('Vestido');
    const [values, setValues] = useState({});
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadClients();
    }, []);

    const loadClients = async () => {
        const data = await ClientService.getClients();
        setClients(data);
        if (!selectedClientId && data.length === 1) {
            setSelectedClientId(data[0].id);
        }
    };

    const currentGarmentConfig = GARMENT_TYPES.find(g => g.id === selectedGarment) || GARMENT_TYPES[0];

    const handleSave = async () => {
        if (!selectedClientId) {
            Alert.alert('Error', 'Debes seleccionar un cliente');
            return;
        }

        // Check if at least one measurement value is provided
        const filledKeys = Object.keys(values).filter(k => values[k] && values[k].trim() !== '');
        if (filledKeys.length === 0 && !notes) {
            Alert.alert('Error', 'Ingresa al menos una medida o nota');
            return;
        }

        setSaving(true);
        try {
            const finalValues = { ...values };
            if (notes) finalValues.notas = notes;

            await MeasurementService.addMeasurement({
                clientId: selectedClientId,
                garmentType: selectedGarment,
                values: finalValues,
                name: `Toma de medidas - ${selectedGarment}`
            });

            if (route.params?.onGoBack) {
                route.params.onGoBack();
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Error', 'No se pudo guardar la medida');
        } finally {
            setSaving(false);
        }
    };

    const handleChange = (key, text) => {
        setValues(prev => ({ ...prev, [key]: text }));
    };

    const getClientName = () => {
        const c = clients.find(c => c.id === selectedClientId);
        return c ? c.name : 'Seleccionar Cliente...';
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Registrar Medidas</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    {/* Seleccionar Cliente */}
                    <View style={styles.section}>
                        <Text style={styles.label}>Cliente</Text>
                        <TouchableOpacity
                            style={styles.clientSelector}
                            onPress={() => {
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
                                }
                            }}
                        >
                            <Text style={styles.clientSelectorText}>{getClientName()}</Text>
                            <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {/* Seleccionar Tipo de Prenda */}
                    <View style={styles.section}>
                        <Text style={styles.label}>Tipo de Prenda a Confeccionar / Arreglar</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.garmentSelectorScroll}>
                            {GARMENT_TYPES.map(g => (
                                <TouchableOpacity
                                    key={g.id}
                                    style={[
                                        styles.garmentChip,
                                        selectedGarment === g.id && styles.garmentChipActive
                                    ]}
                                    onPress={() => {
                                        setSelectedGarment(g.id);
                                        // No reset values, but switch view
                                    }}
                                >
                                    <Text style={[
                                        styles.garmentChipText,
                                        selectedGarment === g.id && styles.garmentChipTextActive
                                    ]}>
                                        {g.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    {/* Medidas Específicas de la Prenda */}
                    <View style={styles.section}>
                        <Text style={styles.sectionHeaderTitle}>
                            Medidas Requeridas para {currentGarmentConfig.label}
                        </Text>
                        
                        <View style={styles.grid}>
                            {currentGarmentConfig.fields.map((field) => (
                                <View key={field.key} style={styles.fieldContainer}>
                                    <Text style={styles.fieldLabel}>{field.label}</Text>
                                    <View style={styles.inputWrapper}>
                                        <TextInput accessibilityLabel="0.0"
                                            style={styles.input}
                                            keyboardType="numeric"
                                            placeholder="0.0"
                                            value={values[field.key] || ''}
                                            onChangeText={(text) => handleChange(field.key, text)}
                                        />
                                        <Text style={styles.unitText}>cm</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* Notas adicionales */}
                    <View style={styles.section}>
                        <Text style={styles.label}>Notas o Especificaciones Adicionales</Text>
                        <TextInput accessibilityLabel="Entalle ceñido en cintura, manga 3/4"
                            style={styles.textArea}
                            placeholder="Ej. Entalle ceñido en cintura, manga 3/4..."
                            multiline
                            numberOfLines={3}
                            value={notes}
                            onChangeText={setNotes}
                        />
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
        fontWeight: '700',
        fontSize: 18,
        color: Colors.text,
    },
    content: {
        padding: 20,
        paddingBottom: 40,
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
    garmentSelectorScroll: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    garmentChip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        marginRight: 10,
    },
    garmentChipActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    garmentChipText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    garmentChipTextActive: {
        color: Colors.surface,
        fontWeight: 'bold',
    },
    sectionHeaderTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 12,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    fieldContainer: {
        width: '48%',
        marginBottom: 14,
    },
    fieldLabel: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 6,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        paddingRight: 10,
    },
    input: {
        flex: 1,
        padding: 10,
        fontSize: 16,
        color: Colors.text,
    },
    unitText: {
        fontSize: 13,
        color: Colors.textSecondary,
        fontWeight: '600',
    },
    textArea: {
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        padding: 12,
        fontSize: 14,
        color: Colors.text,
        textAlignVertical: 'top',
    },
    saveButton: {
        backgroundColor: Colors.primary,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 10,
        elevation: 3,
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
