import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Linking,
    ActivityIndicator,
    StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import { Colors } from '../../constants/Colors';
import { WorkshopService } from '../../services/WorkshopService';

const SeamstressDetailScreen = ({ navigation, route }) => {
    const { seamstressId, seamstress: initialSeamstress } = route.params || {};

    // Lo que llega del mapa se muestra de inmediato; luego se refresca desde Supabase.
    const [seamstress, setSeamstress] = useState(initialSeamstress?.specialties ? initialSeamstress : null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const loadSeamstressData = async () => {
            try {
                const fresh = await WorkshopService.getById(seamstressId || initialSeamstress?.id);
                if (fresh && isMounted) {
                    // La distancia se calculó en el mapa con la ubicación del cliente.
                    setSeamstress({
                        ...fresh,
                        distanceText: initialSeamstress?.distanceText || null,
                    });
                }
            } catch (err) {
                if (__DEV__) console.warn('Error cargando perfil de modista:', err?.message);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadSeamstressData();

        return () => {
            isMounted = false;
        };
    }, [seamstressId]);

    const seamstressData = seamstress;
    const directionsUrl = WorkshopService.directionsUrl(seamstressData);
    const phoneUrl = WorkshopService.phoneUrl(seamstressData);

    const handleCall = () => {
        if (phoneUrl) {
            Linking.openURL(phoneUrl).catch(() => {});
        }
    };

    const handleChat = () => {
        navigation.navigate('ChatScreen', {
            seamstressId: String(seamstressData?.id || seamstressId),
            seamstressName: seamstressData?.name || 'Modista',
            seamstressPhone: seamstressData?.phone,
            seamstressEmail: seamstressData?.email,
        });
    };

    const getInitials = (name) => {
        if (!name) return 'M';
        const parts = name.trim().split(' ');
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    };

    if (loading && !seamstress) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Cargando perfil de la modista...</Text>
            </SafeAreaView>
        );
    }

    if (!seamstress) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <Ionicons name="person-circle-outline" size={48} color={Colors.textMuted} />
                <Text style={styles.loadingText}>No pudimos cargar el perfil de esta modista.</Text>
                <TouchableOpacity
                    style={[styles.mainActionBtn, styles.chatActionBtn, { marginTop: 16, paddingHorizontal: 24 }]}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.chatActionBtnText}>Volver</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Hero Header Banner */}
                <View style={styles.heroBanner}>
                    <SafeAreaView edges={['top']} style={styles.heroTopBar}>
                        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver"
                            style={styles.heroIconButton}
                            onPress={() => navigation.goBack()}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
                        </TouchableOpacity>

                        <Text style={styles.heroTopTitle}>Perfil Profesional</Text>

                        <TouchableOpacity
                            style={styles.heroIconButton}
                            onPress={handleChat}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="chatbubble-ellipses" size={22} color="#FFFFFF" />
                        </TouchableOpacity>
                    </SafeAreaView>

                    {/* Avatar Flotante */}
                    <View style={styles.heroAvatarContainer}>
                        <View style={styles.avatarGlowRing}>
                            <View style={styles.avatarCircle}>
                                <Text style={styles.avatarText}>{getInitials(seamstressData.name)}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Nombre y Especialidad */}
                    <Text style={styles.heroName}>{seamstressData.name}</Text>
                    {!!(seamstressData.workshopName || seamstressData.specialty) && (
                        <Text style={styles.heroSpecialty}>
                            {seamstressData.workshopName && seamstressData.workshopName !== seamstressData.name
                                ? seamstressData.workshopName
                                : seamstressData.specialty}
                        </Text>
                    )}
                </View>

                {/* Main Action Buttons (Call & Chat) */}
                <View style={styles.actionButtonsWrapper}>
                    <TouchableOpacity
                        style={[styles.mainActionBtn, styles.chatActionBtn]}
                        onPress={handleChat}
                        activeOpacity={0.88}
                    >
                        <Ionicons name="chatbubbles" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                        <Text style={styles.chatActionBtnText}>Chatear con Modista</Text>
                    </TouchableOpacity>

                    {phoneUrl && (
                        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Llamar"
                            style={[styles.mainActionBtn, styles.callActionBtn]}
                            onPress={handleCall}
                            activeOpacity={0.88}
                        >
                            <Ionicons name="call" size={20} color={Colors.primary} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Datos reales: disponibilidad y distancia (si se conoce) */}
                <View style={styles.factsRow}>
                    <View style={[styles.factPill, { backgroundColor: seamstressData.available ? Colors.successSoft : Colors.warningSoft }]}>
                        <View style={[styles.factDot, { backgroundColor: seamstressData.available ? Colors.success : Colors.warning }]} />
                        <Text style={[styles.factText, { color: seamstressData.available ? Colors.success : Colors.warning }]}>
                            {seamstressData.available ? 'Recibe pedidos' : 'No recibe pedidos por ahora'}
                        </Text>
                    </View>
                    {!!seamstressData.distanceText && (
                        <View style={[styles.factPill, { backgroundColor: Colors.accentSoft }]}>
                            <Ionicons name="navigate" size={13} color={Colors.accent} style={{ marginRight: 4 }} />
                            <Text style={[styles.factText, { color: Colors.accent }]}>A {seamstressData.distanceText}</Text>
                        </View>
                    )}
                </View>

                {/* Dirección / Ubicación */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeaderRow}>
                        <View style={[styles.sectionHeaderIconCircle, { backgroundColor: Colors.primarySoft }]}>
                            <Ionicons name="location" size={18} color={Colors.primary} />
                        </View>
                        <Text style={styles.sectionTitle}>Ubicación</Text>
                    </View>
                    <Text style={styles.locationAddress}>
                        {seamstressData.address || 'Aún no registró la dirección de su taller. Puedes preguntarle por chat.'}
                    </Text>
                    {directionsUrl && (
                        <TouchableOpacity
                            style={styles.directionsBtn}
                            onPress={() => Linking.openURL(directionsUrl).catch(() => {})}
                            accessibilityRole="link"
                            activeOpacity={0.85}
                        >
                            <Ionicons name="navigate-outline" size={17} color={Colors.primary} />
                            <Text style={styles.directionsBtnText}>Cómo llegar</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Sobre la Modista */}
                {!!seamstressData.description && (
                    <View style={styles.sectionCard}>
                        <View style={styles.sectionHeaderRow}>
                            <View style={[styles.sectionHeaderIconCircle, { backgroundColor: Colors.accentSoft }]}>
                                <Ionicons name="sparkles" size={18} color={Colors.accent} />
                            </View>
                            <Text style={styles.sectionTitle}>Sobre la Modista</Text>
                        </View>
                        <Text style={styles.descriptionText}>
                            {seamstressData.description}
                        </Text>
                    </View>
                )}

                {/* Especialidades */}
                {(seamstressData.specialties || []).length > 0 && (
                    <View style={styles.sectionCard}>
                        <View style={styles.sectionHeaderRow}>
                            <View style={[styles.sectionHeaderIconCircle, { backgroundColor: Colors.primarySoft }]}>
                                <Ionicons name="pricetags" size={18} color={Colors.primary} />
                            </View>
                            <Text style={styles.sectionTitle}>Especialidades y Servicios</Text>
                        </View>
                        <View style={styles.tagsContainer}>
                            {seamstressData.specialties.map((spec) => (
                                <View key={spec} style={styles.specChip}>
                                    <Text style={styles.specChipText}>{spec}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 15,
        color: Colors.textSecondary,
        fontWeight: '600',
    },
    scrollContent: {
        paddingBottom: 60,
    },
    heroBanner: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 20,
        paddingBottom: 28,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        alignItems: 'center',
        elevation: 6,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    heroTopBar: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 10,
        marginBottom: 16,
    },
    heroIconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    heroTopTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#FFFFFF',
        letterSpacing: 0.5,
    },
    heroAvatarContainer: {
        marginBottom: 12,
    },
    avatarGlowRing: {
        padding: 4,
        borderRadius: 50,
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
    },
    avatarCircle: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFFFFF',
    },
    avatarText: {
        fontSize: 34,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    heroName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#FFFFFF',
        textAlign: 'center',
    },
    heroSpecialty: {
        fontSize: 14,
        color: Colors.primarySoft,
        marginTop: 4,
        textAlign: 'center',
        fontWeight: '500',
    },
    actionButtonsWrapper: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginTop: 16,
        gap: 12,
    },
    mainActionBtn: {
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 14,
        elevation: 3,
    },
    chatActionBtn: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: Colors.primary,
    },
    chatActionBtnText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: 'bold',
    },
    callActionBtn: {
        width: 52,
        backgroundColor: Colors.primarySoft,
        borderWidth: 1,
        borderColor: Colors.primaryMuted,
    },
    factsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginHorizontal: 20,
        marginTop: 16,
    },
    factPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 999,
    },
    factDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        marginRight: 6,
    },
    factText: {
        fontSize: 13,
        fontWeight: '700',
    },
    directionsBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginTop: 12,
        minHeight: 44,
        borderRadius: 12,
        backgroundColor: Colors.primarySoft,
    },
    directionsBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.primary,
    },
    statsCard: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        marginHorizontal: 20,
        marginTop: 16,
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    statBox: {
        flex: 1,
        alignItems: 'center',
    },
    statIconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
    },
    statVal: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    statLbl: {
        fontSize: 11,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    statDivider: {
        width: 1,
        backgroundColor: Colors.background,
        marginVertical: 6,
    },
    sectionCard: {
        backgroundColor: '#FFFFFF',
        marginHorizontal: 20,
        marginTop: 16,
        borderRadius: 20,
        padding: 18,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
    },
    sectionHeaderIconCircle: {
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    locationAddress: {
        fontSize: 14,
        fontWeight: '500',
        color: Colors.text,
        lineHeight: 20,
    },
    descriptionText: {
        fontSize: 14,
        color: Colors.textSecondary,
        lineHeight: 22,
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    specChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primarySoft,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: Colors.primaryMuted,
    },
    specChipText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.primary,
    },
});

export default SeamstressDetailScreen;
