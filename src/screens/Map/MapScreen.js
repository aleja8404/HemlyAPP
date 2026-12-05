// Mapa de talleres en el teléfono (react-native-maps). En web se usa WebMapScreen.
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    ActivityIndicator,
    Linking,
    ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '../../components/Icon';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { Colors, tintFor } from '../../constants/Colors';
import PressableScale from '../../components/PressableScale';
import { WorkshopService, DEFAULT_CENTER } from '../../services/WorkshopService';

const regionAround = ({ latitude, longitude }, delta = 0.045) => ({
    latitude,
    longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
});

function Avatar({ name, size = 48 }) {
    const tint = tintFor(name);
    return (
        <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 3, backgroundColor: tint.soft }]}>
            <Text style={[styles.avatarText, { color: tint.solid, fontSize: size * 0.4 }]}>
                {name.charAt(0).toUpperCase()}
            </Text>
        </View>
    );
}

const MapScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const focused = useIsFocused();
    const mapRef = useRef(null);

    const [workshops, setWorkshops] = useState([]);
    const [status, setStatus] = useState('loading'); // loading | ready | error
    const [userPosition, setUserPosition] = useState(null);
    const [selectedId, setSelectedId] = useState(null);
    const [query, setQuery] = useState('');
    const [listOpen, setListOpen] = useState(false);

    const fitAll = useCallback((list, pos) => {
        const points = list
            .filter((w) => w.hasLocation)
            .map((w) => ({ latitude: w.latitude, longitude: w.longitude }));
        if (pos) points.push(pos);
        if (!mapRef.current) return;
        if (points.length > 1) {
            mapRef.current.fitToCoordinates(points, {
                edgePadding: { top: 140, right: 60, bottom: 320, left: 60 },
                animated: true,
            });
        } else if (points.length === 1) {
            mapRef.current.animateToRegion(regionAround(points[0], 0.02), 400);
        }
    }, []);

    const load = useCallback(async () => {
        setStatus('loading');
        try {
            const pos = await WorkshopService.getUserPosition();
            setUserPosition(pos);
            const list = await WorkshopService.list(pos);
            setWorkshops(list);
            setSelectedId((prev) =>
                prev && list.some((w) => w.id === prev) ? prev : list.find((w) => w.hasLocation)?.id ?? list[0]?.id ?? null
            );
            setStatus('ready');
            // Esperar a que el mapa pinte los marcadores antes de encuadrar.
            setTimeout(() => fitAll(list, pos), 300);
        } catch {
            setStatus('error');
        }
    }, [fitAll]);

    useEffect(() => {
        load();
    }, [load]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return workshops;
        return workshops.filter((w) =>
            [w.name, w.workshopName, w.specialty, w.address]
                .filter(Boolean)
                .some((field) => field.toLowerCase().includes(q))
        );
    }, [workshops, query]);

    const located = filtered.filter((w) => w.hasLocation);
    const selected = filtered.find((w) => w.id === selectedId) || located[0] || filtered[0] || null;

    const select = (w) => {
        setSelectedId(w.id);
        setListOpen(false);
        if (w.hasLocation) {
            mapRef.current?.animateToRegion(regionAround(w, 0.015), 400);
        }
    };

    const openChat = (w) =>
        navigation.navigate('ChatScreen', {
            seamstressName: w.name,
            seamstressId: w.id,
            seamstressPhone: w.phone,
            seamstressEmail: w.email,
            conversationId: null,
            orderId: null,
        });

    const openProfile = (w) => navigation.navigate('SeamstressDetail', { seamstressId: w.id, seamstress: w });

    const initialRegion = regionAround(DEFAULT_CENTER, 0.12);
    const directions = WorkshopService.directionsUrl(selected);
    const phone = WorkshopService.phoneUrl(selected);

    return (
        <View style={styles.container}>
            {focused && <StatusBar style="dark" />}

            <MapView
                ref={mapRef}
                provider={PROVIDER_GOOGLE}
                style={StyleSheet.absoluteFill}
                initialRegion={initialRegion}
                showsUserLocation={!!userPosition}
                showsMyLocationButton={false}
                toolbarEnabled={false}
            >
                {located.map((w) => {
                    const isSelected = selected?.id === w.id;
                    return (
                        <Marker
                            key={`${w.id}-${isSelected ? 's' : 'n'}`}
                            coordinate={{ latitude: w.latitude, longitude: w.longitude }}
                            onPress={() => select(w)}
                            tracksViewChanges={false}
                            zIndex={isSelected ? 10 : 1}
                            accessibilityLabel={w.name}
                        >
                            <View
                                style={[
                                    styles.marker,
                                    !w.available && styles.markerBusy,
                                    isSelected && styles.markerSelected,
                                ]}
                            >
                                <Text style={styles.markerText}>{w.name.charAt(0).toUpperCase()}</Text>
                            </View>
                        </Marker>
                    );
                })}
            </MapView>

            {/* Buscador */}
            <View style={[styles.topBar, { top: insets.top + 10 }]}>
                <View style={styles.searchBox}>
                    <Ionicons name="search" size={18} color={Colors.primary} />
                    <TextInput
                        accessibilityLabel="Buscar talleres"
                        style={styles.searchInput}
                        placeholder="Buscar por nombre, especialidad o barrio"
                        placeholderTextColor={Colors.textMuted}
                        value={query}
                        onChangeText={setQuery}
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        <PressableScale onPress={() => setQuery('')} accessibilityLabel="Borrar búsqueda" hitSlop={8}>
                            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                        </PressableScale>
                    )}
                </View>
                <PressableScale
                    style={styles.roundButton}
                    onPress={() => setListOpen((v) => !v)}
                    accessibilityLabel={listOpen ? 'Ocultar lista' : 'Ver lista de talleres'}
                    scaleTo={0.92}
                >
                    <Ionicons name={listOpen ? 'map' : 'list'} size={20} color={Colors.primary} />
                </PressableScale>
            </View>

            {/* Ubicar / encuadrar */}
            <PressableScale
                containerStyle={[styles.locateWrap, { top: insets.top + 70 }]}
                style={styles.roundButton}
                onPress={() => (userPosition ? mapRef.current?.animateToRegion(regionAround(userPosition, 0.02), 400) : load())}
                accessibilityLabel={userPosition ? 'Centrar en mi ubicación' : 'Usar mi ubicación'}
                scaleTo={0.92}
            >
                <Ionicons name="locate" size={20} color={userPosition ? Colors.info : Colors.primary} />
            </PressableScale>

            {status === 'loading' && (
                <View style={[styles.statusChip, { top: insets.top + 74 }]}>
                    <ActivityIndicator size="small" color={Colors.primary} />
                    <Text style={styles.statusChipText}>Buscando talleres…</Text>
                </View>
            )}

            {/* Lista desplegable */}
            {listOpen && status === 'ready' && (
                <View style={[styles.listPanel, { top: insets.top + 70 }]}>
                    <ScrollView>
                        {filtered.length === 0 && <Text style={styles.listEmpty}>Ningún taller coincide.</Text>}
                        {filtered.map((w) => (
                            <PressableScale key={w.id} style={styles.listRow} onPress={() => select(w)}>
                                <Avatar name={w.name} size={38} />
                                <View style={{ flex: 1, marginLeft: 10 }}>
                                    <Text style={styles.listName} numberOfLines={1}>{w.name}</Text>
                                    <Text style={styles.listSub} numberOfLines={1}>
                                        {w.hasLocation ? w.specialty || w.address : 'Sin ubicación en el mapa'}
                                    </Text>
                                </View>
                                {!!w.distanceText && <Text style={styles.listDistance}>{w.distanceText}</Text>}
                            </PressableScale>
                        ))}
                    </ScrollView>
                </View>
            )}

            {/* Ficha del taller elegido */}
            {status === 'error' && (
                <View style={[styles.sheet, { bottom: 14 }]}>
                    <Text style={styles.sheetTitle}>No pudimos cargar los talleres</Text>
                    <Text style={styles.sheetText}>Revisa tu conexión e intenta de nuevo.</Text>
                    <PressableScale style={[styles.action, styles.actionPrimary, { marginTop: 12 }]} onPress={load}>
                        <Text style={[styles.actionText, styles.actionTextPrimary]}>Reintentar</Text>
                    </PressableScale>
                </View>
            )}

            {status === 'ready' && selected && !listOpen && (
                <View style={[styles.sheet, { bottom: 14 }]}>
                    <PressableScale style={styles.sheetTop} onPress={() => openProfile(selected)} accessibilityRole="link">
                        <Avatar name={selected.name} size={50} />
                        <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={styles.sheetTitle} numberOfLines={1}>{selected.name}</Text>
                            <Text style={styles.sheetText} numberOfLines={1}>
                                {selected.specialty || selected.workshopName || 'Modista'}
                            </Text>
                            <View style={styles.metaRow}>
                                <View style={[styles.pill, { backgroundColor: selected.available ? Colors.successSoft : Colors.warningSoft }]}>
                                    <Text style={[styles.pillText, { color: selected.available ? Colors.success : Colors.warning }]}>
                                        {selected.available ? 'Disponible' : 'No disponible'}
                                    </Text>
                                </View>
                                {!!selected.distanceText && (
                                    <View style={[styles.pill, { backgroundColor: Colors.accentSoft }]}>
                                        <Text style={[styles.pillText, { color: Colors.accent }]}>{selected.distanceText}</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
                    </PressableScale>

                    <View style={styles.addressRow}>
                        <Ionicons name="location-outline" size={15} color={Colors.textSecondary} />
                        <Text style={styles.addressText} numberOfLines={2}>
                            {selected.address || 'Aún no registró la dirección de su taller.'}
                        </Text>
                    </View>

                    <View style={styles.actions}>
                        <PressableScale
                            containerStyle={{ flex: 1.4 }}
                            style={[styles.action, styles.actionPrimary]}
                            onPress={() => openChat(selected)}
                            haptic="light"
                        >
                            <Ionicons name="chatbubble-ellipses" size={17} color={Colors.onPrimary} />
                            <Text style={[styles.actionText, styles.actionTextPrimary]}>Chatear</Text>
                        </PressableScale>
                        {directions && (
                            <PressableScale containerStyle={{ flex: 1 }} style={styles.action} onPress={() => Linking.openURL(directions)}>
                                <Ionicons name="navigate-outline" size={17} color={Colors.primary} />
                                <Text style={styles.actionText}>Ir</Text>
                            </PressableScale>
                        )}
                        {phone && (
                            <PressableScale containerStyle={{ flex: 1 }} style={styles.action} onPress={() => Linking.openURL(phone)}>
                                <Ionicons name="call-outline" size={17} color={Colors.primary} />
                                <Text style={styles.actionText}>Llamar</Text>
                            </PressableScale>
                        )}
                    </View>
                </View>
            )}
        </View>
    );
};

