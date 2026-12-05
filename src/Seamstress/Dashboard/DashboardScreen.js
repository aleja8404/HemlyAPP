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
    Platform,
    Image,
} from 'react-native';
import { Alert } from '../../utils/Alert';
import { Colors } from '../../constants/Colors';
import { Fonts, Radius, Shadow, Space, Type } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { supabase } from '../../services/supabaseClient';
import Animated, { FadeInDown, Easing } from 'react-native-reanimated';
import PressableScale from '../../components/PressableScale';
import { haptic } from '../../utils/haptics';
import SimpleChart from './components/SimpleChart';
import RecentActivity from './components/RecentActivity';
import { getDashboardData } from './services/dashboardService';

// Entrada de las secciones: solo la primera vez que se monta el inicio (la pestaña queda montada),
// 8 px de recorrido, 260 ms, escalonada 50 ms. Con "reducir movimiento" Reanimated la omite.
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const ILLUSTRATION = require('../../../assets/illustrations/maquina-coser.png');
// En web, las animaciones de entrada de Reanimated dejan las secciones fuera de su lugar
// (se superponen), así que allí no se usan.
const ENTER = [0, 1, 2, 3, 4].map((i) =>
    Platform.OS === 'web'
        ? undefined
        : FadeInDown.duration(260).delay(i * 50).easing(EASE_OUT).withInitialValues({ transform: [{ translateY: 8 }] })
);

