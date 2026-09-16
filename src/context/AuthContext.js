import React, {
    createContext,
    useState,
    useEffect,
    useContext,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
    supabase,
    SupabaseAuthService,
} from '../services/supabaseClient';


const AuthContext = createContext(null);


/**
 * Hook para acceder al contexto de autenticación.
 */
export const useAuth = () => {
    return useContext(AuthContext);
};


/**
 * ============================================================
 * AUTH PROVIDER
 * ============================================================
 */
export const AuthProvider = ({
    children,
}) => {

    const [user, setUser] =
        useState(null);

    const [loading, setLoading] =
        useState(true);


    /**
     * ========================================================
     * GUARDAR PERFIL LOCAL
     * ========================================================
     */
    const saveLocalUser = async (
        userData
    ) => {
        if (!userData) {
            return;
        }

        try {
            await AsyncStorage.setItem(
                '@auth_user',
                JSON.stringify(userData)
            );

            /**
             * Compatibilidad con el perfil antiguo
             * de modista.
             */
            if (
                userData.role ===
                'seamstress'
            ) {
                const profileData = {
                    id:
                        userData.id,

                    authUserId:
                        userData.authUserId ||
                        null,

                    name:
                        userData.name ||
                        `${userData.firstName || ''} ${userData.lastName || ''}`
                            .trim() ||
                        userData.email
                            ?.split('@')[0] ||
                        'Usuario',

                    email:
                        userData.email,

                    phone:
                        userData.phone ||
                        '',

                    specialties:
                        userData.specialties ||
                        [
                            'Moda Femenina',
                            'Trajes',
                            'Alteraciones',
                        ],

                    experience:
                        userData.experience ||
                        '5 años',

                    rating:
                        userData.rating ||
                        4.8,

                    bio:
                        userData.bio ||
                        'Especialista en vestidos de fiesta, alta costura y arreglos a medida.',

                    avatar:
                        userData.photoUrl ||
                        null,

                    address:
                        userData.address ||
                        'Bogotá',

                    updatedAt:
                        new Date().toISOString(),
                };

                await AsyncStorage.setItem(
                    '@hemly_seamstress_profile',
                    JSON.stringify(
                        profileData
                    )
                );
            }

        } catch (error) {
            console.warn(
                '[AuthContext] Error guardando usuario:',
                error.message
            );
        }
    };


    /**
     * ========================================================
     * CARGAR SESIÓN AL ABRIR LA APP
     * ========================================================
     *
     * IMPORTANTE:
     *
     * Ya no confiamos únicamente en @auth_user.
     *
     * Primero verificamos la sesión REAL de Supabase.
     */
    useEffect(() => {

        let mounted = true;

        const initializeAuth =
            async () => {

                try {

                    /**
                     * 1. Obtener sesión real de Supabase.
                     */
                    const {
                        data,
                        error,
                    } =
                        await supabase.auth
                            .getSession();

                    if (error) {
                        console.warn(
                            '[AuthContext] Error obteniendo sesión:',
                            error.message
                        );
                    }

                    const session =
                        data?.session;

                    /**
                     * No existe sesión Supabase.
                     */
                    if (!session?.user) {

                        if (mounted) {
                            setUser(null);
                        }

                        /**
                         * Eliminamos el usuario local
                         * para evitar sesiones falsas.
                         */
                        await AsyncStorage.removeItem(
                            '@auth_user'
                        );

                        return;
                    }

                    /**
                     * 2. Tenemos sesión Supabase.
                     *
                     * Intentamos recuperar el perfil
                     * real de Hemly.
                     */
                    const authUser =
                        session.user;

                    let profileResult =
                        null;

                    /**
                     * Primero buscar por user_id.
                     */
                    profileResult =
                        await findProfileForAuthUser(
                            authUser
                        );

                    /**
                     * Si no existe, buscamos por email.
                     */
                    if (!profileResult) {
                        profileResult =
                            await findProfileByEmailForAuthUser(
                                authUser
                            );
                    }

                    /**
                     * Si encontramos perfil:
                     */
                    if (profileResult) {

                        if (mounted) {
                            await saveLocalUser(
                                profileResult
                            );

                            setUser(
                                profileResult
                            );
                        }

                        return;
                    }

                    /**
                     * Si tenemos Auth pero no tenemos
                     * fila en clientes/modistas, intentamos
                     * recuperar información del AsyncStorage.
                     *
                     * Esto ayuda durante migraciones.
                     */
                    const stored =
                        await AsyncStorage.getItem(
                            '@auth_user'
                        );

                    if (stored) {

                        try {

                            const storedUser =
                                JSON.parse(
                                    stored
                                );

                            /**
                             * Solo usamos el almacenamiento
                             * local si coincide el email.
                             */
                            if (
                                storedUser?.email &&
                                storedUser.email
                                    .toLowerCase() ===
                                authUser.email
                                    ?.toLowerCase()
                            ) {

                                const recoveredUser = {
                                    ...storedUser,

                                    id:
                                        storedUser.id ||
                                        authUser.id,

                                    authUserId:
                                        authUser.id,

                                    email:
                                        authUser.email,
                                };

                                if (mounted) {
                                    setUser(
                                        recoveredUser
                                    );
                                }

                                return;
                            }

                        } catch (parseError) {
                            console.warn(
                                '[AuthContext] Error leyendo @auth_user:',
                                parseError.message
                            );
                        }
                    }

                    /**
                     * Si llegamos aquí:
                     *
                     * Existe cuenta Auth pero todavía
                     * no existe perfil de Hemly.
                     *
                     * Creamos un perfil mínimo usando
                     * el role guardado en metadata.
                     */
                    const metadata =
                        authUser.user_metadata ||
                        {};

                    const metadataRole =
                        metadata.role ===
                            'seamstress'
                            ? 'seamstress'
                            : 'customer';

                    const profile =
                        buildFallbackProfile(
                            authUser,
                            metadataRole
                        );

                    await saveLocalUser(
                        profile
                    );

                    if (mounted) {
                        setUser(profile);
                    }

                } catch (error) {

                    console.error(
                        '[AuthContext] Error inicializando autenticación:',
                        error
                    );

                    if (mounted) {
                        setUser(null);
                    }

                } finally {

                    if (mounted) {
                        setLoading(false);
                    }

                }
            };


        initializeAuth();


        /**
         * ====================================================
         * ESCUCHAR CAMBIOS DE SESIÓN SUPABASE
         * ====================================================
         */
        const {
            data: authListener,
        } =
            supabase.auth.onAuthStateChange(
                async (
                    event,
                    session
                ) => {

                    console.log(
                        '[AuthContext] Auth event:',
                        event
                    );

                    if (!mounted) {
                        return;
                    }

                    /**
                     * SIGNED_OUT
                     */
                    if (
                        event ===
                        'SIGNED_OUT'
                    ) {

                        await AsyncStorage.removeItem(
                            '@auth_user'
                        );

                        await AsyncStorage.removeItem(
                            '@hemly_seamstress_profile'
                        );

                        setUser(null);

                        return;
                    }

                    /**
                     * LOGIN / TOKEN REFRESH
                     */
                    if (
                        session?.user
                    ) {

                        /**
                         * Evitamos hacer demasiadas
                         * consultas durante TOKEN_REFRESHED.
                         *
                         * Si ya tenemos el mismo usuario,
                         * no necesitamos reconstruirlo.
                         */
                        if (
                            user?.authUserId ===
                            session.user.id
                        ) {
                            return;
                        }

                        try {

                            const profile =
                                await findProfileForAuthUser(
                                    session.user
                                );

                            if (
                                profile
                            ) {

                                await saveLocalUser(
                                    profile
                                );

                                setUser(
                                    profile
                                );

                            }

                        } catch (error) {

                            console.warn(
                                '[AuthContext] Error sincronizando sesión:',
                                error.message
                            );
                        }
                    }
                }
            );


        return () => {

            mounted = false;

            authListener?.subscription
                ?.unsubscribe();

        };

    }, []);


    /**
     * ========================================================
     * BUSCAR PERFIL POR USER_ID
     * ========================================================
     */
    const findProfileForAuthUser =
        async (authUser) => {

            if (!authUser?.id) {
                return null;
            }

            try {

                /**
                 * MODISTA
                 */
                const {
                    data: seamstress,
                } =
                    await supabase
                        .from('modistas')
                        .select('*')
                        .eq(
                            'user_id',
                            authUser.id
                        )
                        .maybeSingle();

                if (
                    seamstress
                ) {

                    return {
                        id:
                            seamstress.id,

                        authUserId:
                            authUser.id,

                        name:
                            `${seamstress.nombres || ''} ${seamstress.apellidos || ''}`
                                .trim() ||
                            authUser.email
                                ?.split('@')[0] ||
                            'Usuario',

                        firstName:
                            seamstress.nombres ||
                            '',

                        lastName:
                            seamstress.apellidos ||
                            '',

                        email:
                            seamstress.email ||
                            authUser.email,

                        phone:
                            seamstress.telefono ||
                            '',

                        role:
                            'seamstress',

                        address:
                            seamstress.direccion ||
                            '',

                        neighborhood:
                            '',

                        city:
                            'Bogotá',

                        specialties:
                            seamstress.especialidad
                                ? String(
                                    seamstress.especialidad
                                )
                                    .split(',')
                                    .map(
                                        (item) =>
                                            item.trim()
                                    )
                                    .filter(
                                        Boolean
                                    )
                                : [],

                        bio:
                            seamstress.descripcion ||
                            '',

                        photoUrl:
                            authUser.user_metadata
                                ?.avatar_url ||
                            authUser.user_metadata
                                ?.picture ||
                            null,
                    };
                }


                /**
                 * CLIENTE
                 */
                const {
                    data: customer,
                } =
                    await supabase
                        .from('clientes')
                        .select('*')
                        .eq(
                            'user_id',
                            authUser.id
                        )
                        .maybeSingle();

                if (
                    customer
                ) {

                    return {
                        id:
                            customer.id,

                        authUserId:
                            authUser.id,

                        name:
                            `${customer.nombres || ''} ${customer.apellidos || ''}`
                                .trim() ||
                            authUser.email
                                ?.split('@')[0] ||
                            'Usuario',

                        firstName:
                            customer.nombres ||
                            '',

                        lastName:
                            customer.apellidos ||
                            '',

                        email:
                            customer.email ||
                            authUser.email,

                        phone:
                            customer.telefono ||
                            '',

                        role:
                            'customer',

                        address:
                            customer.direccion_completa ||
                            '',

                        neighborhood:
                            customer.barrio ||
                            '',

                        city:
                            customer.ciudad ||
                            'Bogotá',

                        photoUrl:
                            authUser.user_metadata
                                ?.avatar_url ||
                            authUser.user_metadata
                                ?.picture ||
                            null,
                    };
                }

                return null;

            } catch (error) {

                console.warn(
                    '[AuthContext] findProfileForAuthUser:',
                    error.message
                );

                return null;
            }
        };


    /**
     * ========================================================
     * BUSCAR PERFIL POR EMAIL
     * ========================================================
     */
    const findProfileByEmailForAuthUser =
        async (authUser) => {

            const email =
                authUser?.email
                    ?.trim()
                    .toLowerCase();

            if (!email) {
                return null;
            }

            try {

                /**
                 * Primero MODISTA.
                 */
                const {
                    data: seamstress,
                } =
                    await supabase
                        .from('modistas')
                        .select('*')
                        .eq(
                            'email',
                            email
                        )
                        .maybeSingle();

                if (
                    seamstress
                ) {

                    /**
                     * Vincular el perfil antiguo
                     * con auth.users.
                     */
                    await supabase
                        .from('modistas')
                        .update({
                            user_id:
                                authUser.id,
                        })
                        .eq(
                            'id',
                            seamstress.id
                        );

                    return {
                        id:
                            seamstress.id,

                        authUserId:
                            authUser.id,

                        name:
                            `${seamstress.nombres || ''} ${seamstress.apellidos || ''}`
                                .trim(),

                        firstName:
                            seamstress.nombres ||
                            '',

                        lastName:
                            seamstress.apellidos ||
                            '',

                        email:
                            seamstress.email,

                        phone:
                            seamstress.telefono ||
                            '',

                        role:
                            'seamstress',

                        address:
                            seamstress.direccion ||
                            '',

                        specialties:
                            seamstress.especialidad
                                ? String(
                                    seamstress.especialidad
                                )
                                    .split(',')
                                    .map(
                                        (item) =>
                                            item.trim()
                                    )
                                : [],

                        bio:
                            seamstress.descripcion ||
                            '',

                        photoUrl:
                            authUser.user_metadata
                                ?.avatar_url ||
                            authUser.user_metadata
                                ?.picture ||
                            null,
                    };
                }


                /**
                 * Después CLIENTE.
                 */
                const {
                    data: customer,
                } =
                    await supabase
                        .from('clientes')
                        .select('*')
                        .eq(
                            'email',
                            email
                        )
                        .maybeSingle();

                if (
                    customer
                ) {

                    await supabase
                        .from('clientes')
                        .update({
                            user_id:
                                authUser.id,
                        })
                        .eq(
                            'id',
                            customer.id
                        );

                    return {
                        id:
                            customer.id,

                        authUserId:
                            authUser.id,

                        name:
                            `${customer.nombres || ''} ${customer.apellidos || ''}`
                                .trim(),

                        firstName:
                            customer.nombres ||
                            '',

                        lastName:
                            customer.apellidos ||
                            '',

                        email:
                            customer.email,

                        phone:
                            customer.telefono ||
                            '',

                        role:
                            'customer',

                        address:
                            customer.direccion_completa ||
                            '',

                        neighborhood:
                            customer.barrio ||
                            '',

                        city:
                            customer.ciudad ||
                            'Bogotá',

                        photoUrl:
                            authUser.user_metadata
                                ?.avatar_url ||
                            authUser.user_metadata
                                ?.picture ||
                            null,
                    };
                }

                return null;

            } catch (error) {

                console.warn(
                    '[AuthContext] findProfileByEmailForAuthUser:',
                    error.message
                );

                return null;
            }
        };


    /**
     * ========================================================
     * LOGIN NORMAL
     * ========================================================
     */
    const login = async (
        userData
    ) => {

        try {

            const result =
                await SupabaseAuthService.loginUser({
                    email:
                        userData.email,

                    password:
                        userData.password,

                    role:
                        userData.role,
                });

            if (
                result?.success === false
            ) {
                return result;
            }

            const activeUser =
                result?.user;

            if (!activeUser) {
                return {
                    success: false,
                    error:
                        'No se pudo obtener el usuario.',
                };
            }

            await saveLocalUser(
                activeUser
            );

            setUser(
                activeUser
            );

            return {
                success: true,
                user:
                    activeUser,
            };

        } catch (error) {

            console.error(
                '[AuthContext] login:',
                error
            );

            return {
                success: false,
                error:
                    error?.message ||
                    'No se pudo iniciar sesión.',
            };
        }
    };


    /**
     * ========================================================
     * GOOGLE LOGIN
     * ========================================================
     */
    const loginWithGoogle =
        async (
            role = 'customer'
        ) => {

            try {

                console.log(
                    '[AuthContext] Google login. Rol inicial:',
                    role
                );

                const result =
                    await SupabaseAuthService.loginWithGoogle({
                        role,
                    });

                if (
                    result?.success === false
                ) {
                    return result;
                }

                const googleUser =
                    result?.user;

                if (!googleUser) {
                    return {
                        success: false,
                        error:
                            'Google inició sesión, pero no se pudo obtener el perfil.',
                    };
                }

                /**
                 * IMPORTANTE:
                 *
                 * SupabaseAuthService ya determinó el rol
                 * real del usuario.
                 *
                 * NO hacemos:
                 *
                 * googleUser.role = role
                 *
                 * porque eso podría cambiar el rol
                 * de un usuario existente.
                 */

                await saveLocalUser(
                    googleUser
                );

                setUser(
                    googleUser
                );

                return {
                    ...result,
                    success: true,
                    user:
                        googleUser,
                };

            } catch (error) {

                console.error(
                    '[AuthContext] loginWithGoogle:',
                    error
                );

                return {
                    success: false,
                    error:
                        error?.message ||
                        'No se pudo iniciar sesión con Google.',
                };
            }
        };


    /**
     * ========================================================
     * REGISTRO
     * ========================================================
     */
    const register =
        async (
            userData,
            autoSetUser = true
        ) => {

            try {

                const result =
                    await SupabaseAuthService.registerUser({
                        email:
                            userData.email,

                        password:
                            userData.password,

                        firstName:
                            userData.firstName,

                        lastName:
                            userData.lastName,

                        phone:
                            userData.phone,

                        role:
                            userData.role,

                        additionalData:
                            userData,
                    });

                if (
                    result?.success === false
                ) {
                    return result;
                }

                const activeUser =
                    result?.user;

                if (!activeUser) {
                    return {
                        success: false,
                        error:
                            'No se pudo obtener el usuario registrado.',
                    };
                }

                await saveLocalUser(
                    activeUser
                );

                if (
                    autoSetUser
                ) {
                    setUser(
                        activeUser
                    );
                }

                return {
                    success: true,
                    user:
                        activeUser,
                };

            } catch (error) {

                console.error(
                    '[AuthContext] register:',
                    error
                );

                return {
                    success: false,
                    error:
                        error?.message ||
                        'No se pudo completar el registro.',
                };
            }
        };


    /**
     * ========================================================
     * COMPLETE AUTH
     * ========================================================
     */
    const completeAuth =
        async (
            userData
        ) => {

            if (!userData) {
                return;
            }

            try {

                await saveLocalUser(
                    userData
                );

                setUser(
                    userData
                );

            } catch (error) {

                console.error(
                    '[AuthContext] completeAuth:',
                    error
                );

                setUser(
                    userData
                );
            }
        };


    /**
     * ========================================================
     * LOGOUT
     * ========================================================
     */
    const logout =
        async () => {

            try {

                /**
                 * Primero cerrar sesión REAL
                 * en Supabase.
                 */
                await SupabaseAuthService
                    .logout();

            } catch (error) {

                console.warn(
                    '[AuthContext] Error Supabase logout:',
                    error.message
                );

            } finally {

                /**
                 * Limpiar almacenamiento local
                 * aunque Supabase falle.
                 */
                try {

                    await AsyncStorage.removeItem(
                        '@auth_user'
                    );

                    await AsyncStorage.removeItem(
                        '@hemly_seamstress_profile'
                    );

                } catch (storageError) {

                    console.warn(
                        '[AuthContext] Error limpiando AsyncStorage:',
                        storageError.message
                    );
                }

                setUser(null);
            }
        };


    /**
     * ========================================================
     * RECUPERACIÓN
     * ========================================================
     */
    const sendRecoveryCode =
        async ({
            input,
        }) => {

            return await SupabaseAuthService
                .sendRecoveryCode({
                    input,
                });
        };


    const verifyRecoveryCode =
        async ({
            destination,
            token,
            method,
        }) => {

            return await SupabaseAuthService
                .verifyRecoveryCode({
                    destination,
                    token,
                    method,
                });
        };


    const updateAccountPassword =
        async ({
            newPassword,
        }) => {

            return await SupabaseAuthService
                .updateAccountPassword({
                    newPassword,
                });
        };


    /**
     * ========================================================
     * PROVIDER
     * ========================================================
     */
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
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};