const shadow = {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 6,
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.primarySoft },

    marker: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: Colors.primary,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    markerBusy: { backgroundColor: Colors.textMuted },
    markerSelected: { backgroundColor: Colors.accent, width: 42, height: 42, borderRadius: 21 },
    markerText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },

    topBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
    searchBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: Colors.surface,
        borderRadius: 24,
        paddingHorizontal: 14,
        height: 48,
        ...shadow,
    },
    searchInput: { flex: 1, fontSize: 15, color: Colors.text },
    roundButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow,
    },
    locateWrap: { position: 'absolute', right: 16 },

    statusChip: {
        position: 'absolute',
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: Colors.surface,
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 8,
        ...shadow,
    },
    statusChipText: { fontSize: 13, fontWeight: '600', color: Colors.text },

    listPanel: {
        position: 'absolute',
        left: 16,
        right: 76,
        maxHeight: 360,
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 8,
        ...shadow,
    },
    listRow: { flexDirection: 'row', alignItems: 'center', padding: 8, borderRadius: 12 },
    listName: { fontSize: 15, fontWeight: '700', color: Colors.text },
    listSub: { fontSize: 12.5, color: Colors.textSecondary, marginTop: 1 },
    listDistance: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginLeft: 8 },
    listEmpty: { padding: 16, textAlign: 'center', color: Colors.textSecondary },

    sheet: {
        position: 'absolute',
        left: 16,
        right: 16,
        backgroundColor: Colors.surface,
        borderRadius: 22,
        padding: 16,
        ...shadow,
    },
    sheetTop: { flexDirection: 'row', alignItems: 'center' },
    sheetTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
    sheetText: { fontSize: 13, color: Colors.textSecondary, marginTop: 1 },
    metaRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
    pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
    pillText: { fontSize: 12, fontWeight: '700' },

    avatar: { alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontWeight: '700' },

    addressRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 6,
        marginTop: 12,
        padding: 10,
        borderRadius: 12,
        backgroundColor: Colors.background,
    },
    addressText: { flex: 1, fontSize: 13, lineHeight: 18, color: Colors.textSecondary },

    actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
    action: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        minHeight: 46,
        borderRadius: 12,
        backgroundColor: Colors.primarySoft,
    },
    actionPrimary: { backgroundColor: Colors.primary },
    actionText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
    actionTextPrimary: { color: Colors.onPrimary },
});

export default MapScreen;
