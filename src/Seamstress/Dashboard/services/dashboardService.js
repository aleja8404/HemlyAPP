import { PaymentService } from '../../../services/PaymentService';
import { ClientService } from '../../../services/ClientService';

const MONTH_NAMES_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DAY_NAMES_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/**
 * Obtiene las estadísticas reales de la base de datos (AsyncStorage)
 * para el período seleccionado (week, month, year).
 */
export const getDashboardData = async (period = 'month') => {
    try {
        const [allPayments, allClients] = await Promise.all([
            PaymentService.getPayments(),
            ClientService.getClients(),
        ]);

        const now = new Date();

        // 1. Estadísticas de Clientes
        const totalClients = allClients.length;
        let newClientsThisPeriod = 0;

        // Calcular fecha de corte según el período
        const periodStartDate = new Date(now);
        if (period === 'week') {
            periodStartDate.setDate(now.getDate() - 6);
            periodStartDate.setHours(0, 0, 0, 0);
        } else if (period === 'month') {
            periodStartDate.setMonth(now.getMonth() - 5);
            periodStartDate.setDate(1);
            periodStartDate.setHours(0, 0, 0, 0);
        } else if (period === 'year') {
            periodStartDate.setFullYear(now.getFullYear() - 3);
            periodStartDate.setMonth(0, 1);
            periodStartDate.setHours(0, 0, 0, 0);
        }

        newClientsThisPeriod = allClients.filter(c => {
            if (!c.createdAt) return false;
            const clientDate = new Date(c.createdAt);
            return clientDate >= periodStartDate;
        }).length;

        // 2. Gráfico de Ingresos por Período
        let labels = [];
        let revenueData = [];
        let periodIncome = 0;

        if (period === 'week') {
            // Últimos 7 días (del más antiguo a hoy)
            const daysMap = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(now.getDate() - i);
                d.setHours(0, 0, 0, 0);
                const dayName = DAY_NAMES_ES[d.getDay()];
                const dayNumber = d.getDate();
                daysMap.push({
                    dateObj: d,
                    label: `${dayName} ${dayNumber}`,
                    total: 0,
                });
            }

            allPayments.forEach(p => {
                const status = p.status || '';
                const isPaid = status === 'Pagado' || status === 'Adelanto';
                if (!isPaid) return;

                const pDate = new Date(p.date || Date.now());
                const pYear = pDate.getFullYear();
                const pMonth = pDate.getMonth();
                const pDay = pDate.getDate();

                const matchedDay = daysMap.find(item => {
                    const d = item.dateObj;
                    return d.getFullYear() === pYear && d.getMonth() === pMonth && d.getDate() === pDay;
                });

                if (matchedDay) {
                    const amount = parseFloat(p.amount) || 0;
                    matchedDay.total += amount;
                    periodIncome += amount;
                }
            });

            labels = daysMap.map(d => d.label);
            revenueData = daysMap.map(d => d.total);

        } else if (period === 'month') {
            // Últimos 6 meses hasta el actual
            const monthsMap = [];
            for (let i = 5; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const mIndex = d.getMonth();
                const mYear = d.getFullYear();
                monthsMap.push({
                    year: mYear,
                    month: mIndex,
                    label: MONTH_NAMES_ES[mIndex],
                    total: 0,
                });
            }

            allPayments.forEach(p => {
                const status = p.status || '';
                const isPaid = status === 'Pagado' || status === 'Adelanto';
                if (!isPaid) return;

                const pDate = new Date(p.date || Date.now());
                const pYear = pDate.getFullYear();
                const pMonth = pDate.getMonth();

                const matchedMonth = monthsMap.find(m => m.year === pYear && m.month === pMonth);
                if (matchedMonth) {
                    const amount = parseFloat(p.amount) || 0;
                    matchedMonth.total += amount;
                    periodIncome += amount;
                }
            });

            labels = monthsMap.map(m => m.label);
            revenueData = monthsMap.map(m => m.total);

        } else if (period === 'year') {
            // Últimos 4 años
            const currentYear = now.getFullYear();
            const yearsMap = [];
            for (let y = currentYear - 3; y <= currentYear; y++) {
                yearsMap.push({
                    year: y,
                    label: y.toString(),
                    total: 0,
                });
            }

            allPayments.forEach(p => {
                const status = p.status || '';
                const isPaid = status === 'Pagado' || status === 'Adelanto';
                if (!isPaid) return;

                const pDate = new Date(p.date || Date.now());
                const pYear = pDate.getFullYear();

                const matchedYear = yearsMap.find(y => y.year === pYear);
                if (matchedYear) {
                    const amount = parseFloat(p.amount) || 0;
                    matchedYear.total += amount;
                    periodIncome += amount;
                }
            });

            labels = yearsMap.map(y => y.label);
            revenueData = yearsMap.map(y => y.total);
        }

        // Ingresos históricos totales
        const totalHistoricalIncome = allPayments.reduce((sum, p) => {
            if (p.status === 'Pagado' || p.status === 'Adelanto') {
                return sum + (parseFloat(p.amount) || 0);
            }
            return sum;
        }, 0);

        // 3. Estados de Pago Reales
        const paidPayments = allPayments.filter(p => p.status === 'Pagado');
        const pendingPayments = allPayments.filter(p => p.status === 'Pendiente');
        const advancePayments = allPayments.filter(p => p.status === 'Adelanto');

        const paidAmount = paidPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        const pendingAmount = pendingPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        const advanceAmount = advancePayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        const totalAmountAll = paidAmount + pendingAmount + advanceAmount;

        const totalPaymentsCount = allPayments.length;
        const paidPercent = totalPaymentsCount > 0 ? Math.round((paidPayments.length / totalPaymentsCount) * 100) : 0;
        const pendingPercent = totalPaymentsCount > 0 ? Math.round((pendingPayments.length / totalPaymentsCount) * 100) : 0;
        const advancePercent = totalPaymentsCount > 0 ? Math.round((advancePayments.length / totalPaymentsCount) * 100) : 0;

        return {
            clients: {
                total: totalClients,
                newThisPeriod: newClientsThisPeriod,
                growth: totalClients > 0 ? 100 : 0
            },
            revenue: {
                current: periodIncome > 0 ? periodIncome : totalHistoricalIncome,
                periodTotal: periodIncome,
                labels: labels,
                data: revenueData,
                totalHistorical: totalHistoricalIncome,
            },
            payments: {
                paidCount: paidPayments.length,
                pendingCount: pendingPayments.length,
                advanceCount: advancePayments.length,
                totalCount: totalPaymentsCount,
                paidAmount,
                pendingAmount,
                advanceAmount,
                totalAmount: totalAmountAll,
                paidPercent,
                pendingPercent,
                advancePercent,
                paid: paidPercent,
                pending: pendingPercent,
                overdue: 0
            },
            projects: {
                active: allClients.length,
                pending: pendingPayments.length,
                growth: 0
            }
        };
    } catch (error) {
        console.error('Error calculando datos del dashboard:', error);
        throw error;
    }
};

