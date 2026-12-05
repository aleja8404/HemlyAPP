import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

const HISTORY_KEY = 'hemly_fabric_history';
const MAX_HISTORY = 30;

export const FabricAIService = {
    // Envía la foto (base64) a la Edge Function "analyze-fabric", que llama a Claude.
    analyzeFabric: async (imageBase64, mediaType = 'image/jpeg') => {
        const { data, error } = await supabase.functions.invoke('analyze-fabric', {
            body: { imageBase64, mediaType },
        });

        if (error) {
            let message = 'No se pudo analizar la tela';
            try {
                const body = await error.context?.json?.();
                if (body?.error) message = body.error;
            } catch (_) { /* respuesta sin JSON */ }
            throw new Error(message);
        }
        return data;
    },

    getHistory: async () => {
        try {
            const raw = await AsyncStorage.getItem(HISTORY_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (_) {
            return [];
        }
    },

    saveToHistory: async (result, imageUri) => {
        const history = await FabricAIService.getHistory();
        const entry = { ...result, imageUri, id: `${Date.now()}` };
        const updated = [entry, ...history].slice(0, MAX_HISTORY);
        await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
        return updated;
    },

    clearHistory: async () => {
        await AsyncStorage.removeItem(HISTORY_KEY);
    },
};
