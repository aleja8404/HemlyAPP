import React, { useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    Image,
    Modal,
    Pressable,
    FlatList,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../utils/Alert';
import { Colors } from '../constants/Colors';
import { Fonts, Radius, Shadow, Space } from '../constants/Theme';
import { GARMENT_TYPES } from '../constants/Garments';
import { MeasurementService } from '../services/MeasurementService';
import { ClientService } from '../services/ClientService';
import Icon from '../components/Icon';
import PressableScale from '../components/PressableScale';

// "Tomar medidas" con el diseño de Stitch ("Tomar medidas - Hemly (Móvil)").

const MUTED = '#717584';
const PLACEHOLDER = '#B0B4C0';

const initialsOf = (name = '') =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('') || 'C';

// Acepta "92", "92.5" o "92,5"; quita cualquier otro carácter.
const cleanNumber = (text) => {
    const t = text.replace(',', '.').replace(/[^0-9.]/g, '');
    const [int, ...rest] = t.split('.');
    return rest.length ? `${int}.${rest.join('').slice(0, 1)}` : int;
};

const GarmentCard = ({ garment, selected, onPress }) => (
    <PressableScale
        haptic="selection"
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={garment.label}
        style={[styles.garment, selected ? styles.garmentSelected : styles.garmentIdle]}
    >
        {garment.image ? (
            <Image source={garment.image} style={styles.garmentImage} resizeMode="contain" accessible={false} />
        ) : (
            <View style={styles.garmentIconWrap}>
                <Icon name={garment.icon} size={28} color={Colors.primary} />
            </View>
        )}
        <Text
            style={[styles.garmentLabel, selected && styles.garmentLabelSelected]}
            numberOfLines={2}
        >
            {garment.label}
        </Text>
    </PressableScale>
);

const MeasureField = ({ label, value, onChangeText }) => {
    const [focused, setFocused] = useState(false);
    return (
        <View style={[styles.measure, focused && styles.measureFocused]}>
            <Text style={styles.measureLabel} numberOfLines={1}>{label}</Text>
            <View style={styles.measureRow}>
                <TextInput
                    style={styles.measureInput}
                    value={value}
                    onChangeText={(t) => onChangeText(cleanNumber(t))}
                    placeholder="—"
                    placeholderTextColor={PLACEHOLDER}
                    keyboardType="decimal-pad"
                    maxLength={5}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    accessibilityLabel={`${label} en centímetros`}
                />
                <Text style={styles.measureUnit}>cm</Text>
            </View>
        </View>
    );
};

const AddMeasurementScreen = ({ navigation, route }) => {
    // Con route.params.measurement se edita una toma existente.
    const editing = route.params?.measurement || null;
    const { notas: editingNotes = '', ...editingValues } = editing?.values || {};

    const [clients, setClients] = useState([]);
    const [loadingClients, setLoadingClients] = useState(true);
    const [clientId, setClientId] = useState(editing?.clientId || route.params?.clientId || null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [search, setSearch] = useState('');

    const [garmentId, setGarmentId] = useState(
        (editing && GARMENT_TYPES.some((g) => g.id === editing.garmentType) && editing.garmentType) ||
        GARMENT_TYPES[0].id
    );
    const [values, setValues] = useState(editingValues);
    const [notes, setNotes] = useState(editingNotes);
    const [notesFocused, setNotesFocused] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        (async () => {
            const data = await ClientService.getClients();
            setClients(data);
            if (!route.params?.clientId && data.length === 1) setClientId(data[0].id);
            setLoadingClients(false);
        })();
    }, []);

    const garment = GARMENT_TYPES.find((g) => g.id === garmentId) || GARMENT_TYPES[0];
    const client =
        clients.find((c) => String(c.id) === String(clientId)) ||
        (editing?.clientName ? { id: editing.clientId, name: editing.clientName } : null);

    const filteredClients = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return clients;
        return clients.filter((c) =>
            [c.name, c.phone, c.email].some((v) => (v || '').toLowerCase().includes(q))
        );
    }, [clients, search]);

    const handleSave = async () => {
        if (!clientId) {
            setPickerOpen(true);
            return;
        }

        // Solo se guardan las medidas de la prenda elegida.
        const garmentValues = {};
        garment.fields.forEach(({ key }) => {
            if (values[key]) garmentValues[key] = values[key];
        });

        if (Object.keys(garmentValues).length === 0 && !notes.trim()) {
            Alert.alert('Faltan medidas', 'Anota al menos una medida o una nota de la prenda.');
            return;
        }

        setSaving(true);
        try {
            if (notes.trim()) garmentValues.notas = notes.trim();

            if (editing) {
                await MeasurementService.updateMeasurement(editing.id, {
                    garmentType: garment.id,
                    values: garmentValues,
                    clientName: client?.name,
                });
                navigation.goBack();
                return;
            }

            await MeasurementService.addMeasurement({
                clientId,
                clientName: client?.name,
                garmentType: garment.id,
                values: garmentValues,
            });
            route.params?.onGoBack?.();
            // Al guardar se muestra el historial de ese cliente.
            navigation.replace('Measurements', { clientId });
        } catch (e) {
            Alert.alert('No se pudo guardar', 'Intenta de nuevo en un momento.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.flex}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Barra superior: volver + cliente */}
                    <View style={styles.topBar}>
                        <PressableScale
                            onPress={() => navigation.goBack()}
                            accessibilityLabel="Volver"
                            style={styles.roundBtn}
                        >
                            <Icon name="arrow-back" size={20} color={Colors.primary} />
                        </PressableScale>

                        <PressableScale
                            onPress={() => setPickerOpen(true)}
                            disabled={!!editing}
                            accessibilityLabel={client ? `Cliente: ${client.name}. Cambiar cliente` : 'Elegir cliente'}
                            style={styles.clientChip}
                        >
                            {client ? (
                                <>
                                    <View style={styles.chipAvatar}>
                                        <Text style={styles.chipAvatarText}>{initialsOf(client.name)}</Text>
                                    </View>
                                    <Text style={styles.chipName} numberOfLines={1}>{client.name}</Text>
                                </>
                            ) : (
                                <>
                                    <Icon name="person-add" size={16} color={Colors.accent} />
                                    <Text style={styles.chipName}>Elegir cliente</Text>
                                </>
                            )}
                            <Icon name="chevron-down" size={14} color={MUTED} />
                        </PressableScale>
                    </View>

                    {/* Encabezado */}
                    <Text style={styles.title} accessibilityRole="header">
                        {editing ? 'Editar medidas' : 'Tomar medidas'}
                    </Text>
                    <Text style={styles.subtitle}>
                        {editing ? 'Corrige las medidas y guarda los cambios' : 'Selecciona la prenda y anota en centímetros'}
                    </Text>

                    {/* Prendas */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.garmentScroll}
                        contentContainerStyle={styles.garmentRow}
                    >
                        {GARMENT_TYPES.map((g) => (
                            <GarmentCard
                                key={g.id}
                                garment={g}
                                selected={g.id === garmentId}
                                onPress={() => setGarmentId(g.id)}
                            />
                        ))}
                    </ScrollView>

                    {/* Medidas */}
                    <View style={styles.sectionHead}>
                        <Text style={styles.sectionTitle}>Medidas corporales</Text>
                        <Text style={styles.sectionHint}>Unidad: cm</Text>
                    </View>
                    <View style={styles.grid}>
                        {garment.fields.map((f) => (
                            <MeasureField
                                key={f.key}
                                label={f.label}
                                value={values[f.key] || ''}
                                onChangeText={(t) => setValues((prev) => ({ ...prev, [f.key]: t }))}
                            />
                        ))}
                    </View>

                    {/* Notas */}
                    <Text style={styles.notesLabel}>Notas de la prenda</Text>
                    <View style={[styles.notesBox, notesFocused && styles.measureFocused]}>
                        <TextInput
                            style={styles.notesInput}
                            value={notes}
                            onChangeText={setNotes}
                            placeholder="Ej. Entalle ceñido en cintura, manga 3/4..."
                            placeholderTextColor="#9CA3AF"
                            multiline
                            onFocus={() => setNotesFocused(true)}
                            onBlur={() => setNotesFocused(false)}
                            accessibilityLabel="Notas de la prenda"
                        />
                    </View>

                    {/* Consejo */}
                    <View style={styles.tip}>
                        <View style={styles.tipImageWrap}>
                            <Image
                                source={require('../../assets/illustrations/cinta-metrica.png')}
                                style={styles.tipImage}
                                resizeMode="contain"
                                accessible={false}
                            />
                        </View>
                        <Text style={styles.tipText}>Mide sobre ropa ligera y con la cinta sin apretar</Text>
                    </View>
                </ScrollView>

                {/* Botón fijo */}
                <View style={styles.footer}>
                    <PressableScale
                        haptic="success"
                        onPress={handleSave}
                        disabled={saving}
                        containerStyle={styles.ctaContainer}
                        style={[styles.cta, saving && styles.ctaDisabled]}
                    >
                        {saving ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.ctaText}>{editing ? 'Guardar cambios' : 'Guardar medidas'}</Text>
                        )}
                    </PressableScale>
                </View>
            </KeyboardAvoidingView>

            {/* Selector de cliente */}
            <Modal
                visible={pickerOpen}
                transparent
                animationType="slide"
                onRequestClose={() => setPickerOpen(false)}
            >
                <Pressable style={styles.backdrop} onPress={() => setPickerOpen(false)} accessibilityLabel="Cerrar" />
                <View style={styles.sheet}>
                    <View style={styles.sheetHandle} />
                    <Text style={styles.sheetTitle}>¿A quién le tomas medidas?</Text>
                    <View style={styles.searchBox}>
                        <Icon name="search" size={16} color={MUTED} />
                        <TextInput
                            style={styles.searchInput}
                            value={search}
                            onChangeText={setSearch}
                            placeholder="Buscar por nombre o teléfono"
                            placeholderTextColor={PLACEHOLDER}
                            accessibilityLabel="Buscar cliente"
                        />
                    </View>
                    {loadingClients ? (
                        <ActivityIndicator style={styles.sheetEmpty} color={Colors.primary} />
                    ) : (
                        <FlatList
                            data={filteredClients}
                            keyExtractor={(c) => String(c.id)}
                            keyboardShouldPersistTaps="handled"
                            style={styles.sheetList}
                            ListEmptyComponent={
                                <View style={styles.sheetEmpty}>
                                    <Text style={styles.sheetEmptyText}>
                                        {clients.length ? 'Ningún cliente coincide.' : 'Aún no tienes clientes.'}
                                    </Text>
                                    <Pressable
                                        onPress={() => {
                                            setPickerOpen(false);
                                            navigation.navigate('AddClient');
                                        }}
                                        accessibilityRole="button"
                                        hitSlop={8}
                                    >
                                        <Text style={styles.sheetLink}>Agregar cliente</Text>
                                    </Pressable>
                                </View>
                            }
                            renderItem={({ item }) => {
                                const active = String(item.id) === String(clientId);
                                return (
                                    <Pressable
                                        onPress={() => {
                                            setClientId(item.id);
                                            setPickerOpen(false);
                                            setSearch('');
                                        }}
                                        style={({ pressed }) => [styles.clientRow, pressed && styles.clientRowPressed]}
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: active }}
                                    >
                                        <View style={styles.rowAvatar}>
                                            <Text style={styles.chipAvatarText}>{initialsOf(item.name)}</Text>
                                        </View>
                                        <View style={styles.flex}>
                                            <Text style={styles.rowName} numberOfLines={1}>{item.name}</Text>
                                            {item.phone ? <Text style={styles.rowPhone}>{item.phone}</Text> : null}
                                        </View>
                                        {active ? <Icon name="checkmark" size={18} color={Colors.primary} /> : null}
                                    </Pressable>
                                );
                            }}
                        />
                    )}
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.surface },
    flex: { flex: 1 },
    scroll: {
        paddingHorizontal: Space.screen,
        paddingTop: 20,
        paddingBottom: 120,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
    },

    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 24,
        gap: 12,
    },
    roundBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    clientChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 6,
        paddingLeft: 6,
        paddingRight: 12,
        borderRadius: Radius.pill,
        backgroundColor: Colors.surfaceMuted,
        borderWidth: 1,
        borderColor: Colors.border,
        maxWidth: 220,
    },
    chipAvatar: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: Colors.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipAvatarText: { ...Fonts.semibold, fontSize: 11, color: Colors.accent },
    chipName: { ...Fonts.semibold, fontSize: 12, color: Colors.primary, flexShrink: 1 },

    title: {
        ...Fonts.extrabold,
        fontSize: 28,
        lineHeight: 34,
        letterSpacing: -0.7,
        color: Colors.primary,
        marginBottom: 6,
    },
    subtitle: { ...Fonts.regular, fontSize: 14, lineHeight: 20, color: MUTED, marginBottom: 24 },

    garmentScroll: { marginHorizontal: -Space.screen, marginBottom: 28 },
    garmentRow: { paddingHorizontal: Space.screen, gap: 12, paddingVertical: 4 },
    garment: {
        width: 112,
        height: 132,
        borderRadius: Radius.tile,
        padding: 12,
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    garmentSelected: {
        backgroundColor: Colors.surfaceMuted,
        borderWidth: 2,
        borderColor: Colors.primary,
    },
    garmentIdle: {
        backgroundColor: Colors.surfaceMuted,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    garmentImage: { width: 60, height: 60 },
    garmentIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    garmentLabel: {
        ...Fonts.semibold,
        fontSize: 12,
        lineHeight: 15,
        color: MUTED,
        textAlign: 'center',
    },
    garmentLabelSelected: { ...Fonts.bold, fontSize: 13, color: Colors.primary },

    sectionHead: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
        paddingHorizontal: 4,
    },
    sectionTitle: { ...Fonts.bold, fontSize: 15, color: Colors.primary },
    sectionHint: { ...Fonts.medium, fontSize: 12, color: MUTED },

    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 28,
    },
    measure: {
        width: '47.5%',
        flexGrow: 1,
        padding: 14,
        borderRadius: 20,
        backgroundColor: Colors.surfaceMuted,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    measureFocused: { borderColor: Colors.primary },
    measureLabel: { ...Fonts.medium, fontSize: 13, color: MUTED, marginBottom: 4 },
    measureRow: { flexDirection: 'row', alignItems: 'baseline' },
    measureInput: {
        ...Fonts.extrabold,
        flex: 1,
        minWidth: 0,
        fontSize: 22,
        letterSpacing: -0.4,
        color: Colors.primary,
        padding: 0,
        ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
    },
    measureUnit: { ...Fonts.semibold, fontSize: 13, color: MUTED, marginLeft: 4 },

    notesLabel: {
        ...Fonts.semibold,
        fontSize: 13,
        color: Colors.primary,
        marginBottom: 8,
        paddingHorizontal: 4,
    },
    notesBox: {
        padding: 16,
        borderRadius: 20,
        backgroundColor: Colors.surfaceMuted,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 24,
    },
    notesInput: {
        ...Fonts.regular,
        minHeight: 66,
        fontSize: 14,
        lineHeight: 22,
        color: Colors.primary,
        textAlignVertical: 'top',
        padding: 0,
        ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
    },

    tip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 16,
        borderRadius: 20,
        backgroundColor: Colors.surfaceMuted,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    tipImageWrap: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    tipImage: { width: 40, height: 40 },
    tipText: { ...Fonts.medium, flex: 1, fontSize: 13, lineHeight: 18, color: Colors.primary },

    footer: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 20,
        backgroundColor: 'rgba(255,255,255,0.96)',
        alignItems: 'center',
    },
    ctaContainer: { width: '100%', maxWidth: 440 },
    cta: {
        height: 54,
        borderRadius: Radius.pill,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadow.float,
    },
    ctaDisabled: { opacity: 0.7 },
    ctaText: { ...Fonts.semibold, fontSize: 16, color: '#FFFFFF' },

    backdrop: { flex: 1, backgroundColor: 'rgba(14, 26, 79, 0.28)' },
    sheet: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        maxHeight: '75%',
        backgroundColor: Colors.surface,
        borderTopLeftRadius: Radius.card,
        borderTopRightRadius: Radius.card,
        paddingHorizontal: Space.screen,
        paddingTop: 10,
        paddingBottom: 28,
        ...Shadow.float,
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: Colors.border,
        marginBottom: 16,
    },
    sheetTitle: { ...Fonts.bold, fontSize: 18, color: Colors.primary, marginBottom: 14 },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        height: 46,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: Colors.surfaceMuted,
        marginBottom: 8,
    },
    searchInput: {
        ...Fonts.regular,
        flex: 1,
        fontSize: 14,
        color: Colors.primary,
        ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
    },
    sheetList: { flexGrow: 0 },
    clientRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 4,
        borderRadius: 16,
    },
    clientRowPressed: { backgroundColor: Colors.surfaceMuted },
    rowAvatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rowName: { ...Fonts.semibold, fontSize: 15, color: Colors.primary },
    rowPhone: { ...Fonts.regular, fontSize: 12, color: MUTED, marginTop: 1 },
    sheetEmpty: { alignItems: 'center', paddingVertical: 28, gap: 10 },
    sheetEmptyText: { ...Fonts.regular, fontSize: 14, color: MUTED },
    sheetLink: { ...Fonts.semibold, fontSize: 14, color: Colors.accent },
});

export default AddMeasurementScreen;
