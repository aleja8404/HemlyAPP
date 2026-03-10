import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/Colors';
import { getRecentClients, getUpcomingDeadlines } from '../services/dashboardService';

const RecentActivity = ({ navigation }) => {
    const [recentClients, setRecentClients] = useState([]);
    const [upcomingDeadlines, setUpcomingDeadlines] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadActivityData();
    }, []);

    const loadActivityData = async () => {
        try {
            const [clients, deadlines] = await Promise.all([
                getRecentClients(),
                getUpcomingDeadlines()
            ]);
            setRecentClients(clients);
            setUpcomingDeadlines(deadlines);
        } catch (error) {
            console.error('Error loading activity data:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'active':
            case 'normal':
                return Colors.success;
            case 'pending':
                return Colors.warning;
            case 'urgent':
                return Colors.error;
            case 'inactive':
                return Colors.textSecondary;
            default:
                return Colors.textSecondary;
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'active':
                return 'checkmark-circle';
            case 'pending':
                return 'time';
            case 'urgent':
                return 'warning';
            case 'inactive':
                return 'close-circle';
            default:
                return 'help-circle';
        }
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <Text style={styles.loadingText}>Cargando actividad reciente...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Clientes Recientes */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Clientes Recientes</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Clients')}>
                        <Text style={styles.seeAllText}>Ver todos</Text>
                    </TouchableOpacity>
                </View>
                {recentClients.length > 0 ? (
                    recentClients.map((client) => (
                        <TouchableOpacity
                            key={client.id}
                            style={styles.activityItem}
                            onPress={() => navigation.navigate('ClientDetails', { clientId: client.id })}
                        >
                            <View style={styles.activityIcon}>
                                <Ionicons name="person" size={20} color={Colors.primary} />
                            </View>
                            <View style={styles.activityContent}>
                                <View style={styles.activityHeader}>
                                    <Text style={styles.activityTitle}>{client.name}</Text>
                                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(client.status) }]}>
                                        <Ionicons 
                                            name={getStatusIcon(client.status)} 
                                            size={10} 
                                            color={Colors.surface} 
                                        />
                                        <Text style={styles.statusText}>
                                            {client.status === 'active' ? 'Activo' : 
                                             client.status === 'pending' ? 'Pendiente' : 'Inactivo'}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.activitySubtitle}>
                                    {client.totalOrders} pedidos • ${client.totalSpent.toLocaleString()}
                                </Text>
                                <Text style={styles.activityDate}>
                                    Registrado el {new Date(client.joinDate).toLocaleDateString('es-ES')}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ))
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="people-outline" size={48} color={Colors.textSecondary} />
                        <Text style={styles.emptyText}>No hay clientes recientes</Text>
                    </View>
                )}
            </View>

            {/* Próximas Fechas Límite */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Próximas Entregas</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Projects')}>
                        <Text style={styles.seeAllText}>Ver todos</Text>
                    </TouchableOpacity>
                </View>
                {upcomingDeadlines.length > 0 ? (
                    upcomingDeadlines.map((deadline) => (
                        <TouchableOpacity
                            key={deadline.id}
                            style={styles.activityItem}
                            onPress={() => navigation.navigate('ProjectDetails', { projectId: deadline.id })}
                        >
                            <View style={styles.activityIcon}>
                                <Ionicons name="calendar" size={20} color={Colors.secondary} />
                            </View>
                            <View style={styles.activityContent}>
                                <View style={styles.activityHeader}>
                                    <Text style={styles.activityTitle}>{deadline.project}</Text>
                                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(deadline.status) }]}>
                                        <Ionicons 
                                            name={getStatusIcon(deadline.status)} 
                                            size={10} 
                                            color={Colors.surface} 
                                        />
                                        <Text style={styles.statusText}>
                                            {deadline.status === 'urgent' ? 'Urgente' : 'Normal'}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.activitySubtitle}>
                                    Cliente: {deadline.clientName}
                                </Text>
                                <View style={styles.progressContainer}>
                                    <Text style={styles.activityDate}>
                                        Entrega: {new Date(deadline.deadline).toLocaleDateString('es-ES')}
                                    </Text>
                                    <View style={styles.progressBar}>
                                        <View 
                                            style={[styles.progressFill, { width: `${deadline.progress}%` }]} 
                                        />
                                    </View>
                                    <Text style={styles.progressText}>{deadline.progress}% completado</Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="calendar-outline" size={48} color={Colors.textSecondary} />
                        <Text style={styles.emptyText}>No hay entregas próximas</Text>
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 20,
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
    activityItem: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    activityIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    activityContent: {
        flex: 1,
    },
    activityHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    activityTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        flex: 1,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        color: Colors.surface,
        fontSize: 10,
        fontWeight: 'bold',
        marginLeft: 4,
    },
    activitySubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 3,
    },
    activityDate: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    progressContainer: {
        marginTop: 8,
    },
    progressBar: {
        height: 4,
        backgroundColor: Colors.background,
        borderRadius: 2,
        marginVertical: 5,
    },
    progressFill: {
        height: '100%',
        backgroundColor: Colors.primary,
        borderRadius: 2,
    },
    progressText: {
        fontSize: 11,
        color: Colors.textSecondary,
    },
    emptyState: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    emptyText: {
        color: Colors.textSecondary,
        marginTop: 10,
        fontSize: 14,
    },
    loadingText: {
        textAlign: 'center',
        color: Colors.textSecondary,
        fontSize: 16,
        padding: 20,
    },
});

export default RecentActivity;
