import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import * as Linking from 'expo-linking';
import {
    AuthMessages,
    MIN_PASSWORD_LENGTH,
    toPublicAuthError,
    isRateLimitError,
    isNetworkError,
    devLog,
} from '../utils/authErrors';

WebBrowser.maybeCompleteAuthSession();

/**
 * ============================================================
 * SUPABASE CONFIG
 * ============================================================
 *
 */

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://fowyqstgsgwxjffxuiad.supabase.co';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZvd3lxc3Rnc2d3eGpmZnh1aWFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4MDQ2MTgsImV4cCI6MjEwMDM4MDYxOH0.gkwMpr8qjXxU8zTqbdrl_mHxHp6BIiOOXkshiPWSvkQ';

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
        auth: {
            storage: AsyncStorage,
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: false,
        },
    }
);

/**
 * ============================================================
 * CIERRE DE SESIÓN EN EL SERVIDOR
 * ============================================================
 *
 * signOut llama a Supabase, que revoca la sesión y sus refresh tokens.
 * Desde ese momento el servidor rechaza también el token de acceso
 * (ver private.session_is_active() en la base de datos).
 *
 * scope 'local'  -> cierra esta sesión (este dispositivo).
 * scope 'global' -> cierra todas las sesiones de la cuenta.
 *
 * Si no hay internet, el servidor no se entera: igual borramos la sesión
 * del teléfono para que nadie pueda seguir usándola aquí.
 */
const wipeStoredSession = async () => {
    const key = supabase.auth.storageKey;
    if (!key) return;
    await AsyncStorage.multiRemove([key, `${key}-code-verifier`, `${key}-user`]);
};

export const signOutOnServer = async (scope = 'local') => {
    try {
        const { error } = await supabase.auth.signOut({ scope });
        if (!error) {
            return { success: true, serverRevoked: true };
        }
        devLog('[Supabase] signOut no llegó al servidor:', error.message);
    } catch (error) {
        devLog('[Supabase] signOut no llegó al servidor:', error?.message);
    }
    await wipeStoredSession();
    return { success: true, serverRevoked: false };
};

/**
 * Antes de iniciar sesión se descarta cualquier sesión previa guardada en
 * el teléfono (y se revoca en el servidor). Así cada inicio de sesión
 * recibe un identificador de sesión y tokens nuevos, y nunca se reutiliza
 * uno anterior.
 */
const rotateSessionBeforeSignIn = async () => {
    try {
        const { data } = await supabase.auth.getSession();
        if (data?.session) {
            await signOutOnServer('local');
        }
    } catch {
        await wipeStoredSession();
    }
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * ============================================================
 * HELPERS
 * ============================================================
 */

const cleanEmail = (email) => {
    return (email || '').trim().toLowerCase();
};

const getRoleTable = (role) => {
    return role === 'seamstress' ? 'modistas' : 'clientes';
};

const getOtherRoleTable = (role) => {
    return role === 'seamstress' ? 'clientes' : 'modistas';
};

const normalizeRole = (role) => {
    return role === 'seamstress' ? 'seamstress' : 'customer';
};

const ROLE_LABEL = { seamstress: 'modista', customer: 'cliente' };

/**
 * Un correo es de un solo rol. Si la persona eligió en pantalla un rol distinto
 * al de su cuenta, no entra: se cierra la sesión recién abierta y se le indica
 * con qué rol está registrado ese correo.
 */
const rejectWrongRole = async (requestedRole, actualRole) => {
    if (!requestedRole || normalizeRole(requestedRole) === actualRole) {
        return null;
    }
    await signOutOnServer('local');
    const actual = ROLE_LABEL[actualRole];
    const requested = ROLE_LABEL[normalizeRole(requestedRole)];
    return {
        success: false,
        wrongRole: actualRole,
        error: `Este correo ya está registrado como ${actual}. Entra eligiendo "Soy ${actual}", o usa otro correo para tu cuenta de ${requested}.`,
    };
};

/**
 * Convierte una fila de MODISTAS o CLIENTES en el objeto
 * que utiliza la aplicación.
 */
const buildProfileFromRow = ({
    row,
    role,
    authUser = null,
    fallbackEmail = '',
    fallbackFirstName = '',
    fallbackLastName = '',
    fallbackPhone = '',
    fallbackAvatar = null,
}) => {
    const normalizedRole = normalizeRole(role);

    const firstName =
        row?.nombres ||
        fallbackFirstName ||
        authUser?.user_metadata?.nombres ||
        '';

    const lastName =
        row?.apellidos ||
        fallbackLastName ||
        authUser?.user_metadata?.apellidos ||
        '';

    const email =
        row?.email ||
        fallbackEmail ||
        authUser?.email ||
        '';

    const phone =
        row?.telefono ||
        fallbackPhone ||
        authUser?.user_metadata?.telefono ||
        '';

    return {
        id: row?.id || authUser?.id || `user_${Date.now()}`,

        authUserId: authUser?.id || row?.user_id || null,

        name:
            `${firstName} ${lastName}`.trim() ||
            email.split('@')[0] ||
            'Usuario',

        firstName,
        lastName,
        email,
        phone,

        role: normalizedRole,

        address:
            row?.direccion ||
            row?.direccion_completa ||
            '',

        neighborhood:
            row?.barrio ||
            '',

        city:
            row?.ciudad ||
            'Bogotá',

        specialties:
            row?.especialidad
                ? String(row.especialidad)
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean)
                : [],

        bio:
            row?.descripcion ||
            '',

        photoUrl:
            fallbackAvatar ||
            null,

        available:
            row?.disponible ?? true,
    };
};

