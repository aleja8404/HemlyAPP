import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const CustomerDashboardScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);

    const QuickAction = ({ title, icon, color, onPress, subtitle }) => (
        <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: color }]}
            onPress={onPress}
        >
            <View style={styles.actionHeader}>
                <Ionicons name={icon} size={24} color={Colors.surface} />
                <Text style={styles.actionTitle}>{title}</Text>
            </View>
            {subtitle && <Text style={styles.actionSubtitle}>{subtitle}</Text>}
        </TouchableOpacity>
    );

    const OrderCard = ({ order }) => (
        <TouchableOpacity 
            style={styles.orderCard}
            onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
        >
            <View style={styles.orderHeader}>
                <Text style={styles.orderTitle}>Orden #{order.id}</Text>
                <View style={[styles.statusBadge, { backgroundColor: 
                    order.status === 'completed' ? Colors.success :
                    order.status === 'in-progress' ? Colors.warning :
                    order.status === 'pending' ? Colors.textSecondary : Colors.error
                }]}>
                    <Text style={styles.statusText}>
                        {order.status === 'completed' ? 'Completado' :
                         order.status === 'in-progress' ? 'En Progreso' :
                         order.status === 'pending' ? 'Pendiente' : 'Cancelado'}
                    </Text>
                </View>
            </View>
            <Text style={styles.orderDescription}>{order.description}</Text>
            <View style={styles.orderFooter}>
                <Text style={styles.orderDate}>{order.date}</Text>
                <Text style={styles.orderPrice}>${order.price}</Text>
            </View>
        </TouchableOpacity>
    );

    const recentOrders = [
        {
            id: '001',
            description: 'Vestido de gala personalizado',
            status: 'in-progress',
            date: '15/06/2024',
            price: 2500
        },
        {
            id: '002',
            description: 'Traje de negocio',
            status: 'completed',
            date: '10/06/2024',
            price: 1800
        },
        {
            id: '003',
            description: 'Blusa de seda',
            status: 'pending',
            date: '20/06/2024',
            price: 800
        }
    ];

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.loadingText}>Cargando...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>Hola,</Text>
                        <Text style={styles.userName}>{user?.name || 'Cliente'}</Text>
                    </View>
                    <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                        <View style={styles.profileIcon}>
                            <Text style={styles.profileInitial}>{user?.name?.[0] || 'C'}</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Acciones Rápidas */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
                    <View style={styles.actionsGrid}>
                        <QuickAction
                            title="Nuevo Pedido"
                            icon="add-circle"
                            color={Colors.primary}
                            onPress={() => navigation.navigate('Map')}
                            subtitle="Encuentra modistas"
                        />
                        <QuickAction
                            title="Mis Pedidos"
                            icon="list"
                            color={Colors.secondary}
                            onPress={() => navigation.navigate('Orders')}
                            subtitle="Ver historial"
                        />
                        <QuickAction
                            title="Chat"
                            icon="chatbubbles"
                            color={Colors.success}
                            onPress={() => navigation.navigate('Chat')}
                            subtitle="Mensajes"
                        />
                        <QuickAction
                            title="Medidas"
                            icon="resize"
                            color={Colors.warning}
                            onPress={() => navigation.navigate('Measurements')}
                            subtitle="Mis medidas"
                        />
                    </View>
                </View>

                {/* Estadísticas */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Resumen</Text>
                    <View style={styles.statsGrid}>
                        <View style={styles.statCard}>
                            <Text style={styles.statValue}>3</Text>
                            <Text style={styles.statLabel}>Pedidos Activos</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statValue}>2</Text>
                            <Text style={styles.statLabel}>Completados</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statValue}>$5,100</Text>
                            <Text style={styles.statLabel}>Total Gastado</Text>
                        </View>
                    </View>
                </View>

                {/* Pedidos Recientes */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Pedidos Recientes</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Orders')}>
                            <Text style={styles.seeAllText}>Ver todos</Text>
                        </TouchableOpacity>
                    </View>
                    {recentOrders.map((order) => (
                        <OrderCard key={order.id} order={order} />
                    ))}
                </View>

                {/* Modistas Favoritas */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Modistas Favoritas</Text>
                    <View style={styles.favoritesGrid}>
                        {[
                            { name: 'María García', specialty: 'Vestidos', rating: 4.8 },
                            { name: 'Ana López', specialty: 'Trajes', rating: 4.9 },
                            { name: 'Carmen Rodríguez', specialty: 'Blusas', rating: 4.7 }
                        ].map((seamstress, index) => (
                            <TouchableOpacity key={index} style={styles.seamstressCard}>
                                <View style={styles.seamstressAvatar}>
                                    <Text style={styles.seamstressInitial}>
                                        {seamstress.name.split(' ').map(n => n[0]).join('')}
                                    </Text>
                                </View>
                                <Text style={styles.seamstressName}>{seamstress.name}</Text>
                                <Text style={styles.seamstressSpecialty}>{seamstress.specialty}</Text>
                                <View style={styles.rating}>
                                    <Ionicons name="star" size={12} color={Colors.warning} />
                                    <Text style={styles.ratingText}>{seamstress.rating}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: Colors.textSecondary,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 25,
    },
    greeting: {
        fontSize: 16,
        color: Colors.textSecondary,
    },
    userName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text,
    },
    profileIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileInitial: {
        color: Colors.surface,
        fontSize: 18,
        fontWeight: 'bold',
    },
    section: {
        marginBottom: 25,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    seeAllText: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '500',
    },
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    actionCard: {
        width: '48%',
        padding: 15,
        borderRadius: 12,
        marginBottom: 15,
        elevation: 2,
    },
    actionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    actionTitle: {
        color: Colors.surface,
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 10,
    },
    actionSubtitle: {
        color: Colors.surface,
        fontSize: 12,
        opacity: 0.8,
    },
    statsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statCard: {
        flex: 1,
        backgroundColor: Colors.surface,
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
        marginHorizontal: 5,
        elevation: 2,
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 5,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    orderCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        elevation: 2,
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    orderTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        color: Colors.surface,
        fontSize: 10,
        fontWeight: 'bold',
    },
    orderDescription: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 10,
    },
    orderFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    orderDate: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    orderPrice: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    favoritesGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    seamstressCard: {
        width: '30%',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 12,
        alignItems: 'center',
        elevation: 2,
    },
    seamstressAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    seamstressInitial: {
        color: Colors.surface,
        fontSize: 14,
        fontWeight: 'bold',
    },
    seamstressName: {
        fontSize: 12,
        fontWeight: 'bold',
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 4,
    },
    seamstressSpecialty: {
        fontSize: 10,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginBottom: 6,
    },
    rating: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingText: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginLeft: 4,
    },
});

export default CustomerDashboardScreen;
