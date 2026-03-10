import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const OrdersScreen = ({ navigation }) => {
    const [searchText, setSearchText] = useState('');
    const [selectedFilter, setSelectedFilter] = useState('all');

    const orders = [
        {
            id: '001',
            description: 'Vestido de gala personalizado',
            status: 'in-progress',
            date: '15/06/2024',
            price: 2500,
            seamstress: 'María García',
            image: 'https://via.placeholder.com/60'
        },
        {
            id: '002',
            description: 'Traje de negocio',
            status: 'completed',
            date: '10/06/2024',
            price: 1800,
            seamstress: 'Ana López',
            image: 'https://via.placeholder.com/60'
        },
        {
            id: '003',
            description: 'Blusa de seda',
            status: 'pending',
            date: '20/06/2024',
            price: 800,
            seamstress: 'Carmen Rodríguez',
            image: 'https://via.placeholder.com/60'
        },
        {
            id: '004',
            description: 'Pantalón de vestir',
            status: 'completed',
            date: '05/06/2024',
            price: 1200,
            seamstress: 'María García',
            image: 'https://via.placeholder.com/60'
        }
    ];

    const filteredOrders = orders.filter(order => {
        const matchesSearch = order.description.toLowerCase().includes(searchText.toLowerCase()) ||
                            order.seamstress.toLowerCase().includes(searchText.toLowerCase());
        const matchesFilter = selectedFilter === 'all' || order.status === selectedFilter;
        return matchesSearch && matchesFilter;
    });

    const OrderCard = ({ order }) => (
        <TouchableOpacity 
            style={styles.orderCard}
            onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
        >
            <View style={styles.orderHeader}>
                <View style={styles.orderInfo}>
                    <Text style={styles.orderTitle}>Orden #{order.id}</Text>
                    <Text style={styles.orderDescription}>{order.description}</Text>
                    <Text style={styles.seamstressName}>Modista: {order.seamstress}</Text>
                </View>
                <View style={styles.orderMeta}>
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
                    <Text style={styles.orderPrice}>${order.price}</Text>
                </View>
            </View>
            <View style={styles.orderFooter}>
                <Text style={styles.orderDate}>{order.date}</Text>
                <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
            </View>
        </TouchableOpacity>
    );

    const FilterButton = ({ label, value }) => (
        <TouchableOpacity
            style={[
                styles.filterButton,
                selectedFilter === value && styles.filterButtonActive
            ]}
            onPress={() => setSelectedFilter(value)}
        >
            <Text style={[
                styles.filterButtonText,
                selectedFilter === value && styles.filterButtonTextActive
            ]}>
                {label}
            </Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Mis Pedidos</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Map')}>
                    <Ionicons name="add-circle" size={28} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            {/* Barra de búsqueda */}
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={Colors.textSecondary} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar pedidos..."
                    value={searchText}
                    onChangeText={setSearchText}
                />
            </View>

            {/* Filtros */}
            <View style={styles.filtersContainer}>
                <FilterButton label="Todos" value="all" />
                <FilterButton label="Pendientes" value="pending" />
                <FilterButton label="En Progreso" value="in-progress" />
                <FilterButton label="Completados" value="completed" />
            </View>

            {/* Lista de pedidos */}
            <FlatList
                data={filteredOrders}
                renderItem={({ item }) => <OrderCard order={item} />}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContainer}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={() => (
                    <View style={styles.emptyState}>
                        <Ionicons name="document-outline" size={48} color={Colors.textSecondary} />
                        <Text style={styles.emptyText}>No se encontraron pedidos</Text>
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingBottom: 10,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        paddingHorizontal: 15,
        marginHorizontal: 20,
        marginBottom: 15,
        elevation: 2,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 10,
        fontSize: 16,
        color: Colors.text,
    },
    filtersContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 15,
    },
    filterButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        marginRight: 10,
        elevation: 1,
    },
    filterButtonActive: {
        backgroundColor: Colors.primary,
    },
    filterButtonText: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    filterButtonTextActive: {
        color: Colors.surface,
    },
    listContainer: {
        paddingHorizontal: 20,
    },
    orderCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        marginBottom: 15,
        elevation: 2,
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    orderInfo: {
        flex: 1,
    },
    orderTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 5,
    },
    orderDescription: {
        fontSize: 14,
        color: Colors.text,
        marginBottom: 3,
    },
    seamstressName: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    orderMeta: {
        alignItems: 'flex-end',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        marginBottom: 8,
    },
    statusText: {
        color: Colors.surface,
        fontSize: 10,
        fontWeight: 'bold',
    },
    orderPrice: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    orderFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    orderDate: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        color: Colors.textSecondary,
        marginTop: 10,
        fontSize: 16,
    },
});

export default OrdersScreen;
