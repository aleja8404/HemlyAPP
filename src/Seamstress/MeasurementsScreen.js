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

    // Opcional: filtrar por cliente si se pasa por parámetro
    const clientId = route.params?.clientId;

    const loadData = async () => {
        try {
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
            console.error('Error al cargar medidas:', e);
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
                <View>
                    <Text style={styles.clientName}>{clients[item.clientId] || item.clientName || 'Cliente'}</Text>
                    <Text style={styles.recordName}>{item.name || 'Toma de medidas'}</Text>
                </View>
                <Text style={styles.date}>
                    {new Date(item.date).toLocaleDateString('es-ES', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                    })}
                </Text>
            </View>

            <View style={styles.measuresGrid}>
                {item.values && Object.entries(item.values).map(([key, value]) => (
                    <View key={key} style={styles.measureItem}>
                        <Text style={styles.measureLabel}>{key}:</Text>
                        <Text style={styles.measureValue}>{value} cm</Text>
                    </View>
                ))}
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Cabecera con botón para volver atrás */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>

                <Text style={styles.title}>Historial de Medidas</Text>

                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => navigation.navigate('AddMeasurement', { clientId, onGoBack: loadData })}
                >
                    <Ionicons name="add" size={24} color={Colors.surface} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.loadingText}>Cargando medidas...</Text>
                </View>
            ) : (
                <FlatList
                    data={measurements}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="resize-outline" size={64} color={Colors.border} />
                            <Text style={styles.emptyTitle}>No hay medidas registradas</Text>
                            <Text style={styles.emptySubtitle}>
                                Pulsa el botón "+" para registrar las medidas de un cliente.
                            </Text>
                            <TouchableOpacity
                                style={styles.emptyButton}
                                onPress={() => navigation.navigate('AddMeasurement', { clientId, onGoBack: loadData })}
                            >
                                <Ionicons name="add" size={20} color={Colors.surface} style={{ marginRight: 6 }} />
                                <Text style={styles.emptyButtonText}>Registrar Medidas</Text>
                            </TouchableOpacity>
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
        paddingHorizontal: 16,
        paddingVertical: 14,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        elevation: 2,
    },
    backButton: {
        padding: 6,
        borderRadius: 20,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    addButton: {
        backgroundColor: Colors.primary,
        width: 38,
        height: 38,
        borderRadius: 19,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 14,
        color: Colors.textSecondary,
    },
    listContent: {
        padding: 16,
    },
    card: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 14,
        marginBottom: 14,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
        paddingBottom: 10,
    },
    clientName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    recordName: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    date: {
        fontSize: 12,
        color: Colors.textSecondary,
        backgroundColor: '#F5F5F7',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    measuresGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    measureItem: {
        width: '48%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#F9F9FB',
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 8,
        marginBottom: 8,
    },
    measureLabel: {
        fontSize: 13,
        color: Colors.textSecondary,
        textTransform: 'capitalize',
    },
    measureValue: {
        fontSize: 13,
        fontWeight: 'bold',
        color: Colors.text,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
        paddingHorizontal: 30,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: Colors.text,
        marginTop: 16,
    },
    emptySubtitle: {
        fontSize: 13,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginTop: 6,
        lineHeight: 18,
    },
    emptyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 20,
        marginTop: 18,
        elevation: 2,
    },
    emptyButtonText: {
        color: Colors.surface,
        fontSize: 14,
        fontWeight: 'bold',
    },
});

export default MeasurementsScreen;