/**
 * Guarda el perfil que usa la aplicación.
 */
const saveLocalProfile = async (profile) => {
    if (!profile) return;

    try {
        await AsyncStorage.setItem(
            '@auth_user',
            JSON.stringify(profile)
        );
    } catch (error) {
        console.warn(
            '[Supabase] No se pudo guardar @auth_user:',
            error.message
        );
    }
};

/**
 * Busca un usuario por su auth.users.id.
 */
const findProfileByAuthId = async (authUserId) => {
    if (!authUserId) {
        return null;
    }

    try {
        const { data: seamstress, error: seamstressError } =
            await supabase
                .from('modistas')
                .select('*')
                .eq('user_id', authUserId)
                .maybeSingle();

        if (seamstressError) {
            console.warn(
                '[Supabase] Error buscando modista por user_id:',
                seamstressError.message
            );
        }

        if (seamstress) {
            return {
                row: seamstress,
                role: 'seamstress',
            };
        }

        const { data: customer, error: customerError } =
            await supabase
                .from('clientes')
                .select('*')
                .eq('user_id', authUserId)
                .maybeSingle();

        if (customerError) {
            console.warn(
                '[Supabase] Error buscando cliente por user_id:',
                customerError.message
            );
        }

        if (customer) {
            return {
                row: customer,
                role: 'customer',
            };
        }

        return null;
    } catch (error) {
        console.warn(
            '[Supabase] findProfileByAuthId:',
            error.message
        );

        return null;
    }
};

/**
 * Busca un perfil por email.
 *
 * Esto es especialmente importante para Google:
 * si el usuario ya existe, respetamos su rol actual.
 */
const findProfileByEmail = async (email, authUserId) => {
    const clean = cleanEmail(email);

    if (!clean || !authUserId) {
        return null;
    }

    // Un perfil ya vinculado a OTRA cuenta nunca se entrega por coincidir el correo.
    const isClaimable = (row) =>
        row && (!row.user_id || row.user_id === authUserId);

    try {
        const { data: seamstress, error: seamstressError } =
            await supabase
                .from('modistas')
                .select('*')
                .eq('email', clean)
                .maybeSingle();

        if (seamstressError) {
            console.warn(
                '[Supabase] Error buscando modista por email:',
                seamstressError.message
            );
        }

        if (isClaimable(seamstress)) {
            return {
                row: seamstress,
                role: 'seamstress',
            };
        }

        const { data: customer, error: customerError } =
            await supabase
                .from('clientes')
                .select('*')
                .eq('email', clean)
                .maybeSingle();

        if (customerError) {
            console.warn(
                '[Supabase] Error buscando cliente por email:',
                customerError.message
            );
        }

        if (isClaimable(customer)) {
            return {
                row: customer,
                role: 'customer',
            };
        }

        return null;
    } catch (error) {
        console.warn(
            '[Supabase] findProfileByEmail:',
            error.message
        );

        return null;
    }
};

/**
 * Actualiza user_id si encontramos un registro antiguo
 * que todavía no estaba relacionado con auth.users.
 */
const attachAuthUserToProfile = async ({
    role,
    rowId,
    authUserId,
}) => {
    if (!rowId || !authUserId) {
        return;
    }

    try {
        const table = getRoleTable(role);

        await supabase
            .from(table)
            .update({
                user_id: authUserId,
            })
            .eq('id', rowId);
    } catch (error) {
        console.warn(
            '[Supabase] No se pudo vincular user_id:',
            error.message
        );
    }
};

