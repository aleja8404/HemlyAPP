import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { OrderService } from '../../services/OrderService';

const OrderDetailScreen = ({ route, navigation }) => {
    const { orderId } = route.params || {};
    const { user } = useAuth();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchOrder = async () => {
            try {
                const found = await OrderService.getOrderById(orderId);
                if (found) {
                    setOrder({
                        ...found,
                        seamstress: {
                            id: found.seamstressId || 'seamstress_bernarda',
                            name: found.seamstressName || 'Taller de Costura',
                            phone: found.seamstressPhone || '+57 300 123 4567',
                            email: found.seamstressEmail || '',
                            rating: 4.9,
                        },
                        price: found.price || '$0',
                        startDate: found.startDate || '',
                        estimatedDelivery: found.estimatedDelivery || '',
                        updates: found.updates || [
                            {
                                date: found.startDate || new Date().toISOString().split('T')[0],
                                message: 'Pedido registrado por la modista'
                            }
                        ]
                    });
                }
            } catch (e) {
                console.error('Error cargando detalle de pedido:', e);
            } finally {
                setLoading(false);
            }
        };

        if (orderId) {
            fetchOrder();
        } else {
            setLoading(false);
        }
    }, [orderId]);

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completado':
            case 'Entregado':
                return '#10B981';
            case 'En progreso':
            case 'Confección lista':
                return '#F59E0B';
            case 'Pendiente':
            default:
                return '#64748B';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Completado':
            case 'Entregado':
                return 'checkmark-circle';
            case 'En progreso':
            case 'Confección lista':
                return 'time';
            case 'Pendiente':
            default:
                return 'hourglass';
        }
    };

    const handleCallSeamstress = () => {
        if (order?.seamstress?.phone) {
            Linking.openURL(`tel:${order.seamstress.phone.replace(/\s+/g, '')}`);
        }
    };

    const handleMessageSeamstress = () => {
        navigation.navigate('ChatScreen', {
            seamstressId: order?.seamstress?.id,
            seamstressName: order?.seamstress?.name || order?.seamstressName,
            seamstressPhone: order?.seamstress?.phone,
            orderId: order?.id
        });
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            </SafeAreaView>
        );
    }

    if (!order) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <Text style={{ color: Colors.textSecondary, fontSize: 16 }}>No se encontró el pedido</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Detalle del Pedido</Text>
                    <View style={{ width: 24 }} />
                </View>

                {/* Estado del pedido */}
                <View style={styles.statusCard}>
                    <View style={styles.statusHeader}>
                        <Ionicons name={getStatusIcon(order.status)} size={28} color={getStatusColor(order.status)} />
                        <View style={styles.statusTextContainer}>
                            <Text style={styles.statusTitle}>{order.item}</Text>
                            <Text style={[styles.statusSubtitle, { color: getStatusColor(order.status) }]}>
                                {order.status}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.progressContainer}>
                        <View style={styles.progressHeader}>
                            <Text style={styles.progressLabel}>Avance</Text>
                            <Text style={styles.progressPercent}>{order.progress || 15}%</Text>
                        </View>
                        <View style={styles.progressBar}>
                            <View
                                style={[
                                    styles.progressFill,
                                    {
                                        width: `${Math.min(100, Math.max(10, order.progress || 15))}%`,
                                        backgroundColor: getStatusColor(order.status),
                                    },
                                ]}
                            />
                        </View>
                    </View>
                </View>

                {/* Información de la modista */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Modista Asignada</Text>
                    <View style={styles.seamstressRow}>
                        <View style={styles.seamstressAvatar}>
                            <Text style={styles.avatarText}>
                                {(order.seamstress?.name || 'M')[0].toUpperCase()}
                            </Text>
                        </View>
                        <View style={styles.seamstressInfo}>
                            <Text style={styles.seamstressName}>{order.seamstress?.name}</Text>
                            <Text style={styles.seamstressPhone}>{order.seamstress?.phone}</Text>
                        </View>
                    </View>

                    <View style={styles.actionsContainer}>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: '#EEF2FF' }]}
                            onPress={handleCallSeamstress}
                        >
                            <Ionicons name="call" size={18} color={Colors.primary} />
                            <Text style={[styles.actionButtonText, { color: Colors.primary }]}>Llamar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: Colors.primary }]}
                            onPress={handleMessageSeamstress}
                        >
                            <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
                            <Text style={[styles.actionButtonText, { color: '#FFFFFF' }]}>Mensaje</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Resumen del pedido */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Resumen</Text>
                    {order.description ? (
                        <Text style={styles.description}>{order.description}</Text>
                    ) : null}

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Precio Total:</Text>
                        <Text style={styles.infoValue}>{order.price}</Text>
                    </View>
                    {order.estimatedDelivery ? (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Fecha de Entrega Estimada:</Text>
                            <Text style={styles.infoValue}>{order.estimatedDelivery}</Text>
                        </View>
                    ) : null}
                </View>

                {/* Historial de actualizaciones */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Historial de Avance</Text>
                    {order.updates && order.updates.map((update, idx) => (
                        <View key={idx} style={styles.updateItem}>
                            <View style={styles.updateDot} />
                            <View style={styles.updateContent}>
                                <Text style={styles.updateDate}>{update.date}</Text>
                                <Text style={styles.updateMessage}>{update.message}</Text>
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
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    statusCard: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
    },
    statusHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    statusTextContainer: {
        marginLeft: 12,
    },
    statusTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: Colors.text,
    },
    statusSubtitle: {
        fontSize: 13.5,
        fontWeight: '600',
        marginTop: 2,
    },
    progressContainer: {
        marginTop: 4,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    progressLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    progressPercent: {
        fontSize: 12,
        fontWeight: 'bold',
        color: Colors.text,
    },
    progressBar: {
        height: 6,
        backgroundColor: '#E2E8F0',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 3,
    },
    card: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 12,
    },
    seamstressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
    },
    seamstressAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: '#C7D2FE',
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    seamstressInfo: {
        flex: 1,
    },
    seamstressName: {
        fontSize: 15.5,
        fontWeight: 'bold',
        color: Colors.text,
    },
    seamstressPhone: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    actionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        marginHorizontal: 4,
    },
    actionButtonText: {
        fontSize: 13,
        fontWeight: 'bold',
        marginLeft: 6,
    },
    description: {
        fontSize: 13.5,
        color: Colors.textSecondary,
        lineHeight: 18,
        marginBottom: 12,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    infoLabel: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    infoValue: {
        fontSize: 13.5,
        fontWeight: 'bold',
        color: Colors.text,
    },
    updateItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    updateDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.primary,
        marginTop: 4,
        marginRight: 10,
    },
    updateContent: {
        flex: 1,
    },
    updateDate: {
        fontSize: 11.5,
        color: Colors.textSecondary,
        fontWeight: '600',
    },
    updateMessage: {
        fontSize: 13,
        color: Colors.text,
        marginTop: 2,
    },
});

export default OrderDetailScreen;
