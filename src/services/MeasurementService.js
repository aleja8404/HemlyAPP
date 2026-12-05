import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

// Medidas que toma la modista. Supabase (tabla `medidas`) es la fuente principal;
// el teléfono guarda una copia para verlas sin conexión y las tomas que aún no
// se pudieron subir (pending), que se reintentan en la siguiente carga.

const MEASUREMENTS_KEY = '@hemly_measurements';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isUuid = (v) => UUID.test(String(v || ''));
const toNumber = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};

const readLocal = async () => {
    try {
        const raw = await AsyncStorage.getItem(MEASUREMENTS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};
const writeLocal = (list) => AsyncStorage.setItem(MEASUREMENTS_KEY, JSON.stringify(list));

const splitValues = (values = {}) => {
    const { notas, ...rest } = values;
    const clean = {};
    Object.entries(rest).forEach(([k, v]) => {
        if (v !== null && v !== undefined && String(v).trim() !== '') clean[k] = String(v).trim();
    });
    return { valores: clean, notas: notas ? String(notas).trim() : null };
};

// Medida de la app -> fila de Supabase.
const toRow = (m) => {
    const { valores, notas } = splitValues(m.values);
    return {
        cliente_id: isUuid(m.clientId) ? m.clientId : null,
        cliente_ref: m.clientId != null ? String(m.clientId) : null,
        cliente_nombre: m.clientName || null,
        tipo_prenda: m.garmentType || 'General',
        valores,
        notas,
        // Columnas antiguas: se siguen llenando para quien las lea.
        busto: toNumber(valores.busto),
        cintura: toNumber(valores.cintura),
        cadera: toNumber(valores.cadera),
        largo_torso: toNumber(valores.talleDelantero ?? valores.largoTorso),
        largo_falda: toNumber(valores.largoTotal ?? valores.largoFalda),
        largo_pantalon: toNumber(valores.largoPantalon),
        updated_at: new Date().toISOString(),
    };
};

// Fila de Supabase -> medida de la app.
const fromRow = (r) => {
    const legacy = {
        busto: r.busto,
        cintura: r.cintura,
        cadera: r.cadera,
        largoTorso: r.largo_torso,
        largoFalda: r.largo_falda,
        largoPantalon: r.largo_pantalon,
    };
    const base = r.valores && Object.keys(r.valores).length ? r.valores : legacy;
    const values = {};
    Object.entries(base).forEach(([k, v]) => {
        if (v !== null && v !== undefined && v !== '') values[k] = String(v);
    });
    if (r.notas) values.notas = r.notas;
    return {
        id: r.id,
        clientId: r.cliente_ref || r.cliente_id,
        clientName: r.cliente_nombre || null,
        garmentType: r.tipo_prenda || 'General',
        date: r.updated_at || r.created_at,
        createdAt: r.created_at,
        values,
        synced: true,
    };
};

// Sube una toma local. Devuelve la versión de Supabase o null si no se pudo.
const upload = async (m) => {
    const { data, error } = await supabase.from('medidas').insert([toRow(m)]).select().single();
    if (error) {
        console.warn('[Medidas] No se pudo subir:', error.message);
        return null;
    }
    return fromRow(data);
};

const sortByDate = (list) => list.slice().sort((a, b) => new Date(b.date) - new Date(a.date));

export const MeasurementService = {
    getMeasurements: async () => {
        const local = await readLocal();

        const { data, error } = await supabase
            .from('medidas')
            .select('*')
            .order('updated_at', { ascending: false });

        if (error) {
            console.warn('[Medidas] Sin conexión con Supabase, uso la copia local:', error.message);
            return sortByDate(local);
        }

        const remote = (data || []).map(fromRow);

        // Tomas guardadas solo en el teléfono (sin conexión o de versiones
        // anteriores de la app): se suben ahora.
        const pending = local.filter((m) => !m.synced && !remote.some((r) => r.id === m.id));
        const stillPending = [];
        for (const m of pending) {
            const uploaded = await upload(m);
            if (uploaded) remote.unshift(uploaded);
            else stillPending.push(m);
        }

        const merged = sortByDate([...stillPending, ...remote]);
        await writeLocal(merged);
        return merged;
    },

    getMeasurementsByClient: async (clientId) => {
        const all = await MeasurementService.getMeasurements();
        return all.filter((m) => String(m.clientId) === String(clientId));
    },

    addMeasurement: async ({ clientId, clientName, garmentType, values }) => {
        const draft = {
            id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            clientId,
            clientName,
            garmentType: garmentType || 'General',
            values: values || {},
            date: new Date().toISOString(),
            synced: false,
        };

        const saved = (await upload(draft)) || draft;
        const local = await readLocal();
        await writeLocal(sortByDate([saved, ...local.filter((m) => m.id !== draft.id)]));
        return saved;
    },

    updateMeasurement: async (id, { garmentType, values, clientName }) => {
        const local = await readLocal();
        const current = local.find((m) => m.id === id);
        const next = {
            ...(current || { id }),
            ...(garmentType ? { garmentType } : null),
            ...(clientName ? { clientName } : null),
            values: values || current?.values || {},
            date: new Date().toISOString(),
        };

        if (isUuid(id)) {
            const row = toRow(next);
            delete row.cliente_id;
            delete row.cliente_ref;
            const { data, error } = await supabase.from('medidas').update(row).eq('id', id).select().single();
            if (error) {
                console.warn('[Medidas] No se pudo actualizar:', error.message);
                throw new Error('No se pudo actualizar la medida.');
            }
            const saved = fromRow(data);
            await writeLocal(sortByDate([saved, ...local.filter((m) => m.id !== id)]));
            return saved;
        }

        // Aún no estaba en Supabase: se actualiza la copia local y se intenta subir.
        const saved = (await upload(next)) || { ...next, synced: false };
        await writeLocal(sortByDate([saved, ...local.filter((m) => m.id !== id)]));
        return saved;
    },

    deleteMeasurement: async (id) => {
        if (isUuid(id)) {
            const { error } = await supabase.from('medidas').delete().eq('id', id);
            if (error) {
                console.warn('[Medidas] No se pudo eliminar:', error.message);
                throw new Error('No se pudo eliminar la medida.');
            }
        }
        const local = await readLocal();
        await writeLocal(local.filter((m) => m.id !== id));
    },
};
