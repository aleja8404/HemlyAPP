import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

// Pagos de la modista. Cada pago es una fila de `pedidos` (precio, abono y fechas,
// más la prenda y el progreso que ve la clienta). Supabase es la fuente principal;
// el teléfono guarda una copia y los pagos que no se pudieron subir (synced: false),
// que se reintentan en la siguiente carga.

const PAYMENTS_KEY = '@hemly_payments';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v) => UUID.test(String(v || ''));

const readLocal = async () => {
    try {
        const raw = await AsyncStorage.getItem(PAYMENTS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};
const writeLocal = (list) => AsyncStorage.setItem(PAYMENTS_KEY, JSON.stringify(list));
const sortByDate = (list) =>
    list.slice().sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

const statusFor = (total, advance, pending) => {
    if (pending === 0 && total > 0) return 'Pagado';
    if (advance > 0) return 'Con Adelanto';
    return 'Pendiente';
};

// Normaliza montos, estado y fechas de un pago.
const normalize = (p) => {
    const total = parseFloat(p.totalAmount ?? p.amount ?? 0) || 0;
    const advance = parseFloat(p.advanceAmount ?? (p.status === 'Pagado' ? total : 0)) || 0;
    const pending = Math.max(0, total - advance);
    const date = p.date || new Date().toISOString();
    return {
        ...p,
        date,
        totalAmount: total,
        advanceAmount: advance,
        pendingAmount: pending,
        amount: advance > 0 ? advance : total,
        status: p.status || statusFor(total, advance, pending),
        orderDate: p.orderDate || date,
        advanceDate: advance > 0 ? p.advanceDate || date : null,
        fullPaymentDate: pending === 0 && total > 0 ? p.fullPaymentDate || date : null,
    };
};

// Pago de la app -> fila de `pedidos`. modista_id no se envía: Supabase pone el
// de la modista con sesión.
const toRow = (p) => ({
    cliente_id: isUuid(p.clientId) ? p.clientId : null,
    cliente_ref: p.clientId != null ? String(p.clientId) : null,
    cliente_nombre: p.clientName || null,
    cliente_email: p.clientEmail || null,
    cliente_telefono: p.clientPhone || null,
    descripcion: p.note || p.clientName || 'Pago registrado',
    prenda: p.item || p.note || 'Confección a medida',
    // Estado del pedido (pendiente/en_proceso/listo/entregado/cancelado); el estado
    // del pago (Pagado, Con Adelanto, Pendiente) se calcula con los montos.
    estado: p.pendingAmount === 0 && p.totalAmount > 0 ? 'listo' : 'en_proceso',
    progreso: p.progress ?? (p.pendingAmount === 0 ? 100 : p.advanceAmount > 0 ? 50 : 20),
    precio: p.totalAmount,
    monto_abono: p.advanceAmount,
    fecha_pedido: p.orderDate,
    fecha_abono: p.advanceDate,
    fecha_pago_completo: p.fullPaymentDate,
    fecha_entrega: p.deliveryDate || null,
    updated_at: new Date().toISOString(),
});

// Fila de `pedidos` -> pago de la app.
const fromRow = (r) =>
    normalize({
        id: r.id,
        clientId: r.cliente_ref || r.cliente_id,
        clientName: r.cliente_nombre || 'Cliente',
        clientEmail: r.cliente_email || '',
        clientPhone: r.cliente_telefono || '',
        seamstressId: r.modista_id,
        note: r.descripcion,
        item: r.prenda,
        progress: r.progreso,
        totalAmount: parseFloat(r.precio) || 0,
        // Pedidos antiguos sin abono registrado se toman como pagados.
        advanceAmount: r.monto_abono != null ? parseFloat(r.monto_abono) : parseFloat(r.precio) || 0,
        date: r.created_at,
        orderDate: r.fecha_pedido || r.created_at,
        advanceDate: r.fecha_abono,
        fullPaymentDate: r.fecha_pago_completo,
        deliveryDate: r.fecha_entrega,
        synced: true,
    });

// Sube un pago local. Devuelve la versión de Supabase o null si no se pudo.
const upload = async (p) => {
    const { data, error } = await supabase.from('pedidos').insert([toRow(p)]).select().single();
    if (error) {
        console.warn('[Pagos] No se pudo subir:', error.message);
        return null;
    }
    return fromRow(data);
};

export const PaymentService = {
    getPayments: async () => {
        const local = await readLocal();

        const { data, error } = await supabase
            .from('pedidos')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.warn('[Pagos] Sin conexión con Supabase, uso la copia local:', error.message);
            return sortByDate(local.map(normalize));
        }

        const remote = (data || []).map(fromRow);

        const pending = local.filter((p) => !p.synced && !isUuid(p.id));
        const stillPending = [];
        for (const p of pending) {
            const uploaded = await upload(normalize(p));
            if (uploaded) remote.push(uploaded);
            else stillPending.push(p);
        }

        const merged = sortByDate([...stillPending.map(normalize), ...remote]);
        await writeLocal(merged);
        return merged;
    },

    addPayment: async (payment) => {
        const draft = normalize({
            ...payment,
            id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            date: new Date().toISOString(),
            synced: false,
        });
        const saved = (await upload(draft)) || draft;
        const local = await readLocal();
        await writeLocal(sortByDate([saved, ...local.filter((p) => p.id !== draft.id)]));
        return saved;
    },

    updatePayment: async (id, updatedFields) => {
        const local = await readLocal();
        const current = local.find((p) => p.id === id);
        if (!current) throw new Error('Pago no encontrado');

        // Se recalcula el estado con los montos nuevos.
        const next = normalize({ ...current, ...updatedFields, id, status: updatedFields.status });

        let saved;
        if (isUuid(id)) {
            const row = toRow(next);
            const { data, error } = await supabase.from('pedidos').update(row).eq('id', id).select().single();
            if (error) {
                console.warn('[Pagos] No se pudo actualizar:', error.message);
                throw new Error('No se pudo actualizar el pago.');
            }
            saved = fromRow(data);
        } else {
            saved = (await upload(next)) || { ...next, synced: false };
        }

        await writeLocal(sortByDate([saved, ...local.filter((p) => p.id !== id)]));
        return saved;
    },

    getStats: async () => {
        try {
            const payments = await PaymentService.getPayments();
            let totalIncome = 0;
            let pendingBalance = 0;
            let pendingCount = 0;

            payments.forEach((p) => {
                totalIncome += parseFloat(p.advanceAmount || 0);
                if (p.pendingAmount > 0) {
                    pendingBalance += parseFloat(p.pendingAmount);
                    pendingCount++;
                }
            });

            return { totalIncome, pendingBalance, pendingCount, totalTransactions: payments.length };
        } catch (e) {
            console.error('Error obteniendo stats de pagos', e);
            return { totalIncome: 0, pendingBalance: 0, pendingCount: 0, totalTransactions: 0 };
        }
    },
};
