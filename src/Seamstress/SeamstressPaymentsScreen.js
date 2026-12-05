import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, TextInput } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';
import { useFocusEffect } from '@react-navigation/native';
import { PaymentService } from '../services/PaymentService';
import ScreenHeader from '../components/ScreenHeader';
import HeaderSearch from '../components/HeaderSearch';
import PressableScale from '../components/PressableScale';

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

        const tone = isPaid
            ? { icon: 'checkmark', solid: Colors.success, soft: Colors.successSoft }
            : isPartial
                ? { icon: 'time-outline', solid: Colors.warning, soft: Colors.warningSoft }
                : { icon: 'alert', solid: Colors.error, soft: Colors.errorSoft };

        return (
            <PressableScale
                style={styles.card}
                scaleTo={0.98}
                accessibilityLabel={`${item.clientName || 'Cliente'}, ${isPaid ? 'pagado' : isPartial ? 'con adelanto' : 'pendiente'}, total ${total}`}
                onPress={() => navigation.navigate('AddPayment', { paymentToEdit: item, onGoBack: loadData })}
            >
                <View style={styles.cardHeader}>
                    <View style={[styles.statusIcon, { backgroundColor: tone.soft }]}>
                        <Ionicons name={tone.icon} size={18} color={tone.solid} />
                    </View>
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
                            {isPaid ? 'Pagado' : isPartial ? 'Con adelanto' : 'Pendiente'}
                        </Text>
                    </View>
                </View>

                {/* Grid de importes */}
                <View style={styles.amountsRow}>
                    <View style={styles.amountBox}>
                        <Text style={styles.amountBoxLabel}>Total</Text>
                        <Text style={styles.amountBoxValue}>${total.toLocaleString('es-CO')}</Text>
                    </View>
                    <View style={styles.amountBox}>
                        <Text style={styles.amountBoxLabel}>Abonado</Text>
                        <Text style={[styles.amountBoxValue, { color: Colors.success }]}>${advance.toLocaleString('es-CO')}</Text>
                    </View>
                    <View style={styles.amountBox}>
                        <Text style={styles.amountBoxLabel}>Pendiente</Text>
                        <Text style={[styles.amountBoxValue, { color: pending > 0 ? Colors.error : Colors.textSecondary }]}>
                            ${pending.toLocaleString('es-CO')}
                        </Text>
                    </View>
                </View>
            </PressableScale>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
            <ScreenHeader
                title="Pagos"
                subtitle="Toca un pago para verlo o editarlo"
                action={{ icon: 'add', label: 'Registrar pago', onPress: () => navigation.navigate('AddPayment', { onGoBack: loadData }) }}
            >
                <View style={styles.heroStats}>
                    <View style={styles.heroStat}>
                        <View style={styles.heroStatLabelRow}>
                            <View style={[styles.heroDot, { backgroundColor: Colors.onPrimary }]} />
                            <Text style={styles.heroStatLabel}>Cobrado</Text>
                        </View>
                        <Text style={styles.heroStatValue}>${(stats.totalIncome || 0).toLocaleString('es-CO')}</Text>
                    </View>
                    <View style={styles.heroDivider} />
                    <View style={styles.heroStat}>
                        <View style={styles.heroStatLabelRow}>
                            <View style={[styles.heroDot, { backgroundColor: Colors.accent }]} />
                            <Text style={styles.heroStatLabel}>Por cobrar</Text>
                        </View>
                        <Text style={styles.heroStatValue}>${(stats.pendingBalance || 0).toLocaleString('es-CO')}</Text>
                    </View>
                </View>
                <HeaderSearch
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Buscar cliente o concepto"
                />
            </ScreenHeader>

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
        fontWeight: '700',
        fontSize: 24,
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
    heroStats: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.10)',
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginBottom: 14,
    },
    heroStat: {
        flex: 1,
    },
    heroStatLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    heroDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    heroStatLabel: {
        fontSize: 13,
        color: Colors.onHeroMuted,
        fontWeight: '600',
    },
    heroStatValue: {
        fontSize: 22,
        fontWeight: '700',
        color: Colors.onPrimary,
        fontVariant: ['tabular-nums'],
    },
    heroDivider: {
        width: 1,
        backgroundColor: 'rgba(255,255,255,0.18)',
        marginHorizontal: 14,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 18,
        paddingBottom: 30,
    },
    card: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 18,
        marginBottom: 12,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    statusIcon: {
        width: 38,
        height: 38,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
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
    badgeSuccess: { backgroundColor: Colors.successSoft },
    badgeWarning: { backgroundColor: Colors.warningSoft },
    badgePending: { backgroundColor: Colors.errorSoft },
    badgeText: {
        fontSize: 12,
        fontWeight: '700',
    },
    badgeTextSuccess: { color: Colors.success },
    badgeTextWarning: { color: Colors.warning },
    badgeTextPending: { color: Colors.error },
    amountsRow: {
        flexDirection: 'row',
        backgroundColor: Colors.background,
        borderRadius: 12,
        padding: 10,
        justifyContent: 'space-between',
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
