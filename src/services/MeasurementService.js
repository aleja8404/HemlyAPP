import AsyncStorage from '@react-native-async-storage/async-storage';

const MEASUREMENTS_KEY = '@hemly_measurements';

export const MeasurementService = {
    // Get all measurements
    getMeasurements: async () => {
        try {
            const jsonValue = await AsyncStorage.getItem(MEASUREMENTS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        } catch (e) {
            console.error('Error reading measurements', e);
            return [];
        }
    },

    // Get measurements for a specific client
    getMeasurementsByClient: async (clientId) => {
        try {
            const all = await MeasurementService.getMeasurements();
            return all.filter(m => m.clientId === clientId).sort((a, b) => new Date(b.date) - new Date(a.date));
        } catch (e) {
            console.error('Error getting client measurements', e);
            return [];
        }
    },

    // Add a new measurement record
    addMeasurement: async (measurement) => {
        try {
            const existing = await MeasurementService.getMeasurements();
            const newMeasurement = {
                id: Date.now().toString(),
                date: new Date().toISOString(),
                ...measurement,
            };
            const updated = [newMeasurement, ...existing];
            await AsyncStorage.setItem(MEASUREMENTS_KEY, JSON.stringify(updated));
            return newMeasurement;
        } catch (e) {
            console.error('Error adding measurement', e);
            throw e;
        }
    }
};
