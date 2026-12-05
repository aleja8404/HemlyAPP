import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Alert } from '../utils/Alert';
import { Colors } from '../constants/Colors';
import { PaymentService } from '../services/PaymentService';
import { ClientService } from '../services/ClientService';
import { OrderService } from '../services/OrderService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';

const AddPaymentScreen = ({ navigation, route }) => {
    const paymentToEdit = route.params?.paymentToEdit;
    const isEditing = !!paymentToEdit;

    const [clients, setClients] = useState([]);
    const [selectedClientId, setSelectedClientId] = useState(paymentToEdit?.clientId || null);
    const [totalAmount, setTotalAmount] = useState(paymentToEdit?.totalAmount ? String(paymentToEdit.totalAmount) : (paymentToEdit?.amount ? String(paymentToEdit.amount) : ''));
    const [advanceAmount, setAdvanceAmount] = useState(paymentToEdit?.advanceAmount !== undefined ? String(paymentToEdit.advanceAmount) : '');
    const [note, setNote] = useState(paymentToEdit?.note || '');
    const [status, setStatus] = useState(paymentToEdit?.status || 'Pendiente');
    
    // Dates (YYYY-MM-DD)
    const todayStr = new Date().toISOString().split('T')[0];
    const [orderDate, setOrderDate] = useState(
        paymentToEdit?.orderDate ? paymentToEdit.orderDate.split('T')[0] : todayStr
    );
    const [advanceDate, setAdvanceDate] = useState(
        paymentToEdit?.advanceDate ? paymentToEdit.advanceDate.split('T')[0] : todayStr
    );
    const [fullPaymentDate, setFullPaymentDate] = useState(
        paymentToEdit?.fullPaymentDate ? paymentToEdit.fullPaymentDate.split('T')[0] : todayStr
    );

    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadClients();
    }, []);

    // Recalcular saldo pendiente y estado automáticamente
    const totalNum = parseFloat(totalAmount) || 0;
    const advanceNum = parseFloat(advanceAmount) || 0;
    const pendingNum = Math.max(0, totalNum - advanceNum);

    const handleTotalChange = (val) => {
        setTotalAmount(val);
        const tot = parseFloat(val) || 0;
        const adv = parseFloat(advanceAmount) || 0;
        const pend = Math.max(0, tot - adv);
        if (pend === 0 && tot > 0) setStatus('Pagado');
        else if (adv > 0) setStatus('Con Adelanto');
        else setStatus('Pendiente');
    };

    const handleAdvanceChange = (val) => {
        setAdvanceAmount(val);
        const adv = parseFloat(val) || 0;
        const tot = parseFloat(totalAmount) || 0;
        const pend = Math.max(0, tot - adv);
        if (pend === 0 && tot > 0) setStatus('Pagado');
        else if (adv > 0) setStatus('Con Adelanto');
        else setStatus('Pendiente');
    };

    const loadClients = async () => {
        const data = await ClientService.getClients();
        setClients(data);
        if (!selectedClientId && data.length > 0 && !isEditing) {
            setSelectedClientId(data[0].id);
        }
    };

    const handleSave = async () => {
        if (!selectedClientId) {
            Alert.alert('Error', 'Selecciona un cliente');
            return;
        }
        if (!totalAmount || parseFloat(totalAmount) <= 0) {
            Alert.alert('Error', 'Ingresa el valor total del arreglo o confección');
            return;
        }

        setSaving(true);
        try {
            const selectedClient = clients.find(c => c.id === selectedClientId);
            const clientName = selectedClient?.name || paymentToEdit?.clientName || 'Cliente';

            const paymentData = {
                clientId: selectedClientId,
                clientName,
                totalAmount: totalNum,
                advanceAmount: advanceNum,
                pendingAmount: pendingNum,
                amount: advanceNum > 0 ? advanceNum : totalNum,
                note,
                status,
                orderDate: new Date(orderDate).toISOString(),
                advanceDate: advanceNum > 0 ? new Date(advanceDate).toISOString() : null,
                fullPaymentDate: pendingNum === 0 ? new Date(fullPaymentDate).toISOString() : null,
            };

            if (isEditing) {
                await PaymentService.updatePayment(paymentToEdit.id, paymentData);
            } else {
                await PaymentService.addPayment(paymentData);

                await OrderService.addOrder({
                    clientId: selectedClientId,
                    clientName,
                    clientEmail: selectedClient?.email || '',
                    clientPhone: selectedClient?.phone || '',
                    item: note || 'Confección a Medida',
                    description: `Total: $${totalNum.toLocaleString('es-CO')} | Abono: $${advanceNum.toLocaleString('es-CO')}`,
                    price: `$${totalNum.toLocaleString('es-CO')}`,
                    status: pendingNum === 0 ? 'Completado' : 'En progreso',
                    progress: pendingNum === 0 ? 100 : advanceNum > 0 ? 50 : 20,
                });
            }

            if (route.params?.onGoBack) {
                route.params.onGoBack();
            }
            navigation.goBack();
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'No se pudo guardar la información del pago');
        } finally {
            setSaving(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{isEditing ? 'Editar / Detalle de Pago' : 'Registrar Pago'}</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    {/* Selección de Cliente */}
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
                                {selectedClientId ? (clients.find(c => c.id === selectedClientId)?.name || paymentToEdit?.clientName || 'Cliente') : 'Seleccionar...'}
                            </Text>
                            <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {/* Recuadro Resumen Financiero */}
                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryTitle}>Resumen Financiero del Pedido</Text>

                        {/* Valor Total */}
                        <View style={styles.inputGroupSmall}>
                            <Text style={styles.labelSmall}>Valor Total de la Prenda/Hechura ($)</Text>
                            <TextInput accessibilityLabel="0"
                                style={styles.inputHighlight}
                                value={totalAmount}
                                onChangeText={handleTotalChange}
                                placeholder="0"
                                keyboardType="numeric"
                            />
                        </View>

                        {/* Monto del Abono */}
                        <View style={styles.inputGroupSmall}>
                            <Text style={styles.labelSmall}>Monto Abonado / Adelanto ($)</Text>
                            <TextInput accessibilityLabel="0"
                                style={styles.input}
                                value={advanceAmount}
                                onChangeText={handleAdvanceChange}
                                placeholder="0"
                                keyboardType="numeric"
                            />
                        </View>

                        {/* Saldo Pendiente Calculado */}
                        <View style={styles.pendingRow}>
                            <Text style={styles.pendingLabel}>Saldo Pendiente:</Text>
                            <Text style={[styles.pendingValue, pendingNum > 0 ? styles.pendingRed : styles.pendingGreen]}>
                                ${pendingNum.toLocaleString('es-CO')}
                            </Text>
                        </View>
                    </View>

                    {/* Estado del Pago */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Estado del Pago</Text>
                        <View style={styles.statusRow}>
                            {[
                                { key: 'Pagado', label: 'Pagado Completo' },
                                { key: 'Con Adelanto', label: 'Con Adelanto' },
                                { key: 'Pendiente', label: 'Pendiente' }
                            ].map(s => (
                                <TouchableOpacity
                                    key={s.key}
                                    style={[styles.statusChip, status === s.key && styles.statusChipActive]}
                                    onPress={() => setStatus(s.key)}
                                >
                                    <Text style={[styles.statusText, status === s.key && styles.statusTextActive]}>{s.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Fechas Clave */}
                    <View style={styles.datesContainer}>
                        <Text style={styles.sectionTitle}>Fechas del Pedido y Pagos</Text>

                        <View style={styles.dateRow}>
                            <Ionicons name="calendar-outline" size={20} color={Colors.primary} style={{ marginRight: 8 }} />
                            <Text style={styles.dateLabel}>Fecha en que se cogió el pedido:</Text>
                            <TextInput accessibilityLabel="YYYY-MM-DD"
                                style={styles.dateInput}
                                value={orderDate}
                                onChangeText={setOrderDate}
                                placeholder="YYYY-MM-DD"
                            />
                        </View>

                        <View style={styles.dateRow}>
                            <Ionicons name="cash-outline" size={20} color={Colors.warning} style={{ marginRight: 8 }} />
                            <Text style={styles.dateLabel}>Fecha en que se hizo el abono:</Text>
                            <TextInput accessibilityLabel="YYYY-MM-DD"
                                style={styles.dateInput}
                                value={advanceDate}
                                onChangeText={setAdvanceDate}
                                placeholder="YYYY-MM-DD"
                            />
                        </View>

                        <View style={styles.dateRow}>
                            <Ionicons name="checkmark-circle-outline" size={20} color={Colors.success} style={{ marginRight: 8 }} />
                            <Text style={styles.dateLabel}>Fecha pago completo:</Text>
                            <TextInput accessibilityLabel="YYYY-MM-DD"
                                style={styles.dateInput}
                                value={fullPaymentDate}
                                onChangeText={setFullPaymentDate}
                                placeholder="YYYY-MM-DD"
                            />
                        </View>
                    </View>

                    {/* Concepto / Nota */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Concepto / Descripción de la Prenda</Text>
                        <TextInput accessibilityLabel="Confección Vestido de Fiesta o Arreglo Dobladillo"
                            style={styles.input}
                            value={note}
                            onChangeText={setNote}
                            placeholder="Ej. Confección Vestido de Fiesta o Arreglo Dobladillo"
                        />
                    </View>

                    {/* Botón Guardar */}
                    <TouchableOpacity
                        style={[styles.saveButton, saving && styles.disabledButton]}
                        onPress={handleSave}
                        disabled={saving}
                    >
                        <Text style={styles.saveButtonText}>
                            {saving ? 'Guardando...' : isEditing ? 'Guardar Cambios' : 'Registrar Transacción'}
                        </Text>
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
    summaryCard: {
        backgroundColor: Colors.primarySoft,
        borderColor: Colors.primary + '30',
        borderWidth: 1,
        borderRadius: 14,
        padding: 16,
        marginBottom: 20,
    },
    summaryTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 14,
    },
    inputGroupSmall: {
        marginBottom: 12,
    },
    labelSmall: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    inputHighlight: {
        backgroundColor: Colors.surface,
        borderWidth: 1.5,
        borderColor: Colors.primary,
        borderRadius: 8,
        padding: 12,
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    pendingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        padding: 12,
        borderRadius: 8,
        marginTop: 6,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    pendingLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.text,
    },
    pendingValue: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    pendingRed: {
        color: Colors.error,
    },
    pendingGreen: {
        color: Colors.success,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statusChip: {
        flex: 1,
        marginHorizontal: 3,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        alignItems: 'center',
    },
    statusChipActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    statusText: {
        color: Colors.textSecondary,
        fontSize: 12,
        fontWeight: '500',
    },
    statusTextActive: {
        color: Colors.surface,
        fontWeight: 'bold',
    },
    datesContainer: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 12,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    dateLabel: {
        flex: 1,
        fontSize: 13,
        color: Colors.textSecondary,
    },
    dateInput: {
        backgroundColor: Colors.background,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        fontSize: 13,
        color: Colors.text,
        width: 110,
        textAlign: 'center',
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

export default AddPaymentScreen;
