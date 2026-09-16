import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, TextInput } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { PaymentService } from '../services/PaymentService';

const SeamstressPaymentsScreen = ({ navigation }) => {
    const [payments, setPayments] = useState([]);
    const [stats, setStats] = useState({ totalIncome: 0, pendingBalance: 0, pendingCount: 0 });
    const [searchQuery, setSearchQuery] = useState('');
    const [refreshing, setRefreshing] = useState(false);

    const loadData = async () => {
        const data = await PaymentService.getPayments();
        const statsData = await PaymentService.getStats();
        setPayments(data);
        setStats(statsData);
        setRefreshing(false);
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    const filteredPayments = payments.filter(p => {
        const query = searchQuery.toLowerCase().trim();
        if (!query) return true;
        const client = (p.clientName || '').toLowerCase();
        const note = (p.note || '').toLowerCase();
        return client.includes(query) || note.includes(query);
    });

    const renderItem = ({ item }) => {
        const total = item.totalAmount || item.amount || 0;
        const advance = item.advanceAmount !== undefined ? item.advanceAmount : (item.status === 'Pagado' ? total : item.amount || 0);
        const pending = item.pendingAmount !== undefined ? item.pendingAmount : Math.max(0, total - advance);

        const isPaid = item.status === 'Pagado' || pending === 0;
        const isPartial = item.status === 'Con Adelanto' || (advance > 0 && pending > 0);

        return (
            <TouchableOpacity
                style={styles.card}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('AddPayment', { paymentToEdit: item, onGoBack: loadData })}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderLeft}>
                        <Text style={styles.clientName}>{item.clientName || 'Cliente'}</Text>
                        <Text style={styles.note} numberOfLines={1}>{item.note || 'Sin concepto'}</Text>
                    </View>

                    <View style={[styles.badge,
                    isPaid ? styles.badgeSuccess :
                        isPartial ? styles.badgeWarning : styles.badgePending
                    ]}>
                        <Text style={[styles.badgeText,
                        isPaid ? styles.badgeTextSuccess :
                            isPartial ? styles.badgeTextWarning : styles.badgeTextPending
                        ]}>
                            {isPaid ? 'PAGADO COMPLETO' : isPartial ? 'CON ADELANTO' : 'PENDIENTE'}
                        </Text>
                    </View>
                </View>

                {/* Grid de importes */}
                <View style={styles.amountsRow}>
                    <View style={styles.amountBox}>
                        <Text style={styles.amountBoxLabel}>Valor Total</Text>
                        <Text style={styles.amountBoxValue}>${total.toLocaleString('es-CO')}</Text>
                    </View>
                    <View style={styles.amountBox}>
                        <Text style={styles.amountBoxLabel}>Abonado</Text>
                        <Text style={[styles.amountBoxValue, { color: '#388E3C' }]}>${advance.toLocaleString('es-CO')}</Text>
                    </View>
                    <View style={styles.amountBox}>
                        <Text style={styles.amountBoxLabel}>Pendiente</Text>
                        <Text style={[styles.amountBoxValue, { color: pending > 0 ? '#D32F2F' : Colors.textSecondary }]}>
                            ${pending.toLocaleString('es-CO')}
                        </Text>
                    </View>
                </View>

                <View style={styles.editHint}>
                    <Ionicons name="create-outline" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
                    <Text style={styles.editHintText}>Toca para ver detalle o modificar</Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>Pagos y Finanzas</Text>
                    <Text style={styles.subtitle}>Toca un registro para editar o ver detalle</Text>
                </View>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => navigation.navigate('AddPayment', { onGoBack: loadData })}
                >
                    <Ionicons name="add" size={24} color={Colors.surface} />
                </TouchableOpacity>
            </View>

            {/* Barra de búsqueda por cliente o concepto */}
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar cliente o concepto..."
                    placeholderTextColor={Colors.textSecondary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
                {searchQuery !== '' && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={18} color={Colors.textSecondary} />
                    </TouchableOpacity>
                )}
            </View>

            {/* Tarjetas de Estadísticas */}
            <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Ingresos Recaudados</Text>
                    <Text style={styles.statValue}>${stats.totalIncome.toLocaleString('es-CO')}</Text>
                </View>
                <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Por Cobrar</Text>
                    <Text style={[styles.statValue, { color: '#D32F2F' }]}>
                        ${(stats.pendingBalance || 0).toLocaleString('es-CO')}
                    </Text>
                </View>
            </View>

            <FlatList
                data={filteredPayments}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="cash-outline" size={64} color={Colors.border} />
                        <Text style={styles.emptyText}>
                            {searchQuery ? 'No se encontraron pagos con esta búsqueda' : 'No hay transacciones registradas'}
                        </Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text,
    },
    subtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    addButton: {
        backgroundColor: Colors.primary,
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        marginHorizontal: 20,
        marginBottom: 14,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        elevation: 1,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: Colors.text,
        padding: 0,
    },
    statsContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 16,
        justifyContent: 'space-between',
    },
    statCard: {
        width: '48%',
        backgroundColor: Colors.surface,
        padding: 14,
        borderRadius: 12,
        elevation: 2,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    statLabel: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 30,
    },
    card: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 14,
        marginBottom: 14,
        elevation: 2,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    cardHeaderLeft: {
        flex: 1,
        marginRight: 8,
    },
    clientName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    note: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    badge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    badgeSuccess: { backgroundColor: '#E8F5E9' },
    badgeWarning: { backgroundColor: '#FFF8E1' },
    badgePending: { backgroundColor: '#FFEBEE' },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    badgeTextSuccess: { color: '#2E7D32' },
    badgeTextWarning: { color: '#F57F17' },
    badgeTextPending: { color: '#C62828' },
    amountsRow: {
        flexDirection: 'row',
        backgroundColor: '#F9F9FC',
        borderRadius: 10,
        padding: 10,
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    amountBox: {
        alignItems: 'center',
        flex: 1,
    },
    amountBoxLabel: {
        fontSize: 11,
        color: Colors.textSecondary,
        marginBottom: 2,
    },
    amountBoxValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.text,
    },
    editHint: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: 6,
    },
    editHintText: {
        fontSize: 11,
        color: Colors.primary,
        fontWeight: '500',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 40,
    },
    emptyText: {
        color: Colors.textSecondary,
        fontSize: 16,
        marginTop: 16,
    },
});

export default SeamstressPaymentsScreen;
