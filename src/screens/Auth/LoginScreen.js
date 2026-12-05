import React, { useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
    Image,
    Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../../utils/Alert';
import { Colors } from '../../constants/Colors';
import { Fonts, Radius, Shadow, Space } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';
import Icon, { Ionicons } from '../../components/Icon';
import PressableScale from '../../components/PressableScale';

// "Iniciar sesión" con el diseño de Stitch ("Iniciar sesión - Hemly (Móvil)").

const MUTED = '#5B5F6E';
const FIELD_BG = Colors.surfaceMuted;

const Field = ({ label, icon, children, focused }) => (
    <View style={styles.fieldWrap}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.field, focused && styles.fieldFocused]}>
            <Icon name={icon} size={20} color={focused ? Colors.primary : '#8A8E9C'} />
            {children}
        </View>
    </View>
);

const LoginScreen = ({ navigation, route }) => {
    const { login, loginWithGoogle } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [focus, setFocus] = useState(null);
    const [loading, setLoading] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const passwordRef = useRef(null);

    const role = route?.params?.role || 'customer';
    const isSeamstress = role === 'seamstress';

    // El correo pertenece al otro rol: solo se informa. El rol elegido no se
    // cambia por la persona (en web el aviso es un "Aceptar" y lo cambiaba sin querer).
    const showWrongRole = (res) => {
        setPassword('');
        Alert.alert('No puedes entrar con este rol', res.error);
    };

    const handleLogin = async () => {
        if (!email.trim() || !password) {
            Alert.alert('Faltan datos', 'Escribe tu correo y tu contraseña.');
            return;
        }

        setLoading(true);
        let res;
        try {
            res = await login({ email: email.trim().toLowerCase(), password, role });
        } finally {
            setLoading(false);
        }

        if (res && res.success === false) {
            if (res.wrongRole) {
                showWrongRole(res);
            } else if (res.notRegistered) {
                Alert.alert(
                    'Correo no registrado',
                    res.error || 'Este correo no está registrado en Hemly. Crea tu cuenta primero.',
                    [
                        { text: 'Cancelar', style: 'cancel' },
                        { text: 'Crear cuenta', onPress: () => navigation.navigate('Register', { role }) },
                    ]
                );
            } else {
                Alert.alert('No pudimos iniciar sesión', res.error || 'Revisa tus datos e intenta de nuevo.');
            }
        }
    };

    const handleGoogleLogin = async () => {
        setIsGoogleLoading(true);
        try {
            const res = await loginWithGoogle(role);
            if (res?.wrongRole) {
                showWrongRole(res);
            } else if (res?.error && !res?.cancelled) {
                Alert.alert('No se pudo entrar con Google', res.error);
            }
        } catch (error) {
            console.error('Google Auth Login error:', error);
            Alert.alert('Error', 'No se pudo completar el inicio de sesión con Google.');
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const goBack = () => {
        if (navigation.canGoBack()) navigation.goBack();
        else navigation.navigate('RoleSelection');
    };

    // Atajo para completar el dominio del correo.
    const addDomain = (domain) => setEmail((prev) => (prev.includes('@') ? prev : `${prev.trim()}${domain}`));
    const showDomains = email.length > 0 && !email.includes('@');

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View>
                        <PressableScale onPress={goBack} accessibilityLabel="Volver" style={styles.roundBtn}>
                            <Icon name="arrow-back" size={20} color={Colors.primary} />
                        </PressableScale>

                        <Image
                            source={require('../../../assets/illustrations/carrete-hilo.png')}
                            style={styles.illustration}
                            resizeMode="contain"
                            accessible={false}
                        />

                        <Text style={styles.title} accessibilityRole="header">Bienvenido de nuevo</Text>
                        <Text style={styles.subtitle}>
                            {isSeamstress ? 'Ingresa para continuar con tu taller' : 'Ingresa para ver tus pedidos y medidas'}
                        </Text>
                        <View style={styles.roleChip}>
                            <Icon name={isSeamstress ? 'cut' : 'person'} size={13} color={Colors.primary} />
                            <Text style={styles.roleChipText}>{isSeamstress ? 'Modista' : 'Cliente'}</Text>
                        </View>

                        <View style={styles.form}>
                            <Field label="Correo electrónico" icon="mail" focused={focus === 'email'}>
                                <TextInput
                                    accessibilityLabel="Correo electrónico"
                                    style={styles.input}
                                    placeholder="tucorreo@ejemplo.com"
                                    placeholderTextColor="#9A9DAA"
                                    value={email}
                                    onChangeText={setEmail}
                                    onFocus={() => setFocus('email')}
                                    onBlur={() => setFocus(null)}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    autoComplete="email"
                                    textContentType="emailAddress"
                                    returnKeyType="next"
                                    onSubmitEditing={() => passwordRef.current?.focus()}
                                />
                            </Field>

                            {showDomains ? (
                                <View style={styles.domains}>
                                    {['@gmail.com', '@hotmail.com'].map((d) => (
                                        <Pressable
                                            key={d}
                                            onPress={() => addDomain(d)}
                                            style={styles.domainChip}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Completar con ${d}`}
                                        >
                                            <Text style={styles.domainText}>{d}</Text>
                                        </Pressable>
                                    ))}
                                </View>
                            ) : null}

                            <Field label="Contraseña" icon="lock-closed" focused={focus === 'password'}>
                                <TextInput
                                    ref={passwordRef}
                                    accessibilityLabel="Contraseña"
                                    style={styles.input}
                                    placeholder="Tu contraseña"
                                    placeholderTextColor="#9A9DAA"
                                    value={password}
                                    onChangeText={setPassword}
                                    onFocus={() => setFocus('password')}
                                    onBlur={() => setFocus(null)}
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                    autoComplete="password"
                                    textContentType="password"
                                    returnKeyType="go"
                                    onSubmitEditing={handleLogin}
                                />
                                <Pressable
                                    onPress={() => setShowPassword((v) => !v)}
                                    hitSlop={10}
                                    accessibilityRole="button"
                                    accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                >
                                    <Icon name={showPassword ? 'eye-off' : 'eye'} size={20} color="#8A8E9C" />
                                </Pressable>
                            </Field>

                            <Pressable
                                onPress={() => navigation.navigate('ForgotPassword', { initialEmail: email.trim() })}
                                style={styles.forgot}
                                hitSlop={8}
                                accessibilityRole="link"
                            >
                                <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
                            </Pressable>

                            <PressableScale
                                haptic="light"
                                onPress={handleLogin}
                                disabled={loading}
                                accessibilityLabel="Iniciar sesión"
                                containerStyle={styles.ctaContainer}
                                style={[styles.cta, loading && styles.ctaDisabled]}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.ctaText}>Iniciar sesión</Text>
                                )}
                            </PressableScale>

                            <View style={styles.divider}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>o</Text>
                                <View style={styles.dividerLine} />
                            </View>

                            <PressableScale
                                onPress={handleGoogleLogin}
                                disabled={isGoogleLoading}
                                accessibilityLabel="Continuar con Google"
                                containerStyle={styles.ctaContainer}
                                style={[styles.google, isGoogleLoading && styles.ctaDisabled]}
                            >
                                {isGoogleLoading ? (
                                    <ActivityIndicator color={Colors.primary} />
                                ) : (
                                    <>
                                        <Ionicons name="logo-google" size={18} color="#EA4335" />
                                        <Text style={styles.googleText}>Continuar con Google</Text>
                                    </>
                                )}
                            </PressableScale>
                        </View>
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>¿No tienes cuenta? </Text>
                        <Pressable
                            onPress={() => navigation.navigate('Register', { role })}
                            hitSlop={8}
                            accessibilityRole="link"
                        >
                            <Text style={styles.footerLink}>Crear cuenta</Text>
                        </Pressable>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.surface },
    flex: { flex: 1 },
    scroll: {
        flexGrow: 1,
        justifyContent: 'space-between',
        paddingHorizontal: Space.screen,
        paddingTop: 12,
        paddingBottom: 16,
        width: '100%',
        maxWidth: 440,
        alignSelf: 'center',
    },

    roundBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: FIELD_BG,
        alignItems: 'center',
        justifyContent: 'center',
    },
    illustration: { width: 128, height: 128, alignSelf: 'center', marginTop: 8, marginBottom: 20 },

    title: {
        ...Fonts.bold,
        fontSize: 26,
        lineHeight: 32,
        letterSpacing: -0.6,
        color: Colors.primary,
        textAlign: 'center',
    },
    subtitle: { ...Fonts.regular, fontSize: 14, color: MUTED, textAlign: 'center', marginTop: 4 },
    roleChip: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        gap: 6,
        marginTop: 12,
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: Radius.pill,
        backgroundColor: Colors.primarySoft,
    },
    roleChipText: { ...Fonts.semibold, fontSize: 12, color: Colors.primary },

    form: { marginTop: 28, gap: 18 },
    fieldWrap: { gap: 6 },
    label: { ...Fonts.semibold, fontSize: 12, letterSpacing: 0.2, color: Colors.text, paddingHorizontal: 4 },
    field: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        height: 54,
        paddingHorizontal: 18,
        borderRadius: Radius.pill,
        backgroundColor: FIELD_BG,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    fieldFocused: { borderColor: Colors.primary, backgroundColor: Colors.surface },
    input: {
        flex: 1,
        ...Fonts.regular,
        fontSize: 15,
        color: Colors.text,
        paddingVertical: 0,
        ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
    },

    domains: { flexDirection: 'row', gap: 8, marginTop: -8, paddingHorizontal: 4 },
    domainChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: Radius.pill,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    domainText: { ...Fonts.medium, fontSize: 12, color: MUTED },

    forgot: { alignSelf: 'flex-end', marginTop: -8, paddingHorizontal: 4 },
    forgotText: { ...Fonts.semibold, fontSize: 13, color: Colors.primary },

    ctaContainer: { alignSelf: 'stretch' },
    cta: {
        height: 56,
        borderRadius: Radius.pill,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadow.float,
    },
    ctaDisabled: { opacity: 0.7 },
    ctaText: { ...Fonts.semibold, fontSize: 16, color: '#FFFFFF' },

    divider: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
    dividerText: { ...Fonts.regular, fontSize: 13, color: '#9A9DAA' },

    google: {
        height: 56,
        borderRadius: Radius.pill,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.surface,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    googleText: { ...Fonts.semibold, fontSize: 15, color: Colors.text },

    footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingTop: 28 },
    footerText: { ...Fonts.regular, fontSize: 14, color: MUTED },
    footerLink: { ...Fonts.semibold, fontSize: 14, color: Colors.accent },
});

export default LoginScreen;
