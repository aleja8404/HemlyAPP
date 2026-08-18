import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

const MEASUREMENTS_KEY = '@hemly_measurements';

export const MeasurementService = {
    // Obtener todas las medidas (con sincronización Supabase)
    getMeasurements: async () => {
        try {
            // 1. Intento de carga desde Supabase
            const { data: dbData, error } = await supabase
                .from('medidas')
                .select('*')
                .order('updated_at', { ascending: false });

            if (!error && dbData && dbData.length > 0) {
                // Formatear desde esquema Supabase
                const formatted = dbData.map(m => ({
                    id: m.id,
                    clientId: m.cliente_id,
                    date: m.updated_at,
                    values: {
                        busto: m.busto,
                        cintura: m.cintura,
                        cadera: m.cadera,
                        largoTorso: m.largo_torso,
                        largoFalda: m.largo_falda,
                        largoPantalon: m.largo_pantalon,
                    }
                }));
                await AsyncStorage.setItem(MEASUREMENTS_KEY, JSON.stringify(formatted));
                return formatted;
            }

            // Fallback a almacenamiento local
            const jsonValue = await AsyncStorage.getItem(MEASUREMENTS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        } catch (e) {
            console.warn('[Supabase medidas get warn]:', e.message);
            const jsonValue = await AsyncStorage.getItem(MEASUREMENTS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        }
    },

    // Obtener medidas por cliente
    getMeasurementsByClient: async (clientId) => {
        try {
            const all = await MeasurementService.getMeasurements();
            return all.filter(m => m.clientId === clientId).sort((a, b) => new Date(b.date) - new Date(a.date));
        } catch (e) {
            console.error('Error obteniendo medidas del cliente', e);
            return [];
        }
    },

    // Guardar una nueva medida en Supabase y localmente
    addMeasurement: async (measurement) => {
        try {
            const values = measurement.values || {};
            const dbRecord = {
                cliente_id: (measurement.clientId && measurement.clientId.length > 20) ? measurement.clientId : null,
                busto: parseFloat(values.busto) || null,
                cintura: parseFloat(values.cintura) || null,
                cadera: parseFloat(values.cadera) || null,
                largo_torso: parseFloat(values.talleDelantero || values.largoTorso) || null,
                largo_falda: parseFloat(values.largoTotal || values.largoFalda) || null,
                largo_pantalon: parseFloat(values.largoPantalon) || null,
                updated_at: new Date().toISOString()
            };

            let insertedId = Date.now().toString();

            try {
                const { data, error } = await supabase
                    .from('medidas')
                    .insert([dbRecord])
                    .select();

                if (!error && data && data.length > 0) {
                    insertedId = data[0].id;
                    console.log('[Supabase medidas OK]:', data[0]);
                } else if (error) {
                    console.warn('[Supabase medidas insert error]:', error.message);
                }
            } catch (err) {
                console.warn('[Supabase medidas insert catch]:', err.message);
            }

            const existing = await MeasurementService.getMeasurements();
            const newMeasurement = {
                id: insertedId,
                date: new Date().toISOString(),
                ...measurement,
            };
            const updated = [newMeasurement, ...existing];
            await AsyncStorage.setItem(MEASUREMENTS_KEY, JSON.stringify(updated));
            return newMeasurement;
        } catch (e) {
            console.error('Error agregando medida:', e);
            throw e;
        }
    }
};
