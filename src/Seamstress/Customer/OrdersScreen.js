import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { OrderService } from '../../services/OrderService';

const OrdersScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [activeTab, setActiveTab] = useState('active');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadOrders = useCallback(async () => {
        try {
            const data = await OrderService.getOrdersForCustomer(user);
            setOrders(data);
        } catch (e) {
            console.error('Error cargando pedidos reales:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            loadOrders();
        }, [loadOrders])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadOrders();
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completado':
            case 'Entregado':
                return Colors.success;
            case 'En progreso':
            case 'Confección lista':
                return Colors.warning;
            case 'Pendiente':
            default:
                return Colors.textSecondary;
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Completado':
            case 'Entregado':
                return 'checkmark-circle';
            case 'En progreso':
            case 'Confección lista':
                return 'time';
            case 'Pendiente':
            default:
                return 'hourglass';
        }
    };

    const filteredOrders = orders.filter((order) => {
        const isCompleted = order.status === 'Completado' || order.status === 'Entregado';
        if (activeTab === 'active') {
            return !isCompleted;
        } else if (activeTab === 'completed') {
            return isCompleted;
        }
        return true;
    });

    const renderOrder = ({ item }) => (
        <TouchableOpacity
            style={styles.orderCard}
            onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
            activeOpacity={0.85}
        >
            <View style={styles.orderHeader}>
                <View style={styles.orderInfo}>
                    <Text style={styles.orderItem}>{item.item}</Text>
                    <Text style={styles.orderSeamstress}>{item.seamstressName || 'Taller de Costura'}</Text>
                </View>
                <View style={styles.orderStatus}>
                    <Ionicons
                        name={getStatusIcon(item.status)}
                        size={18}
                        color={getStatusColor(item.status)}
                    />
                    <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                        {item.status}
                    </Text>
                </View>
            </View>

            <View style={styles.orderDetails}>
                {item.description ? (
                    <Text style={styles.orderDescription} numberOfLines={2}>
                        {item.description}
                    </Text>
                ) : null}

                <View style={styles.orderMeta}>
                    {item.estimatedDelivery ? (
                        <View style={styles.metaItem}>
                            <Ionicons name="calendar-outline" size={15} color={Colors.textSecondary} />
                            <Text style={styles.metaText}>Entrega: {item.estimatedDelivery}</Text>
                        </View>
                    ) : null}
                    <View style={styles.metaItem}>
                        <Ionicons name="cash-outline" size={15} color={Colors.textSecondary} />
                        <Text style={styles.metaText}>{item.price || '$0'}</Text>
                    </View>
                </View>

                <View style={styles.progressContainer}>
                    <View style={styles.progressHeader}>
                        <Text style={styles.progressLabel}>Progreso de confección</Text>
                        <Text style={styles.progressPercent}>{item.progress || 15}%</Text>
                    </View>
                    <View style={styles.progressBar}>
                        <View
                            style={[
                                styles.progressFill,
                                {
                                    width: `${Math.min(100, Math.max(10, item.progress || 15))}%`,
                                    backgroundColor: getStatusColor(item.status),
                                },
                            ]}
                        />
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Mis Pedidos</Text>
            </View>

            {/* Tabs */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'active' && styles.activeTab]}
                    onPress={() => setActiveTab('active')}
                    activeOpacity={0.8}
                >
                    <Text style={[styles.tabText, activeTab === 'active' && styles.activeTabText]}>
                        Activos ({orders.filter((o) => o.status !== 'Completado' && o.status !== 'Entregado').length})
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'completed' && styles.activeTab]}
                    onPress={() => setActiveTab('completed')}
                    activeOpacity={0.8}
                >
                    <Text style={[styles.tabText, activeTab === 'completed' && styles.activeTabText]}>
                        Completados ({orders.filter((o) => o.status === 'Completado' || o.status === 'Entregado').length})
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Content */}
            {loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filteredOrders}
                    renderItem={renderOrder}
                    keyExtractor={(item) => String(item.id)}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <View style={styles.emptyIconWrap}>
                                <Ionicons name="shirt-outline" size={40} color={Colors.primary} />
                            </View>
                            <Text style={styles.emptyTitle}>
                                {activeTab === 'active' ? 'No tienes pedidos activos' : 'No tienes pedidos completados'}
                            </Text>
                            <Text style={styles.emptySubtitle}>
                                {activeTab === 'active'
                                    ? 'Cuando una modista registre una prenda o arreglo para ti, podrás hacer el seguimiento detallado de cada fase aquí.'
                                    : 'Los pedidos que finalices con tus modistas aparecerán en este historial.'}
                            </Text>
                            {activeTab === 'active' && (
                                <TouchableOpacity
                                    style={styles.findButton}
                                    onPress={() => navigation.navigate('Map')}
                                    activeOpacity={0.85}
                                >
                                    <Ionicons name="map-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                                    <Text style={styles.findButtonText}>Buscar Modistas Cercanas</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    }
                />
            )}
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
        paddingBottom: 12,
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {

        fontWeight: '700',
        fontSize: 24,

        color: Colors.text,
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        paddingHorizontal: 20,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    activeTab: {
        borderBottomColor: Colors.primary,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    activeTabText: {
        color: Colors.primary,
    },
    listContent: {
        padding: 20,
        paddingBottom: 24,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    orderCard: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        borderWidth: 1,
        borderColor: Colors.background,
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    orderInfo: {
        flex: 1,
        paddingRight: 12,
    },
    orderItem: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 3,
    },
    orderSeamstress: {
        fontSize: 13.5,
        color: Colors.primary,
        fontWeight: '600',
    },
    orderStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    statusText: {
        fontSize: 12,
        fontWeight: 'bold',
        marginLeft: 4,
    },
    orderDetails: {
        marginTop: 4,
    },
    orderDescription: {
        fontSize: 13,
        color: Colors.textSecondary,
        lineHeight: 18,
        marginBottom: 12,
    },
    orderMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: Colors.background,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    metaText: {
        fontSize: 12.5,
        color: Colors.textSecondary,
        marginLeft: 4,
    },
    progressContainer: {
        marginTop: 4,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    progressLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    progressPercent: {
        fontSize: 12,
        fontWeight: 'bold',
        color: Colors.text,
    },
    progressBar: {
        height: 6,
        backgroundColor: Colors.border,
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 3,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        paddingHorizontal: 20,
    },
    emptyIconWrap: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: Colors.primarySoft,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    emptyTitle: {

        fontWeight: '700',
        fontSize: 18,

        color: Colors.text,
        marginBottom: 8,
        textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 13.5,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 24,
        paddingHorizontal: 16,
    },
    findButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        elevation: 3,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
    },
    findButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: 'bold',
    },
});

export default OrdersScreen;
