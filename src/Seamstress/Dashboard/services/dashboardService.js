// Servicio para obtener datos de la dashboard
// En una aplicación real, estos datos vendrían de una API

export const getDashboardData = async (period = 'month') => {
    // Simular delay de red
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const periodData = {
        week: {
            clients: {
                total: 45,
                newThisPeriod: 3,
                active: 32,
                inactive: 13,
                growth: 8
            },
            revenue: {
                current: 5500,
                previous: 5000,
                growth: 10,
                labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
                data: [800, 1200, 900, 1500, 1100, 600, 400]
            },
            payments: {
                paid: 65,
                pending: 25,
                overdue: 10,
                total: 100
            },
            projects: {
                active: 8,
                completed: 12,
                pending: 5,
                growth: -3
            }
        },
        month: {
            clients: {
                total: 45,
                newThisPeriod: 8,
                active: 32,
                inactive: 13,
                growth: 12
            },
            revenue: {
                current: 25000,
                previous: 22000,
                growth: 14,
                labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun'],
                data: [12000, 15000, 18000, 14000, 22000, 25000]
            },
            payments: {
                paid: 65,
                pending: 25,
                overdue: 10,
                total: 100
            },
            projects: {
                active: 15,
                completed: 28,
                pending: 8,
                growth: 5
            }
        },
        year: {
            clients: {
                total: 45,
                newThisPeriod: 45,
                active: 32,
                inactive: 13,
                growth: 25
            },
            revenue: {
                current: 180000,
                previous: 150000,
                growth: 20,
                labels: ['2019', '2020', '2021', '2022', '2023', '2024'],
                data: [80000, 95000, 110000, 125000, 150000, 180000]
            },
            payments: {
                paid: 70,
                pending: 20,
                overdue: 10,
                total: 100
            },
            projects: {
                active: 25,
                completed: 180,
                pending: 15,
                growth: 15
            }
        }
    };

    return periodData[period] || periodData.month;
};

export const getRecentClients = async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return [
        {
            id: 1,
            name: 'María García',
            email: 'maria@email.com',
            phone: '+1234567890',
            joinDate: '2024-06-15',
            status: 'active',
            totalOrders: 3,
            totalSpent: 2500
        },
        {
            id: 2,
            name: 'Ana López',
            email: 'ana@email.com',
            phone: '+1234567891',
            joinDate: '2024-06-10',
            status: 'active',
            totalOrders: 1,
            totalSpent: 800
        },
        {
            id: 3,
            name: 'Carmen Rodríguez',
            email: 'carmen@email.com',
            phone: '+1234567892',
            joinDate: '2024-06-05',
            status: 'pending',
            totalOrders: 0,
            totalSpent: 0
        }
    ];
};

export const getUpcomingDeadlines = async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return [
        {
            id: 1,
            clientName: 'María García',
            project: 'Vestido de gala',
            deadline: '2024-06-20',
            status: 'urgent',
            progress: 75
        },
        {
            id: 2,
            clientName: 'Ana López',
            project: 'Traje de negocio',
            deadline: '2024-06-22',
            status: 'normal',
            progress: 50
        },
        {
            id: 3,
            clientName: 'Carmen Rodríguez',
            project: 'Blusa de seda',
            deadline: '2024-06-25',
            status: 'normal',
            progress: 30
        }
    ];
};

export const getFinancialSummary = async () => {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    return {
        totalRevenue: 25000,
        totalExpenses: 8000,
        netProfit: 17000,
        profitMargin: 68,
        averageOrderValue: 1250,
        pendingPayments: 5000,
        overduePayments: 2000
    };
};
