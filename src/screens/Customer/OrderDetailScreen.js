import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const OrderDetailScreen = ({ route, navigation }) => {
    const { orderId } = route.params;
    const [selectedImage, setSelectedImage] = useState(0);

    // Datos simulados del pedido
    const order = {
        id: orderId,
        description: 'Vestido de gala personalizado',
        status: 'in-progress',
        price: 2500,
        advancePayment: 1000,
        remainingPayment: 1500,
        orderDate: '15/06/2024',
        estimatedDelivery: '30/06/2024',
        seamstress: {
            name: 'María García',
            phone: '+1234567890',
            email: 'maria@email.com',
            rating: 4.8,
            avatar: 'MG'
        },
        measurements: {
            bust: '90cm',
            waist: '70cm',
            hips: '95cm',
            length: '150cm'
        },
        images: [
            'https://via.placeholder.com/300',
            'https://via.placeholder.com/300',
            'https://via.placeholder.com/300'
        ],
        updates: [
            {
                date: '20/06/2024',
                time: '10:30 AM',
                message: 'He comenzado con el corte del tejido principal',
                type: 'progress'
            },
            {
                date: '18/06/2024',
                time: '2:15 PM',
                message: 'Medidas confirmadas y aprobadas',
                type: 'info'
            },
            {
                date: '15/06/2024',
                time: '5:00 PM',
                message: 'Pedido recibido y confirmado',
                type: 'success'
            }
        ]
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return Colors.success;
            case 'in-progress': return Colors.warning;
            case 'pending': return Colors.textSecondary;
            case 'cancelled': return Colors.error;
            default: return Colors.text;
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'completed': return 'Completado';
            case 'in-progress': return 'En Progreso';
            case 'pending': return 'Pendiente';
            case 'cancelled': return 'Cancelado';
            default: return status;
        }
    };

    const ActionButton = ({ title, icon, color, onPress }) => (
        <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: color }]}
            onPress={onPress}
        >
            <Ionicons name={icon} size={20} color={Colors.surface} />
            <Text style={styles.actionButtonText}>{title}</Text>
        </TouchableOpacity>
    );

    const UpdateCard = ({ update }) => (
        <View style={styles.updateCard}>
            <View style={styles.updateHeader}>
                <View style={[
                    styles.updateIndicator,
                    { backgroundColor: 
                        update.type === 'progress' ? Colors.warning :
                        update.type === 'success' ? Colors.success :
                        update.type === 'info' ? Colors.primary : Colors.text
                    }
                ]} />
                <View style={styles.updateTime}>
                    <Text style={styles.updateDate}>{update.date}</Text>
                    <Text style={styles.updateTimeText}>{update.time}</Text>
                </View>
            </View>
            <Text style={styles.updateMessage}>{update.message}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Orden #{order.id}</Text>
                    <TouchableOpacity onPress={() => Alert.alert('Opciones', 'Funciones adicionales próximamente')}>
                        <Ionicons name="ellipsis-vertical" size={24} color={Colors.text} />
                    </TouchableOpacity>
                </View>

                {/* Estado del pedido */}
                <View style={styles.statusContainer}>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                        <Text style={styles.statusText}>{getStatusText(order.status)}</Text>
                    </View>
                    <Text style={styles.deliveryDate}>
                        Entrega estimada: {order.estimatedDelivery}
                    </Text>
                </View>

                {/* Información del pedido */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Información del Pedido</Text>
                    <View style={styles.infoCard}>
                        <Text style={styles.orderDescription}>{order.description}</Text>
                        <View style={styles.orderDetails}>
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Fecha del pedido:</Text>
                                <Text style={styles.detailValue}>{order.orderDate}</Text>
                            </View>
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Precio total:</Text>
                                <Text style={styles.detailValue}>${order.price}</Text>
                            </View>
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Adelanto:</Text>
                                <Text style={styles.detailValue}>${order.advancePayment}</Text>
                            </View>
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Restante:</Text>
                                <Text style={[styles.detailValue, { color: Colors.primary }]}>
                                    ${order.remainingPayment}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Información de la modista */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Modista</Text>
                    <View style={styles.seamstressCard}>
                        <View style={styles.seamstressInfo}>
                            <View style={styles.seamstressAvatar}>
                                <Text style={styles.seamstressAvatarText}>{order.seamstress.avatar}</Text>
                            </View>
                            <View style={styles.seamstressDetails}>
                                <Text style={styles.seamstressName}>{order.seamstress.name}</Text>
                                <View style={styles.rating}>
                                    <Ionicons name="star" size={14} color={Colors.warning} />
                                    <Text style={styles.ratingText}>{order.seamstress.rating}</Text>
                                </View>
                            </View>
                        </View>
                        <View style={styles.seamstressActions}>
                            <TouchableOpacity 
                                style={styles.contactButton}
                                onPress={() => Linking.openURL(`tel:${order.seamstress.phone}`)}
                            >
                                <Ionicons name="call" size={20} color={Colors.surface} />
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={styles.contactButton}
                                onPress={() => navigation.navigate('ChatScreen', {
                                    seamstressName: order.seamstress.name,
                                    seamstressId: order.seamstress.name.replace(' ', '').toLowerCase(),
                                    conversationId: orderId,
                                    orderId: orderId
                                })}
                            >
                                <Ionicons name="chatbubbles" size={20} color={Colors.surface} />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {/* Medidas */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Medidas</Text>
                    <View style={styles.measurementsCard}>
                        <View style={styles.measurementsGrid}>
                            <View style={styles.measurementItem}>
                                <Text style={styles.measurementLabel}>Busto</Text>
                                <Text style={styles.measurementValue}>{order.measurements.bust}</Text>
                            </View>
                            <View style={styles.measurementItem}>
                                <Text style={styles.measurementLabel}>Cintura</Text>
                                <Text style={styles.measurementValue}>{order.measurements.waist}</Text>
                            </View>
                            <View style={styles.measurementItem}>
                                <Text style={styles.measurementLabel}>Cadera</Text>
                                <Text style={styles.measurementValue}>{order.measurements.hips}</Text>
                            </View>
                            <View style={styles.measurementItem}>
                                <Text style={styles.measurementLabel}>Largo</Text>
                                <Text style={styles.measurementValue}>{order.measurements.length}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Actualizaciones */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Actualizaciones</Text>
                    {order.updates.map((update, index) => (
                        <UpdateCard key={index} update={update} />
                    ))}
                </View>

                {/* Acciones */}
                <View style={styles.actionsContainer}>
                    <ActionButton
                        title="Pagar Restante"
                        icon="card"
                        color={Colors.success}
                        onPress={() => Alert.alert('Próximamente', 'Sistema de pagos próximamente')}
                    />
                    <ActionButton
                        title="Contactar Modista"
                        icon="chatbubbles"
                        color={Colors.primary}
                        onPress={() => navigation.navigate('ChatScreen', {
                            seamstressName: order.seamstress.name,
                            seamstressId: order.seamstress.name.replace(' ', '').toLowerCase(),
                            conversationId: orderId,
                            orderId: orderId
                        })}
                    />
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
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    statusContainer: {
        alignItems: 'center',
        marginBottom: 25,
    },
    statusBadge: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
        marginBottom: 10,
    },
    statusText: {
        color: Colors.surface,
        fontSize: 14,
        fontWeight: 'bold',
    },
    deliveryDate: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    section: {
        marginBottom: 25,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 15,
    },
    infoCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        elevation: 2,
    },
    orderDescription: {
        fontSize: 16,
        color: Colors.text,
        marginBottom: 15,
        fontWeight: '500',
    },
    orderDetails: {
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        paddingTop: 15,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    detailLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    detailValue: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '500',
    },
    seamstressCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        elevation: 2,
    },
    seamstressInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
    },
    seamstressAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    seamstressAvatarText: {
        color: Colors.surface,
        fontSize: 16,
        fontWeight: 'bold',
    },
    seamstressDetails: {
        flex: 1,
    },
    seamstressName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 5,
    },
    rating: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingText: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginLeft: 5,
    },
    seamstressActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    contactButton: {
        backgroundColor: Colors.primary,
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 10,
    },
    measurementsCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        elevation: 2,
    },
    measurementsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    measurementItem: {
        width: '48%',
        alignItems: 'center',
        marginBottom: 15,
    },
    measurementLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 5,
    },
    measurementValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    updateCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        elevation: 2,
    },
    updateHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    updateIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 10,
    },
    updateTime: {
        flex: 1,
    },
    updateDate: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    updateTimeText: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    updateMessage: {
        fontSize: 14,
        color: Colors.text,
        marginLeft: 18,
    },
    actionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    actionButton: {
        width: '48%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 15,
        borderRadius: 12,
        elevation: 2,
    },
    actionButtonText: {
        color: Colors.surface,
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 14,
    },
});

export default OrderDetailScreen;
