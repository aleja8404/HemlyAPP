import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

// Clientes de la modista.
// - Libreta (tabla `clientes_taller`): personas que la modista anota. Supabase es la
//   fuente principal; el teléfono guarda una copia y las que aún no se pudieron
//   subir (synced: false), que se suben en la siguiente carga.
// - Clientas con cuenta en Hemly (tabla `clientes`) que tienen pedidos con ella:
//   solo lectura, se muestran junto a la libreta.
// El id que usa la app para la libreta es `ref` ("client_..."), así medidas, pagos y
// pedidos que ya apuntaban a ese id siguen enlazados.

const CLIENTS_KEY = '@hemly_clients';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v) => UUID.test(String(v || ''));

const readLocal = async () => {
    try {
        const raw = await AsyncStorage.getItem(CLIENTS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};
const writeLocal = (list) => AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(list));

const newRef = () => `client_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
const sortByDate = (list) =>
    list.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
const blankToNull = (v) => (v == null || String(v).trim() === '' ? null : String(v).trim());

const splitName = (name = '') => {
    const parts = name.trim().split(/\s+/);
    return { nombres: parts[0] || '', apellidos: parts.slice(1).join(' ') };
};

// Cliente de la libreta (app) -> fila de `clientes_taller`.
const toRow = (c) => ({
    ref: String(c.id),
    nombre: (c.name || `${c.nombres || ''} ${c.apellidos || ''}`).trim() || 'Cliente',
    email: blankToNull(c.email),
    telefono: blankToNull(c.phone ?? c.telefono),
    direccion: blankToNull(c.address ?? c.direccion),
    barrio: blankToNull(c.neighborhood ?? c.barrio),
    ciudad: blankToNull(c.city ?? c.ciudad),
    notas: blankToNull(c.notes),
    updated_at: new Date().toISOString(),
});

// Fila de `clientes_taller` -> cliente de la app.
const fromRow = (r) => ({
    id: r.ref,
    dbId: r.id,
    name: r.nombre,
    ...splitName(r.nombre),
    email: r.email || '',
    phone: r.telefono || '',
    address: r.direccion || '',
    neighborhood: r.barrio || '',
    city: r.ciudad || '',
    notes: r.notas || '',
    createdAt: r.created_at,
    synced: true,
});

// Fila de `clientes` (clienta con cuenta) -> cliente de la app.
const fromAccount = (c) => ({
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
    registered: true,
    synced: true,
});

// Sube (o actualiza) un cliente de la libreta. Devuelve la versión de Supabase o null.
const upload = async (c) => {
    const { data, error } = await supabase
        .from('clientes_taller')
        .upsert([toRow(c)], { onConflict: 'modista_id,ref' })
        .select()
        .single();
    if (error) {
        console.warn('[Clientes] No se pudo subir:', error.message);
        return null;
    }
    return fromRow(data);
};

const isBookClient = (c) => !c.registered && !isUuid(c.id);

export const ClientService = {
    getClients: async () => {
        const local = await readLocal();

        const [book, accounts] = await Promise.all([
            supabase.from('clientes_taller').select('*').order('created_at', { ascending: false }),
            supabase.from('clientes').select('*').order('created_at', { ascending: false }),
        ]);

        if (book.error) {
            console.warn('[Clientes] Sin conexión con Supabase, uso la copia local:', book.error.message);
            return sortByDate(local);
        }

        const remote = (book.data || []).map(fromRow);

        // Clientes anotados solo en el teléfono (sin conexión o de versiones
        // anteriores de la app): se suben ahora.
        const pending = local.filter(
            (c) => isBookClient(c) && !c.synced && !remote.some((r) => r.id === c.id)
        );
        const stillPending = [];
        for (const c of pending) {
            const uploaded = await upload(c);
            if (uploaded) remote.push(uploaded);
            else stillPending.push(c);
        }

        // Clientas con cuenta que no estén ya en la libreta.
        const inBook = new Set(
            [...remote, ...stillPending]
                .flatMap((c) => [c.email?.toLowerCase().trim(), c.phone?.trim()])
                .filter(Boolean)
        );
        const registered = accounts.error
            ? []
            : (accounts.data || [])
                  .map(fromAccount)
                  .filter((c) => !inBook.has(c.email?.toLowerCase().trim()) && !inBook.has(c.phone?.trim()));

        const merged = sortByDate([...stillPending, ...remote, ...registered]);
        await writeLocal(merged);
        return merged;
    },

    addClient: async (client) => {
        const name = (client.name || `${client.nombres || ''} ${client.apellidos || ''}`).trim();
        const draft = {
            ...client,
            id: newRef(),
            name,
            ...splitName(name),
            email: client.email || '',
            phone: client.phone || client.telefono || '',
            address: client.address || client.direccion || '',
            neighborhood: client.neighborhood || client.barrio || '',
            city: client.city || client.ciudad || '',
            notes: client.notes || '',
            createdAt: new Date().toISOString(),
            synced: false,
        };

        const saved = (await upload(draft)) || draft;
        const local = await readLocal();
        await writeLocal(sortByDate([saved, ...local.filter((c) => c.id !== draft.id)]));
        return saved;
    },

    updateClient: async (client) => {
        const local = await readLocal();
        const current = local.find((c) => c.id === client.id) || {};
        const next = { ...current, ...client };

        let saved = next;
        if (isBookClient(next)) {
            saved = (await upload(next)) || { ...next, synced: false };
        }
        await writeLocal(local.map((c) => (c.id === client.id ? saved : c)));
        return saved;
    },

    deleteClient: async (id) => {
        if (!isUuid(id)) {
            const { error } = await supabase.from('clientes_taller').delete().eq('ref', String(id));
            if (error) {
                console.warn('[Clientes] No se pudo eliminar:', error.message);
                throw new Error('No se pudo eliminar el cliente.');
            }
        }
        // Una clienta con cuenta solo se quita de esta lista; vuelve a aparecer
        // mientras tenga pedidos con la modista.
        const local = await readLocal();
        await writeLocal(local.filter((c) => c.id !== id));
    },
};
