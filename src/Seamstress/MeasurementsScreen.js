import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    RefreshControl,
    Image,
    Pressable,
    Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Alert } from '../utils/Alert';
import { Colors } from '../constants/Colors';
import { Fonts, Radius, Shadow, Space } from '../constants/Theme';
import { garmentFor, SHORT_LABELS } from '../constants/Garments';
import { MeasurementService } from '../services/MeasurementService';
import { ClientService } from '../services/ClientService';
import Icon from '../components/Icon';
import PressableScale from '../components/PressableScale';

// "Historial de medidas" con el diseño de Stitch ("Historial de medidas - Hemly").
// Con clientId muestra la ficha de ese cliente; sin él, las medidas de todos.

const MUTED = '#5B5F6E';
const COLLAPSED_COUNT = 6;

const initialsOf = (name = '') =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('') || 'C';

const formatDate = (iso, withYear = true) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d
        .toLocaleDateString('es-CO', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) })
        .replace('.', '')
        .replace(/ de /g, ' ');
};

const entriesOf = (values = {}) =>
    Object.entries(values).filter(
        ([key, v]) => key !== 'notas' && v !== null && v !== undefined && v !== ''
    );

const MeasurementCard = ({ item, clientName, onEdit, onDelete }) => {
    const [expanded, setExpanded] = useState(false);
    const garment = garmentFor(item.garmentType);
    const entries = entriesOf(item.values);
    const visible = expanded ? entries : entries.slice(0, COLLAPSED_COUNT);
    const notes = item.values?.notas;
    const title = garment?.label || item.garmentType || 'Medidas';

    return (
        <View style={styles.card}>
            <View style={styles.cardHead}>
                <View style={styles.cardThumb}>
                    {garment?.image ? (
                        <Image source={garment.image} style={styles.cardImage} resizeMode="contain" accessible={false} />
                    ) : (
                        <Icon name={garment?.icon || 'ruler'} size={20} color={Colors.primary} />
                    )}
                </View>
                <View style={styles.cardTitleWrap}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{title}</Text>
                    <Text style={styles.cardDate}>
                        {clientName ? `${clientName} · ` : ''}{formatDate(item.date)}
                        {item.synced === false ? ' · sin subir' : ''}
                    </Text>
                </View>
                <PressableScale
                    onPress={() => onEdit(item)}
                    accessibilityLabel={`Editar medidas de ${title}`}
                    style={styles.smallBtn}
                >
                    <Icon name="create" size={16} color={Colors.primary} />
                </PressableScale>
                <PressableScale
                    onPress={() => onDelete(item)}
                    accessibilityLabel={`Eliminar medidas de ${title}`}
                    style={styles.smallBtn}
                >
                    <Icon name="trash" size={16} color={Colors.error} />
                </PressableScale>
            </View>

            {visible.length > 0 ? (
                <View style={styles.valuesGrid}>
                    {visible.map(([key, value]) => (
                        <View key={key} style={styles.valueCell}>
                            <Text style={styles.valueLabel} numberOfLines={1}>{SHORT_LABELS[key] || key}</Text>
                            <Text style={styles.valueNumber}>
                                {value}
                                <Text style={styles.valueUnit}> cm</Text>
                            </Text>
                        </View>
                    ))}
                </View>
            ) : null}

            {notes ? (
                <View style={styles.note}>
                    <Text style={styles.noteText}>“{notes}”</Text>
                </View>
            ) : null}

            {entries.length > COLLAPSED_COUNT ? (
                <Pressable
                    onPress={() => setExpanded((v) => !v)}
                    style={styles.moreBtn}
                    hitSlop={8}
                    accessibilityRole="button"
                >
                    <Text style={styles.moreText}>{expanded ? 'Ver menos' : 'Ver todo'}</Text>
                    <Icon
                        name="chevron-down"
                        size={14}
                        color={Colors.accent}
                        style={expanded ? styles.chevronUp : null}
                    />
                </Pressable>
            ) : null}
        </View>
    );
};

