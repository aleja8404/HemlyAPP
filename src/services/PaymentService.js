import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

const PAYMENTS_KEY = '@hemly_payments';

export const PaymentService = {
    // Obtener todos los pagos / pedidos (con sincronización Supabase y almacenamiento local)
    getPayments: async () => {
        try {
            let paymentsList = [];
            // 1. Intento de carga desde tabla pedidos en Supabase
            const { data: dbData, error } = await supabase
                .from('pedidos')
                .select('*')
                .order('created_at', { ascending: false });

            if (!error && dbData && dbData.length > 0) {
                paymentsList = dbData.map(p => {
                    const total = parseFloat(p.precio) || 0;
                    const advance = p.monto_abono != null ? parseFloat(p.monto_abono) : total;
                    const pending = Math.max(0, total - advance);
                    return {
                        id: p.id,
                        clientId: p.cliente_id,
                        clientName: p.nombre_cliente || p.descripcion || 'Cliente',
                        seamstressId: p.modista_id,
                        note: p.descripcion,
                        status: p.estado || (pending === 0 ? 'Pagado' : advance > 0 ? 'Con Adelanto' : 'Pendiente'),
                        totalAmount: total,
                        advanceAmount: advance,
                        pendingAmount: pending,
                        amount: advance > 0 ? advance : total, // Retrocompatibilidad
                        date: p.created_at,
                        orderDate: p.fecha_pedido || p.created_at,
                        advanceDate: p.fecha_abono || (advance > 0 ? p.created_at : null),
                        fullPaymentDate: p.fecha_pago_completo || (pending === 0 ? p.created_at : null),
                        deliveryDate: p.fecha_entrega,
                    };
                });
                await AsyncStorage.setItem(PAYMENTS_KEY, JSON.stringify(paymentsList));
                return paymentsList;
            }

            const jsonValue = await AsyncStorage.getItem(PAYMENTS_KEY);
            if (jsonValue != null) {
                paymentsList = JSON.parse(jsonValue);
            }
            return paymentsList.map(p => {
                const total = parseFloat(p.totalAmount ?? p.amount ?? 0);
                const advance = parseFloat(p.advanceAmount ?? (p.status === 'Pagado' ? total : p.amount ?? 0));
                const pending = parseFloat(p.pendingAmount ?? Math.max(0, total - advance));
                return {
                    ...p,
                    totalAmount: total,
                    advanceAmount: advance,
                    pendingAmount: pending,
                    amount: advance > 0 ? advance : total,
                    orderDate: p.orderDate || p.date || new Date().toISOString(),
                    advanceDate: p.advanceDate || (advance > 0 ? p.date : null),
                    fullPaymentDate: p.fullPaymentDate || (pending === 0 ? p.date : null),
                };
            });
        } catch (e) {
            console.warn('[Supabase pedidos get warn]:', e.message);
            const jsonValue = await AsyncStorage.getItem(PAYMENTS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        }
    },

    // Agregar un nuevo pago / pedido
    addPayment: async (payment) => {
        try {
            const total = parseFloat(payment.totalAmount ?? payment.amount ?? 0);
            const advance = parseFloat(payment.advanceAmount ?? (payment.status === 'Pagado' ? total : 0));
            const pending = Math.max(0, total - advance);
            
            let autoStatus = payment.status;
            if (!autoStatus) {
                if (pending === 0 && total > 0) autoStatus = 'Pagado';
                else if (advance > 0) autoStatus = 'Con Adelanto';
                else autoStatus = 'Pendiente';
            }

            const nowIso = new Date().toISOString();
            const orderDate = payment.orderDate || nowIso;
            const advanceDate = advance > 0 ? (payment.advanceDate || nowIso) : null;
            const fullPaymentDate = pending === 0 ? (payment.fullPaymentDate || nowIso) : null;

            const dbRecord = {
                cliente_id: (payment.clientId && payment.clientId.length > 20) ? payment.clientId : null,
                modista_id: (payment.seamstressId && payment.seamstressId.length > 20) ? payment.seamstressId : null,
                descripcion: payment.note || payment.clientName || 'Pago registrado',
                estado: autoStatus,
                precio: total,
                monto_abono: advance,
                fecha_pedido: orderDate,
                fecha_abono: advanceDate,
                fecha_pago_completo: fullPaymentDate,
                fecha_entrega: payment.deliveryDate || new Date(Date.now() + 7 * 86400000).toISOString(),
                created_at: nowIso
            };

            let insertedId = Date.now().toString();

            try {
                const { data, error } = await supabase
                    .from('pedidos')
                    .insert([dbRecord])
                    .select();

                if (!error && data && data.length > 0) {
                    insertedId = data[0].id;
                } else if (error) {
                    console.warn('[Supabase pedidos insert warn]:', error.message);
                }
            } catch (err) {
                console.warn('[Supabase pedidos insert catch]:', err.message);
            }

            const existing = await PaymentService.getPayments();
            const newPayment = {
                id: insertedId,
                date: nowIso,
                clientId: payment.clientId,
                clientName: payment.clientName || 'Cliente',
                note: payment.note,
                status: autoStatus,
                totalAmount: total,
                advanceAmount: advance,
                pendingAmount: pending,
                amount: advance > 0 ? advance : total,
                orderDate,
                advanceDate,
                fullPaymentDate,
            };
            const updated = [newPayment, ...existing.filter(p => p.id !== insertedId)];
            await AsyncStorage.setItem(PAYMENTS_KEY, JSON.stringify(updated));
            return newPayment;
        } catch (e) {
            console.error('Error registrando pago:', e);
            throw e;
        }
    },

    // Actualizar un pago existente
    updatePayment: async (id, updatedFields) => {
        try {
            const existing = await PaymentService.getPayments();
            const index = existing.findIndex(p => p.id === id);
            if (index === -1) throw new Error('Pago no encontrado');

            const current = existing[index];
            const total = parseFloat(updatedFields.totalAmount ?? current.totalAmount ?? 0);
            const advance = parseFloat(updatedFields.advanceAmount ?? current.advanceAmount ?? 0);
            const pending = Math.max(0, total - advance);

            let autoStatus = updatedFields.status;
            if (!autoStatus) {
                if (pending === 0 && total > 0) autoStatus = 'Pagado';
                else if (advance > 0) autoStatus = 'Con Adelanto';
                else autoStatus = 'Pendiente';
            }

            const nowIso = new Date().toISOString();
            const orderDate = updatedFields.orderDate || current.orderDate || current.date;
            const advanceDate = advance > 0 ? (updatedFields.advanceDate || current.advanceDate || nowIso) : null;
            const fullPaymentDate = pending === 0 ? (updatedFields.fullPaymentDate || current.fullPaymentDate || nowIso) : null;

            const updatedPayment = {
                ...current,
                ...updatedFields,
                id,
                totalAmount: total,
                advanceAmount: advance,
                pendingAmount: pending,
                amount: advance > 0 ? advance : total,
                status: autoStatus,
                orderDate,
                advanceDate,
                fullPaymentDate,
            };

            // Intentar actualizar en Supabase
            try {
                await supabase
                    .from('pedidos')
                    .update({
                        descripcion: updatedPayment.note,
                        estado: autoStatus,
                        precio: total,
                        monto_abono: advance,
                        fecha_pedido: orderDate,
                        fecha_abono: advanceDate,
                        fecha_pago_completo: fullPaymentDate,
                    })
                    .eq('id', id);
            } catch (err) {
                console.warn('[Supabase update catch]:', err.message);
            }

            existing[index] = updatedPayment;
            await AsyncStorage.setItem(PAYMENTS_KEY, JSON.stringify(existing));
            return updatedPayment;
        } catch (e) {
            console.error('Error actualizando pago:', e);
            throw e;
        }
    },

    // Calcular estadísticas
    getStats: async () => {
        try {
            const payments = await PaymentService.getPayments();
            let totalIncome = 0;
            let pendingBalance = 0;
            let pendingCount = 0;

            payments.forEach(p => {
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
    }
};
