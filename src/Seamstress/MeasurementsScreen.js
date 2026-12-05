import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';
import { useFocusEffect } from '@react-navigation/native';
import { MeasurementService } from '../services/MeasurementService';
import { ClientService } from '../services/ClientService';

const GARMENT_ICONS = {
    'Vestido': '👗',
    'Pantalón / Falda': '👖',
    'Blusa / Camisa': '👔',
    'Chaqueta / Saco': '🧥',
    'Arreglo General': '✂️',
};

const FIELD_LABELS = {
    busto: 'Busto',
    cintura: 'Cintura',
    cadera: 'Cadera',
    largoTotal: 'Largo Total',
    talleDelantero: 'Talle Delantero',
    talleEspalda: 'Talle Espalda',
    espalda: 'Ancho Espalda',
    largoManga: 'Largo Manga',
    largoPantalon: 'Largo Pantalón/Falda',
    tiro: 'Tiro',
    muslo: 'Muslo',
    bota: 'Bota',
    largoTorso: 'Largo Torso',
    cuello: 'Cuello',
    puno: 'Puño',
    hombro: 'Hombro',
    largoChaqueta: 'Largo Chaqueta',
    sisa: 'Sisa',
    largoAjuste: 'Largo a Ajustar',
    anchoAjuste: 'Ancho a Ajustar',
    ruedo: 'Ruedo / Dobladillo',
};

const MeasurementsScreen = ({ navigation, route }) => {
    const [measurements, setMeasurements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [clients, setClients] = useState({});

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

    const renderItem = ({ item }) => {
        const garmentType = item.garmentType || 'General';
        const icon = GARMENT_ICONS[garmentType] || '📏';
        const values = item.values || {};
        const notes = values.notas;

        return (
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.clientName}>{clients[item.clientId] || item.clientName || 'Cliente'}</Text>
                        <View style={styles.garmentBadge}>
                            <Text style={styles.garmentBadgeText}>{icon} {garmentType}</Text>
                        </View>
                    </View>
                    <Text style={styles.date}>
                        {new Date(item.date).toLocaleDateString('es-ES', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                        })}
                    </Text>
                </View>

                {/* Rejilla de Medidas Filtrada */}
                <View style={styles.measuresGrid}>
                    {Object.entries(values)
                        .filter(([key, value]) => key !== 'notas' && value !== null && value !== undefined && value !== '')
                        .map(([key, value]) => (
                            <View key={key} style={styles.measureItem}>
                                <Text style={styles.measureLabel}>{FIELD_LABELS[key] || key}:</Text>
                                <Text style={styles.measureValue}>{value} cm</Text>
                            </View>
                        ))}
                </View>

                {notes && (
                    <View style={styles.notesContainer}>
                        <Text style={styles.notesLabel}>Notas:</Text>
                        <Text style={styles.notesText}>{notes}</Text>
                    </View>
                )}
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver"
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>

                <Text style={styles.title}>Historial de Medidas</Text>

                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Agregar"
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
                                Pulsa el botón "+" para tomar las medidas por tipo de prenda de un cliente.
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
        fontWeight: '700',
        fontSize: 18,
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
        paddingBottom: 30,
    },
    card: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 14,
        marginBottom: 14,
        elevation: 2,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.background,
        paddingBottom: 10,
    },
    clientName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    garmentBadge: {
        alignSelf: 'flex-start',
        backgroundColor: Colors.primarySoft,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        marginTop: 4,
    },
    garmentBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.primary,
    },
    date: {
        fontSize: 12,
        color: Colors.textSecondary,
        backgroundColor: Colors.background,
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
        backgroundColor: Colors.background,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 8,
        marginBottom: 8,
    },
    measureLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    measureValue: {
        fontSize: 13,
        fontWeight: 'bold',
        color: Colors.text,
    },
    notesContainer: {
        marginTop: 6,
        padding: 10,
        backgroundColor: Colors.warningSoft,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.warningSoft,
    },
    notesLabel: {
        fontSize: 11,
        fontWeight: 'bold',
        color: Colors.warning,
        marginBottom: 2,
    },
    notesText: {
        fontSize: 12,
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