const MeasurementsScreen = ({ navigation, route }) => {
    const clientId = route.params?.clientId ? String(route.params.clientId) : null;

    const [measurements, setMeasurements] = useState([]);
    const [clients, setClients] = useState({});
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadData = async () => {
        try {
            const clientsData = await ClientService.getClients();
            const map = {};
            clientsData.forEach((c) => { map[String(c.id)] = c; });
            setClients(map);

            const all = await MeasurementService.getMeasurements();
            const list = (clientId ? all.filter((m) => String(m.clientId) === clientId) : all)
                .slice()
                .sort((a, b) => new Date(b.date) - new Date(a.date));
            setMeasurements(list);
        } catch (e) {
            console.error('Error al cargar medidas:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [clientId])
    );

    // Si la clienta no está en la libreta de este teléfono, se usa el nombre guardado con la medida.
    const client = clientId
        ? clients[clientId] ||
          (measurements[0]?.clientName ? { name: measurements[0].clientName } : null)
        : null;

    const handleEdit = (item) => navigation.navigate('AddMeasurement', { measurement: item });

    const handleDelete = (item) => {
        const label = garmentFor(item.garmentType)?.label || item.garmentType || 'esta prenda';
        Alert.alert(
            'Eliminar medidas',
            `¿Eliminar las medidas de ${label} del ${formatDate(item.date)}? No se puede deshacer.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await MeasurementService.deleteMeasurement(item.id);
                            setMeasurements((list) => list.filter((m) => m.id !== item.id));
                        } catch {
                            Alert.alert('No se pudo eliminar', 'Revisa tu conexión e intenta de nuevo.');
                        }
                    },
                },
            ]
        );
    };

    const handleShare = async () => {
        if (measurements.length === 0) {
            Alert.alert('Sin medidas', 'Todavía no hay medidas para compartir.');
            return;
        }
        const lines = [];
        lines.push(client ? `Medidas de ${client.name} (Hemly)` : 'Historial de medidas (Hemly)');
        measurements.forEach((m) => {
            const g = garmentFor(m.garmentType);
            lines.push('');
            lines.push(`${g?.label || m.garmentType} · ${formatDate(m.date)}`);
            entriesOf(m.values).forEach(([k, v]) => lines.push(`- ${SHORT_LABELS[k] || k}: ${v} cm`));
            if (m.values?.notas) lines.push(`Notas: ${m.values.notas}`);
        });
        try {
            await Share.share({ message: lines.join('\n') });
        } catch {
            Alert.alert('No se pudo compartir', 'Este navegador no permite compartir. Prueba desde la app en el teléfono.');
        }
    };

    const goNew = () => navigation.navigate('AddMeasurement', { clientId, onGoBack: loadData });

    const lastDate = measurements[0]?.date;

    const Header = (
        <View>
            <View style={styles.topBar}>
                <PressableScale onPress={() => navigation.goBack()} accessibilityLabel="Volver" style={styles.roundBtn}>
                    <Icon name="arrow-back" size={20} color={Colors.primary} />
                </PressableScale>
                <PressableScale onPress={handleShare} accessibilityLabel="Compartir historial" style={styles.roundBtn}>
                    <Icon name="share" size={20} color={Colors.primary} />
                </PressableScale>
            </View>

            {client ? (
                <View style={styles.profile}>
                    <View style={styles.bigAvatar}>
                        <Text style={styles.bigAvatarText}>{initialsOf(client.name)}</Text>
                    </View>
                    <Text style={styles.profileName} accessibilityRole="header">{client.name}</Text>
                    {client.phone ? <Text style={styles.profilePhone}>{client.phone}</Text> : null}
                    {measurements.length > 0 ? (
                        <View style={styles.chips}>
                            <View style={[styles.chip, styles.chipStrong]}>
                                <Text style={styles.chipStrongText}>
                                    {measurements.length} {measurements.length === 1 ? 'prenda medida' : 'prendas medidas'}
                                </Text>
                            </View>
                            <View style={styles.chip}>
                                <Text style={styles.chipText}>Última: {formatDate(lastDate, false)}</Text>
                            </View>
                        </View>
                    ) : null}
                </View>
            ) : (
                <View style={styles.plainHeader}>
                    <Text style={styles.plainTitle} accessibilityRole="header">Historial de medidas</Text>
                    <Text style={styles.plainSubtitle}>
                        {measurements.length
                            ? `${measurements.length} ${measurements.length === 1 ? 'toma registrada' : 'tomas registradas'}`
                            : 'Las medidas que tomes aparecerán aquí'}
                    </Text>
                </View>
            )}
        </View>
    );

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
            {loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={measurements}
                    keyExtractor={(item) => String(item.id)}
                    ListHeaderComponent={Header}
                    renderItem={({ item }) => (
                        <MeasurementCard
                            item={item}
                            clientName={clientId ? null : clients[String(item.clientId)]?.name || item.clientName}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                        />
                    )}
                    contentContainerStyle={styles.list}
                    ItemSeparatorComponent={() => <View style={styles.separator} />}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); loadData(); }}
                            colors={[Colors.primary]}
                            tintColor={Colors.primary}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Image
                                source={require('../../assets/illustrations/cinta-metrica.png')}
                                style={styles.emptyImage}
                                resizeMode="contain"
                                accessible={false}
                            />
                            <Text style={styles.emptyTitle}>Sin medidas todavía</Text>
                            <Text style={styles.emptyText}>
                                Toca “Nuevas medidas” para anotar las medidas por tipo de prenda.
                            </Text>
                        </View>
                    }
                />
            )}

            <PressableScale
                haptic="light"
                onPress={goNew}
                accessibilityLabel="Nuevas medidas"
                containerStyle={styles.fabContainer}
                style={styles.fab}
            >
                <Icon name="ruler" size={16} color="#FFFFFF" />
                <Text style={styles.fabText}>Nuevas medidas</Text>
            </PressableScale>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.surface },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    list: {
        paddingHorizontal: Space.screen,
        paddingTop: 20,
        paddingBottom: 120,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
    },
    separator: { height: 20 },

    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    roundBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },

    profile: { alignItems: 'center', marginBottom: 28 },
    bigAvatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        ...Shadow.soft,
    },
    bigAvatarText: { ...Fonts.bold, fontSize: 24, color: Colors.primary },
    profileName: {
        ...Fonts.bold,
        fontSize: 24,
        lineHeight: 30,
        letterSpacing: -0.5,
        color: Colors.primary,
        textAlign: 'center',
    },
    profilePhone: { ...Fonts.regular, fontSize: 14, color: MUTED, marginTop: 2 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12 },
    chip: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: Radius.pill,
        backgroundColor: Colors.surfaceMuted,
    },
    chipText: { ...Fonts.medium, fontSize: 12, color: MUTED },
    chipStrong: { backgroundColor: Colors.primarySoft },
    chipStrongText: { ...Fonts.semibold, fontSize: 12, color: Colors.primary },

    plainHeader: { marginBottom: 24 },
    plainTitle: {
        ...Fonts.extrabold,
        fontSize: 28,
        lineHeight: 34,
        letterSpacing: -0.7,
        color: Colors.primary,
    },
    plainSubtitle: { ...Fonts.regular, fontSize: 14, color: MUTED, marginTop: 4 },

    card: {
        padding: 20,
        borderRadius: Radius.card,
        backgroundColor: Colors.surface,
        gap: 16,
        ...Shadow.soft,
    },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    cardThumb: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: Colors.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    cardImage: { width: 44, height: 44 },
    cardTitleWrap: { flex: 1, minWidth: 0 },
    smallBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardTitle: { ...Fonts.bold, fontSize: 16, color: Colors.primary },
    cardDate: { ...Fonts.regular, fontSize: 12, color: MUTED, marginTop: 1 },

    valuesGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
    valueCell: { width: '33.33%', paddingRight: 8 },
    valueLabel: { ...Fonts.regular, fontSize: 12, color: MUTED },
    valueNumber: { ...Fonts.bold, fontSize: 18, color: Colors.primary },
    valueUnit: { ...Fonts.regular, fontSize: 12, color: MUTED },

    note: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: Colors.surfaceMuted,
    },
    noteText: { ...Fonts.regular, fontStyle: 'italic', fontSize: 12, lineHeight: 18, color: MUTED },

    moreBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 4 },
    moreText: { ...Fonts.semibold, fontSize: 12, color: Colors.accent },
    chevronUp: { transform: [{ rotate: '180deg' }] },

    empty: { alignItems: 'center', paddingTop: 24, paddingHorizontal: 24 },
    emptyImage: { width: 120, height: 120, marginBottom: 12 },
    emptyTitle: { ...Fonts.bold, fontSize: 17, color: Colors.primary },
    emptyText: { ...Fonts.regular, fontSize: 14, lineHeight: 20, color: MUTED, textAlign: 'center', marginTop: 6 },

    fabContainer: { position: 'absolute', right: 24, bottom: 24 },
    fab: {
        height: 56,
        paddingHorizontal: 20,
        borderRadius: Radius.pill,
        backgroundColor: Colors.accent,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        ...Shadow.float,
    },
    fabText: { ...Fonts.semibold, fontSize: 14, color: '#FFFFFF' },
});

export default MeasurementsScreen;
