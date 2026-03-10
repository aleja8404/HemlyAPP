import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import StatCard from './components/StatCard';
import SimpleChart from './components/SimpleChart';
import RecentActivity from './components/RecentActivity';
import { getDashboardData } from './services/dashboardService';

const DashboardScreen = ({ navigation }) => {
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
            const data = await getDashboardData(selectedPeriod);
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

    const revenueChartData = {
        labels: dashboardData.revenue.labels,
        datasets: [{
            data: dashboardData.revenue.data
        }]
    };

    const paymentStatusData = [
        { 
            name: 'Pagados', 
            population: dashboardData.payments.paid, 
            color: Colors.success, 
            legendFontColor: Colors.text, 
            legendFontSize: 12 
        },
        { 
            name: 'Pendientes', 
            population: dashboardData.payments.pending, 
            color: Colors.warning, 
            legendFontColor: Colors.text, 
            legendFontSize: 12 
        },
        { 
            name: 'Atrasados', 
            population: dashboardData.payments.overdue, 
            color: Colors.error, 
            legendFontColor: Colors.text, 
            legendFontSize: 12 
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

                {/* Gráfico de ingresos */}
                <SimpleChart
                    title={`Ingresos (Últimos ${selectedPeriod === 'week' ? '7 días' : selectedPeriod === 'month' ? '6 meses' : '6 años'})`}
                    type="line"
                    data={revenueChartData}
                />

                {/* Gráfico de estado de pagos */}
                <SimpleChart
                    title="Estado de Pagos"
                    type="pie"
                    data={paymentStatusData}
                />

                {/* Actividad reciente */}
                <RecentActivity navigation={navigation} />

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

export default DashboardScreen;