/**
 * ============================================================
 * HELPERS FUERA DEL PROVIDER
 * ============================================================
 *
 * Estos helpers se utilizan durante la inicialización para
 * poder consultar Supabase sin depender del estado de React.
 */


/**
 * Buscar perfil por user_id.
 */
const findProfileForAuthUser =
    async (authUser) => {

        if (!authUser?.id) {
            return null;
        }

        try {

            const {
                data: seamstress,
            } =
                await supabase
                    .from('modistas')
                    .select('*')
                    .eq(
                        'user_id',
                        authUser.id
                    )
                    .maybeSingle();

            if (
                seamstress
            ) {

                return buildProfileFromDatabaseRow(
                    seamstress,
                    'seamstress',
                    authUser
                );
            }


            const {
                data: customer,
            } =
                await supabase
                    .from('clientes')
                    .select('*')
                    .eq(
                        'user_id',
                        authUser.id
                    )
                    .maybeSingle();

            if (
                customer
            ) {

                return buildProfileFromDatabaseRow(
                    customer,
                    'customer',
                    authUser
                );
            }

            return null;

        } catch (error) {

            console.warn(
                '[AuthContext] Helper findProfileForAuthUser:',
                error.message
            );

            return null;
        }
    };


/**
 * Buscar perfil por email.
 */
