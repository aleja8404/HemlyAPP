import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

const CONVERSATIONS_KEY = '@hemly_conversations';
const MESSAGES_KEY = '@hemly_messages';

// Lista de listeners activos para tiempo real
const messageListeners = new Set();
const conversationListeners = new Set();

const notifyMessageListeners = (message) => {
    messageListeners.forEach((listener) => {
        try {
            listener(message);
        } catch (e) {
            console.error('Error notifying message listener:', e);
        }
    });
};

const notifyConversationListeners = (conversation) => {
    conversationListeners.forEach((listener) => {
        try {
            listener(conversation);
        } catch (e) {
            console.error('Error notifying conversation listener:', e);
        }
    });
};

export const ChatService = {
    /**
     * Obtiene todas las conversaciones almacenadas filtrando por rol y usuario si corresponde.
     */
    getConversations: async (role, userOrId) => {
        try {
            const raw = await AsyncStorage.getItem(CONVERSATIONS_KEY);
            let list = raw ? JSON.parse(raw) : [];

            // Limpieza preventiva de conversaciones corruptas donde cliente y modista son la misma persona
            const cleanedList = list.filter((c) => {
                const cName = (c.clientName || '').toLowerCase().trim();
                const sName = (c.seamstressName || '').toLowerCase().trim();
                const cEmail = (c.clientEmail || '').toLowerCase().trim();
                const sEmail = (c.seamstressEmail || '').toLowerCase().trim();
                if (cName && sName && cName === sName && cName.length > 2) return false;
                if (cEmail && sEmail && cEmail === sEmail && cEmail.length > 3) return false;
                return true;
            });

            if (cleanedList.length !== list.length) {
                list = cleanedList;
                await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(list));
            }

            if (role && userOrId) {
                const uObj = typeof userOrId === 'object' ? userOrId : { id: String(userOrId) };
                const uId = String(uObj.id || '').trim();
                const uEmail = (uObj.email || '').toLowerCase().trim();
                const uFullName = (uObj.name || `${uObj.firstName || ''} ${uObj.lastName || ''}`).toLowerCase().trim();
                const uFirst = (uObj.firstName || uFullName.split(' ')[0] || uEmail.split('@')[0] || '').toLowerCase().trim();

                list = list.filter((c) => {
                    const sId = String(c.seamstressId || '').trim();
                    const sEmail = (c.seamstressEmail || '').toLowerCase().trim();
                    const sName = (c.seamstressName || '').toLowerCase().trim();
                    const cId = String(c.clientId || '').trim();
                    const cEmail = (c.clientEmail || '').toLowerCase().trim();
                    const cName = (c.clientName || '').toLowerCase().trim();

                    if (role === 'seamstress') {
                        // Un taller/modista NO debe ver una conversación consigo misma
                        if (uFullName && cName && (cName === uFullName || (uFullName.length > 3 && cName === uFullName))) return false;
                        if (uEmail && cEmail && cEmail === uEmail) return false;
                        if (uId && cId && cId === uId) return false;
                        if (sName && cName && sName === cName) return false;

                        return (
                            (uId && (sId === uId || c.id?.includes(uId))) ||
                            (uEmail && sEmail === uEmail) ||
                            (uFullName && sName && (sName.includes(uFullName) || uFullName.includes(sName))) ||
                            (uFirst && sName && (sName.includes(uFirst) || uFirst.includes(sName))) ||
                            (uFirst && c.id?.toLowerCase().includes(uFirst)) ||
                            sName.length === 0 || sId === 'seamstress' || sId === 'seamstress_1' || sId === 'seamstress_bernarda'
                        );
                    } else if (role === 'customer') {
                        // Un cliente NUNCA debe ver un chat consigo mismo (la modista debe ser otra persona)
                        if (uFullName && sName && (sName === uFullName || (uFullName.length > 3 && sName === uFullName))) return false;
                        if (uEmail && sEmail && sEmail === uEmail) return false;
                        if (uId && sId && sId === uId) return false;
                        if (sName && cName && sName === cName) return false;

                        return (
                            (uId && (cId === uId || c.id?.includes(uId))) ||
                            (uEmail && cEmail === uEmail) ||
                            (uFullName && cName && (cName.includes(uFullName) || uFullName.includes(cName))) ||
                            (uFirst && cName && (cName.includes(uFirst) || uFirst.includes(cName))) ||
                            (uFirst && c.id?.toLowerCase().includes(uFirst)) ||
                            cName.length === 0 || cId === 'customer' || cId === 'client_me' || cId === 'client_daniel'
                        );
                    }
                    return true;
                });
            }

            return list.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        } catch (e) {
            console.error('Error reading conversations:', e);
            return [];
        }
    },

    /**
     * Busca o crea una conversación unificada entre un cliente y una modista.
     */
    getOrCreateConversation: async ({
        clientId,
        clientName,
        clientEmail,
        clientPhone,
        seamstressId,
        seamstressName,
        seamstressEmail,
        seamstressPhone,
    }) => {
        try {
            const raw = await AsyncStorage.getItem(CONVERSATIONS_KEY);
            let list = raw ? JSON.parse(raw) : [];

            const cName = clientName || 'Cliente';
            const sName = seamstressName || 'Modista';
            const cId = String(clientId || clientEmail || 'client');
            const sId = String(seamstressId || seamstressEmail || 'seamstress');

            const cleanCName = cName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
            const cleanSName = sName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
            const canonicalId = `chat_${cleanCName}_${cleanSName}`;

            // Buscar si ya existe una conversación entre ellos
            let convIndex = list.findIndex((c) =>
                c.id === canonicalId ||
                (c.clientName?.toLowerCase().trim() === cName.toLowerCase().trim() &&
                 c.seamstressName?.toLowerCase().trim() === sName.toLowerCase().trim()) ||
                (c.clientEmail && clientEmail && c.clientEmail.toLowerCase() === clientEmail.toLowerCase()) ||
                (c.clientId === cId && c.seamstressId === sId)
            );

            let conv;
            const now = new Date().toISOString();
            const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            if (convIndex >= 0) {
                conv = {
                    ...list[convIndex],
                    clientName: cName,
                    clientEmail: clientEmail || list[convIndex].clientEmail,
                    clientPhone: clientPhone || list[convIndex].clientPhone,
                    seamstressName: sName,
                    seamstressEmail: seamstressEmail || list[convIndex].seamstressEmail,
                    seamstressPhone: seamstressPhone || list[convIndex].seamstressPhone,
                    seamstressId: sId,
                    clientId: cId,
                };
                list[convIndex] = conv;
            } else {
                conv = {
                    id: canonicalId,
                    clientId: cId,
                    clientName: cName,
                    clientEmail: clientEmail || '',
                    clientPhone: clientPhone || '',
                    seamstressId: sId,
                    seamstressName: sName,
                    seamstressEmail: seamstressEmail || '',
                    seamstressPhone: seamstressPhone || '',
                    lastMessage: 'Conversación iniciada',
                    lastMessageTime: timeString,
                    unreadCount: 0,
                    createdAt: now,
                    updatedAt: now,
                };
                list = [conv, ...list];
            }

            await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(list));
            notifyConversationListeners(conv);
            return conv;
        } catch (e) {
            console.error('Error in getOrCreateConversation:', e);
            throw e;
        }
    },

    /**
     * Obtiene todos los mensajes de una conversación específica (sincronizando con Supabase).
     */
    getMessages: async (conversationId) => {
        try {
            // 1. Intento de carga desde tabla mensajes en Supabase
            try {
                const { data: dbData, error } = await supabase
                    .from('mensajes')
                    .select('*')
                    .order('created_at', { ascending: true });

                if (!error && dbData && dbData.length > 0) {
                    const formatted = dbData.map((m) => ({
                        id: m.id,
                        conversationId: m.chat_id || conversationId,
                        senderId: m.remitente_id,
                        senderName: m.remitente_nombre || 'Usuario',
                        senderRole: m.remitente_rol || 'customer',
                        text: m.contenido,
                        createdAt: m.created_at,
                        time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    }));

                    const matched = formatted.filter((m) => !conversationId || String(m.conversationId) === String(conversationId));
                    if (matched.length > 0) return matched;
                }
            } catch (err) {
                console.warn('[Supabase mensajes get warn]:', err.message);
            }

            const raw = await AsyncStorage.getItem(MESSAGES_KEY);
            const allMessages = raw ? JSON.parse(raw) : [];
            return allMessages
                .filter((m) => String(m.conversationId) === String(conversationId))
                .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        } catch (e) {
            console.error('Error reading messages:', e);
            return [];
        }
    },

    /**
     * Envía un mensaje real y lo sincroniza en Supabase y en tiempo real.
     */
    sendMessage: async ({ conversationId, senderId, senderName, senderRole, text, metadata = {} }) => {
        if (!text || !text.trim()) return null;

        try {
            const now = new Date();
            const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            let insertedId = Date.now().toString() + '_' + Math.random().toString(36).substr(2, 5);

            // 1. Intento de inserción en tabla mensajes de Supabase
            try {
                const dbMsg = {
                    contenido: text.trim(),
                    created_at: now.toISOString()
                };

                const { data: supaData, error: supaErr } = await supabase
                    .from('mensajes')
                    .insert([dbMsg])
                    .select();

                if (!supaErr && supaData && supaData.length > 0) {
                    insertedId = supaData[0].id;
                    console.log('[Supabase mensajes insert OK]:', supaData[0]);
                }
            } catch (err) {
                console.warn('[Supabase mensajes insert catch]:', err.message);
            }

            const newMsg = {
                id: insertedId,
                conversationId: String(conversationId),
                senderId: String(senderId || 'anonymous'),
                senderName: senderName || (senderRole === 'seamstress' ? 'Modista' : 'Cliente'),
                senderRole: senderRole || 'customer',
                text: text.trim(),
                createdAt: now.toISOString(),
                time: timeString,
                ...metadata,
            };

            // 2. Guardar mensaje localmente
            const rawMsgs = await AsyncStorage.getItem(MESSAGES_KEY);
            const allMsgs = rawMsgs ? JSON.parse(rawMsgs) : [];
            allMsgs.push(newMsg);
            await AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(allMsgs));

            // 3. Actualizar conversación
            const rawConvs = await AsyncStorage.getItem(CONVERSATIONS_KEY);
            let allConvs = rawConvs ? JSON.parse(rawConvs) : [];
            const convIndex = allConvs.findIndex(c => String(c.id) === String(conversationId));

            if (convIndex >= 0) {
                allConvs[convIndex].lastMessage = text.trim();
                allConvs[convIndex].lastMessageTime = timeString;
                allConvs[convIndex].updatedAt = now.toISOString();
                await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(allConvs));
                notifyConversationListeners(allConvs[convIndex]);
            }

            // 4. Notificar listeners en tiempo real
            notifyMessageListeners(newMsg);

            return newMsg;
        } catch (e) {
            console.error('Error sending message:', e);
            throw e;
        }
    },

    /**
     * Suscribe un callback para escuchar mensajes en tiempo real.
     */
    subscribeToMessages: (conversationId, callback) => {
        const handler = (message) => {
            if (!conversationId || String(message.conversationId) === String(conversationId)) {
                callback(message);
            }
        };
        messageListeners.add(handler);

        // Suscripción Realtime a Supabase
        try {
            const channel = supabase
                .channel('realtime_mensajes')
                .on(
                    'postgres_changes',
                    { event: 'INSERT', schema: 'public', table: 'mensajes' },
                    (payload) => {
                        const newRow = payload.new;
                        const msgObj = {
                            id: newRow.id,
                            conversationId: newRow.chat_id || conversationId,
                            senderId: newRow.remitente_id,
                            text: newRow.contenido,
                            createdAt: newRow.created_at,
                            time: new Date(newRow.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        };
                        callback(msgObj);
                    }
                )
                .subscribe();

            return () => {
                messageListeners.delete(handler);
                supabase.removeChannel(channel);
            };
        } catch (e) {
            console.warn('[Supabase channel warn]:', e.message);
            return () => {
                messageListeners.delete(handler);
            };
        }
    },

    /**
     * Suscribe un callback para escuchar actualizaciones de la lista de conversaciones.
     */
    subscribeToConversations: (callback) => {
        conversationListeners.add(callback);
        return () => {
            conversationListeners.delete(callback);
        };
    }
};
