// Mapa de talleres para la web (react-native-maps no funciona en navegadores).
// Usa Leaflet con mapas de OpenStreetMap. Solo se carga en web: MapScreen.web.js.
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    ActivityIndicator,
    Linking,
    useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { Colors, tintFor } from '../../constants/Colors';
import ScreenHeader from '../../components/ScreenHeader';
import HeaderSearch from '../../components/HeaderSearch';
import PressableScale from '../../components/PressableScale';
import { WorkshopService, DEFAULT_CENTER } from '../../services/WorkshopService';

/* ------------------------------------------------------------------ */
/* Estilos de los marcadores (HTML de Leaflet, fuera de React Native)  */
/* ------------------------------------------------------------------ */

const PIN_CSS = `
.hm-pin-wrap { background: none; border: none; }
.hm-pin {
  width: 34px; height: 34px;
  border-radius: 50% 50% 50% 0;
  transform: rotate(-45deg);
  background: ${Colors.primary};
  border: 3px solid #fff;
  box-shadow: 0 4px 10px rgba(14, 26, 79, 0.35);
  display: flex; align-items: center; justify-content: center;
  box-sizing: border-box;
  transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1), background-color 150ms;
}
.hm-pin span {
  transform: rotate(45deg);
  color: #fff;
  font: 700 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}
.hm-pin.is-selected { background: ${Colors.accent}; transform: rotate(-45deg) scale(1.2); }
.hm-pin.is-busy { background: ${Colors.textMuted}; }
.hm-pin.is-busy.is-selected { background: ${Colors.accent}; }
.leaflet-container { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: ${Colors.primarySoft}; }
.leaflet-tooltip.hm-tip {
  background: ${Colors.primary}; color: #fff; border: none; border-radius: 8px;
  padding: 4px 8px; font-weight: 600; font-size: 12px;
  box-shadow: 0 4px 10px rgba(14, 26, 79, 0.25);
}
.leaflet-tooltip.hm-tip::before { border-top-color: ${Colors.primary}; }
@media (prefers-reduced-motion: reduce) { .hm-pin { transition: none; } }
`;

const ensurePinStyles = () => {
    if (typeof document === 'undefined' || document.getElementById('hm-pin-css')) return;
    const style = document.createElement('style');
    style.id = 'hm-pin-css';
    style.textContent = PIN_CSS;
    document.head.appendChild(style);
};

const escapeHtml = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const pinIcon = (workshop, selected) =>
    L.divIcon({
        className: 'hm-pin-wrap',
        html: `<div class="hm-pin${selected ? ' is-selected' : ''}${workshop.available ? '' : ' is-busy'}"><span>${escapeHtml(
            workshop.name.charAt(0).toUpperCase()
        )}</span></div>`,
        iconSize: [34, 34],
        // La punta de la gota queda abajo al centro, 7 px por debajo del cuadrado.
        iconAnchor: [17, 41],
    });

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
/* Mapa                                                                */
/* ------------------------------------------------------------------ */

