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
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { supabase } from '../../services/supabaseClient';

const SeamstressDetailScreen = ({ navigation, route }) => {
    const { seamstressId, seamstress: initialSeamstress } = route.params || {};

    const [seamstress, setSeamstress] = useState(initialSeamstress || null);
    const [loading, setLoading] = useState(!initialSeamstress);

    useEffect(() => {
        let isMounted = true;

        const loadSeamstressData = async () => {
            try {
                if (seamstressId) {
                    const { data: dbData, error } = await supabase
                        .from('modistas')
                        .select('*')
                        .eq('id', seamstressId)
                        .single();

                    if (!error && dbData && isMounted) {
                        const name = `${dbData.nombres || ''} ${dbData.apellidos || ''}`.trim() || dbData.email?.split('@')[0] || 'Modista Profesional';
                        const address = (dbData.direccion || 'Taller de Costura')
                            .replace(/GPS:.*?(\)|$)/g, '')
                            .replace(/\[|\]/g, '')
                            .trim();

                        setSeamstress((prev) => ({
                            ...prev,
                            id: String(dbData.id),
                            name,
                            email: dbData.email || prev?.email || '',
                            phone: dbData.telefono || prev?.phone || '+57 300 123 4567',
                            address: address || prev?.address || 'Taller de Costura',
                            specialty: dbData.especialidad || prev?.specialty || 'Moda Femenina y Alta Costura',
                            description: dbData.descripcion || prev?.description || 'Especialista en confección a medida, vestidos de gala y arreglos de alta precisión.',
                            experience: prev?.experience || '5+ años',
                            completedProjects: prev?.completedProjects || 142,
                            totalClients: prev?.totalClients || 98,
                            specialtiesList: prev?.specialtiesList || [
                                'Moda Femenina',
                                'Vestidos de Gala',
                                'Alta Costura',
                                'Arreglos y Ajustes',
                                'Patronaje a Medida',
                                'Trajes Formales',
                            ],
                        }));
                    }
                }
            } catch (err) {
                console.error('Error cargando perfil de modista:', err);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadSeamstressData();

        return () => {
            isMounted = false;
        };
    }, [seamstressId]);

    const seamstressData = seamstress || {
        id: seamstressId || '1',
        name: 'Bernarda Arnedo',
        specialty: 'Moda Femenina y Alta Costura',
        address: 'Taller de Costura, Bogotá',
        phone: '+57 312 345 6789',
        experience: '5+ años',
        completedProjects: 142,
        totalClients: 98,
        description: 'Especialista en diseño y confección de vestidos de gala, trajes a medida y ajustes perfectos para cualquier ocasión.',
        specialtiesList: ['Moda Femenina', 'Vestidos de Gala', 'Alta Costura', 'Arreglos y Ajustes', 'Patronaje a Medida', 'Trajes Formales'],
    };

    const handleCall = () => {
        if (seamstressData?.phone) {
            Linking.openURL(`tel:${seamstressData.phone.replace(/\s+/g, '')}`).catch(() => {});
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
                <ActivityIndicator size="large" color={Colors.primary || '#3B2896'} />
                <Text style={styles.loadingText}>Cargando perfil de la modista...</Text>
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
                        <TouchableOpacity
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
                    <Text style={styles.heroSpecialty}>{seamstressData.specialty}</Text>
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

                    <TouchableOpacity
                        style={[styles.mainActionBtn, styles.callActionBtn]}
                        onPress={handleCall}
                        activeOpacity={0.88}
                    >
                        <Ionicons name="call" size={20} color="#3B2896" />
                    </TouchableOpacity>
                </View>

                {/* Métricas Clave (Stats Row) */}
                <View style={styles.statsCard}>
                    <View style={styles.statBox}>
                        <View style={[styles.statIconCircle, { backgroundColor: '#EEF2FF' }]}>
                            <Ionicons name="people" size={20} color="#3B2896" />
                        </View>
                        <Text style={styles.statVal}>{seamstressData.totalClients || 98}</Text>
                        <Text style={styles.statLbl}>Clientes</Text>
                    </View>

                    <View style={styles.statDivider} />

                    <View style={styles.statBox}>
                        <View style={[styles.statIconCircle, { backgroundColor: '#F0FDF4' }]}>
                            <Ionicons name="cut" size={20} color="#10B981" />
                        </View>
                        <Text style={styles.statVal}>{seamstressData.completedProjects || 142}</Text>
                        <Text style={styles.statLbl}>Confecciones</Text>
                    </View>

                    <View style={styles.statDivider} />

                    <View style={styles.statBox}>
                        <View style={[styles.statIconCircle, { backgroundColor: '#FEF3C7' }]}>
                            <Ionicons name="ribbon" size={20} color="#D97706" />
                        </View>
                        <Text style={styles.statVal}>{seamstressData.experience || '5+ años'}</Text>
                        <Text style={styles.statLbl}>Experiencia</Text>
                    </View>
                </View>

                {/* Dirección / Ubicación */}
                {seamstressData.address && (
                    <View style={styles.sectionCard}>
                        <View style={styles.sectionHeaderRow}>
                            <View style={[styles.sectionHeaderIconCircle, { backgroundColor: '#EEF2FF' }]}>
                                <Ionicons name="location" size={18} color="#3B2896" />
                            </View>
                            <Text style={styles.sectionTitle}>Ubicación</Text>
                        </View>
                        <Text style={styles.locationAddress}>{seamstressData.address}</Text>
                    </View>
                )}

                {/* Sobre la Modista */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeaderRow}>
                        <View style={[styles.sectionHeaderIconCircle, { backgroundColor: '#FDF2F8' }]}>
                            <Ionicons name="sparkles" size={18} color="#DB2777" />
                        </View>
                        <Text style={styles.sectionTitle}>Sobre la Modista</Text>
                    </View>
                    <Text style={styles.descriptionText}>
                        {seamstressData.description}
                    </Text>
                </View>

                {/* Especialidades */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeaderRow}>
                        <View style={[styles.sectionHeaderIconCircle, { backgroundColor: '#F0F9FF' }]}>
                            <Ionicons name="pricetags" size={18} color="#0284C7" />
                        </View>
                        <Text style={styles.sectionTitle}>Especialidades y Servicios</Text>
                    </View>
                    <View style={styles.tagsContainer}>
                        {(seamstressData.specialtiesList || []).map((spec, idx) => (
                            <View key={idx} style={styles.specChip}>
                                <Ionicons name="sparkles-outline" size={13} color="#3B2896" style={{ marginRight: 5 }} />
                                <Text style={styles.specChipText}>{spec}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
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
        color: '#64748B',
        fontWeight: '600',
    },
    scrollContent: {
        paddingBottom: 60,
    },
    heroBanner: {
        backgroundColor: '#3B2896',
        paddingHorizontal: 20,
        paddingBottom: 28,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        alignItems: 'center',
        elevation: 6,
        shadowColor: '#3B2896',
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
        backgroundColor: '#5B46E8',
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
        color: '#E0E7FF',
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
        backgroundColor: '#3B2896',
    },
    chatActionBtnText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: 'bold',
    },
    callActionBtn: {
        width: 52,
        backgroundColor: '#EEF2FF',
        borderWidth: 1,
        borderColor: '#C7D2FE',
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
        color: '#1E293B',
    },
    statLbl: {
        fontSize: 11,
        color: '#64748B',
        marginTop: 2,
    },
    statDivider: {
        width: 1,
        backgroundColor: '#F1F5F9',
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
        color: '#1E293B',
    },
    locationAddress: {
        fontSize: 14,
        fontWeight: '500',
        color: '#334155',
        lineHeight: 20,
    },
    descriptionText: {
        fontSize: 14,
        color: '#475569',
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
        backgroundColor: '#F5F3FF',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#DDD6FE',
    },
    specChipText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#3B2896',
    },
});

export default SeamstressDetailScreen;
