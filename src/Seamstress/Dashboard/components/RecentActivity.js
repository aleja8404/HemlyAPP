import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/Colors';
import { getRecentClients, getRecentPayments } from '../services/dashboardService';

const RecentActivity = ({ navigation }) => {
    const [recentClients, setRecentClients] = useState([]);
    const [recentPayments, setRecentPayments] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadActivityData = useCallback(async () => {
        try {
            const [clients, payments] = await Promise.all([
                getRecentClients(),
                getRecentPayments()
            ]);
            setRecentClients(clients);
            setRecentPayments(payments);
        } catch (error) {
            console.error('Error loading activity data:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadActivityData();
    }, [loadActivityData]);

    const getStatusStyle = (status) => {
        switch (status) {
            case 'Pagado':
                return { bg: '#E8F5E9', text: Colors.success };
            case 'Adelanto':
                return { bg: '#E1F5FE', text: '#0288D1' };
            case 'Pendiente':
                return { bg: '#FFF8E1', text: '#F57F17' };
            default:
                return { bg: '#F5F5F5', text: Colors.textSecondary };
        }
    };

    return (
        <View style={styles.container}>
            {/* Clientes Recientes */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Clientes Recientes</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Clients')}>
                        <Text style={styles.seeAllText}>Ver todos ({recentClients.length})</Text>
                    </TouchableOpacity>
                </View>
                {recentClients.length > 0 ? (
                    recentClients.map((client) => (
                        <TouchableOpacity
                            key={client.id}
                            style={styles.activityItem}
                            onPress={() => navigation.navigate('Clients')}
                        >
                            <View style={styles.activityIcon}>
                                <Text style={styles.avatarInitial}>{(client.name || 'C')[0]}</Text>
                            </View>
                            <View style={styles.activityContent}>
                                <View style={styles.activityHeader}>
                                    <Text style={styles.activityTitle}>{client.name}</Text>
                                    <View style={styles.clientSpendBadge}>
                                        <Text style={styles.clientSpendText}>
                                            ${client.totalSpent.toLocaleString()}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.activitySubtitle}>
                                    {client.phone ? client.phone : (client.email || 'Sin contacto')}
                                </Text>
                                <Text style={styles.activityDate}>
                                    {client.totalOrders} {client.totalOrders === 1 ? 'transacción registrada' : 'transacciones registradas'}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ))
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="people-outline" size={36} color={Colors.border} />
                        <Text style={styles.emptyText}>No hay clientes registrados</Text>
                        <TouchableOpacity
                            style={styles.emptyButton}
                            onPress={() => navigation.navigate('Clients')}
                        >
                            <Text style={styles.emptyButtonText}>Agregar Cliente</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Pagos y Transacciones Recientes */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Transacciones Recientes</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Payments')}>
                        <Text style={styles.seeAllText}>Ver todas ({recentPayments.length})</Text>
                    </TouchableOpacity>
                </View>
                {recentPayments.length > 0 ? (
                    recentPayments.map((payment) => {
                        const styleInfo = getStatusStyle(payment.status);
                        return (
                            <TouchableOpacity
                                key={payment.id}
                                style={styles.activityItem}
                                onPress={() => navigation.navigate('Payments')}
                            >
                                <View style={[styles.activityIcon, { backgroundColor: styleInfo.bg }]}>
                                    <Ionicons name="cash" size={18} color={styleInfo.text} />
                                </View>
                                <View style={styles.activityContent}>
                                    <View style={styles.activityHeader}>
                                        <Text style={styles.activityTitle}>{payment.clientName || 'Cliente'}</Text>
                                        <Text style={styles.paymentAmount}>${parseFloat(payment.amount || 0).toLocaleString()}</Text>
                                    </View>
                                    <View style={styles.paymentSubRow}>
                                        <Text style={styles.activitySubtitle} numberOfLines={1}>
                                            {payment.note || 'Sin concepto'}
                                        </Text>
                                        <View style={[styles.statusBadge, { backgroundColor: styleInfo.bg }]}>
                                            <Text style={[styles.statusBadgeText, { color: styleInfo.text }]}>
                                                {payment.status}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.activityDate}>
                                        {new Date(payment.date).toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric'
                                        })}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        );
                    })
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="card-outline" size={36} color={Colors.border} />
                        <Text style={styles.emptyText}>No hay pagos registrados</Text>
                        <TouchableOpacity
                            style={styles.emptyButton}
                            onPress={() => navigation.navigate('Payments')}
                        >
                            <Text style={styles.emptyButtonText}>Registrar Pago</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 20,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: Colors.text,
    },
    seeAllText: {
        fontSize: 13,
        color: Colors.primary,
        fontWeight: '600',
    },
    activityItem: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        borderWidth: 1,
        borderColor: '#F0F0F0',
        alignItems: 'center',
    },
    activityIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#EDE7F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    avatarInitial: {
        color: Colors.primary,
        fontWeight: 'bold',
        fontSize: 16,
    },
    activityContent: {
        flex: 1,
    },
    activityHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 3,
    },
    activityTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        color: Colors.text,
        flex: 1,
    },
    clientSpendBadge: {
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    clientSpendText: {
        color: Colors.success,
        fontSize: 12,
        fontWeight: 'bold',
    },
    paymentAmount: {
        fontSize: 15,
        fontWeight: 'bold',
        color: Colors.text,
    },
    paymentSubRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    activitySubtitle: {
        fontSize: 13,
        color: Colors.textSecondary,
        flex: 1,
        marginRight: 8,
    },
    statusBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    statusBadgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    activityDate: {
        fontSize: 11,
        color: Colors.textSecondary,
    },
    emptyState: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderStyle: 'dashed',
    },
    emptyText: {
        color: Colors.textSecondary,
        marginTop: 8,
        fontSize: 13,
    },
    emptyButton: {
        marginTop: 10,
        backgroundColor: Colors.primary,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
    },
    emptyButtonText: {
        color: Colors.surface,
        fontSize: 12,
        fontWeight: '600',
    },
});

export default RecentActivity;