/**
 * Perfil de Hemly para una sesión de Supabase. Lo usa AuthContext al abrir
 * la app y cuando cambia la sesión. Devuelve null si no hay fila en
 * modistas/clientes (AuthContext arma entonces un perfil mínimo).
 */
export const resolveProfileForAuthUser = async (authUser) => {
    if (!authUser?.id) return null;

    let found = await findProfileByAuthId(authUser.id);
    if (!found) {
        found = await findProfileByEmail(authUser.email, authUser.id);
        if (found) {
            await attachAuthUserToProfile({
                role: found.role,
                rowId: found.row.id,
                authUserId: authUser.id,
            });
        }
    }
    if (!found) return null;

    const metadata = authUser.user_metadata || {};
    return buildProfileFromRow({
        row: found.row,
        role: found.role,
        authUser,
        fallbackAvatar: metadata.avatar_url || metadata.picture || null,
    });
};

/**
 * ============================================================
 * SERVICE
 * ============================================================
 */

export const SupabaseAuthService = {

    /**
     * ========================================================
     * REGISTRO NORMAL
     * ========================================================
     */
    registerUser: async ({
        email,
        password,
        firstName,
        lastName,
        phone,
        role,
        additionalData = {},
    }) => {
        try {
            const clean = cleanEmail(email);
            const normalizedRole = normalizeRole(role);

            if (!EMAIL_PATTERN.test(clean)) {
                return {
                    success: false,
                    error: 'Ingresa un correo electrónico válido.',
                };
            }

            if (!password || password.length < MIN_PASSWORD_LENGTH) {
                return {
                    success: false,
                    error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
                };
            }

            /**
             * Si el correo ya existe, Supabase lo rechaza y mostramos el
             * mismo mensaje genérico que para cualquier otro fallo.
             */
            await rotateSessionBeforeSignIn();

            /**
             * Crear usuario en Supabase Auth.
             */
            const {
                data: signUpData,
                error: signUpError,
            } = await supabase.auth.signUp({
                email: clean,
                password,
                options: {
                    data: {
                        nombres: firstName || '',
                        apellidos: lastName || '',
                        telefono: phone || '',
                        role: normalizedRole,
                    },
                },
            });

            if (signUpError) {
                return {
                    success: false,
                    error: toPublicAuthError(signUpError, AuthMessages.register),
                };
            }

            const authUser = signUpData?.user;
            const session = signUpData?.session;

            if (!authUser) {
                return {
                    success: false,
                    error: AuthMessages.register,
                };
            }

            /**
             * Si en Supabase se activa "Confirmar correo", no hay sesión hasta
             * que la persona confirme: no la dejamos entrar todavía.
             */
            if (!session) {
                return {
                    success: false,
                    needsConfirmation: true,
                    error:
                        'Te enviamos un correo para confirmar tu cuenta. Después de confirmarla, inicia sesión.',
                };
            }

            /**
             * Construir registro de Hemly.
             */
            const dbRecord = {
                nombres: firstName || '',
                apellidos: lastName || '',
                email: clean,
                telefono: phone || '',
                user_id: authUser.id,
            };

            if (normalizedRole === 'seamstress') {
                const parts = [
                    additionalData.workshopName
                        ? `[${additionalData.workshopName}]`
                        : null,

                    additionalData.address,

                    additionalData.neighborhood
                        ? `Barrio ${additionalData.neighborhood}`
                        : null,

                    additionalData.city || 'Bogotá',

                    (
                        additionalData.latitude != null &&
                        additionalData.longitude != null
                    )
                        ? `(GPS: ${Number(additionalData.latitude).toFixed(5)}, ${Number(additionalData.longitude).toFixed(5)})`
                        : null,
                ].filter(Boolean);

                dbRecord.direccion =
                    parts.join(' - ') ||
                    additionalData.address ||
                    '';

                dbRecord.especialidad =
                    additionalData.specialties
                        ? Array.isArray(
                            additionalData.specialties
                        )
                            ? additionalData.specialties.join(', ')
                            : additionalData.specialties
                        : 'Moda Femenina, Trajes, Alteraciones';

                dbRecord.descripcion =
                    additionalData.bio ||
                    (
                        additionalData.workshopName
                            ? `Taller: ${additionalData.workshopName}. Especialista en vestidos de fiesta, alta costura y arreglos a medida.`
                            : 'Especialista en vestidos de fiesta, alta costura y arreglos a medida.'
                    );

                dbRecord.disponible = true;

            } else {
                dbRecord.direccion_completa =
                    additionalData.address || '';

                dbRecord.barrio =
                    additionalData.neighborhood || '';

                dbRecord.ciudad =
                    additionalData.city || 'Bogotá';

                dbRecord.genero =
                    additionalData.gender || '';

                dbRecord.contacto_emergencia_nombre =
                    additionalData.emergencyContact?.name || '';

                dbRecord.contacto_emergencia_telefono =
                    additionalData.emergencyContact?.phone || '';

                dbRecord.contacto_emergencia_parentesco =
                    additionalData.emergencyContact?.relationship || '';
            }

            /**
             * Guardar en tabla correspondiente.
             */
            const table = getRoleTable(normalizedRole);

            const {
                data: tableData,
                error: tableError,
            } = await supabase
                .from(table)
                .insert([dbRecord])
                .select()
                .maybeSingle();

            if (tableError) {
                console.warn(
                    `[Supabase] Error insertando en ${table}:`,
                    tableError.message
                );

                /**
                 * No eliminamos el usuario Auth.
                 * Puede existir porque el registro Auth sí fue exitoso.
                 */
            }

            // La contraseña nunca se guarda en el perfil local.
            const { password: _omitPassword, ...profileExtras } = additionalData;

            const completeProfile = {
                id:
                    tableData?.id ||
                    authUser.id,

                authUserId: authUser.id,

                name:
                    `${firstName || ''} ${lastName || ''}`.trim() ||
                    clean.split('@')[0],

                firstName: firstName || '',
                lastName: lastName || '',
                email: clean,
                phone: phone || '',
                role: normalizedRole,

                ...profileExtras,

                createdAt:
                    new Date().toISOString(),
            };

            await saveLocalProfile(
                completeProfile
            );

            return {
                success: true,
                user: completeProfile,
                session,
            };

        } catch (error) {
            return {
                success: false,
                error: toPublicAuthError(error, AuthMessages.register),
            };
        }
    },

    /**
     * ========================================================
     * LOGIN NORMAL
     * ========================================================
     */
    loginUser: async ({
        email,
        password,
        role,
    }) => {
        try {
            const clean = cleanEmail(email);

            if (!clean || !password) {
                return {
                    success: false,
                    error:
                        'Ingresa tu correo y contraseña.',
                };
            }

            await rotateSessionBeforeSignIn();

            const {
                data,
                error,
            } = await supabase.auth.signInWithPassword({
                email: clean,
                password,
            });

            if (error) {
                return {
                    success: false,
                    error: toPublicAuthError(error, AuthMessages.login),
                };
            }

            const authUser = data?.user;

            if (!authUser) {
                return {
                    success: false,
                    error: AuthMessages.login,
                };
            }

            /**
             * Primero por user_id.
             */
            let profile =
                await findProfileByAuthId(
                    authUser.id
                );

            /**
             * Si no está vinculado, buscamos por email.
             */
            if (!profile) {
                profile =
                    await findProfileByEmail(clean, authUser.id);
            }

            /**
             * Si encontramos el perfil, usamos SU rol real.
             */
            if (profile) {
                const roleError = await rejectWrongRole(role, profile.role);
                if (roleError) return roleError;

                await attachAuthUserToProfile({
                    role: profile.role,
                    rowId: profile.row.id,
                    authUserId: authUser.id,
                });

                const profileData =
                    buildProfileFromRow({
                        row: profile.row,
                        role: profile.role,
                        authUser,
                        fallbackEmail: clean,
                    });

                await saveLocalProfile(
                    profileData
                );

                return {
                    success: true,
                    user: profileData,
                    session: data.session,
                };
            }

            /**
             * Si Auth existe pero no tiene perfil, usamos el rol
             * indicado desde la pantalla de login.
             */
            const normalizedRole =
                normalizeRole(role);

            const metadata =
                authUser.user_metadata || {};

            const firstName =
                metadata.nombres ||
                metadata.given_name ||
                '';

            const lastName =
                metadata.apellidos ||
                metadata.family_name ||
                '';

            const phone =
                metadata.telefono || '';

            const table =
                getRoleTable(normalizedRole);

            const newRecord = {
                nombres: firstName,
                apellidos: lastName,
                email: clean,
                telefono: phone,
                user_id: authUser.id,
            };

            if (
                normalizedRole ===
                'seamstress'
            ) {
                newRecord.direccion =
                    '';

                newRecord.especialidad =
                    'Moda Femenina, Trajes, Alteraciones';

                newRecord.descripcion =
                    'Especialista en vestidos de fiesta, alta costura y arreglos a medida.';

                newRecord.disponible =
                    true;
            } else {
                newRecord.direccion_completa =
                    '';

                newRecord.ciudad =
                    'Bogotá';
            }

            const {
                data: inserted,
                error: insertError,
            } = await supabase
                .from(table)
                .insert([newRecord])
                .select()
                .maybeSingle();

            if (insertError) {
                console.warn(
                    `[Supabase] No se pudo crear perfil en ${table}:`,
                    insertError.message
                );
            }

            const profileData =
                buildProfileFromRow({
                    row: inserted || newRecord,
                    role: normalizedRole,
                    authUser,
                    fallbackEmail: clean,
                    fallbackFirstName: firstName,
                    fallbackLastName: lastName,
                    fallbackPhone: phone,
                });

            await saveLocalProfile(
                profileData
            );

            return {
                success: true,
                user: profileData,
                session: data.session,
            };

        } catch (error) {
            return {
                success: false,
                error: toPublicAuthError(error, AuthMessages.login),
            };
        }
    },

    /**
     * ========================================================
     * GOOGLE OAUTH
     * ========================================================
     */
    loginWithGoogle: async ({
        role = 'customer',
    } = {}) => {
        try {
            devLog(
                '[Supabase Google] Iniciando OAuth...'
            );

            await rotateSessionBeforeSignIn();

            const redirectUrl = makeRedirectUri({
                scheme: 'hemlyapp',
                path: 'auth/callback',
            });

            devLog(
                '[Supabase Google] Redirect:',
                redirectUrl
            );

            const {
                data,
                error,
            } = await supabase.auth.signInWithOAuth({
                provider: 'google',

                options: {
                    redirectTo: redirectUrl,
                    skipBrowserRedirect: true,

                    queryParams: {
                        access_type: 'offline',
                        prompt: 'select_account',
                    },
                },
            });

            if (error || !data?.url) {
                return {
                    success: false,
                    error: toPublicAuthError(error, AuthMessages.google),
                };
            }

            devLog(
                '[Supabase Google] Abriendo Google...'
            );

            devLog(
                '[Supabase Google] Esperando callback:',
                redirectUrl
            );

            const result =
                await WebBrowser.openAuthSessionAsync(
                    data.url,
                    redirectUrl
                );

            devLog(
                '[Supabase Google] Resultado OAuth:',
                JSON.stringify(result)
            );

            if (result.type !== 'success' || !result.url) {
                console.warn(
                    '[Supabase Google] OAuth cancelado o sin callback:',
                    result
                );

                return {
                    success: false,
                    cancelled:
                        result.type === 'cancel',
                    error:
                        result.type === 'dismiss'
                            ? 'La ventana de Google fue cerrada.'
                            : undefined,
                };
            }

            const callbackUrl = result.url;

            devLog(
                '[Supabase Google] Callback recibido:',
                callbackUrl
            );

            /**
             * =====================================================
             * PROCESAR CALLBACK
             * =====================================================
             */

            const urlObject = new URL(callbackUrl);

            const code =
                urlObject.searchParams.get('code');

            const errorParam =
                urlObject.searchParams.get('error');

            const errorDescription =
                urlObject.searchParams.get(
                    'error_description'
                );

            if (errorParam) {
                devLog(
                    '[Supabase Google] Error OAuth:',
                    errorParam,
                    errorDescription
                );

                return {
                    success: false,
                    error: AuthMessages.google,
                };
            }

            let session = null;
            let authUser = null;

            /**
             * =====================================================
             * PKCE
             * =====================================================
             */

            if (code) {
                devLog(
                    '[Supabase Google] Código OAuth recibido. Intercambiando sesión...'
                );

                const {
                    data: sessionData,
                    error: sessionError,
                } =
                    await supabase.auth.exchangeCodeForSession(
                        code
                    );

                if (sessionError) {
                    return {
                        success: false,
                        error: toPublicAuthError(sessionError, AuthMessages.google),
                    };
                }

                session =
                    sessionData?.session;

                authUser =
                    sessionData?.user;
            }

            /**
             * =====================================================
             * FALLBACK: TOKENS
             * =====================================================
             */

            if (!authUser) {
                const hash =
                    callbackUrl.includes('#')
                        ? callbackUrl.split('#')[1]
                        : '';

                if (hash) {
                    const hashParams =
                        new URLSearchParams(hash);

                    const accessToken =
                        hashParams.get(
                            'access_token'
                        );

                    const refreshToken =
                        hashParams.get(
                            'refresh_token'
                        );

                    if (
                        accessToken &&
                        refreshToken
                    ) {
                        devLog(
                            '[Supabase Google] Tokens encontrados. Creando sesión...'
                        );

                        const {
                            data: tokenData,
                            error: tokenError,
                        } =
                            await supabase.auth.setSession({
                                access_token:
                                    accessToken,

                                refresh_token:
                                    refreshToken,
                            });

                        if (tokenError) {
                            return {
                                success: false,
                                error: toPublicAuthError(tokenError, AuthMessages.google),
                            };
                        }

                        session =
                            tokenData?.session;

                        authUser =
                            tokenData?.user;
                    }
                }
            }

            /**
             * =====================================================
             * ÚLTIMO INTENTO: SESIÓN ACTUAL
             * =====================================================
             */

            if (!authUser) {
                devLog(
                    '[Supabase Google] Consultando sesión actual...'
                );

                const {
                    data: sessionResult,
                } =
                    await supabase.auth.getSession();

                session =
                    sessionResult?.session;

                authUser =
                    session?.user || null;
            }

            if (!authUser) {
                return {
                    success: false,
                    error: AuthMessages.google,
                };
            }

            devLog(
                '[Supabase Google] Usuario autenticado:',
                authUser.email
            );

            /**
             * =====================================================
             * DATOS DE GOOGLE
             * =====================================================
             */

            const metadata =
                authUser.user_metadata || {};

            const email =
                cleanEmail(
                    authUser.email ||
                    metadata.email
                );

            if (!email) {
                return {
                    success: false,
                    error:
                        'No se pudo obtener el correo de Google.',
                };
            }

            const fullName =
                metadata.full_name ||
                metadata.name ||
                '';

            const nameParts =
                fullName
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean);

            const firstName =
                metadata.given_name ||
                nameParts[0] ||
                email.split('@')[0];

            const lastName =
                metadata.family_name ||
                nameParts
                    .slice(1)
                    .join(' ') ||
                '';

            const avatar =
                metadata.avatar_url ||
                metadata.picture ||
                null;

            /**
             * =====================================================
             * BUSCAR PERFIL EXISTENTE
             * =====================================================
             */

            let existingProfile =
                await findProfileByAuthId(
                    authUser.id
                );

            if (!existingProfile) {
                existingProfile =
                    await findProfileByEmail(
                        email,
                        authUser.id
                    );
            }

            /**
             * =====================================================
             * USUARIO EXISTENTE
             * =====================================================
             */

            if (existingProfile) {
                devLog(
                    '[Supabase Google] Usuario existente. Rol:',
                    existingProfile.role
                );

                const roleError = await rejectWrongRole(role, existingProfile.role);
                if (roleError) return roleError;

                await attachAuthUserToProfile({
                    role:
                        existingProfile.role,

                    rowId:
                        existingProfile.row.id,

                    authUserId:
                        authUser.id,
                });

                const profileData =
                    buildProfileFromRow({
                        row:
                            existingProfile.row,

                        role:
                            existingProfile.role,

                        authUser,

                        fallbackEmail:
                            email,

                        fallbackFirstName:
                            firstName,

                        fallbackLastName:
                            lastName,

                        fallbackAvatar:
                            avatar,
                    });

                await saveLocalProfile(
                    profileData
                );

                return {
                    success: true,
                    user: profileData,
                    session,
                    isNewUser: false,
                };
            }

            /**
             * =====================================================
             * USUARIO NUEVO
             * =====================================================
             */

            const normalizedRole =
                normalizeRole(role);

            const table =
                getRoleTable(
                    normalizedRole
                );

            devLog(
                '[Supabase Google] Usuario nuevo. Rol:',
                normalizedRole
            );

            const newRecord = {
                nombres:
                    firstName,

                apellidos:
                    lastName,

                email:
                    email,

                telefono:
                    '',

                user_id:
                    authUser.id,
            };

            if (
                normalizedRole ===
                'seamstress'
            ) {
                newRecord.direccion =
                    'Bogotá';

                newRecord.especialidad =
                    'Moda Femenina, Trajes, Alteraciones';

                newRecord.descripcion =
                    'Especialista en vestidos de fiesta, alta costura y arreglos a medida.';

                newRecord.disponible =
                    true;
            } else {
                newRecord.direccion_completa =
                    'Bogotá';

                newRecord.ciudad =
                    'Bogotá';
            }

            const {
                data: insertedProfile,
                error: insertError,
            } =
                await supabase
                    .from(table)
                    .insert([
                        newRecord,
                    ])
                    .select()
                    .maybeSingle();

            if (insertError) {
                console.warn(
                    `[Supabase Google] Error creando perfil en ${table}:`,
                    insertError.message
                );
            }

            const profileData =
                buildProfileFromRow({
                    row:
                        insertedProfile ||
                        newRecord,

                    role:
                        normalizedRole,

                    authUser,

                    fallbackEmail:
                        email,

                    fallbackFirstName:
                        firstName,

                    fallbackLastName:
                        lastName,

                    fallbackAvatar:
                        avatar,
                });

            await saveLocalProfile(
                profileData
            );

            return {
                success: true,
                user: profileData,
                session,
                isNewUser: true,
            };

        } catch (error) {
            return {
                success: false,
                error: toPublicAuthError(error, AuthMessages.google),
            };
        }
    },


    /**
     * ========================================================
     * SINCRONIZAR PERFIL
     * ========================================================
     */
    syncProfileToSupabase: async (
        profileData
    ) => {
        try {
            if (!profileData?.email) {
                return;
            }

            const clean =
                cleanEmail(
                    profileData.email
                );

            const role =
                normalizeRole(
                    profileData.role
                );

            const table =
                getRoleTable(role);

            const record = {
                nombres:
                    profileData.firstName ||
                    profileData.name
                        ?.split(' ')[0] ||
                    '',

                apellidos:
                    profileData.lastName ||
                    profileData.name
                        ?.split(' ')
                        .slice(1)
                        .join(' ') ||
                    '',

                email:
                    clean,

                telefono:
                    profileData.phone ||
                    '',
            };

            if (
                profileData.authUserId
            ) {
                record.user_id =
                    profileData.authUserId;
            }

            if (
                role ===
                'seamstress'
            ) {
                const parts = [
                    profileData.workshopName
                        ? `[${profileData.workshopName}]`
                        : null,

                    profileData.address,

                    profileData.neighborhood
                        ? `Barrio ${profileData.neighborhood}`
                        : null,

                    profileData.city ||
                    'Bogotá',

                    (
                        profileData.latitude != null &&
                        profileData.longitude != null
                    )
                        ? `(GPS: ${Number(profileData.latitude).toFixed(5)}, ${Number(profileData.longitude).toFixed(5)})`
                        : null,
                ].filter(Boolean);

                record.direccion =
                    parts.join(' - ') ||
                    profileData.address ||
                    '';

                if (
                    profileData.specialties
                ) {
                    record.especialidad =
                        Array.isArray(
                            profileData.specialties
                        )
                            ? profileData.specialties.join(', ')
                            : profileData.specialties;
                }

                if (
                    profileData.bio
                ) {
                    record.descripcion =
                        profileData.bio;
                }

                record.disponible =
                    true;

            } else {
                record.direccion_completa =
                    profileData.address ||
                    '';

                if (
                    profileData.neighborhood
                ) {
                    record.barrio =
                        profileData.neighborhood;
                }

                if (
                    profileData.city
                ) {
                    record.ciudad =
                        profileData.city;
                }
            }

            const {
                data: existing,
            } =
                await supabase
                    .from(table)
                    .select('id')
                    .eq('email', clean)
                    .maybeSingle();

            if (existing?.id) {
                await supabase
                    .from(table)
                    .update(record)
                    .eq('id', existing.id);
            } else {
                await supabase
                    .from(table)
                    .insert([
                        record,
                    ]);
            }

            devLog(
                `[Supabase] Perfil sincronizado en ${table}`
            );

        } catch (error) {
            console.warn(
                '[Supabase syncProfileToSupabase]:',
                error.message
            );
        }
    },

    /**
     * ========================================================
     * RECUPERACIÓN DE CONTRASEÑA
     * ========================================================
     *
     * Paso 1: enviar un código de un solo uso al correo.
     *
     * - Solo por correo. Antes se buscaba el correo a partir del teléfono,
     *   lo que exigía leer las tablas sin sesión y mostraba el correo
     *   de la cuenta a quien escribiera un teléfono ajeno.
     * - La respuesta es la misma exista o no la cuenta.
     * - shouldCreateUser: false: este paso nunca crea cuentas nuevas.
     * - El código sirve una sola vez y vence según "Email OTP Expiration"
     *   en Supabase (Authentication → Sign In / Providers → Email).
     */
    sendRecoveryCode: async ({
        input,
    }) => {
        const email = cleanEmail(input);

        if (!EMAIL_PATTERN.test(email)) {
            return {
                success: false,
                error: 'Escribe el correo con el que te registraste.',
            };
        }

        try {
            const { error } =
                await supabase.auth.signInWithOtp({
                    email,
                    options: {
                        shouldCreateUser: false,
                    },
                });

            if (error && (isRateLimitError(error) || isNetworkError(error))) {
                return {
                    success: false,
                    error: toPublicAuthError(error),
                };
            }

            // Cualquier otro error (p. ej. el correo no existe) se oculta.
            devLog('[Supabase] sendRecoveryCode:', error?.message || 'ok');

            return {
                success: true,
                method: 'email',
                destination: email,
                email,
                message: AuthMessages.recoverySent,
            };

        } catch (error) {
            return {
                success: false,
                error: toPublicAuthError(error),
            };
        }
    },

    /**
     * Paso 2: verificar el código. Supabase lo invalida al usarlo.
     * Abre una sesión temporal solo para poder cambiar la contraseña
     * (AuthContext no deja entrar a la app mientras dura la recuperación).
     */
    verifyRecoveryCode: async ({
        destination,
        token,
    }) => {
        const code = (token || '').replace(/\D/g, '');

        if (code.length < 6) {
            return {
                success: false,
                error: 'Escribe los 6 dígitos del código.',
            };
        }

        try {
            const { data, error } =
                await supabase.auth.verifyOtp({
                    email: cleanEmail(destination),
                    token: code,
                    type: 'email',
                });

            if (error || !data?.session) {
                return {
                    success: false,
                    error: isRateLimitError(error) || isNetworkError(error)
                        ? toPublicAuthError(error)
                        : AuthMessages.recoveryCode,
                };
            }

            return {
                success: true,
            };

        } catch (error) {
            return {
                success: false,
                error: toPublicAuthError(error, AuthMessages.recoveryCode),
            };
        }
    },

    /**
     * Paso 3: guardar la contraseña nueva y cerrar TODAS las sesiones
     * de la cuenta (incluida la temporal), para que quien tuviera la
     * contraseña anterior quede fuera. Después se inicia sesión de nuevo.
     */
    updateAccountPassword: async ({
        newPassword,
    }) => {
        if (
            !newPassword ||
            newPassword.length < MIN_PASSWORD_LENGTH
        ) {
            return {
                success: false,
                error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
            };
        }

        try {
            const { error } =
                await supabase.auth.updateUser({
                    password: newPassword,
                });

            if (error) {
                return {
                    success: false,
                    error: toPublicAuthError(error, AuthMessages.passwordUpdate),
                };
            }

            await signOutOnServer('global');

            return {
                success: true,
            };

        } catch (error) {
            return {
                success: false,
                error: toPublicAuthError(error, AuthMessages.passwordUpdate),
            };
        }
    },

    /**
     * Si la persona abandona la recuperación después del paso 2,
     * se cierra la sesión temporal.
     */
    cancelRecovery: async () => {
        const { data } = await supabase.auth.getSession();
        if (data?.session) {
            await signOutOnServer('local');
        }
    },

    /**
     * ========================================================
     * OBTENER SESIÓN ACTUAL
     * ========================================================
     */
    getCurrentSession: async () => {
        try {
            const {
                data,
                error,
            } =
                await supabase.auth.getSession();

            if (error) {
                return {
                    success: false,
                    error: AuthMessages.generic,
                };
            }

            return {
                success: true,
                session:
                    data?.session || null,
            };

        } catch {
            return {
                success: false,
                error: AuthMessages.generic,
            };
        }
    },

    /**
     * ========================================================
     * CERRAR SESIÓN (en el servidor)
     * ========================================================
     *
     * Revoca en Supabase la sesión de este dispositivo. Los datos
     * locales se limpian en AuthContext.logout.
     */
    logout: async () => {
        const result = await signOutOnServer('local');

        await AsyncStorage.multiRemove([
            '@auth_user',
            '@hemly_seamstress_profile',
        ]);

        return result;
    },
};