function LeafletMap({ workshops, userPosition, selectedId, onSelect, fitToken, focus, height }) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const markersRef = useRef(null);
    const userLayerRef = useRef(null);
    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;

    // Crear el mapa una sola vez.
    useEffect(() => {
        ensurePinStyles();
        const node = containerRef.current;
        if (!node || mapRef.current) return undefined;

        const map = L.map(node, {
            zoomControl: false,
            attributionControl: true,
            center: [DEFAULT_CENTER.latitude, DEFAULT_CENTER.longitude],
            zoom: 12,
        });
        map.attributionControl.setPrefix(false);
        L.control.zoom({ position: 'bottomright' }).addTo(map);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap',
        }).addTo(map);

        markersRef.current = L.layerGroup().addTo(map);
        userLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        // El contenedor termina de medirse después del primer render.
        const t = setTimeout(() => map.invalidateSize(), 0);
        const onResize = () => map.invalidateSize();
        window.addEventListener('resize', onResize);

        return () => {
            clearTimeout(t);
            window.removeEventListener('resize', onResize);
            map.remove();
            mapRef.current = null;
        };
    }, []);

    useEffect(() => {
        mapRef.current?.invalidateSize();
    }, [height]);

    // Marcadores de talleres.
    useEffect(() => {
        const layer = markersRef.current;
        if (!layer) return;
        layer.clearLayers();
        workshops.forEach((w) => {
            if (!w.hasLocation) return;
            const selected = w.id === selectedId;
            L.marker([w.latitude, w.longitude], {
                icon: pinIcon(w, selected),
                zIndexOffset: selected ? 1000 : 0,
                keyboard: true,
                title: w.name,
                alt: w.name,
            })
                .bindTooltip(escapeHtml(w.name), { direction: 'top', offset: [0, -40], className: 'hm-tip' })
                .on('click', () => onSelectRef.current?.(w.id, { fromMap: true }))
                .addTo(layer);
        });
    }, [workshops, selectedId]);

    // Punto azul del cliente.
    useEffect(() => {
        const layer = userLayerRef.current;
        if (!layer) return;
        layer.clearLayers();
        if (!userPosition) return;
        const ll = [userPosition.latitude, userPosition.longitude];
        L.circleMarker(ll, { radius: 16, stroke: false, fillColor: Colors.info, fillOpacity: 0.18, interactive: false }).addTo(layer);
        L.circleMarker(ll, { radius: 7, color: '#fff', weight: 3, fillColor: Colors.info, fillOpacity: 1 })
            .bindTooltip('Tú estás aquí', { direction: 'top', className: 'hm-tip' })
            .addTo(layer);
    }, [userPosition]);

    // Encuadrar talleres (y al cliente) al cargar o al ubicarse.
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        const points = workshops.filter((w) => w.hasLocation).map((w) => [w.latitude, w.longitude]);
        if (userPosition) points.push([userPosition.latitude, userPosition.longitude]);
        if (points.length === 0) {
            map.setView([DEFAULT_CENTER.latitude, DEFAULT_CENTER.longitude], 12);
        } else if (points.length === 1) {
            map.setView(points[0], 15);
        } else {
            map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 15 });
        }
        // Solo cuando cambia fitToken: no reencuadrar en cada búsqueda.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fitToken]);

    // Ir al taller elegido desde la lista (no al cargar: ahí se ven todos).
    useEffect(() => {
        const map = mapRef.current;
        const w = focus && workshops.find((x) => x.id === focus.id);
        if (!map || !w?.hasLocation) return;
        const zoom = Math.max(map.getZoom(), 15);
        if (prefersReducedMotion()) map.setView([w.latitude, w.longitude], zoom);
        else map.flyTo([w.latitude, w.longitude], zoom, { duration: 0.5 });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [focus]);

    return <View ref={containerRef} style={[styles.mapCanvas, { height }]} />;
}

/* ------------------------------------------------------------------ */
/* Piezas de la pantalla                                               */
/* ------------------------------------------------------------------ */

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

function AvailabilityPill({ available }) {
    return (
        <View style={[styles.pill, { backgroundColor: available ? Colors.successSoft : Colors.warningSoft }]}>
            <View style={[styles.pillDot, { backgroundColor: available ? Colors.success : Colors.warning }]} />
            <Text style={[styles.pillText, { color: available ? Colors.success : Colors.warning }]}>
                {available ? 'Disponible' : 'No disponible'}
            </Text>
        </View>
    );
}

function ActionButton({ icon, label, onPress, primary, disabled }) {
    return (
        <PressableScale
            containerStyle={{ flex: 1 }}
            style={[styles.action, primary && styles.actionPrimary, disabled && styles.actionDisabled]}
            onPress={onPress}
            disabled={disabled}
            haptic={primary ? 'light' : undefined}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            <Ionicons name={icon} size={17} color={primary ? Colors.onPrimary : Colors.primary} />
            <Text style={[styles.actionText, primary && styles.actionTextPrimary]} numberOfLines={1}>
                {label}
            </Text>
        </PressableScale>
    );
}

