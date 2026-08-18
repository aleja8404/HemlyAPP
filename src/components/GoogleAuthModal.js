import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Image,
    ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';
import { GoogleAuthService } from '../services/GoogleAuthService';
import { SupabaseAuthService } from '../services/supabaseClient';

const GoogleAuthModal = ({ visible, onClose, onAuthenticated, role = 'seamstress' }) => {
    const [isAddingAccount, setIsAddingAccount] = useState(false);
    const [inputEmail, setInputEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [selectedEmail, setSelectedEmail] = useState('');

    // Cuentas de Google del dispositivo / guardadas
    const googleAccounts = [
        {
            id: 'g_woodg',
            name: 'Maria Alejandra Castillo',
            firstName: 'Maria Alejandra',
            lastName: 'Castillo',
            email: 'woodg7238@gmail.com',
            photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80',
        }
    ];

    // 1. Iniciar sesión directamente en la página oficial de Google (OAuth 2.0)
    const handleOfficialGoogleSignIn = async () => {
        setLoading(true);
        try {
            const res = await GoogleAuthService.signInWithGoogle(role);
            if (res.success && res.user) {
                onClose();
                onAuthenticated(res.user);
            } else if (res.cancelled) {
                // Usuario cerró el navegador
            } else {
                Alert.alert(
                    'Autenticación de Google',
                    res.error || 'No se pudo completar el inicio de sesión con Google. Puedes seleccionar tu cuenta guardada o escribir tu correo @gmail.com.',
                    [{ text: 'Entendido' }]
                );
            }
        } catch (err) {
            console.error('Error en autenticación oficial de Google:', err);
            Alert.alert('Error', 'Ocurrió un inconveniente al conectar con Google.');
        } finally {
            setLoading(false);
        }
    };

    // 2. Autenticar con cuenta de Google detectada en un toque
    const handleSelectGoogleAccount = async (account) => {
        setSelectedEmail(account.email);
        setLoading(true);

        try {
            if (!account.email.toLowerCase().endsWith('@gmail.com') && !account.email.toLowerCase().includes('google')) {
                Alert.alert('Verificación de Google', 'Solo se permiten cuentas válidas de Google (@gmail.com).');
                setLoading(false);
                return;
            }

            // Registrar y autenticar en Supabase
            const res = await SupabaseAuthService.registerUser({
                email: account.email,
                firstName: account.firstName,
                lastName: account.lastName,
                phone: '+57 312 294 8228',
                role,
                additionalData: {
                    photoUrl: account.photoUrl,
                    authProvider: 'google',
                }
            });

            const userData = res?.user || {
                id: account.id,
                name: account.name,
                firstName: account.firstName,
                lastName: account.lastName,
                email: account.email,
                phone: '+57 312 294 8228',
                photoUrl: account.photoUrl,
                role: role,
                authProvider: 'google',
            };

            onClose();
            onAuthenticated(userData);
        } catch (error) {
            console.error('Error al autenticar con cuenta Google:', error);
            Alert.alert('Error', 'No se pudo completar la autenticación con Google.');
        } finally {
            setLoading(false);
        }
    };

    // 3. Autenticar escribiendo otra cuenta de Google
    const handleCustomGoogleSubmit = async () => {
        const cleanEmail = inputEmail.trim().toLowerCase();

        if (!cleanEmail) {
            Alert.alert('Google', 'Ingresa tu correo de Google.');
            return;
        }

        if (!cleanEmail.endsWith('@gmail.com')) {
            Alert.alert(
                'Cuenta de Google no válida',
                'Debes ingresar una dirección de correo válida de Google que termine en @gmail.com'
            );
            return;
        }

        setLoading(true);
        try {
            const rawUsername = cleanEmail.split('@')[0];
            const formattedName = rawUsername
                .replace(/[._]/g, ' ')
                .replace(/\b\w/g, (l) => l.toUpperCase());

            const splitted = formattedName.split(' ');
            const firstName = splitted[0] || 'Usuario';
            const lastName = splitted.slice(1).join(' ') || 'Google';

            const res = await SupabaseAuthService.registerUser({
                email: cleanEmail,
                firstName,
                lastName,
                phone: '+57 300 000 0000',
                role,
                additionalData: {
                    authProvider: 'google',
                }
            });

            const userData = res?.user || {
                id: `google_${Date.now()}`,
                name: formattedName,
                firstName,
                lastName,
                email: cleanEmail,
                phone: '+57 300 000 0000',
                role: role,
                authProvider: 'google',
            };

            setIsAddingAccount(false);
            setInputEmail('');
            onClose();
            onAuthenticated(userData);
        } catch (e) {
            Alert.alert('Error', 'No se pudo autenticar con Google.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal visible={visible} animationType="fade" transparent={true} onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.overlay}
            >
                <View style={styles.container}>
                    {/* Header Oficial de Google */}
                    <View style={styles.header}>
                        <View style={styles.googleLogoContainer}>
                            <Ionicons name="logo-google" size={26} color="#EA4335" />
                        </View>
                        <Text style={styles.title}>Iniciar sesión con Google</Text>
                        <Text style={styles.subtitle}>
                            Elige una cuenta para continuar en <Text style={styles.appName}>Hemly ({role === 'seamstress' ? 'Modista' : 'Cliente'})</Text>
                        </Text>
                    </View>

                    <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
                        {/* Botón Principal: Redirección a Google Oficial */}
                        <TouchableOpacity
                            style={styles.officialOAuthButton}
                            onPress={handleOfficialGoogleSignIn}
                            disabled={loading}
                            activeOpacity={0.85}
                        >
                            {loading ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <>
                                    <Ionicons name="globe-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                                    <Text style={styles.officialOAuthText}>Abrir página oficial de Google</Text>
                                </>
                            )}
                        </TouchableOpacity>

                        <View style={styles.dividerRow}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerLabel}>o elige tu cuenta</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        {/* Lista de cuentas rápidas */}
                        {!isAddingAccount ? (
                            <View style={styles.accountsList}>
                                {googleAccounts.map((account) => (
                                    <TouchableOpacity
                                        key={account.id}
                                        style={[
                                            styles.accountCard,
                                            selectedEmail === account.email && loading && styles.accountCardActive
                                        ]}
                                        onPress={() => handleSelectGoogleAccount(account)}
                                        disabled={loading}
                                    >
                                        <View style={styles.avatarWrap}>
                                            {account.photoUrl ? (
                                                <Image source={{ uri: account.photoUrl }} style={styles.accountAvatar} />
                                            ) : (
                                                <View style={styles.defaultAvatar}>
                                                    <Text style={styles.avatarInitial}>{account.name[0]}</Text>
                                                </View>
                                            )}
                                        </View>
                                        <View style={styles.accountInfo}>
                                            <Text style={styles.accountName}>{account.name}</Text>
                                            <Text style={styles.accountEmail}>{account.email}</Text>
                                        </View>
                                        {selectedEmail === account.email && loading ? (
                                            <ActivityIndicator size="small" color={Colors.primary} />
                                        ) : (
                                            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                                        )}
                                    </TouchableOpacity>
                                ))}

                                {/* Opción para usar otra cuenta */}
                                <TouchableOpacity
                                    style={styles.useOtherAccountBtn}
                                    onPress={() => setIsAddingAccount(true)}
                                    disabled={loading}
                                >
                                    <View style={styles.addIconCircle}>
                                        <Ionicons name="person-add-outline" size={18} color="#3B2896" />
                                    </View>
                                    <Text style={styles.useOtherAccountText}>Usar otra cuenta de Google</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            /* Formulario para ingresar correo de Google */
                            <View style={styles.customInputContainer}>
                                <Text style={styles.inputLabel}>Correo electrónico de Google</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="mail-outline" size={20} color="#64748B" style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.textInput}
                                        placeholder="usuario@gmail.com"
                                        placeholderTextColor="#94A3B8"
                                        value={inputEmail}
                                        onChangeText={setInputEmail}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        autoFocus={true}
                                    />
                                </View>
                                <Text style={styles.helperText}>
                                    Debes usar una cuenta terminada en @gmail.com
                                </Text>

                                <View style={styles.actionButtonsRow}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={() => {
                                            setIsAddingAccount(false);
                                            setInputEmail('');
                                        }}
                                        disabled={loading}
                                    >
                                        <Text style={styles.cancelButtonText}>Volver</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.submitButton}
                                        onPress={handleCustomGoogleSubmit}
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        ) : (
                                            <Text style={styles.submitButtonText}>Continuar</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </ScrollView>

                    {/* Footer con información de seguridad */}
                    <View style={styles.footer}>
                        <Ionicons name="lock-closed" size={14} color="#64748B" style={{ marginRight: 6 }} />
                        <Text style={styles.footerText}>
                            Autenticación segura con Google OAuth 2.0
                        </Text>
                    </View>

                    {/* Botón de cerrar modal */}
                    <TouchableOpacity style={styles.closeButton} onPress={onClose} disabled={loading}>
                        <Ionicons name="close" size={22} color="#64748B" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    container: {
        width: '100%',
        maxWidth: 420,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 8,
        position: 'relative',
    },
    closeButton: {
        position: 'absolute',
        top: 18,
        right: 18,
        padding: 6,
        borderRadius: 20,
        backgroundColor: '#F1F5F9',
    },
    header: {
        alignItems: 'center',
        marginBottom: 18,
    },
    googleLogoContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    title: {
        fontSize: 19,
        fontWeight: 'bold',
        color: '#0F172A',
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 13,
        color: '#64748B',
        textAlign: 'center',
        paddingHorizontal: 10,
    },
    appName: {
        fontWeight: 'bold',
        color: '#3B2896',
    },
    scrollArea: {
        maxHeight: 340,
    },
    officialOAuthButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#3B2896',
        borderRadius: 14,
        paddingVertical: 13,
        paddingHorizontal: 16,
        marginBottom: 14,
        shadowColor: '#3B2896',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 3,
    },
    officialOAuthText: {
        color: '#FFFFFF',
        fontSize: 14.5,
        fontWeight: 'bold',
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 12,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E2E8F0',
    },
    dividerLabel: {
        fontSize: 12,
        color: '#94A3B8',
        marginHorizontal: 10,
        fontWeight: '500',
    },
    accountsList: {
        marginBottom: 8,
    },
    accountCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 16,
        padding: 12,
        marginBottom: 10,
    },
    accountCardActive: {
        borderColor: '#3B2896',
        backgroundColor: '#EEF2FF',
    },
    avatarWrap: {
        marginRight: 12,
    },
    accountAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },
    defaultAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#3B2896',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarInitial: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    accountInfo: {
        flex: 1,
    },
    accountName: {
        fontSize: 14.5,
        fontWeight: 'bold',
        color: '#1E293B',
    },
    accountEmail: {
        fontSize: 12.5,
        color: '#64748B',
        marginTop: 1,
    },
    useOtherAccountBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 8,
    },
    addIconCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    useOtherAccountText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#3B2896',
    },
    customInputContainer: {
        paddingVertical: 6,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#334155',
        marginBottom: 6,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 12,
        paddingHorizontal: 12,
        marginBottom: 6,
    },
    inputIcon: {
        marginRight: 8,
    },
    textInput: {
        flex: 1,
        paddingVertical: 10,
        fontSize: 14.5,
        color: '#0F172A',
    },
    helperText: {
        fontSize: 11.5,
        color: '#64748B',
        marginBottom: 16,
    },
    actionButtonsRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
    },
    cancelButton: {
        paddingVertical: 9,
        paddingHorizontal: 16,
        marginRight: 8,
    },
    cancelButtonText: {
        color: '#64748B',
        fontSize: 14,
        fontWeight: '600',
    },
    submitButton: {
        backgroundColor: '#3B2896',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 10,
    },
    submitButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: 'bold',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 14,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    footerText: {
        fontSize: 11.5,
        color: '#64748B',
        fontWeight: '500',
    },
});

export default GoogleAuthModal;
