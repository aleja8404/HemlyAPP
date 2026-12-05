import React, {
    createContext,
    useState,
    useEffect,
    useContext,
    useRef,
} from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
    supabase,
    SupabaseAuthService,
    resolveProfileForAuthUser,
    signOutOnServer,
} from '../services/supabaseClient';
import {
    startSessionClock,
    touchSession,
    isSessionExpired,
    clearSessionClock,
    switchLocalDataOwner,
} from '../services/sessionSecurity';
import { AuthMessages, isNetworkError, devLog } from '../utils/authErrors';
import { Alert } from '../utils/Alert';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

// Marca que hay una recuperación de contraseña a medias (código verificado,
// contraseña aún sin cambiar). Esa sesión temporal nunca da acceso a la app.
const RECOVERY_PENDING_KEY = '@hemly_recovery_pending';

/**
 * ¿El servidor reconoce todavía esta sesión? (existe, no fue cerrada y no
 * pasó de 14 días). Sin internet se da por buena para poder trabajar offline;
 * el servidor igual rechaza los datos si ya no es válida.
 */
const serverSessionIsValid = async () => {
    try {
        const { data, error } = await supabase.rpc('current_session_valid');
        if (error) {
            return isNetworkError(error);
        }
        return data === true;
    } catch (error) {
        return isNetworkError(error);
    }
};

