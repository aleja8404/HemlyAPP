import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
// import { getDashboardData } from './services/dashboardService';

const SimpleDashboardScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [selectedPeriod, setSelectedPeriod] = useState('month');
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, [selectedPeriod]);

    const loadDashboardData = async () => {
        try {
            setLoading(true);
            // const data = await getDashboardData(selectedPeriod);
            const data = null; // Mock data for now
            setDashboardData(data);
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading || !dashboardData) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.loadingText}>Cargando dashboard...</Text>
                </View>
            </SafeAreaView>
        );
    }

    const StatCard = ({ title, value, subtitle, icon, color, trend }) => (
        <LinearGradient
            colors={[color, color + '88']}
            style={styles.statCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
        >
            <View style={styles.statHeader}>
                <View style={styles.statIcon}>
                    <Ionicons name={icon} size={24} color={Colors.surface} />
                </View>
                {trend !== undefined && (
                    <View style={[styles.trendBadge, { backgroundColor: trend > 0 ? Colors.success : Colors.error }]}>
                        <Ionicons 
                            name={trend > 0 ? 'trending-up' : 'trending-down'} 
                            size={12} 
                            color={Colors.surface} 
                        />
                        <Text style={styles.trendText}>{Math.abs(trend)}%</Text>
                    </View>
                )}
            </View>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statTitle}>{title}</Text>
            <Text style={styles.statSubtitle}>{subtitle}</Text>
        </LinearGradient>
    );

    const SimpleChart = ({ title, data, type }) => (
        <View style={styles.simpleChart}>
            <Text style={styles.chartTitle}>{title}</Text>
            <View style={styles.chartContent}>
                {type === 'revenue' ? (
                    <View style={styles.barChart}>
                        {data.map((value, index) => (
                            <View key={index} style={styles.barContainer}>
                                <View style={[
                                    styles.bar, 
                                    { 
                                        height: `${(value / Math.max(...data)) * 100}%`,
                                        backgroundColor: Colors.primary
                                    }
                                ]} />
                                <Text style={styles.barLabel}>{dashboardData.revenue.labels[index]}</Text>
                            </View>
                        ))}
                    </View>
                ) : (
                    <View style={styles.pieChart}>
                        {data.map((item, index) => (
                            <View key={index} style={styles.pieSlice}>
                                <View style={[
                                    styles.pieColor, 
                                    { backgroundColor: item.color }
                                ]} />
                                <Text style={styles.pieLabel}>{item.name}: {item.population}%</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
        </View>
    );

    const paymentStatusData = [
        { 
            name: 'Pagados', 
            population: dashboardData.payments.paid, 
            color: Colors.success
        },
        { 
            name: 'Pendientes', 
            population: dashboardData.payments.pending, 
            color: Colors.warning
        },
        { 
            name: 'Atrasados', 
            population: dashboardData.payments.overdue, 
            color: Colors.error
        }
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>Dashboard</Text>
                        <Text style={styles.userName}>{user?.name || 'Modista'}</Text>
                    </View>
                    <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                        <View style={styles.profileIcon}>
                            <Text style={styles.profileInitial}>{user?.name?.[0] || 'M'}</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Tarjetas de estadísticas */}
                <View style={styles.statsGrid}>
                    <StatCard
                        title="Clientes Totales"
                        value={dashboardData.clients.total}
                        subtitle={`${dashboardData.clients.newThisPeriod} nuevos este ${selectedPeriod === 'week' ? 'semana' : selectedPeriod === 'month' ? 'mes' : 'año'}`}
                        icon="people"
                        color={Colors.primary}
                        trend={dashboardData.clients.growth}
                    />
                    <StatCard
                        title="Ingresos"
                        value={`$${dashboardData.revenue.current.toLocaleString()}`}
                        subtitle={`${selectedPeriod === 'week' ? 'Esta' : selectedPeriod === 'month' ? 'Este' : 'Este'} ${selectedPeriod === 'week' ? 'semana' : selectedPeriod === 'month' ? 'mes' : 'año'}`}
                        icon="cash"
                        color={Colors.success}
                        trend={dashboardData.revenue.growth}
                    />
                    <StatCard
                        title="Proyectos Activos"
                        value={dashboardData.projects.active}
                        subtitle={`${dashboardData.projects.pending} pendientes`}
                        icon="briefcase"
                        color={Colors.secondary}
                        trend={dashboardData.projects.growth}
                    />
                    <StatCard
                        title="Tasa de Pago"
                        value={`${dashboardData.payments.paid}%`}
                        subtitle="Pagados a tiempo"
                        icon="checkmark-circle"
                        color={Colors.warning}
                        trend={5}
                    />
                </View>

                {/* Selector de período */}
                <View style={styles.periodSelector}>
                    {['week', 'month', 'year'].map((period) => (
                        <TouchableOpacity
                            key={period}
                            style={[
                                styles.periodButton,
                                selectedPeriod === period && styles.periodButtonActive
                            ]}
                            onPress={() => setSelectedPeriod(period)}
                        >
                            <Text style={[
                                styles.periodButtonText,
                                selectedPeriod === period && styles.periodButtonTextActive
                            ]}>
                                {period === 'week' ? 'Semana' : period === 'month' ? 'Mes' : 'Año'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Gráficos simplificados */}
                <SimpleChart
                    title={`Ingresos (Últimos ${selectedPeriod === 'week' ? '7 días' : selectedPeriod === 'month' ? '6 meses' : '6 años'})`}
                    data={dashboardData.revenue.data}
                    type="revenue"
                />

                <SimpleChart
                    title="Estado de Pagos"
                    data={paymentStatusData}
                    type="payments"
                />

                {/* Acciones rápidas */}
                <View style={styles.quickActions}>
                    <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
                    <View style={styles.actionsGrid}>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: Colors.primary }]}
                            onPress={() => navigation.navigate('Clients')}
                        >
                            <Ionicons name="person-add" size={20} color={Colors.surface} />
                            <Text style={styles.actionButtonText}>Nuevo Cliente</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: Colors.success }]}
                            onPress={() => navigation.navigate('Payments')}
                        >
                            <Ionicons name="card" size={20} color={Colors.surface} />
                            <Text style={styles.actionButtonText}>Registrar Pago</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: Colors.secondary }]}
                            onPress={() => navigation.navigate('Patterns')}
                        >
                            <Ionicons name="cut" size={20} color={Colors.surface} />
                            <Text style={styles.actionButtonText}>Nuevo Molde</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: Colors.warning }]}
                            onPress={() => navigation.navigate('Measurements')}
                        >
                            <Ionicons name="resize" size={20} color={Colors.surface} />
                            <Text style={styles.actionButtonText}>Medidas</Text>
                        </TouchableOpacity>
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
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 25,
    },
    statCard: {
        width: '48%',
        padding: 15,
        borderRadius: 16,
        marginBottom: 15,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    statHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    statIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    trendBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 12,
    },
    trendText: {
        color: Colors.surface,
        fontSize: 10,
        fontWeight: 'bold',
        marginLeft: 2,
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.surface,
        marginBottom: 4,
    },
    statTitle: {
        fontSize: 12,
        color: Colors.surface,
        opacity: 0.9,
        marginBottom: 2,
    },
    statSubtitle: {
        fontSize: 10,
        color: Colors.surface,
        opacity: 0.7,
    },
    periodSelector: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 4,
        marginBottom: 25,
        elevation: 2,
    },
    periodButton: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 8,
        alignItems: 'center',
    },
    periodButtonActive: {
        backgroundColor: Colors.primary,
    },
    periodButtonText: {
        fontSize: 14,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    periodButtonTextActive: {
        color: Colors.surface,
    },
    simpleChart: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 15,
        marginBottom: 25,
        elevation: 2,
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 15,
    },
    chartContent: {
        minHeight: 120,
    },
    barChart: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        height: 100,
    },
    barContainer: {
        alignItems: 'center',
        flex: 1,
    },
    bar: {
        width: 20,
        borderRadius: 4,
        marginBottom: 5,
    },
    barLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginTop: 5,
    },
    pieChart: {
        flexDirection: 'column',
        justifyContent: 'center',
    },
    pieSlice: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    pieColor: {
        width: 16,
        height: 16,
        borderRadius: 8,
        marginRight: 10,
    },
    pieLabel: {
        fontSize: 14,
        color: Colors.text,
    },
    quickActions: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 15,
    },
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    actionButton: {
        width: '48%',
        padding: 12,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 12,
        elevation: 2,
    },
    actionButtonText: {
        color: Colors.surface,
        fontWeight: 'bold',
        marginTop: 6,
        fontSize: 12,
    },
});

export default SimpleDashboardScreen;
