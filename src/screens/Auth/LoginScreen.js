import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import GoogleAuthModal from '../../components/GoogleAuthModal';
import { SupabaseAuthService } from '../../services/supabaseClient';

const LoginScreen = ({ navigation, route }) => {
    const { login, loginWithGoogle } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [googleModalVisible, setGoogleModalVisible] = useState(false);

    const roleFromRoute = route?.params?.role;

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Por favor ingresa email y contraseña');
            return;
        }

        const inferredRole = email.includes('costurera') || email.includes('seamstress') ? 'seamstress' : 'customer';
        const role = roleFromRoute || inferredRole;

        await login({
            email: email.trim().toLowerCase(),
            password: password,
            role: role,
        });
    };

    const handleGoogleSuccess = async (googleUser) => {
        try {
            const effectiveRole = roleFromRoute || googleUser?.role || 'customer';
            await loginWithGoogle({ ...googleUser, role: effectiveRole }, effectiveRole, true);
        } catch (e) {
            Alert.alert('Error', 'No se pudo iniciar sesión con Google');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <TouchableOpacity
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
                        <View style={styles.inputContainer}>
                            <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Correo electrónico"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="lock-closed-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Contraseña"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                            />
                        </View>

                        <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
                            <Text style={styles.loginButtonText}>Iniciar Sesión</Text>
                        </TouchableOpacity>

                        {/* Divisor con "o continúa con" */}
                        <View style={styles.dividerContainer}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>o continúa con</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        {/* Botón de Google */}
                        <TouchableOpacity style={styles.googleButton} onPress={() => setGoogleModalVisible(true)}>
                            <Ionicons name="logo-google" size={22} color="#EA4335" style={styles.googleIcon} />
                            <Text style={styles.googleButtonText}>Continuar con Google</Text>
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={styles.registerLinkContainer} 
                            onPress={() => navigation.navigate('Register', { role: roleFromRoute || 'customer' })}
                        >
                            <Text style={styles.linkText}>
                                No tienes cuenta? <Text style={styles.linkBold}>Regístrate</Text>
                            </Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Modal de Selección y Autenticación con Google */}
            <GoogleAuthModal
                visible={googleModalVisible}
                role={roleFromRoute || 'seamstress'}
                onClose={() => setGoogleModalVisible(false)}
                onAuthenticated={handleGoogleSuccess}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: 24,
        paddingTop: 10,
        flexGrow: 1,
        justifyContent: 'center',
    },
    backButton: {
        alignSelf: 'flex-start',
        padding: 8,
        marginBottom: 10,
    },
    header: {
        marginBottom: 32,
        alignItems: 'center',
    },
    title: {
        fontSize: 26,
        fontWeight: 'bold',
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
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E8E8E8',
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
    loginButton: {
        backgroundColor: '#3B2896',
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#3B2896',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    loginButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 12,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E0E0E0',
    },
    dividerText: {
        marginHorizontal: 12,
        color: Colors.textSecondary,
        fontSize: 13,
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1.5,
        borderColor: '#E0E0E0',
        borderRadius: 14,
        paddingVertical: 14,
        marginBottom: 20,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    googleIcon: {
        marginRight: 10,
    },
    googleButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#333333',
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
        color: '#3B2896',
        fontWeight: 'bold',
    },
});

export default LoginScreen;