const findProfileByEmailForAuthUser =
    async (authUser) => {

        const email =
            authUser?.email
                ?.trim()
                .toLowerCase();

        if (!email) {
            return null;
        }

        try {

            const {
                data: seamstress,
            } =
                await supabase
                    .from('modistas')
                    .select('*')
                    .eq(
                        'email',
                        email
                    )
                    .maybeSingle();

            if (
                seamstress
            ) {

                /**
                 * Vincular registro existente.
                 */
                if (!seamstress.user_id) {
                    await supabase
                        .from('modistas')
                        .update({
                            user_id:
                                authUser.id,
                        })
                        .eq(
                            'id',
                            seamstress.id
                        );
                }

                return buildProfileFromDatabaseRow(
                    seamstress,
                    'seamstress',
                    authUser
                );
            }


            const {
                data: customer,
            } =
                await supabase
                    .from('clientes')
                    .select('*')
                    .eq(
                        'email',
                        email
                    )
                    .maybeSingle();

            if (
                customer
            ) {

                if (!customer.user_id) {
                    await supabase
                        .from('clientes')
                        .update({
                            user_id:
                                authUser.id,
                        })
                        .eq(
                            'id',
                            customer.id
                        );
                }

                return buildProfileFromDatabaseRow(
                    customer,
                    'customer',
                    authUser
                );
            }

            return null;

        } catch (error) {

            console.warn(
                '[AuthContext] Helper findProfileByEmailForAuthUser:',
                error.message
            );

            return null;
        }
    };


