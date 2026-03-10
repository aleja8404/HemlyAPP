import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';

const OrderDetailScreen = ({ navigation, route }) => {
    const { orderId } = route.params;
    const { user } = useAuth();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Mock order data
        const mockOrder = {
            id: orderId,
            seamstress: {
                id: 1,
                name: 'Modas Elena',
                phone: '+57 300 123 4567',
                email: 'elena@modas.com',
                rating: 4.8,
                avatar: null,
            },
            item: 'Vestido de gala',
            description: 'Vestido largo color azul marino para evento formal. Diseño elegante con escote en V y mangas largas de tul.',
            status: 'En progreso',
            progress: 60,
            startDate: '2024-01-15',
            estimatedDelivery: '2024-01-25',
            actualDelivery: null,
            price: '$150.000',
            advancePayment: '$50.000',
            remainingPayment: '$100.000',
            measurements: {
                taken: true,
                date: '2024-01-16',
                available: true,
                details: {
                    bust: '90cm',
                    waist: '70cm',
                    hips: '95cm',
                    length: '150cm',
                    shoulders: '38cm',
                }
            },
            updates: [
                { 
                    date: '2024-01-16', 
                    time: '10:30 AM',
                    message: 'Medidas tomadas correctamente',
                    type: 'measurement'
                },
                { 
                    date: '2024-01-18', 
                    time: '2:15 PM',
                    message: 'Comenzando con el corte del tejido',
                    type: 'progress'
                },
                { 
                    date: '2024-01-20', 
                    time: '4:45 PM',
                    message: 'Confección en progreso - 60% completado',
                    type: 'progress'
                },
            ],
            images: [
                'https://example.com/design1.jpg',
                'https://example.com/progress1.jpg',
            ]
        };

        setOrder(mockOrder);
        setLoading(false);
    }, [orderId]);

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

    const handleCallSeamstress = () => {
        if (order?.seamstress?.phone) {
            Linking.openURL(`tel:${order.seamstress.phone}`);
        }
    };

    const handleMessageSeamstress = () => {
        navigation.navigate('ChatScreen', {
            seamstressId: order.seamstress.id,
            seamstressName: order.seamstress.name,
            orderId: order.id
        });
    };

    const handleViewMeasurements = () => {
        if (order.measurements.available) {
            navigation.navigate('Measurements', { orderId: order.id });
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <Text>Cargando detalles...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!order) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.errorContainer}>
                    <Text>No se encontró el pedido</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Detalles del Pedido</Text>
                <TouchableOpacity>
                    <Ionicons name="ellipsis-vertical" size={24} color={Colors.text} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Order Status */}
                <View style={styles.statusCard}>
                    <View style={styles.statusHeader}>
                        <Text style={styles.orderItem}>{order.item}</Text>
                        <View style={styles.statusBadge}>
                            <Ionicons 
                                name={getStatusIcon(order.status)} 
                                size={16} 
                                color={getStatusColor(order.status)} 
                            />
                            <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                                {order.status}
                            </Text>
                        </View>
                    </View>
                    
                    <Text style={styles.orderDescription}>{order.description}</Text>
                    
                    <View style={styles.progressContainer}>
                        <View style={styles.progressHeader}>
                            <Text style={styles.progressText}>Progreso del trabajo</Text>
                            <Text style={styles.progressPercentage}>{order.progress}%</Text>
                        </View>
                        <View style={styles.progressBar}>
                            <View 
                                style={[styles.progressFill, { width: `${order.progress}%` }]} 
                            />
                        </View>
                    </View>
                </View>

                {/* Seamstress Info */}
                <View style={styles.seamstressCard}>
                    <Text style={styles.cardTitle}>Modista</Text>
                    <View style={styles.seamstressInfo}>
                        <View style={styles.seamstressDetails}>
                            <Text style={styles.seamstressName}>{order.seamstress.name}</Text>
                            <View style={styles.seamstressRating}>
                                <Ionicons name="star" size={16} color={Colors.warning} />
                                <Text style={styles.ratingText}>{order.seamstress.rating}</Text>
                            </View>
                        </View>
                        <View style={styles.seamstressActions}>
                            <TouchableOpacity style={styles.actionButton} onPress={handleCallSeamstress}>
                                <Ionicons name="call" size={20} color={Colors.primary} />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.actionButton} onPress={handleMessageSeamstress}>
                                <Ionicons name="chatbubble" size={20} color={Colors.primary} />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {/* Dates and Pricing */}
                <View style={styles.infoCard}>
                    <Text style={styles.cardTitle}>Fechas y Costos</Text>
                    <View style={styles.infoGrid}>
                        <View style={styles.infoItem}>
                            <Ionicons name="calendar" size={16} color={Colors.textSecondary} />
                            <Text style={styles.infoLabel}>Inicio:</Text>
                            <Text style={styles.infoValue}>{order.startDate}</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Ionicons name="calendar-check" size={16} color={Colors.textSecondary} />
                            <Text style={styles.infoLabel}>Entrega:</Text>
                            <Text style={styles.infoValue}>{order.estimatedDelivery}</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Ionicons name="cash" size={16} color={Colors.textSecondary} />
                            <Text style={styles.infoLabel}>Total:</Text>
                            <Text style={styles.infoValue}>{order.price}</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Ionicons name="wallet" size={16} color={Colors.textSecondary} />
                            <Text style={styles.infoLabel}>Adelanto:</Text>
                            <Text style={styles.infoValue}>{order.advancePayment}</Text>
                        </View>
                    </View>
                </View>

                {/* Measurements */}
                {order.measurements.available && (
                    <View style={styles.measurementsCard}>
                        <View style={styles.measurementsHeader}>
                            <Text style={styles.cardTitle}>Medidas</Text>
                            <TouchableOpacity style={styles.viewButton} onPress={handleViewMeasurements}>
                                <Text style={styles.viewButtonText}>Ver detalles</Text>
                                <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.measurementsDate}>
                            Tomadas el {order.measurements.date}
                        </Text>
                    </View>
                )}

                {/* Updates Timeline */}
                <View style={styles.updatesCard}>
                    <Text style={styles.cardTitle}>Actualizaciones</Text>
                    {order.updates.map((update, index) => (
                        <View key={index} style={styles.updateItem}>
                            <View style={styles.updateIndicator}>
                                <View style={[
                                    styles.updateDot, 
                                    { backgroundColor: update.type === 'measurement' ? Colors.primary : Colors.warning }
                                ]} />
                                {index < order.updates.length - 1 && <View style={styles.updateLine} />}
                            </View>
                            <View style={styles.updateContent}>
                                <Text style={styles.updateMessage}>{update.message}</Text>
                                <Text style={styles.updateDate}>{update.date} • {update.time}</Text>
                            </View>
                        </View>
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
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    content: {
        flex: 1,
        padding: 20,
    },
    statusCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    statusHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    orderItem: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        flex: 1,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '500',
        marginLeft: 4,
    },
    orderDescription: {
        fontSize: 14,
        color: Colors.textSecondary,
        lineHeight: 20,
        marginBottom: 16,
    },
    progressContainer: {
        gap: 8,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    progressText: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '500',
    },
    progressPercentage: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: 'bold',
    },
    progressBar: {
        height: 8,
        backgroundColor: Colors.border,
        borderRadius: 4,
    },
    progressFill: {
        height: '100%',
        backgroundColor: Colors.primary,
        borderRadius: 4,
    },
    seamstressCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 12,
    },
    seamstressInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    seamstressDetails: {
        flex: 1,
    },
    seamstressName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 4,
    },
    seamstressRating: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingText: {
        fontSize: 14,
        fontWeight: '500',
        color: Colors.text,
        marginLeft: 4,
    },
    seamstressActions: {
        flexDirection: 'row',
        gap: 8,
    },
    actionButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    infoCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    infoGrid: {
        gap: 12,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    infoLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
        minWidth: 60,
    },
    infoValue: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '500',
    },
    measurementsCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    measurementsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    viewButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    viewButtonText: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '500',
    },
    measurementsDate: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    updatesCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    updateItem: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    updateIndicator: {
        alignItems: 'center',
        marginRight: 12,
    },
    updateDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    updateLine: {
        width: 2,
        flex: 1,
        backgroundColor: Colors.border,
        marginTop: 4,
    },
    updateContent: {
        flex: 1,
    },
    updateMessage: {
        fontSize: 14,
        color: Colors.text,
        marginBottom: 4,
    },
    updateDate: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default OrderDetailScreen;
