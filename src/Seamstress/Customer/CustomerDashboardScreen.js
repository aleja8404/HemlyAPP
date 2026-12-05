import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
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
import { SeamstressService } from '../../services/SeamstressService';

const CustomerDashboardScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [nearbySeamstresses, setNearbySeamstresses] = useState([]);
    const [activeOrders, setActiveOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadDashboardData = useCallback(async () => {
        try {
            // 1. Cargar únicamente pedidos REALES asociados a este cliente
            const orders = await OrderService.getOrdersForCustomer(user);
            setActiveOrders(orders);

            // 2. Cargar modistas REALES registradas en Supabase con su distancia GPS
            const seamstresses = await SeamstressService.getNearbySeamstresses();
            setNearbySeamstresses(seamstresses);
        } catch (e) {
            console.error('Error cargando datos de inicio de cliente:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            loadDashboardData();
        }, [loadDashboardData])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadDashboardData();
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

    const getCustomerDisplayName = () => {
        if (!user) return 'Cliente';
        if (user.name) return user.name;
        if (user.firstName) return `${user.firstName} ${user.lastName || ''}`.trim();
        if (user.email) return user.email.split('@')[0];
        return 'Cliente';
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.welcomeText}>Bienvenido,</Text>
                        <Text style={styles.userName}>{getCustomerDisplayName()}</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.notificationBell}
                        onPress={() => navigation.navigate('Chat')}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="chatbubble-ellipses-outline" size={22} color={Colors.primary} />
                    </TouchableOpacity>
                </View>

                {/* Quick Actions */}
                <View style={styles.quickActions}>
                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() => navigation.navigate('Map')}
                        activeOpacity={0.85}
                    >
                        <View style={styles.actionIconWrap}>
                            <Ionicons name="map" size={22} color={Colors.primary} />
                        </View>
                        <Text style={styles.actionText}>Buscar Modistas</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() => navigation.navigate('Orders')}
                        activeOpacity={0.85}
                    >
                        <View style={styles.actionIconWrap}>
                            <Ionicons name="list" size={22} color={Colors.primary} />
                        </View>
                        <Text style={styles.actionText}>Mis Pedidos</Text>
                    </TouchableOpacity>
                </View>

                {/* Seccion Pedidos Activos (SOLO REALES) */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Pedidos Activos</Text>
                        {activeOrders.length > 0 && (
                            <TouchableOpacity onPress={() => navigation.navigate('Orders')}>
                                <Text style={styles.seeAll}>Ver todos</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {loading ? (
                        <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 20 }} />
                    ) : activeOrders.length > 0 ? (
                        activeOrders.map((order) => (
                            <TouchableOpacity
                                key={order.id}
                                style={styles.orderCard}
                                onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
                                activeOpacity={0.85}
                            >
                                <View style={styles.orderInfo}>
                                    <Text style={styles.orderItem}>{order.item}</Text>
                                    <TouchableOpacity
                                        onPress={() =>
                                            navigation.navigate('SeamstressDetail', {
                                                seamstressId: String(order.seamstressId || '1'),
                                                seamstress: {
                                                    id: String(order.seamstressId || '1'),
                                                    name: order.seamstressName || 'Taller de Costura',
                                                    phone: order.seamstressPhone,
                                                    email: order.seamstressEmail,
                                                },
                                            })
                                        }
                                        activeOpacity={0.7}
                                    >
                                        <Text style={[styles.orderSeamstress, { color: Colors.primary, fontWeight: '700' }]}>
                                            {order.seamstressName || 'Taller de Costura'} →
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.orderStatus}>
                                    <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                                        {order.status}
                                    </Text>
                                    <View style={styles.progressBar}>
                                        <View
                                            style={[
                                                styles.progressFill,
                                                {
                                                    width: `${Math.min(100, Math.max(10, order.progress || 20))}%`,
                                                    backgroundColor: getStatusColor(order.status),
                                                },
                                            ]}
                                        />
                                    </View>
                                </View>
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={styles.emptyOrdersCard}>
                            <View style={styles.emptyIconCircle}>
                                <Ionicons name="shirt-outline" size={28} color={Colors.primary} />
                            </View>
                            <Text style={styles.emptyOrdersTitle}>No tienes pedidos activos</Text>
                            <Text style={styles.emptyOrdersSub}>
                                Cuando una modista registre una prenda o confección para ti, podrás ver su avance en tiempo real aquí.
                            </Text>
                            <TouchableOpacity
                                style={styles.emptyOrdersBtn}
                                onPress={() => navigation.navigate('Map')}
                                activeOpacity={0.85}
                            >
                                <Ionicons name="location-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                                <Text style={styles.emptyOrdersBtnText}>Buscar Modistas en el Mapa</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Seccion Modistas Cerca (REALES DE SUPABASE CON GPS) */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Modistas Cerca</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Map')}>
                            <Text style={styles.seeAll}>Ver mapa</Text>
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 20 }} />
                    ) : nearbySeamstresses.length > 0 ? (
                        nearbySeamstresses.map((seamstress) => (
                            <TouchableOpacity
                                key={seamstress.id}
                                style={styles.seamstressCard}
                                onPress={() =>
                                    navigation.navigate('SeamstressDetail', {
                                        seamstressId: String(seamstress.id),
                                        seamstress,
                                    })
                                }
                                activeOpacity={0.85}
                            >
                                <View style={styles.seamstressAvatar}>
                                    <Text style={styles.seamstressAvatarText}>
                                        {(seamstress.name || 'M')[0].toUpperCase()}
                                    </Text>
                                </View>

                                <View style={styles.seamstressInfo}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Text style={styles.seamstressName}>{seamstress.name}</Text>
                                        <Ionicons name="chevron-forward" size={14} color={Colors.primary} style={{ marginLeft: 3 }} />
                                        {seamstress.hasGps && (
                                            <View style={styles.gpsBadge}>
                                                <Ionicons name="navigate" size={10} color={Colors.success} />
                                                <Text style={styles.gpsBadgeText}>GPS</Text>
                                            </View>
                                        )}
                                    </View>
                                    <Text style={styles.seamstressSpecialty} numberOfLines={1}>
                                        {seamstress.specialty}
                                    </Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                                        <Ionicons name="location-sharp" size={13} color={Colors.primary} />
                                        <Text style={styles.seamstressDistance}>{seamstress.distance}</Text>
                                    </View>
                                </View>

                                <TouchableOpacity
                                    style={styles.seamstressRating}
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        navigation.navigate('ChatScreen', {
                                            seamstressId: String(seamstress.id),
                                            seamstressName: seamstress.name,
                                            seamstressPhone: seamstress.phone,
                                            seamstressEmail: seamstress.email,
                                        });
                                    }}
                                >
                                    <Ionicons name="chatbubble" size={14} color={Colors.primary} />
                                </TouchableOpacity>
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={styles.emptySeamstressesCard}>
                            <Ionicons name="location-outline" size={24} color={Colors.textMuted} />
                            <Text style={styles.emptySeamstressesText}>
                                No hay modistas con ubicación activa cerca de ti
                            </Text>
                        </View>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 24,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    welcomeText: {
        fontSize: 15,
        color: Colors.textSecondary,
    },
    userName: {

        fontWeight: '700',
        fontSize: 22,

        color: Colors.text,
    },
    notificationBell: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
    },
    quickActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    actionCard: {
        flex: 1,
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
        marginHorizontal: 4,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
    },
    actionIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.primarySoft,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    actionText: {
        fontSize: 13.5,
        fontWeight: '600',
        color: Colors.text,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    sectionTitle: {

        fontWeight: '700',
        fontSize: 18,

        color: Colors.text,
    },
    seeAll: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '600',
    },
    orderCard: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
    },
    orderInfo: {
        flex: 1,
        paddingRight: 12,
    },
    orderItem: {
        fontSize: 15.5,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    orderSeamstress: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    orderStatus: {
        alignItems: 'flex-end',
    },
    statusText: {
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 6,
    },
    progressBar: {
        width: 70,
        height: 5,
        backgroundColor: Colors.border,
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 3,
    },
    emptyOrdersCard: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        borderWidth: 1,
        borderColor: Colors.background,
    },
    emptyIconCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.primarySoft,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    emptyOrdersTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 6,
    },
    emptyOrdersSub: {
        fontSize: 13,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 18,
        marginBottom: 16,
        paddingHorizontal: 10,
    },
    emptyOrdersBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
    },
    emptyOrdersBtnText: {
        color: '#FFFFFF',
        fontSize: 13.5,
        fontWeight: 'bold',
    },
    seamstressCard: {
        backgroundColor: Colors.surface,
        padding: 14,
        borderRadius: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
    },
    seamstressAvatar: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: Colors.primarySoft,
        borderWidth: 1,
        borderColor: Colors.primaryMuted,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    seamstressAvatarText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    seamstressInfo: {
        flex: 1,
    },
    seamstressName: {
        fontSize: 15,
        fontWeight: 'bold',
        color: Colors.text,
    },
    gpsBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.successSoft,
        paddingHorizontal: 5,
        paddingVertical: 1,
        borderRadius: 6,
        marginLeft: 6,
    },
    gpsBadgeText: {
        fontSize: 9,
        fontWeight: 'bold',
        color: Colors.success,
        marginLeft: 2,
    },
    seamstressSpecialty: {
        fontSize: 12.5,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    seamstressDistance: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: '600',
        marginLeft: 3,
    },
    seamstressRating: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.warningSoft,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    ratingText: {
        marginLeft: 4,
        fontSize: 13,
        fontWeight: 'bold',
        color: Colors.warning,
    },
    emptySeamstressesCard: {
        padding: 20,
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 14,
    },
    emptySeamstressesText: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginTop: 6,
        textAlign: 'center',
    },
});

export default CustomerDashboardScreen;
