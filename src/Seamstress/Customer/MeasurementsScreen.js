import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Alert } from '../../utils/Alert';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';

const CustomerMeasurementsScreen = ({ navigation, route }) => {
    const { user } = useAuth();
    const { orderId } = route.params || {};
    const [measurements, setMeasurements] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Mock measurements data
        const mockMeasurements = {
            id: 1,
            orderId: orderId,
            seamstress: 'Modas Elena',
            date: '2024-01-16',
            measurements: {
                bust: '90cm',
                waist: '70cm',
                hips: '95cm',
                length: '150cm',
                shoulders: '38cm',
                sleeveLength: '60cm',
                armCircumference: '30cm',
                backLength: '45cm',
            },
            notes: 'Cliente prefiere prendas ajustadas al cuerpo con un poco de holgura en la cintura.',
            nextMeasurement: '2024-02-15',
        };

        setTimeout(() => {
            setMeasurements(mockMeasurements);
            setLoading(false);
        }, 1000);
    }, [orderId]);

    const handleContactSeamstress = () => {
        Alert.alert(
            'Contactar Modista',
            '¿Quieres contactar a la modista para ajustar las medidas?',
            [
                { text: 'Cancelar', style: 'cancel' },
                { 
                    text: 'Chatear', 
                    onPress: () => navigation.navigate('ChatScreen', {
                        seamstressId: 1,
                        seamstressName: measurements?.seamstress
                    })
                },
            ]
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <Text>Cargando medidas...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!measurements) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Mis Medidas</Text>
                    <View style={{ width: 24 }} />
                </View>

                <View style={styles.emptyContainer}>
                    <Ionicons name="body-outline" size={64} color={Colors.textSecondary} />
                    <Text style={styles.emptyTitle}>No tienes medidas registradas</Text>
                    <Text style={styles.emptySubtitle}>
                        Contacta a una modista para tomar tus medidas
                    </Text>
                    <TouchableOpacity 
                        style={styles.findSeamstressButton}
                        onPress={() => navigation.navigate('Map')}
                    >
                        <Ionicons name="search" size={20} color={Colors.surface} />
                        <Text style={styles.findSeamstressText}>Buscar Modista</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    const renderMeasurementItem = (label, value) => (
        <View style={styles.measurementItem}>
            <Text style={styles.measurementLabel}>{label}</Text>
            <Text style={styles.measurementValue}>{value}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mis Medidas</Text>
                <TouchableOpacity>
                    <Ionicons name="share-outline" size={24} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Measurement Info */}
                <View style={styles.infoCard}>
                    <View style={styles.infoHeader}>
                        <View>
                            <Text style={styles.seamstressName}>{measurements.seamstress}</Text>
                            <Text style={styles.measurementDate}>
                                Tomadas el {measurements.date}
                            </Text>
                        </View>
                        <TouchableOpacity 
                            style={styles.contactButton}
                            onPress={handleContactSeamstress}
                        >
                            <Ionicons name="chatbubble" size={16} color={Colors.surface} />
                            <Text style={styles.contactButtonText}>Contactar</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Measurements Grid */}
                <View style={styles.measurementsCard}>
                    <Text style={styles.cardTitle}>Medidas Actuales</Text>
                    <View style={styles.measurementsGrid}>
                        {renderMeasurementItem('Busto', measurements.measurements.bust)}
                        {renderMeasurementItem('Cintura', measurements.measurements.waist)}
                        {renderMeasurementItem('Cadera', measurements.measurements.hips)}
                        {renderMeasurementItem('Largo', measurements.measurements.length)}
                        {renderMeasurementItem('Hombros', measurements.measurements.shoulders)}
                        {renderMeasurementItem('Largo de manga', measurements.measurements.sleeveLength)}
                        {renderMeasurementItem('Contorno de brazo', measurements.measurements.armCircumference)}
                        {renderMeasurementItem('Largo de espalda', measurements.measurements.backLength)}
                    </View>
                </View>

                {/* Notes */}
                <View style={styles.notesCard}>
                    <Text style={styles.cardTitle}>Notas de la Modista</Text>
                    <Text style={styles.notesText}>{measurements.notes}</Text>
                </View>

                {/* Next Measurement */}
                <View style={styles.nextMeasurementCard}>
                    <Text style={styles.cardTitle}>Próxima Medición</Text>
                    <View style={styles.nextMeasurementContent}>
                        <Ionicons name="calendar" size={20} color={Colors.primary} />
                        <Text style={styles.nextMeasurementDate}>
                            {measurements.nextMeasurement}
                        </Text>
                    </View>
                    <Text style={styles.nextMeasurementNote}>
                        Se recomienda actualizar las medidas cada 3-6 meses
                    </Text>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionsContainer}>
                    <TouchableOpacity style={styles.actionButton}>
                        <Ionicons name="download" size={20} color={Colors.primary} />
                        <Text style={styles.actionButtonText}>Descargar PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton}>
                        <Ionicons name="share" size={20} color={Colors.primary} />
                        <Text style={styles.actionButtonText}>Compartir</Text>
                    </TouchableOpacity>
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontWeight: '700',
        fontSize: 18,
        color: Colors.text,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyTitle: {
        fontWeight: '700',
        fontSize: 20,
        color: Colors.text,
        marginTop: 16,
        textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginTop: 8,
        textAlign: 'center',
        lineHeight: 20,
    },
    findSeamstressButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 25,
        marginTop: 24,
    },
    findSeamstressText: {
        color: Colors.surface,
        fontSize: 16,
        fontWeight: '500',
        marginLeft: 8,
    },
    content: {
        flex: 1,
        padding: 20,
    },
    infoCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    infoHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    seamstressName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    measurementDate: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 4,
    },
    contactButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
    },
    contactButtonText: {
        color: Colors.surface,
        fontSize: 12,
        fontWeight: '500',
        marginLeft: 4,
    },
    measurementsCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 16,
    },
    measurementsGrid: {
        gap: 12,
    },
    measurementItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    measurementLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    measurementValue: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '500',
    },
    notesCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    notesText: {
        fontSize: 14,
        color: Colors.text,
        lineHeight: 20,
    },
    nextMeasurementCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    nextMeasurementContent: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    nextMeasurementDate: {
        fontSize: 16,
        color: Colors.primary,
        fontWeight: '500',
        marginLeft: 8,
    },
    nextMeasurementNote: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    actionsContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 20,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.surface,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    actionButtonText: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '500',
        marginLeft: 8,
    },
});

export default CustomerMeasurementsScreen;
