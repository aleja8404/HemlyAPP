import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import * as Linking from 'expo-linking';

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
const findProfileByEmail = async (email) => {
    const clean = cleanEmail(email);

    if (!clean) {
        return null;
    }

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
                .eq('email', clean)
                .maybeSingle();

        if (customerError) {
            console.warn(
                '[Supabase] Error buscando cliente por email:',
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

            if (!clean) {
                return {
                    success: false,
                    error: 'Ingresa un correo electrónico válido.',
                };
            }

            console.log(
                '[Supabase] Registrando:',
                clean,
                normalizedRole
            );

            /**
             * Primero comprobamos las tablas de Hemly.
             */
            const existingProfile =
                await findProfileByEmail(clean);

            if (existingProfile) {
                return {
                    success: false,
                    alreadyRegistered: true,
                    error:
                        'Este correo electrónico ya se encuentra registrado en Hemly. Por favor inicia sesión.',
                };
            }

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
                console.warn(
                    '[Supabase Auth signUp]:',
                    signUpError.message
                );

                return {
                    success: false,
                    error: signUpError.message,
                };
            }

            const authUser = signUpData?.user;
            const session = signUpData?.session;

            if (!authUser) {
                return {
                    success: false,
                    error:
                        'Supabase no pudo crear el usuario.',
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

                ...additionalData,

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
            console.error(
                '[Supabase registerUser]:',
                error
            );

            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo completar el registro.',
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

            console.log(
                '[Supabase] Login:',
                clean
            );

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
                    error: error.message,
                };
            }

            const authUser = data?.user;

            if (!authUser) {
                return {
                    success: false,
                    error:
                        'No se pudo obtener el usuario de Supabase.',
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
                    await findProfileByEmail(clean);
            }

            /**
             * Si encontramos el perfil, usamos SU rol real.
             */
            if (profile) {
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
            console.error(
                '[Supabase loginUser]:',
                error
            );

            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo iniciar sesión.',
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
            console.log(
                '[Supabase Google] Iniciando OAuth...'
            );

            const redirectUrl = makeRedirectUri({
                scheme: 'hemlyapp',
                path: 'auth/callback',
            });

            console.log(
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

            if (error) {
                console.error(
                    '[Supabase Google OAuth Error]:',
                    error
                );

                return {
                    success: false,
                    error: error.message,
                };
            }

            if (!data?.url) {
                return {
                    success: false,
                    error:
                        'Supabase no devolvió la URL de Google.',
                };
            }

            console.log(
                '[Supabase Google] Abriendo Google...'
            );

            console.log(
                '[Supabase Google] Esperando callback:',
                redirectUrl
            );

            const result =
                await WebBrowser.openAuthSessionAsync(
                    data.url,
                    redirectUrl
                );

            console.log(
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

            console.log(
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
                console.error(
                    '[Supabase Google] Error OAuth:',
                    errorParam,
                    errorDescription
                );

                return {
                    success: false,
                    error:
                        errorDescription ||
                        errorParam,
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
                console.log(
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
                    console.error(
                        '[Supabase Google] Error exchangeCodeForSession:',
                        sessionError
                    );

                    return {
                        success: false,
                        error:
                            sessionError.message,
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
                        console.log(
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
                            console.error(
                                '[Supabase Google] Error creando sesión:',
                                tokenError
                            );

                            return {
                                success: false,
                                error:
                                    tokenError.message,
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
                console.log(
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
                console.error(
                    '[Supabase Google] No se pudo recuperar el usuario.'
                );

                return {
                    success: false,
                    error:
                        'Google autenticó la cuenta, pero Hemly no pudo recuperar la sesión de Supabase.',
                };
            }

            console.log(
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
                        email
                    );
            }

            /**
             * =====================================================
             * USUARIO EXISTENTE
             * =====================================================
             */

            if (existingProfile) {
                console.log(
                    '[Supabase Google] Usuario existente. Rol:',
                    existingProfile.role
                );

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

            console.log(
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
            console.error(
                '[Supabase loginWithGoogle]:',
                error
            );

            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo completar el inicio de sesión con Google.',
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

            console.log(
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
     * RECUPERACIÓN DE CONTRASEÑA - PASO 1
     * ========================================================
     */
    sendRecoveryCode: async ({
        input,
    }) => {
        try {
            const cleanInput =
                (input || '').trim();

            if (!cleanInput) {
                return {
                    success: false,
                    error:
                        'Por favor ingresa tu correo electrónico registrado.',
                };
            }

            let userEmail =
                cleanInput.includes('@')
                    ? cleanInput.toLowerCase()
                    : null;

            /**
             * Buscar email por teléfono.
             */
            if (!userEmail) {
                try {
                    const cleanPhone =
                        cleanInput.replace(
                            /[^0-9]/g,
                            ''
                        );

                    const {
                        data: modista,
                    } =
                        await supabase
                            .from('modistas')
                            .select('email')
                            .eq(
                                'telefono',
                                cleanPhone
                            )
                            .maybeSingle();

                    const {
                        data: cliente,
                    } =
                        await supabase
                            .from('clientes')
                            .select('email')
                            .eq(
                                'telefono',
                                cleanPhone
                            )
                            .maybeSingle();

                    userEmail =
                        modista?.email ||
                        cliente?.email;
                } catch (error) {
                    console.warn(
                        '[Supabase] Error buscando teléfono:',
                        error.message
                    );
                }
            }

            if (!userEmail) {
                return {
                    success: false,
                    error:
                        'Por favor ingresa una dirección de correo electrónico válida asociada a tu cuenta.',
                };
            }

            console.log(
                '[Supabase] Enviando OTP a:',
                userEmail
            );

            const otpResult =
                await supabase.auth.signInWithOtp({
                    email: userEmail,
                });

            if (otpResult?.error) {
                console.warn(
                    '[Supabase OTP]:',
                    otpResult.error.message
                );

                return {
                    success: false,
                    error:
                        otpResult.error.message,
                };
            }

            return {
                success: true,
                method: 'email',
                destination:
                    userEmail,
                email:
                    userEmail,
                message:
                    `Hemos enviado el código de verificación de 6 dígitos a tu correo electrónico ${userEmail}.`,
            };

        } catch (error) {
            console.error(
                '[Supabase sendRecoveryCode]:',
                error
            );

            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo enviar el código.',
            };
        }
    },

    /**
     * ========================================================
     * RECUPERACIÓN - PASO 2
     * ========================================================
     */
    verifyRecoveryCode: async ({
        destination,
        token,
        method,
    }) => {
        try {
            const cleanToken =
                (token || '').trim();

            if (
                !cleanToken ||
                cleanToken.length < 6
            ) {
                return {
                    success: false,
                    error:
                        'Por favor ingresa el código de 6 dígitos completo.',
                };
            }

            let verifyResult;

            if (method === 'sms') {
                verifyResult =
                    await supabase.auth.verifyOtp({
                        phone:
                            destination,

                        token:
                            cleanToken,

                        type:
                            'sms',
                    });
            } else {
                verifyResult =
                    await supabase.auth.verifyOtp({
                        email:
                            destination,

                        token:
                            cleanToken,

                        type:
                            'recovery',
                    });

                if (
                    verifyResult.error
                ) {
                    verifyResult =
                        await supabase.auth.verifyOtp({
                            email:
                                destination,

                            token:
                                cleanToken,

                            type:
                                'email',
                        });
                }
            }

            if (
                verifyResult?.error
            ) {
                return {
                    success: false,
                    error:
                        'El código de 6 dígitos es incorrecto o ha caducado.',
                };
            }

            return {
                success: true,
                session:
                    verifyResult.data
                        ?.session,
            };

        } catch (error) {
            console.error(
                '[Supabase verifyRecoveryCode]:',
                error
            );

            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo verificar el código.',
            };
        }
    },

    /**
     * ========================================================
     * RECUPERACIÓN - PASO 3
     * ========================================================
     */
    updateAccountPassword: async ({
        newPassword,
    }) => {
        try {
            if (
                !newPassword ||
                newPassword.length < 6
            ) {
                return {
                    success: false,
                    error:
                        'La nueva contraseña debe tener al menos 6 caracteres.',
                };
            }

            const {
                data,
                error,
            } =
                await supabase.auth.updateUser({
                    password:
                        newPassword,
                });

            if (error) {
                return {
                    success: false,
                    error:
                        error.message,
                };
            }

            return {
                success: true,
                user:
                    data?.user,
            };

        } catch (error) {
            console.error(
                '[Supabase updateAccountPassword]:',
                error
            );

            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo actualizar la contraseña.',
            };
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
                    error:
                        error.message,
                };
            }

            return {
                success: true,
                session:
                    data?.session || null,
            };

        } catch (error) {
            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo obtener la sesión.',
            };
        }
    },

    /**
     * ========================================================
     * CERRAR SESIÓN SUPABASE
     * ========================================================
     */
    logout: async () => {
        try {
            const {
                error,
            } =
                await supabase.auth.signOut();

            if (error) {
                return {
                    success: false,
                    error:
                        error.message,
                };
            }

            await AsyncStorage.removeItem(
                '@auth_user'
            );

            await AsyncStorage.removeItem(
                '@hemly_seamstress_profile'
            );

            return {
                success: true,
            };

        } catch (error) {
            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo cerrar sesión.',
            };
        }
    },
};