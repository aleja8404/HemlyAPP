import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

const PAYMENTS_KEY = '@hemly_payments';

export const PaymentService = {
    // Obtener todos los pagos / pedidos (con sincronización Supabase)
    getPayments: async () => {
        try {
            // 1. Intento de carga desde tabla pedidos en Supabase
            const { data: dbData, error } = await supabase
                .from('pedidos')
                .select('*')
                .order('created_at', { ascending: false });

            if (!error && dbData && dbData.length > 0) {
                const formatted = dbData.map(p => ({
                    id: p.id,
                    clientId: p.cliente_id,
                    seamstressId: p.modista_id,
                    note: p.descripcion,
                    status: p.estado || 'Pagado',
                    amount: parseFloat(p.precio) || 0,
                    date: p.created_at,
                    deliveryDate: p.fecha_entrega,
                }));
                await AsyncStorage.setItem(PAYMENTS_KEY, JSON.stringify(formatted));
                return formatted;
            }

            const jsonValue = await AsyncStorage.getItem(PAYMENTS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        } catch (e) {
            console.warn('[Supabase pedidos get warn]:', e.message);
            const jsonValue = await AsyncStorage.getItem(PAYMENTS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        }
    },

    // Agregar un nuevo pago / pedido
    addPayment: async (payment) => {
        try {
            const dbRecord = {
                cliente_id: (payment.clientId && payment.clientId.length > 20) ? payment.clientId : null,
                modista_id: (payment.seamstressId && payment.seamstressId.length > 20) ? payment.seamstressId : null,
                descripcion: payment.note || payment.clientName || 'Pago registrado',
                estado: payment.status || 'Pagado',
                precio: parseFloat(payment.amount) || 0,
                fecha_entrega: payment.deliveryDate || new Date(Date.now() + 7 * 86400000).toISOString(),
                created_at: payment.date || new Date().toISOString()
            };

            let insertedId = Date.now().toString();

            try {
                const { data, error } = await supabase
                    .from('pedidos')
                    .insert([dbRecord])
                    .select();

                if (!error && data && data.length > 0) {
                    insertedId = data[0].id;
                    console.log('[Supabase pedidos insert OK]:', data[0]);
                } else if (error) {
                    console.warn('[Supabase pedidos insert warn]:', error.message);
                }
            } catch (err) {
                console.warn('[Supabase pedidos insert catch]:', err.message);
            }

            const existing = await PaymentService.getPayments();
            const newPayment = {
                id: insertedId,
                date: new Date().toISOString(),
                ...payment,
            };
            const updated = [newPayment, ...existing];
            await AsyncStorage.setItem(PAYMENTS_KEY, JSON.stringify(updated));
            return newPayment;
        } catch (e) {
            console.error('Error registrando pago:', e);
            throw e;
        }
    },

    // Calcular estadísticas
    getStats: async () => {
        try {
            const payments = await PaymentService.getPayments();
            const totalIncome = payments.reduce((sum, p) => {
                if (p.status === 'Pagado' || p.status === 'Adelanto') {
                    return sum + parseFloat(p.amount || 0);
                }
                return sum;
            }, 0);

            const pendingCount = payments.filter(p => p.status === 'Pendiente').length;
            return { totalIncome, pendingCount, totalTransactions: payments.length };
        } catch (e) {
            console.error('Error obteniendo stats de pagos', e);
            return { totalIncome: 0, pendingCount: 0, totalTransactions: 0 };
        }
    }
};
