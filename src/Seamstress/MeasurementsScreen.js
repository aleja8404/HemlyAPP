import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { MeasurementService } from '../services/MeasurementService';
import { ClientService } from '../services/ClientService';

const MeasurementsScreen = ({ navigation, route }) => {
    const [measurements, setMeasurements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [clients, setClients] = useState({});

    // Optional: filter by client if passed via params
    const clientId = route.params?.clientId;

    const loadData = async () => {
        try {
            // Load clients to map IDs to names
            const clientsData = await ClientService.getClients();
            const clientsMap = {};
            clientsData.forEach(c => clientsMap[c.id] = c.name);
            setClients(clientsMap);

            let data;
            if (clientId) {
                data = await MeasurementService.getMeasurementsByClient(clientId);
            } else {
                data = await MeasurementService.getMeasurements();
            }
            setMeasurements(data);
        } catch (e) {
            console.error('Failed to load measurements', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [clientId])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.clientName}>{clients[item.clientId] || 'Cliente Desconocido'}</Text>
                <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
            </View>

            <View style={styles.measuresGrid}>
                {item.values && Object.entries(item.values).slice(0, 4).map(([key, value]) => (
                    <View key={key} style={styles.measureItem}>
                        <Text style={styles.measureLabel}>{key}</Text>
                        <Text style={styles.measureValue}>{value} cm</Text>
                    </View>
                ))}
                {item.values && Object.keys(item.values).length > 4 && (
                    <Text style={styles.moreText}>+ {Object.keys(item.values).length - 4} más</Text>
                )}
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Historial de Medidas</Text>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => navigation.navigate('AddMeasurement', { clientId })}
                >
                    <Ionicons name="add" size={24} color={Colors.surface} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={measurements}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="resize" size={64} color={Colors.border} />
                            <Text style={styles.emptyText}>No hay medidas registradas</Text>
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
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        marginBottom: 10,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text,
    },
    addButton: {
        backgroundColor: Colors.primary,
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 20,
    },
    card: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.background,
        paddingBottom: 8,
    },
    clientName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    date: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    measuresGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    measureItem: {
        width: '48%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
        paddingRight: 10,
    },
    measureLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
        textTransform: 'capitalize',
    },
    measureValue: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text,
    },
    moreText: {
        fontSize: 12,
        color: Colors.primary,
        marginTop: 4,
        fontStyle: 'italic',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyText: {
        color: Colors.textSecondary,
        fontSize: 16,
        marginTop: 16,
    },
});

export default MeasurementsScreen;
