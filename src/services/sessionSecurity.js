import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * ============================================================
 * VENCIMIENTO DE SESIÓN
 * ============================================================
 *
 * - Por inactividad: si la app no se usa durante IDLE_TIMEOUT_MS, se cierra la sesión.
 * - Duración máxima: aunque se use a diario, la sesión dura como mucho MAX_SESSION_MS.
 *
 * MAX_SESSION_MS debe coincidir con el intervalo de la función
 * private.session_is_active() en Supabase (hoy 14 días): el servidor rechaza
 * cualquier token de una sesión más antigua aunque la app no la cierre.
 */
export const IDLE_TIMEOUT_MS = 24 * 60 * 60 * 1000;      // 24 horas sin usar la app
export const MAX_SESSION_MS = 14 * 24 * 60 * 60 * 1000;  // 14 días desde el inicio de sesión

const SESSION_META_KEY = '@hemly_session_meta';

export const startSessionClock = async () => {
    const now = Date.now();
    await AsyncStorage.setItem(
        SESSION_META_KEY,
        JSON.stringify({ loginAt: now, lastActiveAt: now })
    );
};

export const touchSession = async () => {
    try {
        const raw = await AsyncStorage.getItem(SESSION_META_KEY);
        const meta = raw ? JSON.parse(raw) : { loginAt: Date.now() };
        meta.lastActiveAt = Date.now();
        await AsyncStorage.setItem(SESSION_META_KEY, JSON.stringify(meta));
    } catch {
        // Si falla, la próxima comprobación usa el último valor guardado.
    }
};

/**
 * ¿La sesión local ya venció? Las sesiones abiertas antes de esta versión
 * no tienen reloj: empiezan a contar desde ahora.
 */
export const isSessionExpired = async () => {
    try {
        const raw = await AsyncStorage.getItem(SESSION_META_KEY);
        if (!raw) {
            await startSessionClock();
            return false;
        }
        const { loginAt = 0, lastActiveAt = 0 } = JSON.parse(raw);
        const now = Date.now();
        return now - loginAt > MAX_SESSION_MS || now - lastActiveAt > IDLE_TIMEOUT_MS;
    } catch {
        return false;
    }
};

export const clearSessionClock = () => AsyncStorage.removeItem(SESSION_META_KEY);

/**
 * ============================================================
 * DATOS LOCALES POR USUARIO
 * ============================================================
 *
 * La app guarda en el teléfono clientes, pagos, moldes, etc. Si en el mismo
 * teléfono entra otra cuenta, esos datos no deben verse. Al cambiar de cuenta,
 * los datos de la anterior se apartan y se devuelven cuando ella vuelve a entrar.
 * No se borra nada: muchos de estos datos solo existen en el teléfono.
 */
const USER_DATA_KEYS = [
    '@hemly_clients',
    '@hemly_conversations',
    '@hemly_messages',
    '@hemly_measurements',
    '@hemly_orders',
    '@hemly_patterns',
    '@hemly_payments',
    '@hemly_seamstress_profile',
    '@hemly_settings',
    '@hemly_reviews',
    'hemly_fabric_history',
];
const OWNER_KEY = '@hemly_data_owner';
const vaultKey = (ownerId) => `@hemly_vault_${ownerId}`;

export const switchLocalDataOwner = async (newOwnerId) => {
    if (!newOwnerId) return;
    try {
        const currentOwner = await AsyncStorage.getItem(OWNER_KEY);
        if (currentOwner === newOwnerId) return;

        if (currentOwner) {
            // Apartar los datos de la cuenta anterior.
            const entries = await AsyncStorage.multiGet(USER_DATA_KEYS);
            const saved = Object.fromEntries(entries.filter(([, v]) => v != null));
            await AsyncStorage.setItem(vaultKey(currentOwner), JSON.stringify(saved));
            await AsyncStorage.multiRemove(USER_DATA_KEYS);
        }
        // Sin dueño previo: los datos son de antes de esta versión y se quedan
        // con la primera cuenta que entra (la persona que ya usaba la app).

        const stash = await AsyncStorage.getItem(vaultKey(newOwnerId));
        if (stash) {
            const pairs = Object.entries(JSON.parse(stash));
            if (pairs.length) await AsyncStorage.multiSet(pairs);
            await AsyncStorage.removeItem(vaultKey(newOwnerId));
        }

        await AsyncStorage.setItem(OWNER_KEY, newOwnerId);
    } catch (error) {
        if (__DEV__) console.warn('[sessionSecurity] switchLocalDataOwner:', error.message);
    }
};
