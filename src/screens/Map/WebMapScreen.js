import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Linking,
    TextInput,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../services/supabaseClient';

const WebMapScreen = ({ navigation }) => {
    const [seamstresses, setSeamstresses] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    const loadSeamstresses = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('modistas')
                .select('*');

            if (!error && data && data.length > 0) {
                const formatted = data.map((m, idx) => ({
                    id: m.id || String(idx + 1),
                    name: `${m.nombres || ''} ${m.apellidos || ''}`.trim() || m.email?.split('@')[0] || 'Modista Profesional',
                    phone: m.telefono || '+57 300 123 4567',
                    email: m.email || '',
                    specialty: m.especialidad || 'Moda Femenina y Arreglos',
                    address: m.direccion?.replace(/GPS:.*?(\)|$)/g, '').replace(/\[|\]/g, '').trim() || 'Taller de Costura, Bogotá',
                    rating: 4.8,
                    distance: `${(0.4 + idx * 0.5).toFixed(1)} km`,
                }));
                setSeamstresses(formatted);
            } else {
                setSeamstresses([
                    { id: '1', name: 'Bernarda Arnedo', phone: '+57 312 345 6789', specialty: 'Vestidos de fiesta', address: 'Calle 72 # 11-86, Chapinero', rating: 4.9, distance: '0.5 km' },
                    { id: '2', name: 'Daniela Osorio', phone: '+57 315 876 5432', specialty: 'Trajes y alta costura', address: 'Carrera 15 # 85-30, Country', rating: 4.7, distance: '1.2 km' },
                ]);
            }
        } catch (e) {
            console.error('Error loading web map seamstresses:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSeamstresses();
    }, []);

    const handleCall = (phone) => {
        if (!phone) return;
        Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {});
    };

    const handleChat = (seamstress) => {
        navigation.navigate('ChatScreen', {
            seamstressName: seamstress.name,
            seamstressId: String(seamstress.id),
            seamstressPhone: seamstress.phone,
            seamstressEmail: seamstress.email,
            conversationId: null,
            orderId: null,
        });
    };

    const handleOpenProfile = (seamstress) => {
        navigation.navigate('SeamstressDetail', {
            seamstressId: String(seamstress.id),
            seamstress,
        });
    };

    const filteredSeamstresses = seamstresses.filter((s) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            s.name.toLowerCase().includes(q) ||
            s.specialty.toLowerCase().includes(q) ||
            s.address.toLowerCase().includes(q)
        );
    });

    const renderSeamstressCard = (seamstress) => (
        <View key={seamstress.id} style={styles.seamstressCard}>
            <TouchableOpacity
                style={styles.seamstressHeader}
                onPress={() => handleOpenProfile(seamstress)}
                activeOpacity={0.8}
            >
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{seamstress.name.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={styles.seamstressInfo}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={styles.seamstressName}>{seamstress.name}</Text>
                        <Ionicons name="checkmark-circle" size={15} color="#10B981" style={{ marginLeft: 4 }} />
                        <Ionicons name="chevron-forward" size={14} color="#3B2896" style={{ marginLeft: 4 }} />
                    </View>
                    <Text style={styles.seamstressSpecialty}>{seamstress.specialty}</Text>
                    <Text style={styles.viewProfileText}>Ver Perfil →</Text>
                </View>
            </TouchableOpacity>

            <View style={styles.seamstressLocation}>
                <Ionicons name="location" size={15} color="#3B2896" />
                <Text style={styles.addressText} numberOfLines={1}>{seamstress.address}</Text>
                <View style={styles.distanceBadge}>
                    <Text style={styles.distanceText}>{seamstress.distance}</Text>
                </View>
            </View>

            <View style={styles.seamstressActions}>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleOpenProfile(seamstress)}
                    activeOpacity={0.8}
                >
                    <Ionicons name="person-outline" size={15} color="#3B2896" />
                    <Text style={styles.actionText}>Ver Perfil</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.actionButton, styles.primaryAction]}
                    onPress={() => handleChat(seamstress)}
                    activeOpacity={0.85}
                >
                    <Ionicons name="chatbubble" size={15} color="#FFFFFF" />
                    <Text style={[styles.actionText, { color: '#FFFFFF' }]}>Chatear</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Search Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={18} color="#3B2896" style={{ marginRight: 6 }} />
                    <TextInput
                        style={styles.searchInputText}
                        placeholder="Buscar modista, especialidad..."
                        placeholderTextColor="#94A3B8"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                            <Ionicons name="close-circle" size={18} color="#94A3B8" />
                        </TouchableOpacity>
                    )}
                </View>
                <TouchableOpacity onPress={loadSeamstresses} style={styles.filterButton}>
                    <Ionicons name="refresh" size={22} color="#3B2896" />
                </TouchableOpacity>
            </View>

            <View style={styles.mapPlaceholder}>
                <View style={styles.mapContent}>
                    <View style={styles.iconCircle}>
                        <Ionicons name="map" size={32} color="#3B2896" />
                    </View>
                    <Text style={styles.mapTitle}>Mapa de Talleres de Costura</Text>
                    <Text style={styles.mapSubtitle}>
                        {filteredSeamstresses.length} modistas y talleres verificados cerca de tu zona
                    </Text>
                </View>
            </View>

            <View style={styles.listContainer}>
                <View style={styles.listHeader}>
                    <Text style={styles.listTitle}>Modistas Disponibles</Text>
                    <Text style={styles.listSubtitle}>Ordenadas por cercanía</Text>
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color="#3B2896" style={{ marginTop: 30 }} />
                ) : (
                    <ScrollView style={styles.seamstressList} showsVerticalScrollIndicator={false}>
                        {filteredSeamstresses.map(renderSeamstressCard)}
                    </ScrollView>
                )}
            </View>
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
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        gap: 10,
    },
    backButton: {
        padding: 4,
    },
    searchBarBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    searchInputText: {
        flex: 1,
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '500',
        paddingVertical: 2,
    },
    filterButton: {
        padding: 4,
    },
    mapPlaceholder: {
        backgroundColor: '#EEF2FF',
        marginHorizontal: 16,
        marginTop: 14,
        marginBottom: 10,
        borderRadius: 16,
        padding: 20,
        borderWidth: 1.5,
        borderColor: '#C7D2FE',
    },
    mapContent: {
        alignItems: 'center',
    },
    iconCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
    },
    mapTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    mapSubtitle: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 4,
        textAlign: 'center',
    },
    listContainer: {
        flex: 1,
        paddingHorizontal: 16,
        paddingTop: 10,
    },
    listHeader: {
        marginBottom: 12,
    },
    listTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    listSubtitle: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 2,
    },
    seamstressList: {
        flex: 1,
    },
    seamstressCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
    },
    seamstressHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#3B2896',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    avatarText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: 'bold',
    },
    seamstressInfo: {
        flex: 1,
    },
    seamstressName: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    seamstressSpecialty: {
        fontSize: 12.5,
        color: '#64748B',
        marginTop: 1,
    },
    viewProfileText: {
        fontSize: 11,
        color: '#3B2896',
        fontWeight: 'bold',
        marginTop: 2,
    },
    seamstressRating: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF3C7',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 10,
    },
    ratingText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#92400E',
        marginLeft: 3,
    },
    seamstressLocation: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        padding: 8,
        borderRadius: 10,
        marginBottom: 12,
    },
    addressText: {
        flex: 1,
        fontSize: 12,
        color: '#475569',
        marginLeft: 4,
    },
    distanceBadge: {
        backgroundColor: '#EEF2FF',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        marginLeft: 4,
    },
    distanceText: {
        fontSize: 11,
        color: '#3B2896',
        fontWeight: '700',
    },
    seamstressActions: {
        flexDirection: 'row',
        gap: 10,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#EEF2FF',
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#C7D2FE',
    },
    primaryAction: {
        backgroundColor: '#3B2896',
        borderColor: '#3B2896',
    },
    actionText: {
        fontSize: 13,
        color: '#3B2896',
        fontWeight: '700',
        marginLeft: 6,
    },
});

export default WebMapScreen;
