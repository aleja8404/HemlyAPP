import React, { useState, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Linking,
    Alert,
    Modal,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { supabase } from '../../services/supabaseClient';
import StatCard from './components/StatCard';
import SimpleChart from './components/SimpleChart';
import RecentActivity from './components/RecentActivity';
import { getDashboardData } from './services/dashboardService';

const DashboardScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [selectedPeriod, setSelectedPeriod] = useState('month');
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [workshopLocationActive, setWorkshopLocationActive] = useState(true);
    const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
    const [locationModalVisible, setLocationModalVisible] = useState(false);
    const [hasSkippedLocation, setHasSkippedLocation] = useState(false);

    const checkWorkshopLocation = useCallback(async (interactive = false) => {
        try {
            if (!interactive) {
                // Verificación pasiva: solo consultar si ya tiene ubicación fija registrada
                if (user?.email) {
                    const cleanEmail = user.email.toLowerCase().trim();
                    const { data: dbModista } = await supabase
                        .from('modistas')
                        .select('direccion')
                        .eq('email', cleanEmail)
                        .maybeSingle();

                    if (dbModista?.direccion && dbModista.direccion.includes('GPS:')) {
                        setWorkshopLocationActive(true);
                        return;
                    }
                }

                const { status } = await Location.getForegroundPermissionsAsync();
                if (status !== 'granted') {
                    setWorkshopLocationActive(false);
                    if (!hasSkippedLocation) {
                        setLocationModalVisible(true);
                    }
                    return;
                }
                return;
            }

            // Fijación explícita solicitada por la modista (cuando está en su taller)
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert(
                    'Permiso Requerido',
                    'Para registrar el punto fijo de tu taller de costura, habilita el acceso a la ubicación en los ajustes.',
                    [
                        { text: 'Cancelar', style: 'cancel' },
                        { text: 'Abrir Configuración', onPress: () => Linking.openSettings() }
                    ]
                );
                return;
            }

            setIsUpdatingLocation(true);
            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
            });

            if (loc?.coords && user?.email) {
                const { latitude, longitude } = loc.coords;
                setWorkshopLocationActive(true);
                setLocationModalVisible(false);

                // Guardar la ubicación fija y permanente del taller en Supabase
                try {
                    const cleanEmail = user.email.toLowerCase().trim();
                    const { data: dbModista } = await supabase
                        .from('modistas')
                        .select('direccion')
                        .eq('email', cleanEmail)
                        .maybeSingle();

                    let currentAddr = (dbModista?.direccion || user.address || 'Taller de Costura')
                        .replace(/GPS:.*?(\)|$)/g, '')
                        .replace(/\[|\]/g, '')
                        .trim();

                    const fixedWorkshopAddress = `${currentAddr || 'Taller de Costura'} (GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
                    await supabase
                        .from('modistas')
                        .update({ direccion: fixedWorkshopAddress })
                        .eq('email', cleanEmail);

                    Alert.alert(
                        '¡Ubicación del Taller Fijada!',
                        'La ubicación fija de tu taller ha sido guardada. Este punto permanecerá fijo en el mapa para que tus clientes siempre puedan encontrarte.',
                        [{ text: 'Entendido' }]
                    );
                } catch (dbErr) {
                    console.log('Sync workshop location note:', dbErr.message);
                }
            }
        } catch (e) {
            console.warn('Check workshop location warn:', e.message);
        } finally {
            setIsUpdatingLocation(false);
        }
    }, [user, hasSkippedLocation]);

    const loadDashboardData = useCallback(async () => {
        try {
            const data = await getDashboardData(selectedPeriod);
            setDashboardData(data);
        } catch (error) {
            console.error('Error cargando datos del dashboard:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [selectedPeriod]);

    // Recargar automáticamente cuando la pantalla recibe foco
    useFocusEffect(
        useCallback(() => {
            loadDashboardData();
            checkWorkshopLocation(false);
        }, [loadDashboardData, checkWorkshopLocation])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadDashboardData();
        checkWorkshopLocation(false);
    };

    if (loading && !dashboardData) {
        return (
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.loadingText}>Cargando estadísticas reales...</Text>
                </View>
            </SafeAreaView>
        );
    }

    const revenueChartData = {
        labels: dashboardData?.revenue?.labels || [],
        data: dashboardData?.revenue?.data || []
    };

    const periodLabels = {
        week: 'Últimos 7 días',
        month: 'Últimos 6 meses',
        year: 'Últimos 4 años'
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
            >
                {/* Cabecera */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>Panel de Control</Text>
                        <Text style={styles.userName}>{user?.name || 'Modista'}</Text>
                    </View>
                    <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                        <View style={styles.profileIcon}>
                            <Text style={styles.profileInitial}>{user?.name?.[0] || 'M'}</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Banner de Requisito de Ubicación del Taller */}
                {!workshopLocationActive ? (
                    <TouchableOpacity
                        style={styles.locationRequirementCard}
                        onPress={() => checkWorkshopLocation(true)}
                        activeOpacity={0.88}
                    >
                        <View style={styles.locationAlertIconWrap}>
                            <Ionicons name="location" size={24} color="#DC2626" />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={styles.locationAlertTitle}>Ubicación del Taller Requerida</Text>
                            <Text style={styles.locationAlertSubtitle}>
                                Activa el GPS para que los clientes cercanos puedan ver y contactar tu taller en el mapa.
                            </Text>
                            <View style={styles.locationActionPill}>
                                <Text style={styles.locationActionPillText}>📍 Activar Ubicación Ahora</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#DC2626" />
                    </TouchableOpacity>
                ) : (
                    <View style={styles.locationActivePill}>
                        <View style={styles.activeDot} />
                        <Text style={styles.locationActiveText}>
                            Taller geolocalizado • Visible para clientes cercanos en el mapa
                        </Text>
                        {isUpdatingLocation && (
                            <ActivityIndicator size="small" color="#059669" style={{ marginLeft: 6 }} />
                        )}
                    </View>
                )}

                {/* Acciones Rápidas */}
                <View style={styles.quickActions}>
                    <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
                    <View style={styles.actionsGrid}>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: Colors.primary }]}
                            onPress={() => navigation.navigate('Clients')}
                        >
                            <Ionicons name="person-add" size={22} color={Colors.surface} />
                            <Text style={styles.actionButtonText}>Nuevo Cliente</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: Colors.success }]}
                            onPress={() => navigation.navigate('Payments')}
                        >
                            <Ionicons name="card" size={22} color={Colors.surface} />
                            <Text style={styles.actionButtonText}>Registrar Pago</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, { backgroundColor: '#FF8F00' }]}
                            onPress={() => navigation.navigate('Measurements')}
                        >
                            <Ionicons name="resize" size={22} color={Colors.surface} />
                            <Text style={styles.actionButtonText}>Medidas</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Tarjetas de Estadísticas Reales */}
                <View style={styles.statsGrid}>
                    <StatCard
                        title="Clientes Totales"
                        value={dashboardData?.clients?.total || 0}
                        subtitle={`${dashboardData?.clients?.newThisPeriod || 0} en este período`}
                        icon="people"
                        color={Colors.primary}
                    />
                    <StatCard
                        title="Ingresos Período"
                        value={`$${(dashboardData?.revenue?.periodTotal || 0).toLocaleString()}`}
                        subtitle={periodLabels[selectedPeriod]}
                        icon="cash"
                        color={Colors.success}
                    />
                    <StatCard
                        title="Total Transacciones"
                        value={dashboardData?.payments?.totalCount || 0}
                        subtitle={`${dashboardData?.payments?.paidCount || 0} pagados`}
                        icon="receipt"
                        color="#0288D1"
                    />
                    <StatCard
                        title="Tasa de Pago"
                        value={`${dashboardData?.payments?.paidPercent || 0}%`}
                        subtitle={`${dashboardData?.payments?.pendingCount || 0} pendientes`}
                        icon="checkmark-circle"
                        color="#E65100"
                    />
                </View>

                {/* Selector de Período */}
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
                                {period === 'week' ? '7 Días' : period === 'month' ? 'Meses' : 'Años'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Gráfico de Columnas: Ingresos */}
                <SimpleChart
                    title={`Ingresos (${periodLabels[selectedPeriod]})`}
                    type="bar"
                    data={revenueChartData}
                />

                {/* Gráfico de Estado de Pagos */}
                <SimpleChart
                    title="Estado de Pagos (Base de Datos)"
                    type="payments"
                    paymentsInfo={dashboardData?.payments}
                />

                {/* Actividad Reciente de la Base de Datos */}
                <RecentActivity navigation={navigation} />
            </ScrollView>

            {/* Modal de Activación de Ubicación del Taller */}
            <Modal
                visible={locationModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => {
                    setLocationModalVisible(false);
                    setHasSkippedLocation(true);
                }}
            >
                <View style={styles.promptModalOverlay}>
                    <View style={styles.promptModalCard}>
                        <View style={styles.promptModalIconCircle}>
                            <Ionicons name="location" size={36} color="#3B2896" />
                        </View>

                        <Text style={styles.promptModalTitle}>Ubica tu Taller en el Mapa</Text>
                        <Text style={styles.promptModalDesc}>
                            Para que los clientes cercanos puedan ver tu taller de costura, solicitar citas y hacerte pedidos, necesitamos acceder a la ubicación de tu taller.
                        </Text>

                        <TouchableOpacity
                            style={styles.promptModalPrimaryBtn}
                            onPress={async () => {
                                setLocationModalVisible(false);
                                await checkWorkshopLocation(true);
                            }}
                            activeOpacity={0.85}
                        >
                            <Ionicons name="navigate" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                            <Text style={styles.promptModalPrimaryBtnText}>Activar Ubicación del Taller</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.promptModalSkipBtn}
                            onPress={() => {
                                setLocationModalVisible(false);
                                setHasSkippedLocation(true);
                            }}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.promptModalSkipBtnText}>Omitir por ahora (activar después en mi perfil)</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: 16,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 15,
        color: Colors.textSecondary,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    greeting: {
        fontSize: 14,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    userName: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.text,
    },
    profileIcon: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileInitial: {
        color: Colors.surface,
        fontSize: 18,
        fontWeight: 'bold',
    },
    quickActions: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 12,
    },
    actionsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    actionButton: {
        width: '31%',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 12,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    actionButtonText: {
        color: Colors.surface,
        fontWeight: 'bold',
        marginTop: 6,
        fontSize: 11,
        textAlign: 'center',
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    periodSelector: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 4,
        marginBottom: 20,
        elevation: 1,
        borderWidth: 1,
        borderColor: '#EFEFEF',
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
        fontSize: 13,
        color: Colors.textSecondary,
        fontWeight: '600',
    },
    periodButtonTextActive: {
        color: Colors.surface,
        fontWeight: 'bold',
    },
    locationRequirementCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF2F2',
        borderWidth: 1.5,
        borderColor: '#FECACA',
        borderRadius: 16,
        padding: 14,
        marginBottom: 18,
        elevation: 2,
        shadowColor: '#DC2626',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    locationAlertIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FEE2E2',
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationAlertTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#991B1B',
        marginBottom: 2,
    },
    locationAlertSubtitle: {
        fontSize: 12,
        color: '#B91C1C',
        lineHeight: 16,
        marginBottom: 8,
    },
    locationActionPill: {
        backgroundColor: '#DC2626',
        alignSelf: 'flex-start',
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 10,
    },
    locationActionPillText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: 'bold',
    },
    locationActivePill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ECFDF5',
        borderWidth: 1,
        borderColor: '#A7F3D0',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 12,
        marginBottom: 16,
    },
    activeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#10B981',
        marginRight: 8,
    },
    locationActiveText: {
        fontSize: 11.5,
        fontWeight: '600',
        color: '#065F46',
        flex: 1,
    },
    promptModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    promptModalCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        width: '100%',
        maxWidth: 380,
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
    },
    promptModalIconCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        borderWidth: 2,
        borderColor: '#C7D2FE',
    },
    promptModalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1E293B',
        marginBottom: 10,
        textAlign: 'center',
    },
    promptModalDesc: {
        fontSize: 14,
        color: '#64748B',
        lineHeight: 20,
        textAlign: 'center',
        marginBottom: 24,
    },
    promptModalPrimaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#3B2896',
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderRadius: 14,
        width: '100%',
        marginBottom: 12,
        elevation: 3,
        shadowColor: '#3B2896',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
    },
    promptModalPrimaryBtnText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: 'bold',
    },
    promptModalSkipBtn: {
        paddingVertical: 10,
        paddingHorizontal: 16,
    },
    promptModalSkipBtnText: {
        color: '#64748B',
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
        textDecorationLine: 'underline',
    },
});

export default DashboardScreen;
