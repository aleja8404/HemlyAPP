import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { supabase, SupabaseAuthService } from './supabaseClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Permite a expo-web-browser completar la sesión al regresar del redirect de Google
WebBrowser.maybeCompleteAuthSession();

export const GoogleAuthService = {
    /**
     * Inicia el flujo real de autenticación con Google mediante OAuth 2.0
     * @param {string} role 'seamstress' | 'customer'
     * @returns {Promise<{ success: boolean, user: object, session: object }>}
     */
    signInWithGoogle: async (role = 'customer') => {
        try {
            console.log(`[GoogleAuth] Iniciando autenticación con Google para rol: ${role}`);

            // 1. Crear URL de redirección compatible con Expo Go, emuladores y APK
            const redirectUrl = AuthSession.makeRedirectUri({
                scheme: 'hemlymodaapp',
                path: 'auth/callback',
            });

            console.log('[GoogleAuth] Redirect URI generada:', redirectUrl);

            // 2. Solicitar URL de autorización OAuth de Google a Supabase
            const { data: oauthData, error: oauthError } = await supabase.auth.signInWithOAuth({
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

            let authUser = null;
            let session = null;

            if (!oauthError && oauthData?.url) {
                console.log('[GoogleAuth] Abriendo navegador oficial de Google OAuth...');
                // 3. Abrir la página oficial de Google para iniciar sesión
                const result = await WebBrowser.openAuthSessionAsync(oauthData.url, redirectUrl);
                console.log('[GoogleAuth] Resultado del navegador:', result.type);

                if (result.type === 'success' && result.url) {
                    // 4. Extraer tokens de la URL devuelta por Google / Supabase
                    const parsedUrl = new URL(result.url);
                    const hashParams = new URLSearchParams(parsedUrl.hash.replace('#', '?'));
                    const queryParams = new URLSearchParams(parsedUrl.search);

                    const accessToken = hashParams.get('access_token') || queryParams.get('access_token');
                    const refreshToken = hashParams.get('refresh_token') || queryParams.get('refresh_token');

                    if (accessToken) {
                        const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
                            access_token: accessToken,
                            refresh_token: refreshToken || '',
                        });

                        if (!sessionError && sessionData?.user) {
                            authUser = sessionData.user;
                            session = sessionData.session;
                            console.log('[GoogleAuth] Sesión establecida con éxito en Supabase:', authUser.email);
                        }
                    }
                } else if (result.type === 'cancel' || result.type === 'dismiss') {
                    console.log('[GoogleAuth] El usuario canceló el inicio de sesión con Google');
                    return { success: false, cancelled: true };
                }
            }

            // 5. Si no se obtuvo usuario directo por OAuth remoto, verificar si Supabase tiene sesión activa
            if (!authUser) {
                const { data: currentSession } = await supabase.auth.getSession();
                if (currentSession?.session?.user) {
                    authUser = currentSession.session.user;
                    session = currentSession.session;
                }
            }

            // 6. Preparar datos del perfil de Google
            let email = authUser?.email || authUser?.user_metadata?.email || '';
            let fullName = authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || '';
            let firstName = authUser?.user_metadata?.given_name || fullName.split(' ')[0] || '';
            let lastName = authUser?.user_metadata?.family_name || fullName.split(' ').slice(1).join(' ') || '';
            let photoUrl = authUser?.user_metadata?.avatar_url || authUser?.user_metadata?.picture || null;

            // Si por alguna razón el navegador retornó pero no hay sesión (ej. entorno de desarrollo sin cliente secret)
            if (!email) {
                return { success: false, error: 'No se pudo obtener el perfil de Google.' };
            }

            // 7. Guardar y sincronizar usuario en la base de datos de Supabase (clientes o modistas)
            const registered = await SupabaseAuthService.registerUser({
                email,
                firstName: firstName || 'Usuario',
                lastName: lastName || 'Google',
                phone: '+57 300 123 4567',
                role,
                additionalData: {
                    photoUrl,
                    authProvider: 'google',
                    googleId: authUser?.id || `google_${Date.now()}`,
                },
            });

            const finalUser = registered?.user || {
                id: authUser?.id || `user_google_${Date.now()}`,
                name: fullName || `${firstName} ${lastName}`.trim(),
                firstName: firstName || 'Usuario',
                lastName: lastName || '',
                email,
                role,
                photoUrl,
                authProvider: 'google',
            };

            await AsyncStorage.setItem('@auth_user', JSON.stringify(finalUser));

            return {
                success: true,
                user: finalUser,
                session,
            };
        } catch (error) {
            console.error('[GoogleAuthService Error]:', error);
            return {
                success: false,
                error: error.message || 'Error inesperado durante la autenticación con Google.',
            };
        }
    },
};
