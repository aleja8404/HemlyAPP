import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { Alert } from '../../utils/Alert';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import { SupabaseAuthService } from '../../services/supabaseClient';

const LoginScreen = ({ navigation, route }) => {
    const { login, loginWithGoogle } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    const roleFromRoute = route?.params?.role;

    // El correo pertenece al otro rol: se explica y se ofrece cambiar de rol.
    const showWrongRole = (res) => {
        const label = res.wrongRole === 'seamstress' ? 'modista' : 'cliente';
        Alert.alert('Este correo es de otro rol', res.error, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: `Entrar como ${label}`,
                onPress: () => navigation.setParams({ role: res.wrongRole }),
            },
        ]);
    };

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Por favor ingresa email y contraseña');
            return;
        }

        const res = await login({
            email: email.trim().toLowerCase(),
            password: password,
            role: roleFromRoute || 'customer',
        });

        if (res && res.success === false) {
            if (res.wrongRole) {
                showWrongRole(res);
            } else if (res.notRegistered) {
                Alert.alert(
                    'Usuario No Registrado',
                    res.error || 'El correo electrónico ingresado no se encuentra registrado en Hemly. Por favor regístrate primero.',
                    [
                        { text: 'Cancelar', style: 'cancel' },
                        {
                            text: 'Ir al Registro',
                            onPress: () => navigation.navigate('Register', { role: roleFromRoute || 'customer' })
                        }
                    ]
                );
            } else {
                Alert.alert('Error al Iniciar Sesión', res.error || 'Verifica tus datos e intenta de nuevo.');
            }
        }
    };

    const handleGoogleLogin = async () => {
        const role = roleFromRoute || 'customer';
        setIsGoogleLoading(true);
        try {
            const res = await loginWithGoogle(role);
            if (res?.cancelled) {
                console.log('Inicio de sesión con Google cancelado por el usuario');
            } else if (res?.wrongRole) {
                showWrongRole(res);
            } else if (res?.error) {
                Alert.alert('Error con Google OAuth', res.error || 'Ocurrió un error al iniciar sesión con Google.');
            }
        } catch (error) {
            console.error('Google Auth Login error:', error);
            Alert.alert('Error', 'No se pudo completar el inicio de sesión con Google.');
        } finally {
            setIsGoogleLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver"
                        onPress={() => {
                            if (navigation.canGoBack()) {
                                navigation.goBack();
                            } else {
                                navigation.navigate('RoleSelection');
                            }
                        }}
                        style={styles.backButton}
                    >
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>

                    <View style={styles.header}>
                        <Text style={styles.title}>Bienvenido de nuevo</Text>
                        <Text style={styles.subtitle}>Ingresa como {(roleFromRoute || 'customer') === 'seamstress' ? 'Modista' : 'Cliente'}</Text>
                    </View>

                    <View style={styles.form}>
                        {/* Botón de Google OAuth 2.0 */}
                        <TouchableOpacity
                            style={[styles.googleButton, isGoogleLoading && styles.buttonDisabled]}
                            onPress={handleGoogleLogin}
                            disabled={isGoogleLoading}
                            activeOpacity={0.85}
                        >
                            {isGoogleLoading ? (
                                <ActivityIndicator size="small" color="#4285F4" />
                            ) : (
                                <>
                                    <Ionicons name="logo-google" size={20} color="#EA4335" style={{ marginRight: 10 }} />
                                    <Text style={styles.googleButtonText}>Continuar con Google</Text>
                                </>
                            )}
                        </TouchableOpacity>

                        <View style={styles.dividerContainer}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>o ingresa con tu correo</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput accessibilityLabel="Correo electrónico"
                                style={styles.input}
                                placeholder="Correo electrónico"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                style={styles.atButton}
                                accessibilityRole="button"
                                accessibilityLabel="Escribir arroba"
                                onPress={() => setEmail((prev) => prev + '@')}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.atButtonText}>@</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.quickChipsRow}>
                            <TouchableOpacity
                                style={styles.quickChip}
                                onPress={() => setEmail((prev) => (prev.includes('@') ? prev : prev + '@gmail.com'))}
                            >
                                <Text style={styles.quickChipText}>+ @gmail.com</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.quickChip}
                                onPress={() => setEmail((prev) => (prev.includes('@') ? prev : prev + '@hotmail.com'))}
                            >
                                <Text style={styles.quickChipText}>+ @hotmail.com</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="lock-closed-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput accessibilityLabel="Contraseña"
                                style={styles.input}
                                placeholder="Contraseña"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                            />
                        </View>

                        <TouchableOpacity
                            style={styles.forgotPasswordBtn}
                            onPress={() => navigation.navigate('ForgotPassword', { initialEmail: email.trim() })}
                        >
                            <Text style={styles.forgotPasswordText}>¿Olvidaste tu contraseña?</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
                            <Text style={styles.loginButtonText}>Iniciar Sesión</Text>
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={styles.registerLinkContainer} 
                            onPress={() => navigation.navigate('Register', { role: roleFromRoute || 'customer' })}
                        >
                            <Text style={styles.linkText}>
                                ¿No tienes cuenta? <Text style={styles.linkBold}>Regístrate</Text>
                            </Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 24,
        flexGrow: 1,
        justifyContent: 'flex-start',
    },
    backButton: {
        alignSelf: 'flex-start',
        paddingVertical: 6,
        paddingRight: 16,
        marginBottom: 12,
        marginTop: 2,
    },
    header: {
        marginBottom: 20,
        alignItems: 'center',
    },
    title: {

        fontWeight: '700',
        fontSize: 26,

        color: Colors.text,
        marginBottom: 6,
    },
    subtitle: {
        fontSize: 15,
        color: Colors.textSecondary,
    },
    form: {
        width: '100%',
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1.5,
        borderColor: Colors.border,
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginBottom: 16,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
    },
    googleButtonText: {
        color: Colors.text,
        fontSize: 15,
        fontWeight: '700',
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 14,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: Colors.border,
    },
    dividerText: {
        marginHorizontal: 12,
        fontSize: 13,
        color: Colors.textSecondary,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 2,
    },
    inputIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        fontSize: 15,
        color: Colors.text,
    },
    atButton: {
        backgroundColor: Colors.primarySoft,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.primaryMuted,
        marginLeft: 6,
    },
    atButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    quickChipsRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
        marginTop: -6,
    },
    quickChip: {
        backgroundColor: Colors.background,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    quickChipText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    forgotPasswordBtn: {
        alignSelf: 'flex-end',
        marginBottom: 16,
        marginTop: -4,
        paddingVertical: 4,
    },
    forgotPasswordText: {
        color: Colors.primary,
        fontSize: 13,
        fontWeight: '600',
    },
    loginButton: {
        backgroundColor: Colors.primary,
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 6,
        marginBottom: 16,
        elevation: 2,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    loginButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    registerLinkContainer: {
        paddingVertical: 8,
    },
    linkText: {
        textAlign: 'center',
        color: Colors.textSecondary,
        fontSize: 14,
    },
    linkBold: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
});

export default LoginScreen;