/**
 * Obtiene los clientes recientes con su gasto real acumulado.
 */
export const getRecentClients = async () => {
    try {
        const [clients, payments] = await Promise.all([
            ClientService.getClients(),
            PaymentService.getPayments(),
        ]);

        return clients.slice(0, 5).map(client => {
            const clientPayments = payments.filter(p => p.clientId === client.id);
            const totalSpent = clientPayments.reduce((sum, p) => {
                if (p.status === 'Pagado' || p.status === 'Adelanto') {
                    return sum + (parseFloat(p.amount) || 0);
                }
                return sum;
            }, 0);

            return {
                id: client.id,
                name: client.name || 'Cliente sin nombre',
                email: client.email || '',
                phone: client.phone || '',
                joinDate: client.createdAt || new Date().toISOString(),
                status: client.status || 'active',
                totalOrders: clientPayments.length,
                totalSpent: totalSpent
            };
        });
    } catch (e) {
        console.error('Error obteniendo clientes recientes:', e);
        return [];
    }
};

/**
 * Obtiene las transacciones/pagos recientes.
 */
export const getRecentPayments = async () => {
    try {
        const payments = await PaymentService.getPayments();
        return payments.slice(0, 5);
    } catch (e) {
        console.error('Error obteniendo pagos recientes:', e);
        return [];
    }
};

export const getUpcomingDeadlines = async () => {
    // Retorna array vacío si no hay proyectos con fecha límite registrados
    return [];
};
