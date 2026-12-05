import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

const ORDERS_KEY = '@hemly_orders';

// Estado del pedido en Supabase <-> texto que muestra la app.
const STATUS_LABEL = { pendiente: 'Pendiente', en_proceso: 'En progreso', listo: 'Completado', entregado: 'Entregado', cancelado: 'Cancelado' };
const STATUS_DB = { Pendiente: 'pendiente', 'En progreso': 'en_proceso', Completado: 'listo', Entregado: 'entregado', Cancelado: 'cancelado' };
const toDbStatus = (s) => STATUS_DB[s] || (STATUS_LABEL[s] ? s : 'en_proceso');

export const OrderService = {
    /**
     * Obtiene todos los pedidos registrados en el sistema
     */
    getAllOrders: async () => {
        try {
            const raw = await AsyncStorage.getItem(ORDERS_KEY);
            let localOrders = raw ? JSON.parse(raw) : [];

            // Intentar sincronizar con Supabase tabla pedidos
            try {
                const { data: dbData, error } = await supabase
                    .from('pedidos')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (!error && dbData && dbData.length > 0) {
                    const formattedDb = dbData.map((p) => ({
                        id: String(p.id),
                        clientId: String(p.cliente_ref || p.cliente_id || ''),
                        clientName: p.cliente_nombre || '',
                        clientEmail: p.cliente_email || '',
                        seamstressId: p.modista_id ? String(p.modista_id) : '',
                        seamstressName: p.modista_nombre || 'Taller de Costura',
                        seamstressPhone: p.modista_telefono || '',
                        item: p.prenda || p.descripcion || 'Prenda a Medida',
                        description: p.descripcion || '',
                        status: STATUS_LABEL[p.estado] || p.estado || 'Pendiente',
                        progress: typeof p.progreso === 'number' ? p.progreso : (p.estado === 'listo' || p.estado === 'entregado' ? 100 : p.estado === 'en_proceso' ? 60 : 15),
                        price: p.precio ? `$${Number(p.precio).toLocaleString('es-CO')}` : '$0',
                        amountNumber: parseFloat(p.precio) || 0,
                        startDate: p.created_at ? p.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
                        estimatedDelivery: p.fecha_entrega ? p.fecha_entrega.split('T')[0] : '',
                        createdAt: p.created_at || new Date().toISOString(),
                        updates: p.actualizaciones || [
                            {
                                date: p.created_at ? p.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
                                message: 'Pedido registrado por la modista'
                            }
                        ],
                    }));

                    // Fusionar pedidos locales con Supabase
                    const mergedMap = new Map();
                    localOrders.forEach((o) => mergedMap.set(o.id, o));
                    formattedDb.forEach((o) => {
                        if (!mergedMap.has(o.id)) {
                            mergedMap.set(o.id, o);
                        }
                    });

                    const merged = Array.from(mergedMap.values()).sort(
                        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
                    );
                    await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(merged));
                    return merged;
                }
            } catch (supaErr) {
                console.log('Supabase orders fetch note:', supaErr.message);
            }

            return localOrders;
        } catch (e) {
            console.error('Error fetching all orders:', e);
            return [];
        }
    },

    /**
     * Obtiene los pedidos REALES de un cliente en específico.
     * Si no tiene pedidos registrados, retorna una lista vacía [].
     */
    getOrdersForCustomer: async (user) => {
        try {
            if (!user) return [];

            const allOrders = await OrderService.getAllOrders();
            const uId = String(user.id || '').trim();
            const uEmail = (user.email || '').toLowerCase().trim();
            const uFullName = (user.name || `${user.firstName || ''} ${user.lastName || ''}`).toLowerCase().trim();
            const uFirst = (user.firstName || uFullName.split(' ')[0] || '').toLowerCase().trim();

            return allOrders.filter((order) => {
                const cId = String(order.clientId || '').trim();
                const cEmail = (order.clientEmail || '').toLowerCase().trim();
                const cName = (order.clientName || '').toLowerCase().trim();

                const idMatch = uId && cId && (cId === uId || order.id.includes(uId));
                const emailMatch = uEmail && cEmail && (cEmail === uEmail);
                const nameMatch = (uFullName && cName && (cName.includes(uFullName) || uFullName.includes(cName))) ||
                                  (uFirst && cName && (cName.includes(uFirst) || uFirst.includes(cName)));

                return idMatch || emailMatch || nameMatch;
            });
        } catch (e) {
            console.error('Error fetching orders for customer:', e);
            return [];
        }
    },

    /**
     * Obtiene los pedidos asignados a una modista
     */
    getOrdersForSeamstress: async (user) => {
        try {
            if (!user) return [];
            const allOrders = await OrderService.getAllOrders();
            const uId = String(user.id || '').trim();
            const uEmail = (user.email || '').toLowerCase().trim();
            const uName = (user.name || `${user.firstName || ''} ${user.lastName || ''}`).toLowerCase().trim();

            return allOrders.filter((order) => {
                const sId = String(order.seamstressId || '').trim();
                const sEmail = (order.seamstressEmail || '').toLowerCase().trim();
                const sName = (order.seamstressName || '').toLowerCase().trim();

                return (
                    (uId && (sId === uId || order.id.includes(uId))) ||
                    (uEmail && sEmail === uEmail) ||
                    (uName && sName && (sName.includes(uName) || uName.includes(sName))) ||
                    sId === 'seamstress' || sId === 'seamstress_bernarda'
                );
            });
        } catch (e) {
            console.error('Error fetching orders for seamstress:', e);
            return [];
        }
    },

    /**
     * Obtiene el detalle de un pedido por ID
     */
    getOrderById: async (orderId) => {
        try {
            const allOrders = await OrderService.getAllOrders();
            return allOrders.find((o) => String(o.id) === String(orderId)) || null;
        } catch (e) {
            console.error('Error getting order by ID:', e);
            return null;
        }
    },

    /**
     * Agrega un nuevo pedido registrado por la modista
     */
    addOrder: async (orderData) => {
        try {
            const raw = await AsyncStorage.getItem(ORDERS_KEY);
            const currentList = raw ? JSON.parse(raw) : [];

            const newId = 'order_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
            const today = new Date().toISOString().split('T')[0];

            const newOrder = {
                id: newId,
                clientId: orderData.clientId || '',
                clientName: orderData.clientName || 'Cliente',
                clientEmail: orderData.clientEmail || '',
                clientPhone: orderData.clientPhone || '',
                seamstressId: orderData.seamstressId || 'seamstress_bernarda',
                seamstressName: orderData.seamstressName || 'Bernarda Arnedo',
                seamstressPhone: orderData.seamstressPhone || '+57 300 123 4567',
                item: orderData.item || orderData.prenda || 'Prenda a Medida',
                description: orderData.description || '',
                status: orderData.status || 'En progreso',
                progress: typeof orderData.progress === 'number' ? orderData.progress : 20,
                price: orderData.price ? (orderData.price.startsWith('$') ? orderData.price : `$${Number(orderData.price).toLocaleString('es-CO')}`) : '$0',
                startDate: orderData.startDate || today,
                estimatedDelivery: orderData.estimatedDelivery || '',
                createdAt: new Date().toISOString(),
                updates: [
                    {
                        date: today,
                        message: 'Pedido registrado y confirmado por la modista',
                    }
                ],
                ...orderData,
            };

            const updatedList = [newOrder, ...currentList];
            await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(updatedList));

            // Sincronizar en Supabase
            try {
                // modista_id no se envía: Supabase pone el de la modista con sesión.
                const isUuid = (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''));
                const { error } = await supabase.from('pedidos').insert([{
                    cliente_id: isUuid(orderData.clientId) ? orderData.clientId : null,
                    cliente_ref: orderData.clientId ? String(orderData.clientId) : null,
                    cliente_nombre: orderData.clientName,
                    cliente_email: orderData.clientEmail || null,
                    cliente_telefono: orderData.clientPhone || null,
                    prenda: newOrder.item,
                    descripcion: newOrder.description || newOrder.item,
                    estado: toDbStatus(newOrder.status),
                    progreso: newOrder.progress,
                    precio: parseFloat(String(orderData.price || '').replace(/[^0-9]/g, '')) || 0,
                    fecha_entrega: orderData.estimatedDelivery || null,
                }]);
                if (error) console.log('Supabase order insert note:', error.message);
            } catch (err) {
                console.log('Supabase order insert note:', err.message);
            }

            return newOrder;
        } catch (e) {
            console.error('Error adding order:', e);
            throw e;
        }
    },

    /**
     * Actualiza el estado y porcentaje de avance de un pedido
     */
    updateOrderStatus: async (orderId, { status, progress, updateMessage }) => {
        try {
            const raw = await AsyncStorage.getItem(ORDERS_KEY);
            let currentList = raw ? JSON.parse(raw) : [];

            const index = currentList.findIndex((o) => String(o.id) === String(orderId));
            if (index === -1) return null;

            const existingOrder = currentList[index];
            const today = new Date().toISOString().split('T')[0];

            const updatedUpdates = [...(existingOrder.updates || [])];
            if (updateMessage) {
                updatedUpdates.unshift({
                    date: today,
                    message: updateMessage,
                });
            }

            const updatedOrder = {
                ...existingOrder,
                status: status || existingOrder.status,
                progress: typeof progress === 'number' ? progress : existingOrder.progress,
                updates: updatedUpdates,
                updatedAt: new Date().toISOString(),
            };

            currentList[index] = updatedOrder;
            await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(currentList));

            // Sincronizar en Supabase
            try {
                if (orderId && !orderId.startsWith('order_')) {
                    await supabase.from('pedidos').update({
                        estado: toDbStatus(updatedOrder.status),
                        progreso: updatedOrder.progress,
                    }).eq('id', orderId);
                }
            } catch (err) {
                console.log('Supabase order update note:', err.message);
            }

            return updatedOrder;
        } catch (e) {
            console.error('Error updating order:', e);
            throw e;
        }
    }
};
