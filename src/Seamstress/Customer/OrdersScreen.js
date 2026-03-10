import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';

const OrdersScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [activeTab, setActiveTab] = useState('active');

    useEffect(() => {
        // Mock orders data
        setOrders([
            {
                id: 1,
                seamstress: 'Modas Elena',
                item: 'Vestido de gala',
                description: 'Vestido largo color azul marino para evento formal',
                status: 'En progreso',
                progress: 60,
                startDate: '2024-01-15',
                estimatedDelivery: '2024-01-25',
                price: '$150.000',
                measurements: {
                    taken: true,
                    date: '2024-01-16',
                    available: true,
                },
                updates: [
                    { date: '2024-01-16', message: 'Medidas tomadas correctamente' },
                    { date: '2024-01-18', message: 'Comenzando con el corte del tejido' },
                    { date: '2024-01-20', message: 'Confección en progreso - 60% completado' },
                ]
            },
            {
                id: 2,
                seamstress: 'Confecciones Ana',
                item: 'Traje ejecutivo',
                description: 'Traje completo con camisa y corbata',
                status: 'Pendiente',
                progress: 10,
                startDate: '2024-01-20',
                estimatedDelivery: '2024-02-01',
                price: '$280.000',
                measurements: {
                    taken: false,
                    date: null,
                    available: false,
                },
                updates: [
                    { date: '2024-01-20', message: 'Pedido confirmado' },
                ]
            },
            {
                id: 3,
                seamstress: 'Sastrería Express',
                item: 'Alteración de pantalón',
                description: 'Ajuste de longitud y cintura',
                status: 'Completado',
                progress: 100,
                startDate: '2024-01-10',
                estimatedDelivery: '2024-01-12',
                price: '$25.000',
                measurements: {
                    taken: true,
                    date: '2024-01-10',
                    available: true,
                },
                updates: [
                    { date: '2024-01-10', message: 'Medidas tomadas' },
                    { date: '2024-01-11', message: 'Alteraciones completadas' },
                    { date: '2024-01-12', message: 'Pedido entregado' },
                ]
            },
        ]);
    }, []);

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completado': return Colors.success;
            case 'En progreso': return Colors.warning;
            case 'Pendiente': return Colors.textSecondary;
            default: return Colors.textSecondary;
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Completado': return 'checkmark-circle';
            case 'En progreso': return 'time';
            case 'Pendiente': return 'hourglass';
            default: return 'help-circle';
        }
    };

    const filteredOrders = orders.filter(order => {
        if (activeTab === 'active') {
            return order.status !== 'Completado';
        } else if (activeTab === 'completed') {
            return order.status === 'Completado';
        }
        return true;
    });

    const renderOrder = ({ item }) => (
        <TouchableOpacity 
            style={styles.orderCard}
            onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
        >
            <View style={styles.orderHeader}>
                <View style={styles.orderInfo}>
                    <Text style={styles.orderItem}>{item.item}</Text>
                    <Text style={styles.orderSeamstress}>{item.seamstress}</Text>
                </View>
                <View style={styles.orderStatus}>
                    <Ionicons 
                        name={getStatusIcon(item.status)} 
                        size={20} 
                        color={getStatusColor(item.status)} 
                    />
                    <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                        {item.status}
                    </Text>
                </View>
            </View>

            <View style={styles.orderDetails}>
                <Text style={styles.orderDescription} numberOfLines={2}>
                    {item.description}
                </Text>
                
                <View style={styles.orderMeta}>
                    <View style={styles.metaItem}>
                        <Ionicons name="calendar" size={16} color={Colors.textSecondary} />
                        <Text style={styles.metaText}>
                            Entrega: {item.estimatedDelivery}
                        </Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Ionicons name="pricetag" size={16} color={Colors.textSecondary} />
                        <Text style={styles.metaText}>{item.price}</Text>
                    </View>
                </View>

                {item.status !== 'Completado' && (
                    <View style={styles.progressContainer}>
                        <Text style={styles.progressText}>Progreso: {item.progress}%</Text>
                        <View style={styles.progressBar}>
                            <View 
                                style={[styles.progressFill, { width: `${item.progress}%` }]} 
                            />
                        </View>
                    </View>
                )}

                {item.measurements.available && (
                    <TouchableOpacity 
                        style={styles.measurementsButton}
                        onPress={() => navigation.navigate('Measurements', { orderId: item.id })}
                    >
                        <Ionicons name="body" size={16} color={Colors.primary} />
                        <Text style={styles.measurementsText}>Ver medidas</Text>
                    </TouchableOpacity>
                )}
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Mis Pedidos</Text>
            </View>

            <View style={styles.tabContainer}>
                <TouchableOpacity 
                    style={[styles.tab, activeTab === 'active' && styles.activeTab]}
                    onPress={() => setActiveTab('active')}
                >
                    <Text style={[styles.tabText, activeTab === 'active' && styles.activeTabText]}>
                        Activos
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.tab, activeTab === 'completed' && styles.activeTab]}
                    onPress={() => setActiveTab('completed')}
                >
                    <Text style={[styles.tabText, activeTab === 'completed' && styles.activeTabText]}>
                        Completados
                    </Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={filteredOrders}
                renderItem={renderOrder}
                keyExtractor={(item) => item.id.toString()}
                style={styles.ordersList}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.ordersContainer}
                ListEmptyComponent={() => (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="list-outline" size={48} color={Colors.textSecondary} />
                        <Text style={styles.emptyText}>
                            {activeTab === 'active' ? 'No tienes pedidos activos' : 'No tienes pedidos completados'}
                        </Text>
                    </View>
                )}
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
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    tabContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    tab: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: 20,
        marginHorizontal: 4,
    },
    activeTab: {
        backgroundColor: Colors.primary,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '500',
        color: Colors.textSecondary,
    },
    activeTabText: {
        color: Colors.surface,
    },
    ordersList: {
        flex: 1,
    },
    ordersContainer: {
        padding: 20,
    },
    orderCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    orderInfo: {
        flex: 1,
    },
    orderItem: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 4,
    },
    orderSeamstress: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    orderStatus: {
        alignItems: 'center',
    },
    statusText: {
        fontSize: 12,
        fontWeight: '500',
        marginTop: 4,
    },
    orderDetails: {
        gap: 12,
    },
    orderDescription: {
        fontSize: 14,
        color: Colors.textSecondary,
        lineHeight: 20,
    },
    orderMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    metaText: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginLeft: 4,
    },
    progressContainer: {
        gap: 8,
    },
    progressText: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    progressBar: {
        height: 6,
        backgroundColor: Colors.border,
        borderRadius: 3,
    },
    progressFill: {
        height: '100%',
        backgroundColor: Colors.primary,
        borderRadius: 3,
    },
    measurementsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        padding: 8,
        borderRadius: 8,
        alignSelf: 'flex-start',
    },
    measurementsText: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: '500',
        marginLeft: 4,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 100,
    },
    emptyText: {
        fontSize: 16,
        color: Colors.textSecondary,
        marginTop: 16,
        textAlign: 'center',
    },
});

export default OrdersScreen;
