import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

const CLIENTS_KEY = '@hemly_clients';

export const ClientService = {
    // Obtener todos los clientes (combinando almacenamiento local persistente con Supabase)
    getClients: async () => {
        try {
            // 1. Obtener clientes almacenados localmente
            const rawLocal = await AsyncStorage.getItem(CLIENTS_KEY);
            let localClients = rawLocal != null ? JSON.parse(rawLocal) : [];

            // 2. Obtener clientes registrados en Supabase
            try {
                const { data: dbData, error } = await supabase
                    .from('clientes')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (!error && dbData && dbData.length > 0) {
                    const formattedDb = dbData.map((c) => ({
                        id: String(c.id),
                        name: `${c.nombres || ''} ${c.apellidos || ''}`.trim() || c.email || 'Cliente',
                        nombres: c.nombres,
                        apellidos: c.apellidos,
                        email: c.email,
                        phone: c.telefono,
                        address: c.direccion_completa,
                        neighborhood: c.barrio,
                        city: c.ciudad,
                        gender: c.genero,
                        birthDate: c.fecha_nacimiento,
                        emergencyContact: {
                            name: c.contacto_emergencia_nombre,
                            phone: c.contacto_emergencia_telefono,
                            relationship: c.contacto_emergencia_parentesco,
                        },
                        createdAt: c.created_at,
                    }));

                    // Fusionar: mantener clientes locales y agregar los de Supabase que no estén repetidos
                    const mergedMap = new Map();

                    // Prioridad 1: Clientes locales guardados por la modista
                    localClients.forEach((client) => {
                        const key = (client.email || client.phone || client.name || client.id || '').toLowerCase().trim();
                        if (key) mergedMap.set(key, client);
                        else mergedMap.set(client.id, client);
                    });

                    // Prioridad 2: Clientes de la base de datos
                    formattedDb.forEach((dbClient) => {
                        const key = (dbClient.email || dbClient.phone || dbClient.name || dbClient.id || '').toLowerCase().trim();
                        if (!mergedMap.has(key)) {
                            mergedMap.set(key, dbClient);
                        }
                    });

                    const finalMerged = Array.from(mergedMap.values()).sort(
                        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
                    );

                    await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(finalMerged));
                    return finalMerged;
                }
            } catch (supaErr) {
                console.warn('[Supabase getClients error]:', supaErr.message);
            }

            return localClients;
        } catch (e) {
            console.error('Error in getClients:', e);
            const fallback = await AsyncStorage.getItem(CLIENTS_KEY);
            return fallback ? JSON.parse(fallback) : [];
        }
    },

    // Agregar un nuevo cliente guardándolo inmediatamente
    addClient: async (client) => {
        try {
            const rawName = (client.name || '').trim();
            const splitted = rawName.split(' ');
            const nombres = client.nombres || splitted[0] || rawName;
            const apellidos = client.apellidos || splitted.slice(1).join(' ') || '';

            const localId = 'client_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
            const nowIso = new Date().toISOString();

            const newClient = {
                id: localId,
                name: rawName || `${nombres} ${apellidos}`.trim(),
                nombres,
                apellidos,
                email: client.email || '',
                phone: client.phone || client.telefono || '',
                address: client.address || client.direccion || '',
                notes: client.notes || '',
                neighborhood: client.neighborhood || client.barrio || '',
                city: client.city || client.ciudad || 'Bogotá',
                createdAt: nowIso,
                ...client,
            };

            // 1. Guardar localmente de inmediato para que NUNCA se pierda
            const rawLocal = await AsyncStorage.getItem(CLIENTS_KEY);
            const currentList = rawLocal ? JSON.parse(rawLocal) : [];
            const updatedList = [newClient, ...currentList.filter((c) => c.id !== newClient.id)];
            await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(updatedList));

            // 2. Intentar registrar en Supabase
            try {
                const uniqueEmail = client.email
                    ? client.email.trim().toLowerCase()
                    : `${nombres.toLowerCase().replace(/[^a-z0-9]/g, '')}_${Date.now()}@hemly.app`;

                const dbRecord = {
                    nombres,
                    apellidos,
                    email: uniqueEmail,
                    telefono: client.phone || client.telefono || '',
                    direccion_completa: client.address || client.direccion || '',
                    barrio: client.neighborhood || client.barrio || '',
                    ciudad: client.city || client.ciudad || 'Bogotá',
                    created_at: nowIso,
                };

                const { data, error } = await supabase
                    .from('clientes')
                    .insert([dbRecord])
                    .select();

                if (!error && data && data.length > 0) {
                    console.log('[Supabase clientes insert OK]:', data[0].id);
                } else if (error) {
                    console.warn('[Supabase clientes insert notice]:', error.message);
                }
            } catch (err) {
                console.warn('[Supabase insert catch]:', err.message);
            }

            return newClient;
        } catch (e) {
            console.error('Error al agregar cliente:', e);
            throw e;
        }
    },

    // Actualizar cliente
    updateClient: async (client) => {
        try {
            const rawLocal = await AsyncStorage.getItem(CLIENTS_KEY);
            let currentList = rawLocal ? JSON.parse(rawLocal) : [];

            const updatedList = currentList.map((c) =>
                c.id === client.id ? { ...c, ...client } : c
            );
            await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(updatedList));

            try {
                if (client.id && !client.id.startsWith('client_')) {
                    await supabase
                        .from('clientes')
                        .update({
                            telefono: client.phone || client.telefono,
                            direccion_completa: client.address || client.direccion,
                        })
                        .eq('id', client.id);
                }
            } catch (e) {
                console.warn('[Supabase updateClient warn]:', e.message);
            }

            return client;
        } catch (e) {
            console.error('Error actualizando cliente:', e);
            throw e;
        }
    },

    // Eliminar cliente
    deleteClient: async (id) => {
        try {
            const rawLocal = await AsyncStorage.getItem(CLIENTS_KEY);
            let currentList = rawLocal ? JSON.parse(rawLocal) : [];
            const updatedList = currentList.filter((c) => c.id !== id);
            await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(updatedList));

            try {
                if (id && !id.startsWith('client_')) {
                    await supabase
                        .from('clientes')
                        .delete()
                        .eq('id', id);
                }
            } catch (e) {
                console.warn('[Supabase deleteClient warn]:', e.message);
            }
        } catch (e) {
            console.error('Error eliminando cliente:', e);
            throw e;
        }
    },
};
