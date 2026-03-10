import AsyncStorage from '@react-native-async-storage/async-storage';

const CLIENTS_KEY = '@hemly_clients';

export const ClientService = {
    // Get all clients
    getClients: async () => {
        try {
            const jsonValue = await AsyncStorage.getItem(CLIENTS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        } catch (e) {
            console.error('Error reading clients', e);
            return [];
        }
    },

    // Add a new client
    addClient: async (client) => {
        try {
            const existingClients = await ClientService.getClients();
            const newClient = {
                id: Date.now().toString(),
                createdAt: new Date().toISOString(),
                ...client,
            };
            const updatedClients = [newClient, ...existingClients];
            await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(updatedClients));
            return newClient;
        } catch (e) {
            console.error('Error adding client', e);
            throw e;
        }
    },

    // Update a client
    updateClient: async (client) => {
        try {
            const existingClients = await ClientService.getClients();
            const updatedClients = existingClients.map((c) =>
                c.id === client.id ? { ...c, ...client } : c
            );
            await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(updatedClients));
            return client;
        } catch (e) {
            console.error('Error updating client', e);
            throw e;
        }
    },

    // Delete a client
    deleteClient: async (id) => {
        try {
            const existingClients = await ClientService.getClients();
            const updatedClients = existingClients.filter((c) => c.id !== id);
            await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(updatedClients));
        } catch (e) {
            console.error('Error deleting client', e);
            throw e;
        }
    }
};
