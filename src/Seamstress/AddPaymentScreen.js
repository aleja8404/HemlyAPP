import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Colors } from '../constants/Colors';
import { PaymentService } from '../services/PaymentService';
import { ClientService } from '../services/ClientService';
import { OrderService } from '../services/OrderService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const AddPaymentScreen = ({ navigation, route }) => {
    const [clients, setClients] = useState([]);
    const [selectedClientId, setSelectedClientId] = useState(null);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [status, setStatus] = useState('Pagado'); // Pagado, Pendiente, Adelanto
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadClients();
    }, []);

    const loadClients = async () => {
        const data = await ClientService.getClients();
        setClients(data);
    };

    const handleSave = async () => {
        if (!selectedClientId) {
            Alert.alert('Error', 'Selecciona un cliente');
            return;
        }
        if (!amount) {
            Alert.alert('Error', 'Ingresa el monto');
            return;
        }

        setSaving(true);
        try {
            const selectedClient = clients.find(c => c.id === selectedClientId);
            await PaymentService.addPayment({
                clientId: selectedClientId,
                amount,
                note,
                status,
                clientName: selectedClient?.name || 'Cliente'
            });

            await OrderService.addOrder({
                clientId: selectedClientId,
                clientName: selectedClient?.name || 'Cliente',
                clientEmail: selectedClient?.email || '',
                clientPhone: selectedClient?.phone || '',
                item: note || 'Confección a Medida',
                description: `Servicio de confección/arreglo registrado por el taller.`,
                price: `$${Number(amount).toLocaleString('es-CO')}`,
                status: status === 'Pagado' ? 'En progreso' : 'Pendiente',
                progress: status === 'Pagado' ? 40 : 15,
            });

            if (route.params?.onGoBack) {
                route.params.onGoBack();
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Error', 'No se pudo registrar el pago');
        } finally {
            setSaving(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Registrar Pago</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Cliente</Text>
                        <TouchableOpacity
                            style={styles.selector}
                            onPress={() => {
                                if (clients.length > 0) {
                                    Alert.alert(
                                        'Seleccionar Cliente',
                                        'Elige un cliente',
                                        clients.map(c => ({
                                            text: c.name,
                                            onPress: () => setSelectedClientId(c.id)
                                        })),
                                        { cancelable: true }
                                    );
                                } else {
                                    Alert.alert('Info', 'Agrega clientes primero');
                                }
                            }}
                        >
                            <Text style={styles.selectorText}>
                                {selectedClientId ? clients.find(c => c.id === selectedClientId)?.name : 'Seleccionar...'}
                            </Text>
                            <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Monto</Text>
                        <TextInput
                            style={styles.input}
                            value={amount}
                            onChangeText={setAmount}
                            placeholder="0.00"
                            keyboardType="numeric"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Estado</Text>
                        <View style={styles.statusRow}>
                            {['Pagado', 'Pendiente', 'Adelanto'].map(s => (
                                <TouchableOpacity
                                    key={s}
                                    style={[styles.statusChip, status === s && styles.statusChipActive]}
                                    onPress={() => setStatus(s)}
                                >
                                    <Text style={[styles.statusText, status === s && styles.statusTextActive]}>{s}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Concepto / Nota</Text>
                        <TextInput
                            style={styles.input}
                            value={note}
                            onChangeText={setNote}
                            placeholder="Ej. Vestido de grado"
                        />
                    </View>

                    <TouchableOpacity
                        style={[styles.saveButton, saving && styles.disabledButton]}
                        onPress={handleSave}
                        disabled={saving}
                    >
                        <Text style={styles.saveButtonText}>{saving ? 'Guardando...' : 'Guardar Transacción'}</Text>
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
    selector: {
        backgroundColor: Colors.surface,
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.border,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    selectorText: {
        fontSize: 16,
        color: Colors.text,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statusChip: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    statusChipActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    statusText: {
        color: Colors.textSecondary,
        fontSize: 14,
    },
    statusTextActive: {
        color: Colors.surface,
        fontWeight: 'bold',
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

export default AddPaymentScreen;