/**
 * Construir perfil a partir de la BD.
 */
const buildProfileFromDatabaseRow =
    (
        row,
        role,
        authUser
    ) => {

        const metadata =
            authUser?.user_metadata ||
            {};

        const firstName =
            row?.nombres ||
            metadata.nombres ||
            metadata.given_name ||
            '';

        const lastName =
            row?.apellidos ||
            metadata.apellidos ||
            metadata.family_name ||
            '';

        const email =
            row?.email ||
            authUser?.email ||
            '';

        return {
            id:
                row?.id ||
                authUser?.id,

            authUserId:
                authUser?.id ||
                row?.user_id ||
                null,

            name:
                `${firstName} ${lastName}`
                    .trim() ||
                email.split('@')[0] ||
                'Usuario',

            firstName,
            lastName,

            email,

            phone:
                row?.telefono ||
                metadata.telefono ||
                '',

            role,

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
                    ? String(
                        row.especialidad
                    )
                        .split(',')
                        .map(
                            (item) =>
                                item.trim()
                        )
                        .filter(
                            Boolean
                        )
                    : [],

            bio:
                row?.descripcion ||
                '',

            photoUrl:
                metadata.avatar_url ||
                metadata.picture ||
                null,
        };
    };


/**
 * Perfil mínimo cuando existe Auth pero todavía
 * no existe una fila en clientes/modistas.
 */
const buildFallbackProfile =
    (
        authUser,
        role
    ) => {

        const metadata =
            authUser?.user_metadata ||
            {};

        const email =
            authUser?.email ||
            '';

        const firstName =
            metadata.nombres ||
            metadata.given_name ||
            email.split('@')[0] ||
            'Usuario';

        const lastName =
            metadata.apellidos ||
            metadata.family_name ||
            '';

        return {
            id:
                authUser?.id,

            authUserId:
                authUser?.id,

            name:
                `${firstName} ${lastName}`
                    .trim(),

            firstName,
            lastName,

            email,

            phone:
                metadata.telefono ||
                '',

            role,

            address:
                '',

            city:
                'Bogotá',

            specialties:
                role === 'seamstress'
                    ? [
                        'Moda Femenina',
                        'Trajes',
                        'Alteraciones',
                    ]
                    : [],

            bio:
                '',

            photoUrl:
                metadata.avatar_url ||
                metadata.picture ||
                null,
        };
    };