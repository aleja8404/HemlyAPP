import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { PaymentService } from '../services/PaymentService';

const SeamstressPaymentsScreen = ({ navigation }) => {
    const [payments, setPayments] = useState([]);
    const [stats, setStats] = useState({ totalIncome: 0, pendingCount: 0 });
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

    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardLeft}>
                <Text style={styles.clientName}>{item.clientName || 'Cliente Desconocido'}</Text>
                <Text style={styles.note} numberOfLines={1}>{item.note}</Text>
                <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
            </View>
            <View style={styles.cardRight}>
                <Text style={styles.amount}>${item.amount}</Text>
                <View style={[styles.badge,
                item.status === 'Pagado' ? styles.badgeSuccess :
                    item.status === 'Pendiente' ? styles.badgePending : styles.badgeWarning
                ]}>
                    <Text style={styles.badgeText}>{item.status}</Text>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Pagos y Finanzas</Text>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => navigation.navigate('AddPayment', { onGoBack: loadData })}
                >
                    <Ionicons name="add" size={24} color={Colors.surface} />
                </TouchableOpacity>
            </View>

            <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Ingresos Totales</Text>
                    <Text style={styles.statValue}>${stats.totalIncome.toLocaleString()}</Text>
                </View>
                <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Pendientes</Text>
                    <Text style={styles.statValue}>{stats.pendingCount}</Text>
                </View>
            </View>

            <FlatList
                data={payments}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="cash-outline" size={64} color={Colors.border} />
                        <Text style={styles.emptyText}>No hay transacciones</Text>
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
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text,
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
    statsContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 20,
        justifyContent: 'space-between',
    },
    statCard: {
        width: '48%',
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        elevation: 2,
        alignItems: 'center',
    },
    statLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        justifyContent: 'space-between',
        alignItems: 'center',
        elevation: 1,
    },
    cardLeft: {
        flex: 1,
    },
    clientName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    note: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    date: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 4,
    },
    cardRight: {
        alignItems: 'flex-end',
    },
    amount: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        marginTop: 4,
    },
    badgeSuccess: { backgroundColor: '#E8F5E9' },
    badgePending: { backgroundColor: '#FFEBEE' },
    badgeWarning: { backgroundColor: '#FFF8E1' },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: Colors.text,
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
