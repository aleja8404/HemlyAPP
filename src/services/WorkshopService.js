import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { supabase } from './supabaseClient';

/**
 * Talleres (modistas) para el mapa, el inicio del cliente y el perfil.
 *
 * Solo datos reales de Supabase:
 * - Una modista sin coordenadas NO se pone en el mapa (antes se inventaba un
 *   punto cerca del cliente).
 * - Sin la ubicación del cliente NO se muestran distancias.
 * - Sin teléfono no se ofrece llamar (antes se usaba un número de ejemplo).
 */

const COLUMNS = 'id, nombres, apellidos, email, telefono, direccion, especialidad, descripcion, disponible';

// Centro de Bogotá: solo para encuadrar el mapa cuando no hay ningún punto.
export const DEFAULT_CENTER = { latitude: 4.6533, longitude: -74.0836 };

// Ubicaciones que el emulador de Android (sede de Google) y el simulador de iPhone
// (San Francisco) dan por defecto. Un registro hecho desde ellos no es una
// ubicación real: se trata como "sin ubicación".
const SIMULATOR_DEFAULTS = [
    { latitude: 37.422, longitude: -122.084 },
    { latitude: 37.785834, longitude: -122.406417 },
];
const isSimulatorDefault = (lat, lon) =>
    SIMULATOR_DEFAULTS.some((p) => Math.abs(p.latitude - lat) < 0.001 && Math.abs(p.longitude - lon) < 0.001);

const isValidCoordinates = (lat, lon) =>
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 && lat <= 90 &&
    lon >= -180 && lon <= 180 &&
    !(lat === 0 && lon === 0) &&
    !isSimulatorDefault(lat, lon);

export const distanceKm = (from, to) => {
    if (!from || !to) return null;
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(to.latitude - from.latitude);
    const dLon = toRad(to.longitude - from.longitude);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(from.latitude)) * Math.cos(toRad(to.latitude)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const formatDistance = (km) => {
    if (km == null) return null;
    if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
    if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
    return `${Math.round(km)} km`;
};

/**
 * La dirección se guarda al registrarse como:
 * "[Nombre del taller] - Calle 1 # 2-3 - Barrio X - Bogotá - (GPS: 4.65000, -74.06000)"
 */
const parseDireccion = (direccion) => {
    const raw = (direccion || '').trim();
    if (!raw) return { workshopName: null, address: null, coords: null };

    let coords = null;
    const gps = raw.match(/GPS:\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
    if (gps) {
        const lat = parseFloat(gps[1]);
        const lon = parseFloat(gps[2]);
        if (isValidCoordinates(lat, lon)) coords = { latitude: lat, longitude: lon };
    }

    const bracket = raw.match(/\[([^\]]+)\]/);
    const workshopName = bracket ? bracket[1].trim() : null;

    const address = raw
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\(?\s*GPS:[^)]*\)?/g, '')
        .split(' - ')
        .map((part) => part.trim())
        .filter(Boolean)
        .join(', ')
        .replace(/^[,\s-]+|[,\s-]+$/g, '');

    return { workshopName, address: address || null, coords };
};

const splitSpecialties = (text) =>
    String(text || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

export const toWorkshop = (row, origin = null) => {
    const { workshopName, address, coords } = parseDireccion(row.direccion);
    const km = coords && origin ? distanceKm(origin, coords) : null;
    const name = `${row.nombres || ''} ${row.apellidos || ''}`.trim() || workshopName || 'Modista';
    const specialties = splitSpecialties(row.especialidad);
    const phone = (row.telefono || '').trim() || null;

    return {
        id: String(row.id),
        name,
        workshopName,
        email: row.email || '',
        phone,
        address,
        specialties,
        specialty: specialties.join(', '),
        description: (row.descripcion || '').trim() || null,
        available: row.disponible !== false,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        hasLocation: !!coords,
        distanceKm: km,
        distanceText: formatDistance(km),
    };
};

/** Primero las más cercanas; luego las que están en el mapa; al final las que no tienen ubicación. */
const byProximity = (a, b) => {
    if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
    if (a.distanceKm != null) return -1;
    if (b.distanceKm != null) return 1;
    if (a.hasLocation !== b.hasLocation) return a.hasLocation ? -1 : 1;
    return a.name.localeCompare(b.name, 'es');
};

export const WorkshopService = {
    /** Lanza el error si Supabase falla, para que la pantalla muestre "reintentar". */
    async list(origin = null) {
        const { data, error } = await supabase.from('modistas').select(COLUMNS);
        if (error) throw error;
        return (data || []).map((row) => toWorkshop(row, origin)).sort(byProximity);
    },

    async getById(id, origin = null) {
        if (!id) return null;
        const { data, error } = await supabase
            .from('modistas')
            .select(COLUMNS)
            .eq('id', id)
            .maybeSingle();
        if (error) throw error;
        return data ? toWorkshop(data, origin) : null;
    },

    /**
     * Ubicación del cliente o null (sin permiso, sin GPS, o un navegador que no
     * la permite). Nunca devuelve una ubicación inventada.
     * ask = false solo usa el permiso si ya fue concedido.
     */
    async getUserPosition({ ask = true } = {}) {
        try {
            if (Platform.OS === 'web') {
                if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
                if (typeof window !== 'undefined' && window.isSecureContext === false) return null;
                return await new Promise((resolve) => {
                    navigator.geolocation.getCurrentPosition(
                        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
                        () => resolve(null),
                        { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
                    );
                });
            }

            const permission = ask
                ? await Location.requestForegroundPermissionsAsync()
                : await Location.getForegroundPermissionsAsync();
            if (permission.status !== 'granted') return null;

            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            const { latitude, longitude } = pos?.coords || {};
            return isValidCoordinates(latitude, longitude) ? { latitude, longitude } : null;
        } catch {
            return null;
        }
    },

    /** ¿El navegador puede pedir la ubicación? (Safari la bloquea en http://). */
    canLocateOnWeb() {
        if (Platform.OS !== 'web') return true;
        return typeof window !== 'undefined' && window.isSecureContext !== false && !!navigator?.geolocation;
    },

    directionsUrl(workshop) {
        if (!workshop?.hasLocation) return null;
        return `https://www.google.com/maps/dir/?api=1&destination=${workshop.latitude},${workshop.longitude}`;
    },

    phoneUrl(workshop) {
        if (!workshop?.phone) return null;
        return `tel:${workshop.phone.replace(/[^\d+]/g, '')}`;
    },
};
