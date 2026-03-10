import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';

const CustomerDashboardScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [nearbySeamstresses, setNearbySeamstresses] = useState([]);
    const [activeOrders, setActiveOrders] = useState([]);

    useEffect(() => {
        // Mock data for nearby seamstresses
        setNearbySeamstresses([
            { id: 1, name: 'Modas Elena', distance: '0.5 km', rating: 4.8, specialty: 'Vestidos de noche' },
            { id: 2, name: 'Confecciones Ana', distance: '1.2 km', rating: 4.5, specialty: 'Trajes masculinos' },
            { id: 3, name: 'Sastrería Express', distance: '2.0 km', rating: 4.2, specialty: 'Alteraciones rápidas' },
        ]);

        // Mock data for active orders
        setActiveOrders([
            { id: 1, seamstress: 'Modas Elena', item: 'Vestido de gala', status: 'En progreso', progress: 60 },
            { id: 2, seamstress: 'Confecciones Ana', item: 'Traje ejecutivo', status: 'Pendiente', progress: 10 },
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

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.welcomeText}>Bienvenido,</Text>
                        <Text style={styles.userName}>{user?.name || 'Cliente'}</Text>
                    </View>
                    <TouchableOpacity style={styles.notificationBell}>
                        <Ionicons name="notifications-outline" size={24} color={Colors.text} />
                    </TouchableOpacity>
                </View>

                {/* Quick Actions */}
                <View style={styles.quickActions}>
                    <TouchableOpacity 
                        style={styles.actionCard}
                        onPress={() => navigation.navigate('Map')}
                    >
                        <Ionicons name="map" size={24} color={Colors.primary} />
                        <Text style={styles.actionText}>Buscar Modistas</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={styles.actionCard}
                        onPress={() => navigation.navigate('Orders')}
                    >
                        <Ionicons name="list" size={24} color={Colors.primary} />
                        <Text style={styles.actionText}>Mis Pedidos</Text>
                    </TouchableOpacity>
                </View>

                {/* Active Orders */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Pedidos Activos</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Orders')}>
                            <Text style={styles.seeAll}>Ver todos</Text>
                        </TouchableOpacity>
                    </View>
                    {activeOrders.map(order => (
                        <TouchableOpacity 
                            key={order.id}
                            style={styles.orderCard}
                            onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
                        >
                            <View style={styles.orderInfo}>
                                <Text style={styles.orderItem}>{order.item}</Text>
                                <Text style={styles.orderSeamstress}>{order.seamstress}</Text>
                            </View>
                            <View style={styles.orderStatus}>
                                <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                                    {order.status}
                                </Text>
                                <View style={styles.progressBar}>
                                    <View 
                                        style={[styles.progressFill, { width: `${order.progress}%` }]} 
                                    />
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Nearby Seamstresses */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Modistas Cerca</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Map')}>
                            <Text style={styles.seeAll}>Ver mapa</Text>
                        </TouchableOpacity>
                    </View>
                    {nearbySeamstresses.map(seamstress => (
                        <TouchableOpacity 
                            key={seamstress.id}
                            style={styles.seamstressCard}
                            onPress={() => navigation.navigate('SeamstressProfile', { seamstressId: seamstress.id })}
                        >
                            <View style={styles.seamstressInfo}>
                                <Text style={styles.seamstressName}>{seamstress.name}</Text>
                                <Text style={styles.seamstressSpecialty}>{seamstress.specialty}</Text>
                                <Text style={styles.seamstressDistance}>{seamstress.distance}</Text>
                            </View>
                            <View style={styles.seamstressRating}>
                                <Ionicons name="star" size={16} color={Colors.warning} />
                                <Text style={styles.ratingText}>{seamstress.rating}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}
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
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    welcomeText: {
        fontSize: 16,
        color: Colors.textSecondary,
    },
    userName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text,
    },
    notificationBell: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: Colors.surface,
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
        borderRadius: 12,
        alignItems: 'center',
        marginHorizontal: 4,
    },
    actionText: {
        marginTop: 8,
        fontSize: 14,
        fontWeight: '500',
        color: Colors.text,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    seeAll: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '500',
    },
    orderCard: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
        alignItems: 'flex-end',
    },
    statusText: {
        fontSize: 12,
        fontWeight: '500',
        marginBottom: 8,
    },
    progressBar: {
        width: 60,
        height: 4,
        backgroundColor: Colors.border,
        borderRadius: 2,
    },
    progressFill: {
        height: '100%',
        backgroundColor: Colors.primary,
        borderRadius: 2,
    },
    seamstressCard: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    seamstressInfo: {
        flex: 1,
    },
    seamstressName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 4,
    },
    seamstressSpecialty: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 2,
    },
    seamstressDistance: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: '500',
    },
    seamstressRating: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingText: {
        marginLeft: 4,
        fontSize: 14,
        fontWeight: '500',
        color: Colors.text,
    },
});

export default CustomerDashboardScreen;