/**
 * ============================================================
 * AUTH PROVIDER
 * ============================================================
 */
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const userRef = useRef(null);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    /**
     * Guarda el perfil en el teléfono (y el perfil antiguo de modista
     * que todavía leen algunas pantallas).
     */
    const saveLocalUser = async (profile) => {
        if (!profile) return;

        // Versiones anteriores guardaban la contraseña aquí: se descarta siempre.
        const { password, ...userData } = profile;

        try {
            await AsyncStorage.setItem('@auth_user', JSON.stringify(userData));

            if (userData.role === 'seamstress') {
                const profileData = {
                    id: userData.id,
                    authUserId: userData.authUserId || null,
                    name:
                        userData.name ||
                        `${userData.firstName || ''} ${userData.lastName || ''}`.trim() ||
                        userData.email?.split('@')[0] ||
                        'Usuario',
                    email: userData.email,
                    phone: userData.phone || '',
                    specialties: userData.specialties || ['Moda Femenina', 'Trajes', 'Alteraciones'],
                    experience: userData.experience || '5 años',
                    rating: userData.rating || 4.8,
                    bio:
                        userData.bio ||
                        'Especialista en vestidos de fiesta, alta costura y arreglos a medida.',
                    avatar: userData.photoUrl || null,
                    address: userData.address || 'Bogotá',
                    updatedAt: new Date().toISOString(),
                };

                await AsyncStorage.setItem(
                    '@hemly_seamstress_profile',
                    JSON.stringify(profileData)
                );
            }
        } catch (error) {
            devLog('[AuthContext] Error guardando usuario:', error.message);
        }
    };

    const clearLocalUser = async () => {
        try {
            await AsyncStorage.multiRemove(['@auth_user', '@hemly_seamstress_profile']);
            await clearSessionClock();
        } catch (error) {
            devLog('[AuthContext] Error limpiando datos locales:', error.message);
        }
    };

    /**
     * Deja entrar a una cuenta: aparta los datos locales de otra cuenta
     * que hubiera usado este teléfono, guarda el perfil y, si es un inicio
     * de sesión nuevo, arranca el reloj de vencimiento.
     */
    const enterApp = async (profile, { freshLogin = false, activate = true } = {}) => {
        await switchLocalDataOwner(profile.authUserId || profile.id);
        if (freshLogin) {
            await startSessionClock();
        }
        await saveLocalUser(profile);
        if (activate) {
            setUser(profile);
        }
    };

    /**
     * Perfil de Hemly para una sesión de Supabase.
     */
    const profileFor = async (authUser) => {
        const fromDatabase = await resolveProfileForAuthUser(authUser);
        if (fromDatabase) return fromDatabase;

        // Hay cuenta pero aún no fila en clientes/modistas: usamos lo guardado
        // en el teléfono si es de este mismo usuario, o un perfil mínimo.
        try {
            const stored = await AsyncStorage.getItem('@auth_user');
            const storedUser = stored ? JSON.parse(stored) : null;
            if (
                storedUser?.email &&
                storedUser.email.toLowerCase() === authUser.email?.toLowerCase()
            ) {
                const { password, ...storedProfile } = storedUser;
                return {
                    ...storedProfile,
                    id: storedUser.id || authUser.id,
                    authUserId: authUser.id,
                    email: authUser.email,
                };
            }
        } catch {
            // Perfil guardado ilegible: seguimos con el perfil mínimo.
        }

        const metadataRole =
            authUser.user_metadata?.role === 'seamstress' ? 'seamstress' : 'customer';
        return buildFallbackProfile(authUser, metadataRole);
    };

    /**
     * Cierra la sesión porque venció (inactividad, duración máxima o el
     * servidor ya no la reconoce).
     */
    const expireSession = async ({ notify }) => {
        await signOutOnServer('local');
        await clearLocalUser();
        setUser(null);
        if (notify) {
            Alert.alert('Sesión vencida', AuthMessages.sessionExpired);
        }
    };

    /**
     * ========================================================
     * AL ABRIR LA APP
     * ========================================================
     */
    useEffect(() => {
        let mounted = true;

        const initializeAuth = async () => {
            try {
                const { data } = await supabase.auth.getSession();
                const session = data?.session;

                if (!session?.user) {
                    await clearLocalUser();
                    await AsyncStorage.removeItem(RECOVERY_PENDING_KEY);
                    if (mounted) setUser(null);
                    return;
                }

                // Una recuperación de contraseña quedó a medias: esa sesión
                // temporal se cierra y hay que entrar con contraseña.
                if (await AsyncStorage.getItem(RECOVERY_PENDING_KEY)) {
                    await signOutOnServer('local');
                    await AsyncStorage.removeItem(RECOVERY_PENDING_KEY);
                    await clearLocalUser();
                    if (mounted) setUser(null);
                    return;
                }

                if ((await isSessionExpired()) || !(await serverSessionIsValid())) {
                    await expireSession({ notify: false });
                    return;
                }

                await touchSession();

                const profile = await profileFor(session.user);
                if (mounted) {
                    await enterApp(profile);
                }
            } catch (error) {
                devLog('[AuthContext] Error inicializando autenticación:', error?.message);
                if (mounted) setUser(null);
            } finally {
                if (mounted) setLoading(false);
            }
        };

        initializeAuth();

        // Solo reaccionamos al cierre de sesión (manual, por vencimiento o
        // porque Supabase no pudo renovar el token). Los inicios de sesión
        // los maneja cada flujo (login, Google, registro) de forma explícita.
        // No se llama a Supabase dentro del callback (puede bloquearse).
        const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
            devLog('[AuthContext] Auth event:', event);
            if (!mounted || event !== 'SIGNED_OUT') return;
            setTimeout(async () => {
                await clearLocalUser();
                if (mounted) setUser(null);
            }, 0);
        });

        return () => {
            mounted = false;
            authListener?.subscription?.unsubscribe();
        };
    }, []);

    /**
     * ========================================================
     * AL VOLVER A LA APP / AL SALIR DE ELLA
     * ========================================================
     */
    useEffect(() => {
        const subscription = AppState.addEventListener('change', async (state) => {
            // En el teléfono, el token solo se renueva con la app en primer plano.
            if (Platform.OS !== 'web') {
                if (state === 'active') supabase.auth.startAutoRefresh();
                else supabase.auth.stopAutoRefresh();
            }

            if (!userRef.current) return;

            if (state === 'active') {
                if ((await isSessionExpired()) || !(await serverSessionIsValid())) {
                    await expireSession({ notify: true });
                    return;
                }
            }
            await touchSession();
        });

        return () => subscription.remove();
    }, []);

    /**
     * ========================================================
     * INICIAR SESIÓN
     * ========================================================
     */
    const login = async (userData) => {
        const result = await SupabaseAuthService.loginUser({
            email: userData.email,
            password: userData.password,
            role: userData.role,
        });

        if (!result?.success || !result.user) {
            return {
                success: false,
                wrongRole: result?.wrongRole,
                error: result?.error || AuthMessages.login,
            };
        }

        await AsyncStorage.removeItem(RECOVERY_PENDING_KEY);
        await enterApp(result.user, { freshLogin: true });
        return { success: true, user: result.user };
    };

    const loginWithGoogle = async (role = 'customer') => {
        // Si la cuenta ya existe con el otro rol, SupabaseAuthService no la
        // deja entrar y devuelve wrongRole (un correo = un solo rol).
        const result = await SupabaseAuthService.loginWithGoogle({ role });

        if (result?.cancelled) {
            return { success: false, cancelled: true };
        }
        if (!result?.success || !result.user) {
            return {
                success: false,
                wrongRole: result?.wrongRole,
                error: result?.error || AuthMessages.google,
            };
        }

        await AsyncStorage.removeItem(RECOVERY_PENDING_KEY);
        await enterApp(result.user, { freshLogin: true });
        return { ...result, success: true, user: result.user };
    };

    /**
     * ========================================================
     * REGISTRO
     * ========================================================
     * autoSetUser = false deja la sesión lista pero no entra a la app
     * hasta llamar a completeAuth (la pantalla muestra antes un aviso).
     */
    const register = async (userData, autoSetUser = true) => {
        const result = await SupabaseAuthService.registerUser({
            email: userData.email,
            password: userData.password,
            firstName: userData.firstName,
            lastName: userData.lastName,
            phone: userData.phone,
            role: userData.role,
            additionalData: userData,
        });

        if (!result?.success || !result.user) {
            return {
                success: false,
                needsConfirmation: !!result?.needsConfirmation,
                error: result?.error || AuthMessages.register,
            };
        }

        // Nunca se guarda la contraseña junto al perfil.
        const { password, ...safeUser } = result.user;

        await enterApp(safeUser, { freshLogin: true, activate: autoSetUser });
        return { success: true, user: safeUser };
    };

    const completeAuth = async (userData) => {
        if (!userData) return;
        const { password, ...safeUser } = userData;
        await saveLocalUser(safeUser);
        setUser(safeUser);
    };

    /**
     * ========================================================
     * CERRAR SESIÓN (revoca la sesión en el servidor)
     * ========================================================
     */
    const logout = async () => {
        try {
            await SupabaseAuthService.logout();
        } finally {
            await clearLocalUser();
            setUser(null);
        }
    };

    /**
     * ========================================================
     * RECUPERAR CONTRASEÑA
     * ========================================================
     */
    const sendRecoveryCode = ({ input }) =>
        SupabaseAuthService.sendRecoveryCode({ input });

    const verifyRecoveryCode = async ({ destination, token, method }) => {
        const result = await SupabaseAuthService.verifyRecoveryCode({
            destination,
            token,
            method,
        });
        if (result?.success) {
            await AsyncStorage.setItem(RECOVERY_PENDING_KEY, '1');
        }
        return result;
    };

    const updateAccountPassword = async ({ newPassword }) => {
        const result = await SupabaseAuthService.updateAccountPassword({ newPassword });
        if (result?.success) {
            await AsyncStorage.removeItem(RECOVERY_PENDING_KEY);
            await clearLocalUser();
            setUser(null);
        }
        return result;
    };

    const cancelRecovery = async () => {
        if (!(await AsyncStorage.getItem(RECOVERY_PENDING_KEY))) return;
        await SupabaseAuthService.cancelRecovery();
        await AsyncStorage.removeItem(RECOVERY_PENDING_KEY);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,

                login,
                logout,
                register,
                completeAuth,
                loginWithGoogle,

                sendRecoveryCode,
                verifyRecoveryCode,
                updateAccountPassword,
                cancelRecovery,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

/**
 * Perfil mínimo cuando existe la cuenta pero todavía no hay fila
 * en clientes/modistas.
 */
const buildFallbackProfile = (authUser, role) => {
    const metadata = authUser?.user_metadata || {};
    const email = authUser?.email || '';
    const firstName =
        metadata.nombres || metadata.given_name || email.split('@')[0] || 'Usuario';
    const lastName = metadata.apellidos || metadata.family_name || '';

    return {
        id: authUser?.id,
        authUserId: authUser?.id,
        name: `${firstName} ${lastName}`.trim(),
        firstName,
        lastName,
        email,
        phone: metadata.telefono || '',
        role,
        address: '',
        city: 'Bogotá',
        specialties: role === 'seamstress' ? ['Moda Femenina', 'Trajes', 'Alteraciones'] : [],
        bio: '',
        photoUrl: metadata.avatar_url || metadata.picture || null,
    };
};
