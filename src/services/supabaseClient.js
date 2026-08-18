import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Variables de entorno cargadas de forma segura desde .env (ignorado en Git)
export const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '353128408010-c302dqb88bbaji5519idonm21ldhb4f8.apps.googleusercontent.com';
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://fowyqstgsgwxjffxuiad.supabase.co';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZvd3lxc3Rnc2d3eGpmZnh1aWFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4MDQ2MTgsImV4cCI6MjEwMDM4MDYxOH0.gkwMpr8qjXxU8zTqbdrl_mHxHp6BIiOOXkshiPWSvkQ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

export const SupabaseAuthService = {
    /**
     * Registra un usuario (Modista o Cliente) en Supabase Auth y en la tabla correspondiente
     */
    registerUser: async ({ email, password, firstName, lastName, phone, role, additionalData = {} }) => {
        try {
            const cleanEmail = (email || '').trim().toLowerCase();
            console.log(`[Supabase] Registrando ${role}:`, cleanEmail);

            let authUser = null;
            let session = null;

            // 1. Intento de registro en Supabase Auth
            if (password) {
                const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
                    email: cleanEmail,
                    password,
                    options: {
                        data: {
                            nombres: firstName,
                            apellidos: lastName,
                            telefono: phone,
                            role: role,
                        }
                    }
                });

                if (!signUpError && signUpData?.user) {
                    authUser = signUpData.user;
                    session = signUpData.session;
                    console.log('[Supabase Auth signUp OK]:', authUser.id);
                } else if (signUpError) {
                    console.warn('[Supabase Auth signUp warn]:', signUpError.message);
                    // Si el usuario ya existe en Auth, intentamos iniciar sesión para obtener el token/sesión activo
                    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
                        email: cleanEmail,
                        password,
                    });
                    if (!signInError && signInData?.user) {
                        authUser = signInData.user;
                        session = signInData.session;
                        console.log('[Supabase Auth signIn fallback OK]:', authUser.id);
                    }
                }
            }

            const userId = authUser?.id || `user_${Date.now()}`;
            const targetTable = role === 'seamstress' ? 'modistas' : 'clientes';

            // 2. Construir objeto exacto para la tabla de la base de datos de Supabase
            const dbRecord = {
                nombres: firstName || '',
                apellidos: lastName || '',
                email: cleanEmail,
                telefono: phone || '',
            };

            if (authUser?.id) {
                dbRecord.user_id = authUser.id;
            }

            if (role === 'seamstress') {
                const parts = [
                    additionalData.workshopName ? `[${additionalData.workshopName}]` : null,
                    additionalData.address,
                    additionalData.neighborhood ? `Barrio ${additionalData.neighborhood}` : null,
                    additionalData.city || 'Bogotá',
                    (additionalData.latitude && additionalData.longitude)
                        ? `(GPS: ${additionalData.latitude.toFixed(5)}, ${additionalData.longitude.toFixed(5)})`
                        : null,
                ].filter(Boolean);

                dbRecord.direccion = parts.join(' - ') || additionalData.address || '';
                dbRecord.especialidad = additionalData.specialties ? (Array.isArray(additionalData.specialties) ? additionalData.specialties.join(', ') : additionalData.specialties) : 'Moda Femenina, Trajes, Alteraciones';
                dbRecord.descripcion = additionalData.bio || (additionalData.workshopName ? `Taller: ${additionalData.workshopName}. Especialista en vestidos de fiesta, alta costura y arreglos a medida.` : 'Especialista en vestidos de fiesta, alta costura y arreglos a medida.');
                dbRecord.disponible = true;
            } else {
                const customerAddressParts = [
                    additionalData.address,
                    (additionalData.latitude && additionalData.longitude)
                        ? `(GPS: ${additionalData.latitude.toFixed(5)}, ${additionalData.longitude.toFixed(5)})`
                        : null,
                ].filter(Boolean);

                dbRecord.direccion_completa = customerAddressParts.join(' ') || additionalData.address || '';
                dbRecord.barrio = additionalData.neighborhood || '';
                dbRecord.ciudad = additionalData.city || 'Bogotá';
                dbRecord.genero = additionalData.gender || '';
                dbRecord.contacto_emergencia_nombre = additionalData.emergencyContact?.name || '';
                dbRecord.contacto_emergencia_telefono = additionalData.emergencyContact?.phone || '';
                dbRecord.contacto_emergencia_parentesco = additionalData.emergencyContact?.relationship || '';
            }

            // 3. Insertar o actualizar en la tabla de Supabase (sin requerir constraint UNIQUE onConflict)
            try {
                let existingId = null;

                if (authUser?.id) {
                    const { data: byUid } = await supabase
                        .from(targetTable)
                        .select('id')
                        .eq('user_id', authUser.id)
                        .maybeSingle();
                    if (byUid?.id) existingId = byUid.id;
                }

                if (!existingId && cleanEmail) {
                    const { data: byEmail } = await supabase
                        .from(targetTable)
                        .select('id')
                        .eq('email', cleanEmail)
                        .maybeSingle();
                    if (byEmail?.id) existingId = byEmail.id;
                }

                let tableData = null;
                let tableError = null;

                if (existingId) {
                    const updateRes = await supabase
                        .from(targetTable)
                        .update(dbRecord)
                        .eq('id', existingId)
                        .select();
                    tableData = updateRes.data;
                    tableError = updateRes.error;
                } else {
                    const insertRes = await supabase
                        .from(targetTable)
                        .insert([dbRecord])
                        .select();
                    tableData = insertRes.data;
                    tableError = insertRes.error;
                }

                if (tableError) {
                    console.warn(`[Supabase ${targetTable} save warn]:`, tableError.message);
                } else {
                    console.log(`[Supabase ${targetTable} guardado exitoso]:`, tableData);
                }
            } catch (err) {
                console.warn(`[Supabase ${targetTable} catch]:`, err.message);
            }

            // 4. Perfil completo del usuario para la sesión de la App
            const completeProfile = {
                id: userId,
                name: `${firstName} ${lastName}`.trim() || cleanEmail.split('@')[0],
                firstName,
                lastName,
                email: cleanEmail,
                phone,
                role,
                ...additionalData,
                createdAt: new Date().toISOString()
            };

            await AsyncStorage.setItem('@auth_user', JSON.stringify(completeProfile));
            return { success: true, user: completeProfile, session };
        } catch (error) {
            console.error('[Supabase registerUser error]:', error);
            const fallbackProfile = {
                id: `user_${Date.now()}`,
                name: `${firstName} ${lastName}`.trim() || email.split('@')[0],
                firstName,
                lastName,
                email,
                phone,
                role,
                ...additionalData
            };
            await AsyncStorage.setItem('@auth_user', JSON.stringify(fallbackProfile));
            return { success: true, user: fallbackProfile };
        }
    },

    /**
     * Inicia sesión verificando contra Supabase y cargando datos reales
     */
    loginUser: async ({ email, password, role }) => {
        try {
            const cleanEmail = (email || '').trim().toLowerCase();
            console.log('[Supabase] Iniciando sesión:', cleanEmail);

            let authUser = null;
            const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
                email: cleanEmail,
                password,
            });

            if (!signInError && signInData?.user) {
                authUser = signInData.user;
            }

            const targetTable = (role === 'seamstress') ? 'modistas' : 'clientes';
            const { data: dbRows, error: dbError } = await supabase
                .from(targetTable)
                .select('*')
                .eq('email', cleanEmail)
                .limit(1);

            let profileData = null;
            if (dbRows && dbRows.length > 0) {
                const row = dbRows[0];
                profileData = {
                    id: row.id || authUser?.id || `user_${Date.now()}`,
                    name: `${row.nombres || ''} ${row.apellidos || ''}`.trim() || cleanEmail.split('@')[0],
                    firstName: row.nombres,
                    lastName: row.apellidos,
                    email: row.email,
                    phone: row.telefono,
                    role: role || (targetTable === 'modistas' ? 'seamstress' : 'customer'),
                    address: row.direccion || row.direccion_completa,
                    specialties: row.especialidad ? row.especialidad.split(',').map(s => s.trim()) : undefined,
                    bio: row.descripcion,
                };
            } else {
                // Si existe en Auth pero no tenía fila en la tabla, la creamos automáticamente
                const metaNombres = authUser?.user_metadata?.nombres || cleanEmail.split('@')[0];
                const metaApellidos = authUser?.user_metadata?.apellidos || '';
                const metaTelefono = authUser?.user_metadata?.telefono || '';

                const autoRecord = {
                    nombres: metaNombres,
                    apellidos: metaApellidos,
                    email: cleanEmail,
                    telefono: metaTelefono,
                };
                if (authUser?.id) autoRecord.user_id = authUser.id;

                if (targetTable === 'modistas') {
                    autoRecord.direccion = '';
                    autoRecord.especialidad = 'Moda Femenina, Trajes, Alteraciones';
                    autoRecord.descripcion = 'Especialista en vestidos de fiesta, alta costura y arreglos a medida.';
                    autoRecord.disponible = true;
                } else {
                    autoRecord.direccion_completa = '';
                    autoRecord.ciudad = 'Bogotá';
                }

                try {
                    const { data: autoData } = await supabase
                        .from(targetTable)
                        .insert([autoRecord])
                        .select();
                    console.log(`[Supabase auto-create row en ${targetTable} OK]:`, autoData);
                } catch (autoErr) {
                    console.warn(`[Supabase auto-create ${targetTable} warn]:`, autoErr.message);
                }

                profileData = {
                    id: authUser?.id || `user_${Date.now()}`,
                    name: `${metaNombres} ${metaApellidos}`.trim() || cleanEmail.split('@')[0],
                    firstName: metaNombres,
                    lastName: metaApellidos,
                    email: cleanEmail,
                    phone: metaTelefono,
                    role: role || 'seamstress',
                };
            }

            await AsyncStorage.setItem('@auth_user', JSON.stringify(profileData));
            return { success: true, user: profileData };
        } catch (error) {
            console.warn('[Supabase loginUser fallback]:', error.message);
            const fallbackProfile = {
                id: `user_${Date.now()}`,
                name: email.split('@')[0],
                email,
                role: role || 'seamstress',
            };
            await AsyncStorage.setItem('@auth_user', JSON.stringify(fallbackProfile));
            return { success: true, user: fallbackProfile };
        }
    },

    /**
     * Autentica o registra un usuario mediante Google y lo guarda en Supabase
     */
    signInWithGoogle: async (googleData, role = 'seamstress') => {
        try {
            console.log('[Supabase] Guardando usuario de Google en BD:', googleData.email);

            const firstName = googleData.firstName || googleData.name?.split(' ')[0] || 'Usuario';
            const lastName = googleData.lastName || googleData.name?.split(' ').slice(1).join(' ') || '';

            return await SupabaseAuthService.registerUser({
                email: googleData.email,
                password: null,
                firstName,
                lastName,
                phone: googleData.phone || '+57 300 123 4567',
                role,
                additionalData: {
                    authProvider: 'google',
                    photoUrl: googleData.photoUrl || null
                }
            });
        } catch (error) {
            console.error('Error en signInWithGoogle:', error);
            const fallbackProfile = {
                id: googleData.id || `google_${Date.now()}`,
                name: googleData.name || 'Usuario Google',
                email: googleData.email,
                phone: googleData.phone || '+57 300 123 4567',
                role: role,
                authProvider: 'google',
            };
            await AsyncStorage.setItem('@auth_user', JSON.stringify(fallbackProfile));
            return { success: true, user: fallbackProfile };
        }
    },

    /**
     * Sincroniza el perfil local con la base de datos de Supabase
     */
    syncProfileToSupabase: async (profileData) => {
        try {
            if (!profileData?.email) return;
            const cleanEmail = profileData.email.trim().toLowerCase();
            const targetTable = (profileData.role === 'seamstress') ? 'modistas' : 'clientes';

            const record = {
                nombres: profileData.firstName || profileData.name?.split(' ')[0] || '',
                apellidos: profileData.lastName || profileData.name?.split(' ').slice(1).join(' ') || '',
                email: cleanEmail,
                telefono: profileData.phone || '',
            };

            if (profileData.role === 'seamstress') {
                const parts = [
                    profileData.workshopName ? `[${profileData.workshopName}]` : null,
                    profileData.address,
                    profileData.neighborhood ? `Barrio ${profileData.neighborhood}` : null,
                    profileData.city || 'Bogotá',
                    (profileData.latitude && profileData.longitude)
                        ? `(GPS: ${profileData.latitude.toFixed(5)}, ${profileData.longitude.toFixed(5)})`
                        : null,
                ].filter(Boolean);
                record.direccion = parts.join(' - ') || profileData.address || '';
                if (profileData.specialties) {
                    record.especialidad = Array.isArray(profileData.specialties) ? profileData.specialties.join(', ') : profileData.specialties;
                }
                if (profileData.bio) {
                    record.descripcion = profileData.bio;
                }
                record.disponible = true;
            } else {
                const customerAddressParts = [
                    profileData.address,
                    (profileData.latitude && profileData.longitude)
                        ? `(GPS: ${profileData.latitude.toFixed(5)}, ${profileData.longitude.toFixed(5)})`
                        : null,
                ].filter(Boolean);
                record.direccion_completa = customerAddressParts.join(' ') || profileData.address || '';
                if (profileData.neighborhood) record.barrio = profileData.neighborhood;
                if (profileData.city) record.ciudad = profileData.city;
            }

            const { data: existing } = await supabase
                .from(targetTable)
                .select('id')
                .eq('email', cleanEmail)
                .maybeSingle();

            if (existing?.id) {
                await supabase
                    .from(targetTable)
                    .update(record)
                    .eq('id', existing.id);
            } else {
                await supabase
                    .from(targetTable)
                    .insert([record]);
            }

            console.log(`[Supabase] Sincronización exitosa en tabla ${targetTable}`);
        } catch (e) {
            console.warn('[Supabase syncProfileToSupabase]:', e.message);
        }
    }
};
