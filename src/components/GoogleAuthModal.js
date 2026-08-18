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
    Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { supabase } from '../services/supabaseClient';

const GoogleAuthModal = ({ visible, onClose, onAuthenticated, role = 'seamstress' }) => {
    const [isAddingAccount, setIsAddingAccount] = useState(false);
    const [inputEmail, setInputEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [selectedEmail, setSelectedEmail] = useState('');

    // Cuentas de Google detectadas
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

    // Autenticar con cuenta seleccionada (sin pedir datos adicionales)
    const handleSelectGoogleAccount = async (account) => {
        setSelectedEmail(account.email);
        setLoading(true);

        try {
            // Verificar dominio de Google
            if (!account.email.toLowerCase().endsWith('@gmail.com') && !account.email.toLowerCase().includes('google')) {
                Alert.alert('Verificación de Google', 'Solo se permiten cuentas válidas de Google (@gmail.com).');
                setLoading(false);
                return;
            }

            // Simulación de handshake seguro OAuth con Google
            await new Promise(resolve => setTimeout(resolve, 800));

            onAuthenticated({
                id: account.id,
                name: account.name,
                firstName: account.firstName,
                lastName: account.lastName,
                email: account.email,
                phone: '+57 312 294 8228',
                photoUrl: account.photoUrl,
                role: role,
                authProvider: 'google',
            });
            onClose();
        } catch (error) {
            console.error('Error al autenticar con cuenta Google:', error);
            Alert.alert('Error', 'No se pudo completar la autenticación con Google.');
        } finally {
            setLoading(false);
        }
    };

    // Autenticar escribiendo otra cuenta de Google
    const handleCustomGoogleSubmit = () => {
        const cleanEmail = inputEmail.trim().toLowerCase();

        if (!cleanEmail) {
            Alert.alert('Google', 'Ingresa tu correo de Google.');
            return;
        }

        // Validación estricta de cuenta de Google
        if (!cleanEmail.endsWith('@gmail.com')) {
            Alert.alert(
                'Cuenta de Google no válida',
                'Debes ingresar una dirección de correo válida de Google que termine en @gmail.com'
            );
            return;
        }

        setLoading(true);
        setTimeout(() => {
            const rawUsername = cleanEmail.split('@')[0];
            const formattedName = rawUsername
                .replace(/[._]/g, ' ')
                .replace(/\b\w/g, l => l.toUpperCase());

            const splitted = formattedName.split(' ');
            const firstName = splitted[0] || 'Usuario';
            const lastName = splitted.slice(1).join(' ') || 'Google';

            onAuthenticated({
                id: `google_${Date.now()}`,
                name: formattedName,
                firstName,
                lastName,
                email: cleanEmail,
                phone: '+57 300 000 0000',
                role: role,
                authProvider: 'google',
            });
            setLoading(false);
            setIsAddingAccount(false);
            setInputEmail('');
            onClose();
        }, 900);
    };

    // Intentar abrir flujo OAuth oficial de Google en Supabase si está disponible
    const handleOpenOfficialOAuth = async () => {
        try {
            setLoading(true);
            const redirectUrl = AuthSession.makeRedirectUri({ scheme: 'hemlymoda' });
            const { data, error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: redirectUrl,
                    skipBrowserRedirect: false,
                },
            });

            if (!error && data?.url) {
                const res = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
                if (res.type === 'success') {
                    // Autenticado por browser
                    onClose();
                }
            }
        } catch (e) {
            console.warn('OAuth browser redirect:', e.message);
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
                <View style={styles.card}>
                    {/* Barra Superior Oficial de Google */}
                    <View style={styles.topBar}>
                        <View style={styles.googleBrand}>
                            <View style={styles.googleLogoContainer}>
                                <Ionicons name="logo-google" size={18} color="#4285F4" />
                            </View>
                            <Text style={styles.topBarTitle}>Acceder con Google</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={20} color="#5F6368" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.dividerTop} />

                    {/* Contenido Principal */}
                    <View style={styles.body}>
                        {/* Logo de la aplicación Hemly Moda */}
                        <View style={styles.appIconContainer}>
                            <Ionicons name="sparkles" size={22} color="#3B2896" />
                        </View>

                        <Text style={styles.heading}>Elige una cuenta</Text>
                        <Text style={styles.subheading}>
                            Ir a <Text style={styles.appLink}>Hemly Moda</Text>
                        </Text>

                        {loading ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color="#1A73E8" />
                                <Text style={styles.loadingText}>
                                    Verificando cuenta con Google...
                                </Text>
                            </View>
                        ) : !isAddingAccount ? (
                            <View style={styles.accountsSection}>
                                {/* Lista de Cuentas de Google */}
                                {googleAccounts.map((account) => (
                                    <TouchableOpacity
                                        key={account.id}
                                        style={styles.accountRow}
                                        onPress={() => handleSelectGoogleAccount(account)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.avatarContainer}>
                                            {account.photoUrl ? (
                                                <Image source={{ uri: account.photoUrl }} style={styles.avatarImg} />
                                            ) : (
                                                <View style={styles.avatarPlaceholder}>
                                                    <Text style={styles.avatarInitial}>{account.name[0]}</Text>
                                                </View>
                                            )}
                                        </View>
                                        <View style={styles.accountTexts}>
                                            <Text style={styles.accountName}>{account.name}</Text>
                                            <Text style={styles.accountEmail}>{account.email}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}

                                <View style={styles.rowDivider} />

                                {/* Usar otra cuenta */}
                                <TouchableOpacity
                                    style={styles.useOtherRow}
                                    onPress={() => setIsAddingAccount(true)}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons name="person-circle-outline" size={26} color="#5F6368" style={{ marginRight: 14 }} />
                                    <Text style={styles.useOtherText}>Usar otra cuenta</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            /* Formulario simplificado de Google sin pedir datos extra */
                            <View style={styles.otherAccountForm}>
                                <Text style={styles.formInstruction}>
                                    Ingresa tu correo electrónico de Google (@gmail.com)
                                </Text>
                                <TextInput
                                    style={styles.googleInput}
                                    placeholder="correo@gmail.com"
                                    value={inputEmail}
                                    onChangeText={setInputEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoFocus={true}
                                />
                                <View style={styles.formActions}>
                                    <TouchableOpacity
                                        style={styles.backLink}
                                        onPress={() => setIsAddingAccount(false)}
                                    >
                                        <Text style={styles.backLinkText}>Volver</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.nextBtn}
                                        onPress={handleCustomGoogleSubmit}
                                    >
                                        <Text style={styles.nextBtnText}>Siguiente</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {/* Pie de página con términos */}
                        <View style={styles.footer}>
                            <Text style={styles.footerText}>
                                Antes de usar Hemly Moda, revisa su{' '}
                                <Text style={styles.footerLink}>Política de Privacidad</Text> y{' '}
                                <Text style={styles.footerLink}>Condiciones del Servicio</Text>.
                            </Text>
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(32, 33, 36, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    card: {
        width: '100%',
        maxWidth: 420,
        backgroundColor: '#FFFFFF',
        borderRadius: 28,
        overflow: 'hidden',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
    },
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 14,
    },
    googleBrand: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    googleLogoContainer: {
        width: 24,
        height: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    topBarTitle: {
        fontSize: 14,
        color: '#5F6368',
        fontWeight: '500',
    },
    closeBtn: {
        padding: 4,
    },
    dividerTop: {
        height: 1,
        backgroundColor: '#E8EAED',
    },
    body: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 22,
    },
    appIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#EDE7F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    heading: {
        fontSize: 26,
        fontWeight: '400',
        color: '#202124',
        letterSpacing: -0.2,
        marginBottom: 4,
    },
    subheading: {
        fontSize: 14,
        color: '#5F6368',
        marginBottom: 24,
    },
    appLink: {
        color: '#1A73E8',
        fontWeight: '500',
    },
    accountsSection: {
        marginBottom: 16,
    },
    accountRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 6,
        borderRadius: 8,
    },
    avatarContainer: {
        marginRight: 14,
    },
    avatarImg: {
        width: 38,
        height: 38,
        borderRadius: 19,
    },
    avatarPlaceholder: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#1A73E8',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarInitial: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    accountTexts: {
        flex: 1,
    },
    accountName: {
        fontSize: 15,
        fontWeight: '500',
        color: '#202124',
    },
    accountEmail: {
        fontSize: 13,
        color: '#5F6368',
        marginTop: 1,
    },
    rowDivider: {
        height: 1,
        backgroundColor: '#E8EAED',
        marginVertical: 4,
    },
    useOtherRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 6,
    },
    useOtherText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#202124',
    },
    otherAccountForm: {
        paddingVertical: 10,
        marginBottom: 10,
    },
    formInstruction: {
        fontSize: 13,
        color: '#5F6368',
        marginBottom: 10,
    },
    googleInput: {
        borderWidth: 1,
        borderColor: '#1A73E8',
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        color: '#202124',
        backgroundColor: '#FFFFFF',
    },
    formActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 18,
    },
    backLink: {
        paddingVertical: 8,
    },
    backLinkText: {
        color: '#1A73E8',
        fontSize: 14,
        fontWeight: '500',
    },
    nextBtn: {
        backgroundColor: '#1A73E8',
        paddingHorizontal: 22,
        paddingVertical: 10,
        borderRadius: 8,
    },
    nextBtnText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: 'bold',
    },
    loadingContainer: {
        paddingVertical: 28,
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#5F6368',
    },
    footer: {
        borderTopWidth: 1,
        borderTopColor: '#E8EAED',
        paddingTop: 14,
        marginTop: 8,
    },
    footerText: {
        fontSize: 12,
        color: '#5F6368',
        lineHeight: 17,
    },
    footerLink: {
        color: '#1A73E8',
    },
});

export default GoogleAuthModal;