const DashboardScreen = ({ navigation }) => {
    const { user } = useAuth();
    const insets = useSafeAreaInsets();
    const focused = useIsFocused();
    const [selectedPeriod, setSelectedPeriod] = useState('month');
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [workshopLocationActive, setWorkshopLocationActive] = useState(true);
    const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);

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
                    // Solo se muestra el aviso dentro del inicio; nunca una ventana que interrumpa.
                    setWorkshopLocationActive(false);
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
    }, [user]);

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
                    <Text style={styles.loadingText}>Cargando tu taller…</Text>
                </View>
            </SafeAreaView>
        );
    }

    const revenueChartData = {
        labels: dashboardData?.revenue?.labels || [],
        data: dashboardData?.revenue?.data || []
    };

    const periodLabels = {
        week: 'últimos 7 días',
        month: 'últimos 6 meses',
        year: 'últimos 4 años'
    };

    const firstName = (user?.name || '').trim().split(/\s+/)[0] || 'Modista';
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Buenos días,' : hour < 19 ? 'Buenas tardes,' : 'Buenas noches,';
    const money = (n) => `$ ${Math.round(n || 0).toLocaleString('es-CO')}`;

    const payments = dashboardData?.payments || {};
    const pendingCount = payments.pendingCount || 0;
    const newClients = dashboardData?.clients?.newThisPeriod || 0;
    const totalClients = dashboardData?.clients?.total || 0;

    const quickActions = [
        { key: 'client', label: 'Nuevo cliente', hint: 'Ficha y medidas', icon: 'person-add-outline', route: 'AddClient', primary: true },
        { key: 'payment', label: 'Registrar pago', hint: 'Abonos y saldos', icon: 'wallet-outline', route: 'AddPayment' },
        { key: 'measure', label: 'Tomar medidas', hint: 'Por tipo de prenda', icon: 'ruler', route: 'AddMeasurement' },
        { key: 'fabric', label: 'Identificar tela', hint: 'Con una foto', icon: 'sparkles-outline', route: 'FabricAI', ai: true },
    ];

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
            {focused && <StatusBar style="dark" />}
            <ScrollView
                contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} tintColor={Colors.primary} />}
            >
                {/* Saludo */}
                <Animated.View entering={ENTER[0]} style={styles.header}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.greetingSmall}>{greeting}</Text>
                        <Text style={Type.display} accessibilityRole="header" numberOfLines={1}>{firstName}</Text>
                    </View>
                    <PressableScale
                        onPress={() => navigation.navigate('Profile')}
                        accessibilityLabel="Ir a tu perfil"
                        hitSlop={8}
                        style={styles.avatar}
                        scaleTo={0.92}
                    >
                        <Text style={styles.avatarInitial}>{firstName[0]?.toUpperCase()}</Text>
                    </PressableScale>
                </Animated.View>

                {/* Ubicación del taller: aviso dentro del inicio, sin ventanas emergentes */}
                {!workshopLocationActive && (
                    <Animated.View entering={ENTER[1]}>
                        <PressableScale
                            style={styles.locationCard}
                            onPress={() => checkWorkshopLocation(true)}
                            accessibilityLabel="Ubicar mi taller en el mapa"
                        >
                            <View style={styles.locationIcon}>
                                <Ionicons name="location-outline" size={20} color={Colors.accent} />
                            </View>
                            <View style={styles.locationBody}>
                                <Text style={styles.locationTitle}>Ubica tu taller en el mapa</Text>
                                <Text style={styles.locationText}>Así los clientes cercanos te encuentran.</Text>
                            </View>
                            {isUpdatingLocation
                                ? <ActivityIndicator size="small" color={Colors.accent} />
                                : <Text style={styles.locationAction}>Activar</Text>}
                        </PressableScale>
                    </Animated.View>
                )}

                {/* Tarjeta resumen: ingresos del periodo y lo que falta por cobrar */}
                <Animated.View entering={ENTER[1]} style={styles.heroCard}>
                    <View style={styles.heroTop}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.heroLabel}>Ingresos, {periodLabels[selectedPeriod]}</Text>
                            <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                                {money(dashboardData?.revenue?.periodTotal)}
                            </Text>
                        </View>
                        <Image source={ILLUSTRATION} style={styles.heroArt} resizeMode="contain" accessibilityIgnoresInvertColors />
                    </View>

                    <View style={styles.periodSelector} accessibilityRole="tablist">
                        {[['week', 'Semana'], ['month', 'Meses'], ['year', 'Años']].map(([period, label]) => {
                            const active = selectedPeriod === period;
                            return (
                                <TouchableOpacity
                                    key={period}
                                    style={[styles.periodButton, active && styles.periodButtonActive]}
                                    onPress={() => {
                                        if (active) return;
                                        haptic.selection();
                                        setSelectedPeriod(period);
                                    }}
                                    accessibilityRole="tab"
                                    accessibilityState={{ selected: active }}
                                    accessibilityLabel={`Ver ingresos: ${label}`}
                                >
                                    <Text style={[styles.periodButtonText, active && styles.periodButtonTextActive]}>{label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <View style={styles.heroDivider} />

                    <PressableScale
                        style={styles.pendingRow}
                        scaleTo={0.985}
                        onPress={() => navigation.navigate('Payments')}
                        accessibilityLabel={`Por cobrar: ${money(payments.pendingAmount)}, ${pendingCount} pagos pendientes. Ver pagos`}
                    >
                        <View style={[styles.pendingDot, pendingCount === 0 && { backgroundColor: Colors.success }]} />
                        <Text style={styles.pendingText}>
                            {pendingCount === 0 ? 'Todo cobrado' : 'Por cobrar '}
                            {pendingCount > 0 && <Text style={styles.pendingAmount}>{money(payments.pendingAmount)}</Text>}
                        </Text>
                        <Text style={styles.pendingLink}>Ver pagos</Text>
                        <Ionicons name="arrow-forward" size={16} color={Colors.accent} strokeWidth={2} />
                    </PressableScale>
                </Animated.View>

                {/* Acciones rápidas */}
                <Animated.View entering={ENTER[2]}>
                    <Text style={styles.sectionTitle} accessibilityRole="header">Acciones rápidas</Text>
                    <View style={styles.actionsGrid}>
                        {quickActions.map((a) => (
                            <PressableScale
                                key={a.key}
                                containerStyle={styles.actionCell}
                                style={styles.action}
                                onPress={() => navigation.navigate(a.route, { onGoBack: loadDashboardData })}
                                accessibilityLabel={a.label}
                            >
                                <View style={[
                                    styles.actionIcon,
                                    a.primary && styles.actionIconPrimary,
                                    a.ai && styles.actionIconAccent,
                                ]}>
                                    <Ionicons
                                        name={a.icon}
                                        size={20}
                                        color={a.primary ? Colors.onPrimary : a.ai ? Colors.accent : Colors.primary}
                                    />
                                </View>
                                <View style={styles.actionTitleRow}>
                                    <Text style={styles.actionLabel} numberOfLines={1}>{a.label}</Text>
                                    {a.ai && <Text style={styles.aiPill}>IA</Text>}
                                </View>
                                <Text style={styles.actionHint} numberOfLines={1}>{a.hint}</Text>
                            </PressableScale>
                        ))}
                    </View>
                </Animated.View>

                {/* Clientes */}
                <Animated.View entering={ENTER[3]}>
                    <PressableScale
                        style={styles.clientsRow}
                        scaleTo={0.985}
                        onPress={() => navigation.navigate('Clients')}
                        accessibilityLabel={`Clientes: ${totalClients}`}
                    >
                        <View style={styles.clientsIcon}>
                            <Ionicons name="people-outline" size={20} color={Colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.clientsTitle}>{totalClients} {totalClients === 1 ? 'cliente' : 'clientes'}</Text>
                            <Text style={styles.clientsHint}>
                                {newClients > 0 ? `${newClients} ${newClients === 1 ? 'nuevo' : 'nuevos'} en este periodo` : 'Sin clientes nuevos en este periodo'}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                    </PressableScale>
                </Animated.View>

                {/* Ingresos en el tiempo */}
                <Animated.View entering={ENTER[4]}>
                <Text style={styles.sectionTitle} accessibilityRole="header">Tus ingresos</Text>

                <SimpleChart
                    title={`Ingresos, ${periodLabels[selectedPeriod]}`}
                    type="bar"
                    data={revenueChartData}
                />

                <SimpleChart
                    title="Pagos cobrados y pendientes"
                    type="payments"
                    paymentsInfo={dashboardData?.payments}
                />

                </Animated.View>

                <RecentActivity navigation={navigation} />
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
        paddingHorizontal: Space.screen,
        paddingBottom: 40,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        ...Type.bodySm,
        marginTop: 12,
    },

    // Saludo
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    greetingSmall: {
        ...Fonts.medium,
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 2,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Colors.accentSoft,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 12,
    },
    avatarInitial: {
        ...Fonts.bold,
        fontSize: 18,
        color: Colors.accent,
    },

    // Ubicación
    locationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surfaceMuted,
        borderRadius: Radius.tile,
        padding: 16,
        marginBottom: 20,
    },
    locationIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    locationBody: {
        flex: 1,
        marginHorizontal: 12,
    },
    locationTitle: {
        ...Type.label,
        fontSize: 14,
    },
    locationText: {
        ...Type.caption,
        fontSize: 13,
        marginTop: 2,
    },
    locationAction: {
        ...Fonts.semibold,
        fontSize: 14,
        color: Colors.accent,
    },

    // Tarjeta resumen
    heroCard: {
        backgroundColor: Colors.surface,
        borderRadius: Radius.card,
        padding: 20,
        marginBottom: Space.section,
        ...Shadow.soft,
    },
    heroTop: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    heroLabel: {
        ...Fonts.medium,
        fontSize: 13,
        color: Colors.textSecondary,
    },
    heroValue: {
        ...Fonts.extrabold,
        fontSize: 32,
        letterSpacing: -1,
        color: Colors.primary,
        marginTop: 4,
        fontVariant: ['tabular-nums'],
    },
    heroArt: {
        width: 92,
        height: 84,
        marginLeft: 8,
    },
    periodSelector: {
        flexDirection: 'row',
        alignSelf: 'flex-start',
        backgroundColor: Colors.surfaceMuted,
        borderRadius: Radius.pill,
        padding: 4,
        marginTop: 16,
    },
    periodButton: {
        minHeight: 36,
        paddingHorizontal: 16,
        justifyContent: 'center',
        borderRadius: Radius.pill,
        alignItems: 'center',
    },
    periodButtonActive: {
        backgroundColor: Colors.primary,
    },
    periodButtonText: {
        ...Fonts.medium,
        fontSize: 13,
        color: Colors.textSecondary,
    },
    periodButtonTextActive: {
        ...Fonts.semibold,
        color: Colors.onPrimary,
    },
    heroDivider: {
        height: 1,
        backgroundColor: Colors.hairline,
        marginTop: 18,
    },
    pendingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 14,
        minHeight: 44,
    },
    pendingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.accent,
        marginRight: 8,
    },
    pendingText: {
        ...Fonts.medium,
        flex: 1,
        fontSize: 14,
        color: Colors.textSecondary,
    },
    pendingAmount: {
        ...Fonts.bold,
        color: Colors.text,
    },
    pendingLink: {
        ...Fonts.semibold,
        fontSize: 14,
        color: Colors.accent,
        marginRight: 4,
    },

    // Secciones
    sectionTitle: {
        ...Type.section,
        marginBottom: 14,
    },

    // Acciones rápidas
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: 12,
        marginBottom: 24,
    },
    actionCell: {
        width: '48%',
    },
    action: {
        backgroundColor: Colors.surfaceMuted,
        borderRadius: Radius.tile,
        padding: 16,
        minHeight: 132,
    },
    actionIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.primarySoft,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 14,
    },
    actionIconPrimary: {
        backgroundColor: Colors.primary,
    },
    actionIconAccent: {
        backgroundColor: Colors.accentSoft,
    },
    actionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionLabel: {
        ...Fonts.semibold,
        flexShrink: 1,
        fontSize: 15,
        color: Colors.primary,
    },
    aiPill: {
        ...Fonts.bold,
        fontSize: 10,
        color: Colors.onPrimary,
        backgroundColor: Colors.accent,
        borderRadius: Radius.pill,
        overflow: 'hidden',
        paddingHorizontal: 6,
        paddingVertical: 1,
        marginLeft: 6,
    },
    actionHint: {
        ...Type.caption,
        marginTop: 3,
    },

    // Clientes
    clientsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: Radius.tile,
        padding: 16,
        marginBottom: Space.section,
        ...Shadow.soft,
    },
    clientsIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    clientsTitle: {
        ...Type.title,
        color: Colors.primary,
    },
    clientsHint: {
        ...Type.caption,
        fontSize: 13,
        marginTop: 2,
    },
});

export default DashboardScreen;
