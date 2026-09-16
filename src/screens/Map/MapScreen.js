import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    TouchableOpacity,
    Platform,
    ActivityIndicator,
    Linking,
    ScrollView,
    TextInput,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { supabase } from '../../services/supabaseClient';

const { width } = Dimensions.get('window');

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
    if (!lat1 || !lon1 || !lat2 || !lon2) return null;
    const R = 6371; // Radio de la Tierra en km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

const isValidCoordinates = (lat, lon) => {
    if (lat === null || lon === null || isNaN(lat) || isNaN(lon)) return false;
    return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180 && !(lat === 0 && lon === 0);
};

function parseCoordsFromAddress(addressStr) {
    if (!addressStr) return null;
    const match = addressStr.match(/GPS:\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    if (match) {
        const parsedLat = parseFloat(match[1]);
        const parsedLon = parseFloat(match[2]);
        if (isValidCoordinates(parsedLat, parsedLon)) {
            return { latitude: parsedLat, longitude: parsedLon };
        }
    }
    return null;
}

const MapScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const [region, setRegion] = useState(null);
    const [userLocation, setUserLocation] = useState(null);
    const [seamstresses, setSeamstresses] = useState([]);
    const [selectedSeamstress, setSelectedSeamstress] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadMapData = useCallback(async () => {
        try {
            setLoading(true);
            // Ubicación base predeterminada
            let userCoords = { latitude: 4.6560, longitude: -74.0610 };

            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status === 'granted') {
                    const loc = await Location.getCurrentPositionAsync({
                        accuracy: Location.Accuracy.High,
                    });
                    if (loc?.coords && isValidCoordinates(loc.coords.latitude, loc.coords.longitude)) {
                        userCoords = {
                            latitude: loc.coords.latitude,
                            longitude: loc.coords.longitude,
                        };
                    }
                }
            } catch (locErr) {
                console.warn('GPS location request note:', locErr.message);
            }

            setUserLocation(userCoords);
            setRegion({
                latitude: userCoords.latitude,
                longitude: userCoords.longitude,
                latitudeDelta: 0.045,
                longitudeDelta: 0.045,
            });

            // 2. Cargar modistas reales desde Supabase
            const { data: dbModistas, error } = await supabase
                .from('modistas')
                .select('*');

            if (!error && dbModistas && dbModistas.length > 0) {
                const processed = await Promise.all(
                    dbModistas.map(async (m, index) => {
                        let mLat = null;
                        let mLon = null;

                        const parsed = parseCoordsFromAddress(m.direccion);
                        if (parsed) {
                            mLat = parsed.latitude;
                            mLon = parsed.longitude;
                        } else if (m.direccion && m.direccion.length > 4) {
                            try {
                                const cleanAddr = m.direccion.replace(/\[.*?\]/g, '').replace(/GPS:.*?(\)|$)/g, '').trim();
                                const geo = await Location.geocodeAsync(cleanAddr);
                                if (geo && geo.length > 0 && isValidCoordinates(geo[0].latitude, geo[0].longitude)) {
                                    mLat = geo[0].latitude;
                                    mLon = geo[0].longitude;
                                }
                            } catch (e) {
                                // No se pudo geocodificar
                            }
                        }

                        if (!mLat || !mLon || !isValidCoordinates(mLat, mLon)) {
                            const offsetLat = ((index % 3) - 1) * 0.006;
                            const offsetLon = (((index + 1) % 3) - 1) * 0.006;
                            mLat = userCoords.latitude + offsetLat;
                            mLon = userCoords.longitude + offsetLon;
                        }

                        const distKm = calculateDistanceKm(
                            userCoords.latitude,
                            userCoords.longitude,
                            mLat,
                            mLon
                        );

                        const formattedDist = distKm !== null
                            ? distKm < 1
                                ? `${Math.round(distKm * 1000)} m`
                                : `${distKm.toFixed(1)} km`
                            : 'Cerca de ti';

                        return {
                            id: String(m.id || index + 1),
                            name: `${m.nombres || ''} ${m.apellidos || ''}`.trim() || m.email?.split('@')[0] || 'Modista Profesional',
                            email: m.email,
                            phone: m.telefono || '+57 300 123 4567',
                            address: (m.direccion || 'Taller de Costura')
                                .replace(/GPS:.*?(\)|$)/g, '')
                                .replace(/\[|\]/g, '')
                                .replace(/\(.*?\)/g, '')
                                .replace(/\s*\($/, '')
                                .trim() || 'Taller de Costura',
                            specialty: m.especialidad || 'Moda Femenina y Alta Costura',
                            description: m.descripcion || 'Especialista en vestidos y arreglos a medida.',
                            rating: 4.9,
                            lat: mLat,
                            lon: mLon,
                            distanceText: formattedDist,
                            distanceKm: distKm || 0,
                            isReal: true,
                        };
                    })
                );

                processed.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
                setSeamstresses(processed);
                if (processed.length > 0) {
                    setSelectedSeamstress(processed[0]);
                }
            } else {
                const fallbackList = [
                    {
                        id: '1',
                        name: 'Bernarda Arnedo',
                        specialty: 'Vestidos de fiesta y noche',
                        address: 'Taller de Alta Costura',
                        phone: '+57 312 345 6789',
                        lat: userCoords.latitude + 0.003,
                        lon: userCoords.longitude + 0.002,
                        rating: 4.9,
                        distanceText: '450 m',
                    },
                    {
                        id: '2',
                        name: 'Daniela Osorio',
                        specialty: 'Trajes y arreglos a medida',
                        address: 'Taller de Confección',
                        phone: '+57 315 876 5432',
                        lat: userCoords.latitude - 0.004,
                        lon: userCoords.longitude - 0.003,
                        rating: 4.8,
                        distanceText: '890 m',
                    },
                ];
                setSeamstresses(fallbackList);
                setSelectedSeamstress(fallbackList[0]);
            }
        } catch (err) {
            console.error('Error cargando mapa y modistas:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadMapData();
    }, [loadMapData]);

    const handleCall = (phone) => {
        if (!phone) return;
        Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => { });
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
        if (!seamstress) return;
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

    if (loading || !region) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3B2896" />
                <Text style={styles.loadingText}>Buscando modistas y talleres cercanos...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            {/* Map View */}
            <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                region={region}
                showsUserLocation={true}
                showsMyLocationButton={true}
            >
                {filteredSeamstresses.map((s) => {
                    const isSelected = selectedSeamstress?.id === s.id;
                    return (
                        <Marker
                            key={s.id}
                            coordinate={{
                                latitude: s.lat,
                                longitude: s.lon,
                            }}
                            title={s.name}
                            description={`${s.specialty} • ${s.distanceText}`}
                            onPress={() => setSelectedSeamstress(s)}
                        >
                            <View style={[styles.markerContainer, isSelected && styles.markerContainerSelected]}>
                                <Ionicons name="cut" size={18} color="#FFFFFF" />
                            </View>
                        </Marker>
                    );
                })}
            </MapView>

            {/* Header Top Controls & Search Bar */}
            <View style={[styles.topHeaderContainer, { top: Math.max(insets.top, Platform.OS === 'ios' ? 16 : 14) + 6 }]}>
                <View style={styles.searchBarBox}>
                    <TouchableOpacity
                        style={styles.searchBackBtn}
                        onPress={() => navigation.goBack()}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="arrow-back" size={20} color="#1E293B" />
                    </TouchableOpacity>

                    <Ionicons name="search" size={18} color="#3B2896" style={{ marginRight: 6 }} />

                    <TextInput
                        style={styles.searchInputText}
                        placeholder="Buscar modista, especialidad..."
                        placeholderTextColor="#94A3B8"
                        value={searchQuery}
                        onChangeText={(txt) => {
                            setSearchQuery(txt);
                            const matches = seamstresses.filter((s) => {
                                const q = txt.toLowerCase();
                                return (
                                    s.name.toLowerCase().includes(q) ||
                                    s.specialty.toLowerCase().includes(q) ||
                                    s.address.toLowerCase().includes(q)
                                );
                            });
                            if (matches.length > 0) {
                                setSelectedSeamstress(matches[0]);
                            }
                        }}
                    />

                    {searchQuery.length > 0 ? (
                        <TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
                            <Ionicons name="close-circle" size={18} color="#94A3B8" />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            onPress={() => {
                                setRefreshing(true);
                                loadMapData();
                            }}
                            style={{ padding: 4 }}
                        >
                            <Ionicons name="refresh" size={18} color="#3B2896" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Floating Workshop Detail Card at Bottom */}
            {selectedSeamstress && (
                <View style={[styles.bottomCardContainer, { bottom: 14 }]}>
                    <View style={styles.workshopCard}>
                        {/* Header Row (Clickable to open Seamstress Profile) */}
                        <TouchableOpacity
                            style={styles.cardHeader}
                            onPress={() => handleOpenProfile(selectedSeamstress)}
                            activeOpacity={0.85}
                        >
                            <View style={styles.avatarCircle}>
                                <Text style={styles.avatarLetter}>
                                    {selectedSeamstress.name.charAt(0).toUpperCase()}
                                </Text>
                            </View>

                            <View style={styles.cardTitleContainer}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Text style={styles.seamstressName} numberOfLines={1}>
                                        {selectedSeamstress.name}
                                    </Text>
                                    <Ionicons name="checkmark-circle" size={16} color="#10B981" style={{ marginLeft: 4 }} />
                                </View>
                                <Text style={styles.specialtyText} numberOfLines={1}>
                                    {selectedSeamstress.specialty}
                                </Text>
                                <Text style={styles.viewProfileLink}>Ver Perfil de Modista →</Text>
                            </View>
                        </TouchableOpacity>

                        {/* Location Details */}
                        <View style={styles.locationRow}>
                            <Ionicons name="location-outline" size={16} color="#64748B" style={{ marginRight: 4 }} />
                            <Text style={styles.addressText} numberOfLines={1}>
                                {selectedSeamstress.address}
                            </Text>
                            <View style={styles.distanceBadge}>
                                <Text style={styles.distanceBadgeText}>{selectedSeamstress.distanceText}</Text>
                            </View>
                        </View>

                        {/* Action Buttons */}
                        <View style={styles.actionButtonsRow}>
                            <TouchableOpacity
                                style={styles.callButton}
                                onPress={() => handleOpenProfile(selectedSeamstress)}
                                activeOpacity={0.8}
                            >
                                <Ionicons name="person-outline" size={15} color="#3B2896" style={{ marginRight: 4 }} />
                                <Text style={styles.callButtonText}>Perfil</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.chatButton}
                                onPress={() => handleChat(selectedSeamstress)}
                                activeOpacity={0.85}
                            >
                                <Ionicons name="chatbubble-ellipses" size={15} color="#FFFFFF" style={{ marginRight: 4 }} />
                                <Text style={styles.chatButtonText}>Chatear</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    map: {
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        padding: 20,
    },
    loadingText: {
        marginTop: 14,
        fontSize: 15,
        color: '#64748B',
        fontWeight: '600',
    },
    topHeaderContainer: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 16 : 14,
        left: 16,
        right: 16,
        zIndex: 10,
    },
    searchBarBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        paddingHorizontal: 12,
        paddingVertical: 8,
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    searchBackBtn: {
        padding: 6,
        marginRight: 6,
    },
    searchInputText: {
        flex: 1,
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '500',
        paddingVertical: 2,
    },
    topHeader: {
        position: 'absolute',
        top: 20,
        left: 16,
        right: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 10,
    },
    circleButton: {
        backgroundColor: '#FFFFFF',
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
    },
    headerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 20,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
    },
    headerBadgeText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    markerContainer: {
        backgroundColor: '#3B2896',
        padding: 8,
        borderRadius: 20,
        borderWidth: 2.5,
        borderColor: '#FFFFFF',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3,
    },
    markerContainerSelected: {
        backgroundColor: '#10B981',
        transform: [{ scale: 1.2 }],
    },
    bottomCardContainer: {
        position: 'absolute',
        bottom: Platform.OS === 'ios' ? 98 : 84,
        left: 16,
        right: 16,
        zIndex: 10,
    },
    workshopCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 16,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    avatarCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#3B2896',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    avatarLetter: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
    cardTitleContainer: {
        flex: 1,
    },
    seamstressName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    specialtyText: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 1,
    },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF3C7',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    ratingValue: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#92400E',
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        padding: 8,
        borderRadius: 10,
        marginBottom: 12,
    },
    addressText: {
        flex: 1,
        fontSize: 12.5,
        color: '#475569',
    },
    distanceBadge: {
        backgroundColor: '#EEF2FF',
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 8,
        marginLeft: 6,
    },
    distanceBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#3B2896',
    },
    actionButtonsRow: {
        flexDirection: 'row',
        gap: 10,
    },
    callButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#EEF2FF',
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: '#C7D2FE',
    },
    callButtonText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#3B2896',
        marginLeft: 6,
    },
    chatButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#3B2896',
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 16,
        elevation: 2,
    },
    chatButtonText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
});

export default MapScreen;