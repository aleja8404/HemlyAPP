import AsyncStorage from '@react-native-async-storage/async-storage';

const PAYMENTS_KEY = '@hemly_payments';

export const PaymentService = {
    getPayments: async () => {
        try {
            const jsonValue = await AsyncStorage.getItem(PAYMENTS_KEY);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        } catch (e) {
            console.error('Error reading payments', e);
            return [];
        }
    },

    addPayment: async (payment) => {
        try {
            const existing = await PaymentService.getPayments();
            const newPayment = {
                id: Date.now().toString(),
                date: new Date().toISOString(),
                ...payment,
            };
            const updated = [newPayment, ...existing];
            await AsyncStorage.setItem(PAYMENTS_KEY, JSON.stringify(updated));
            return newPayment;
        } catch (e) {
            console.error('Error adding payment', e);
            throw e;
        }
    },

    getStats: async () => {
        try {
            const payments = await PaymentService.getPayments();
            // Calculate total income (only 'Paid' or 'Advance')
            const totalIncome = payments.reduce((sum, p) => {
                if (p.status === 'Pagado' || p.status === 'Adelanto') {
                    return sum + parseFloat(p.amount || 0);
                }
                return sum;
            }, 0);

            const pendingCount = payments.filter(p => p.status === 'Pendiente').length;

            return { totalIncome, pendingCount, totalTransactions: payments.length };
        } catch (e) {
            console.error('Error getting stats', e);
            return { totalIncome: 0, pendingCount: 0, totalTransactions: 0 };
        }
    }
};
