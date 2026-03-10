import AsyncStorage from '@react-native-async-storage/async-storage';

const PATTERNS_KEY = '@hemly_patterns';

export const PatternService = {
    getPatterns: async () => {
        try {
            const jsonValue = await AsyncStorage.getItem(PATTERNS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        } catch (e) {
            console.error('Error reading patterns', e);
            return [];
        }
    },

    addPattern: async (pattern) => {
        try {
            const existing = await PatternService.getPatterns();
            const newPattern = {
                id: Date.now().toString(),
                createdAt: new Date().toISOString(),
                ...pattern,
            };
            const updated = [newPattern, ...existing];
            await AsyncStorage.setItem(PATTERNS_KEY, JSON.stringify(updated));
            return newPattern;
        } catch (e) {
            console.error('Error adding pattern', e);
            throw e;
        }
    },

    deletePattern: async (id) => {
        try {
            const existing = await PatternService.getPatterns();
            const updated = existing.filter(p => p.id !== id);
            await AsyncStorage.setItem(PATTERNS_KEY, JSON.stringify(updated));
        } catch (e) {
            console.error('Error deleting pattern', e);
            throw e;
        }
    }
};