function SelectedWorkshop({ workshop, onChat, onProfile }) {
    const directions = WorkshopService.directionsUrl(workshop);
    const phone = WorkshopService.phoneUrl(workshop);

    return (
        <View style={styles.selectedCard}>
            <View style={styles.selectedTop}>
                <Avatar name={workshop.name} size={52} />
                <View style={styles.selectedInfo}>
                    <Text style={styles.selectedName} numberOfLines={1}>{workshop.name}</Text>
                    {!!workshop.workshopName && workshop.workshopName !== workshop.name && (
                        <Text style={styles.selectedWorkshopName} numberOfLines={1}>{workshop.workshopName}</Text>
                    )}
                    <View style={styles.metaRow}>
                        <AvailabilityPill available={workshop.available} />
                        {!!workshop.distanceText && (
                            <View style={styles.distanceTag}>
                                <Ionicons name="navigate" size={12} color={Colors.accent} />
                                <Text style={styles.distanceTagText}>{workshop.distanceText}</Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>

            {workshop.specialties.length > 0 && (
                <View style={styles.chips}>
                    {workshop.specialties.slice(0, 4).map((s) => (
                        <View key={s} style={styles.chip}>
                            <Text style={styles.chipText}>{s}</Text>
                        </View>
                    ))}
                </View>
            )}

            <View style={styles.addressRow}>
                <Ionicons name="location-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.addressText}>
                    {workshop.address || 'Esta modista aún no registró la dirección de su taller.'}
                </Text>
            </View>

            <View style={styles.actions}>
                <ActionButton icon="chatbubble-ellipses" label="Chatear" primary onPress={onChat} />
            </View>
            {(directions || phone) && (
                <View style={styles.actions}>
                    {directions ? (
                        <ActionButton icon="navigate-outline" label="Cómo llegar" onPress={() => Linking.openURL(directions)} />
                    ) : null}
                    {phone ? (
                        <ActionButton icon="call-outline" label="Llamar" onPress={() => Linking.openURL(phone)} />
                    ) : null}
                </View>
            )}

            <PressableScale style={styles.profileLink} onPress={onProfile} accessibilityRole="link">
                <Text style={styles.profileLinkText}>Ver perfil completo</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.accent} />
            </PressableScale>
        </View>
    );
}

function WorkshopRow({ workshop, selected, onPress }) {
    return (
        <PressableScale
            style={[styles.row, selected && styles.rowSelected]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${workshop.name}${workshop.distanceText ? `, a ${workshop.distanceText}` : ''}`}
            accessibilityState={{ selected }}
        >
            <Avatar name={workshop.name} size={42} />
            <View style={styles.rowInfo}>
                <Text style={styles.rowName} numberOfLines={1}>{workshop.name}</Text>
                <Text style={styles.rowSub} numberOfLines={1}>
                    {workshop.specialty || workshop.address || 'Modista'}
                </Text>
            </View>
            {workshop.distanceText ? (
                <Text style={styles.rowDistance}>{workshop.distanceText}</Text>
            ) : workshop.hasLocation ? (
                <Ionicons name="location" size={16} color={selected ? Colors.accent : Colors.primaryMuted} />
            ) : null}
        </PressableScale>
    );
}

/* ------------------------------------------------------------------ */
/* Pantalla                                                            */
/* ------------------------------------------------------------------ */

const WebMapScreen = ({ navigation }) => {
    const { height: windowHeight } = useWindowDimensions();
    const mapHeight = Math.round(Math.min(380, Math.max(240, windowHeight * 0.38)));
    const scrollRef = useRef(null);

    const [workshops, setWorkshops] = useState([]);
    const [status, setStatus] = useState('loading'); // loading | ready | error
    const [userPosition, setUserPosition] = useState(null);
    const [locStatus, setLocStatus] = useState(WorkshopService.canLocateOnWeb() ? 'idle' : 'unsupported');
    const [selectedId, setSelectedId] = useState(null);
    const [query, setQuery] = useState('');
    const [fitToken, setFitToken] = useState(0);
    const [focus, setFocus] = useState(null);

    const load = useCallback(async (origin) => {
        setStatus('loading');
        try {
            const list = await WorkshopService.list(origin);
            setWorkshops(list);
            setSelectedId((prev) => (prev && list.some((w) => w.id === prev) ? prev : list[0]?.id ?? null));
            setStatus('ready');
            setFitToken((n) => n + 1);
        } catch {
            setStatus('error');
        }
    }, []);

    const locate = useCallback(async () => {
        if (!WorkshopService.canLocateOnWeb()) {
            setLocStatus('unsupported');
            return null;
        }
        setLocStatus('locating');
        const pos = await WorkshopService.getUserPosition();
        setUserPosition(pos);
        setLocStatus(pos ? 'ok' : 'denied');
        return pos;
    }, []);

    useEffect(() => {
        (async () => {
            const pos = WorkshopService.canLocateOnWeb() ? await locate() : null;
            await load(pos);
        })();
    }, [load, locate]);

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
    const unlocated = filtered.filter((w) => !w.hasLocation);
    const selected = filtered.find((w) => w.id === selectedId) || located[0] || filtered[0] || null;

    const select = (id, { fromMap } = {}) => {
        setSelectedId(id);
        if (!fromMap) {
            setFocus({ id, at: Date.now() });
            scrollRef.current?.scrollTo({ y: 0, animated: !prefersReducedMotion() });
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

    const onLocatePress = async () => {
        const pos = await locate();
        if (pos) await load(pos);
    };

    const subtitle =
        status === 'loading'
            ? 'Buscando talleres…'
            : status === 'error'
                ? 'No pudimos cargar los talleres'
                : `${workshops.filter((w) => w.hasLocation).length} en el mapa · ${workshops.length} modistas`;

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
            <ScreenHeader
                title="Talleres"
                subtitle={subtitle}
                secondaryAction={{ icon: 'refresh', label: 'Actualizar', onPress: () => load(userPosition) }}
            >
                <HeaderSearch value={query} onChangeText={setQuery} placeholder="Buscar por nombre, especialidad o barrio" />
            </ScreenHeader>

            <ScrollView ref={scrollRef} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
                {/* Mapa */}
                <View style={[styles.mapCard, { height: mapHeight }]}>
                    <LeafletMap
                        workshops={located}
                        userPosition={userPosition}
                        selectedId={selected?.id}
                        onSelect={select}
                        fitToken={fitToken}
                        focus={focus}
                        height={mapHeight}
                    />

                    {status === 'loading' && (
                        <View style={styles.mapOverlay} pointerEvents="none">
                            <ActivityIndicator color={Colors.primary} />
                        </View>
                    )}

                    {locStatus !== 'unsupported' && (
                        <PressableScale
                            containerStyle={styles.locateWrap}
                            style={styles.locateButton}
                            onPress={onLocatePress}
                            disabled={locStatus === 'locating'}
                            accessibilityRole="button"
                            accessibilityLabel="Centrar en mi ubicación"
                            scaleTo={0.92}
                        >
                            {locStatus === 'locating' ? (
                                <ActivityIndicator size="small" color={Colors.primary} />
                            ) : (
                                <Ionicons name="locate" size={20} color={locStatus === 'ok' ? Colors.info : Colors.primary} />
                            )}
                        </PressableScale>
                    )}
                </View>

                {/* Aviso de ubicación: sin ella no hay distancias */}
                {(locStatus === 'denied' || locStatus === 'unsupported') && status !== 'loading' && (
                    <View style={styles.notice}>
                        <Ionicons name="navigate-circle-outline" size={20} color={Colors.info} />
                        <Text style={styles.noticeText}>
                            {locStatus === 'unsupported'
                                ? 'Este navegador no permite usar tu ubicación aquí, por eso no vemos distancias. En la app sí aparecen.'
                                : 'Permite el acceso a tu ubicación para ver qué tan lejos está cada taller.'}
                        </Text>
                        {locStatus === 'denied' && (
                            <PressableScale style={styles.noticeButton} onPress={onLocatePress} accessibilityRole="button">
                                <Text style={styles.noticeButtonText}>Reintentar</Text>
                            </PressableScale>
                        )}
                    </View>
                )}

                {status === 'error' && (
                    <View style={styles.stateCard}>
                        <Ionicons name="cloud-offline-outline" size={30} color={Colors.textMuted} />
                        <Text style={styles.stateTitle}>No pudimos cargar los talleres</Text>
                        <Text style={styles.stateText}>Revisa tu conexión e intenta de nuevo.</Text>
                        <PressableScale style={styles.stateButton} onPress={() => load(userPosition)} accessibilityRole="button">
                            <Text style={styles.stateButtonText}>Reintentar</Text>
                        </PressableScale>
                    </View>
                )}

                {status === 'ready' && filtered.length === 0 && (
                    <View style={styles.stateCard}>
                        <Ionicons name="search" size={28} color={Colors.textMuted} />
                        <Text style={styles.stateTitle}>
                            {workshops.length === 0 ? 'Aún no hay modistas registradas' : 'Ningún taller coincide'}
                        </Text>
                        <Text style={styles.stateText}>
                            {workshops.length === 0
                                ? 'Cuando una modista se registre, aparecerá aquí.'
                                : 'Prueba con otro nombre, especialidad o barrio.'}
                        </Text>
                    </View>
                )}

                {status === 'ready' && selected && (
                    <SelectedWorkshop
                        workshop={selected}
                        onChat={() => openChat(selected)}
                        onProfile={() => openProfile(selected)}
                    />
                )}

                {status === 'ready' && located.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            {userPosition ? 'Más cerca de ti' : 'En el mapa'}
                        </Text>
                        {located.map((w) => (
                            <WorkshopRow key={w.id} workshop={w} selected={w.id === selected?.id} onPress={() => select(w.id)} />
                        ))}
                    </View>
                )}

                {status === 'ready' && unlocated.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Sin ubicación en el mapa</Text>
                        <Text style={styles.sectionHint}>Aún no registraron la dirección de su taller. Puedes escribirles.</Text>
                        {unlocated.map((w) => (
                            <WorkshopRow key={w.id} workshop={w} selected={w.id === selected?.id} onPress={() => select(w.id)} />
                        ))}
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
};

/* ------------------------------------------------------------------ */

const shadow = {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    body: { padding: 16, paddingBottom: 32 },

    mapCard: {
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: Colors.primarySoft,
        borderWidth: 1,
        borderColor: Colors.border,
        ...shadow,
    },
    mapCanvas: { width: '100%' },
    mapOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(236, 238, 245, 0.6)',
        zIndex: 500,
    },
    locateWrap: { position: 'absolute', top: 12, right: 12, zIndex: 600 },
    locateButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow,
        shadowOpacity: 0.18,
    },

    notice: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: Colors.infoSoft,
        borderRadius: 16,
        padding: 12,
        marginTop: 12,
    },
    noticeText: { flex: 1, fontSize: 13, lineHeight: 18, color: Colors.text },
    noticeButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: Colors.surface },
    noticeButtonText: { fontSize: 13, fontWeight: '700', color: Colors.info },

    selectedCard: {
        backgroundColor: Colors.surface,
        borderRadius: 22,
        padding: 16,
        marginTop: 14,
        borderWidth: 1,
        borderColor: Colors.border,
        ...shadow,
    },
    selectedTop: { flexDirection: 'row', alignItems: 'center' },
    selectedInfo: { flex: 1, marginLeft: 12 },
    selectedName: { fontSize: 18, fontWeight: '700', color: Colors.text },
    selectedWorkshopName: { fontSize: 13, color: Colors.textSecondary, marginTop: 1 },
    metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 6 },

    avatar: { alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontWeight: '700' },

    pill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
    pillDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
    pillText: { fontSize: 12, fontWeight: '700' },
    distanceTag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: Colors.accentSoft,
    },
    distanceTagText: { fontSize: 12, fontWeight: '700', color: Colors.accent },

    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
    chip: { backgroundColor: Colors.primarySoft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
    chipText: { fontSize: 12, fontWeight: '600', color: Colors.primary },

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

    actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
    action: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        minHeight: 44,
        paddingHorizontal: 10,
        borderRadius: 12,
        backgroundColor: Colors.primarySoft,
    },
    actionPrimary: { backgroundColor: Colors.primary },
    actionDisabled: { opacity: 0.5 },
    actionText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
    actionTextPrimary: { color: Colors.onPrimary },

    profileLink: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        marginTop: 12,
        minHeight: 36,
    },
    profileLinkText: { fontSize: 14, fontWeight: '700', color: Colors.accent },

    section: { marginTop: 22 },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 10 },
    sectionHint: { fontSize: 13, color: Colors.textSecondary, marginTop: -6, marginBottom: 10 },

    row: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 12,
        marginBottom: 8,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    rowSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentSoft },
    rowInfo: { flex: 1, marginLeft: 12 },
    rowName: { fontSize: 15, fontWeight: '700', color: Colors.text },
    rowSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 1 },
    rowDistance: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginLeft: 8 },

    stateCard: {
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 24,
        marginTop: 14,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    stateTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 10, textAlign: 'center' },
    stateText: { fontSize: 13, color: Colors.textSecondary, marginTop: 4, textAlign: 'center' },
    stateButton: { marginTop: 14, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, backgroundColor: Colors.primary },
    stateButtonText: { color: Colors.onPrimary, fontWeight: '700' },
});

export default WebMapScreen;
