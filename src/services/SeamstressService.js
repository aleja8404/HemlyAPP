import { WorkshopService } from './WorkshopService';

export const SeamstressService = {
    /**
     * Modistas reales de Supabase, las más cercanas primero.
     * Usa la ubicación del cliente solo si ya dio permiso (no lo pide aquí).
     */
    getNearbySeamstresses: async (customerLocation = null) => {
        try {
            const origin = customerLocation || (await WorkshopService.getUserPosition({ ask: false }));
            const workshops = await WorkshopService.list(origin);
            return workshops.map((w) => ({
                ...w,
                // Lo que muestra el inicio debajo del nombre: distancia real o, si no
                // la hay, dónde está el taller.
                distance:
                    w.distanceText ||
                    (w.address ? w.address.split(',')[0] : 'Sin dirección registrada'),
                hasGps: w.hasLocation,
            }));
        } catch (e) {
            if (__DEV__) console.warn('Error cargando modistas:', e?.message);
            return [];
        }
    },
};
