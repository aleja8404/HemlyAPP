import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Pressable,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
    Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../../utils/Alert';
import { Colors } from '../../constants/Colors';
import { Fonts, Radius, Shadow, Space } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import PressableScale from '../../components/PressableScale';
import { MIN_PASSWORD_LENGTH } from '../../utils/authErrors';

// Recuperar contraseña con el diseño de Stitch ("Recuperar contraseña - Hemly (Móvil)").
// Paso 1: correo. Paso 2: código de 6 dígitos + nueva contraseña en una sola pantalla.

const CODE_LENGTH = 6;
const RESEND_SECONDS = 45;
const PLACEHOLDER = '#94A3B8';

// "laura@gmail.com" -> "l•••@gmail.com"
const maskEmail = (email = '') => {
    const [user, domain] = email.split('@');
    if (!domain) return email;
    return `${user.slice(0, 1)}•••@${domain}`;
};

const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const PasswordField = ({ label, value, onChangeText, placeholder, editable = true }) => {
    const [visible, setVisible] = useState(false);
    const [focused, setFocused] = useState(false);
    return (
        <View>
            <Text style={styles.label}>{label}</Text>
            <View style={[styles.field, focused && styles.fieldFocused]}>
                <Icon name="lock-closed" size={16} color={PLACEHOLDER} />
                <TextInput
                    style={styles.fieldInput}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor={PLACEHOLDER}
                    secureTextEntry={!visible}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                    editable={editable}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    accessibilityLabel={label}
                />
                <Pressable
                    onPress={() => setVisible((v) => !v)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                    <Icon name={visible ? 'eye-off' : 'eye'} size={16} color={PLACEHOLDER} />
                </Pressable>
            </View>
        </View>
    );
};

const CodeBoxes = ({ value, onChange, editable }) => {
    const inputRef = useRef(null);
    const [focused, setFocused] = useState(false);
    const active = Math.min(value.length, CODE_LENGTH - 1);

    return (
        <Pressable
            style={styles.codeRow}
            onPress={() => inputRef.current?.focus()}
            accessible={false}
        >
            {Array.from({ length: CODE_LENGTH }).map((_, i) => {
                const isActive = editable && focused && i === active;
                return (
                    <View key={i} style={[styles.codeBox, isActive && styles.codeBoxActive]}>
                        {value[i] ? (
                            <Text style={styles.codeDigit}>{value[i]}</Text>
                        ) : isActive ? (
                            <View style={styles.caret} />
                        ) : null}
                    </View>
                );
            })}
            <TextInput
                ref={inputRef}
                value={value}
                onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, CODE_LENGTH))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={CODE_LENGTH}
                editable={editable}
                autoFocus
                caretHidden
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                style={styles.codeHiddenInput}
                accessibilityLabel="Código de 6 dígitos"
            />
        </Pressable>
    );
};

const ForgotPasswordScreen = ({ navigation, route }) => {
    const { initialEmail = '' } = route?.params || {};
    const { sendRecoveryCode, verifyRecoveryCode, updateAccountPassword, cancelRecovery } = useAuth();

    // Si la persona sale sin terminar, se cierra la sesión temporal que abrió el código.
    useEffect(() => () => {
        cancelRecovery();
    }, []);

    const [step, setStep] = useState(1);
    const [email, setEmail] = useState(initialEmail);
    const [emailFocused, setEmailFocused] = useState(false);
    const [recovery, setRecovery] = useState({ destination: '', method: 'email', email: '' });

    const [code, setCode] = useState('');
    const [verified, setVerified] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [resendIn, setResendIn] = useState(0);

    useEffect(() => {
        if (resendIn <= 0) return undefined;
        const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
        return () => clearTimeout(t);
    }, [resendIn]);

    const longEnough = newPassword.length >= MIN_PASSWORD_LENGTH;

    // ---------- Paso 1: enviar código ----------
    const handleSendCode = async () => {
        const value = (step === 1 ? email : recovery.email || email).trim();
        if (!value) {
            Alert.alert('Falta tu correo', 'Escribe el correo con el que te registraste.');
            return;
        }
        setLoading(true);
        try {
            const res = await sendRecoveryCode({ input: value });
            if (res?.success) {
                setRecovery({ destination: res.destination, method: res.method, email: res.email });
                setCode('');
                setResendIn(RESEND_SECONDS);
                setStep(2);
            } else {
                Alert.alert('Aviso', res?.error || 'No se pudo enviar el código de verificación.');
            }
        } catch (error) {
            console.error('Error enviando código:', error);
            Alert.alert('Error', 'Ocurrió un inconveniente al generar el código.');
        } finally {
            setLoading(false);
        }
    };

    // ---------- Paso 2: verificar código y guardar contraseña ----------
    const handleChangePassword = async () => {
        if (!verified && code.length < CODE_LENGTH) {
            Alert.alert('Código incompleto', 'Escribe el código de 6 dígitos que te enviamos.');
            return;
        }
        if (!longEnough) {
            Alert.alert('Contraseña corta', `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert('Las contraseñas no coinciden', 'Escribe la misma contraseña en los dos campos.');
            return;
        }

        setLoading(true);
        try {
            if (!verified) {
                const res = await verifyRecoveryCode({
                    destination: recovery.destination,
                    token: code,
                    method: recovery.method,
                });
                if (!res?.success) {
                    Alert.alert('Código incorrecto', res?.error || 'El código no es válido o ya expiró.');
                    return;
                }
                setVerified(true);
            }

            const res = await updateAccountPassword({ newPassword });
            if (res?.success) {
                Alert.alert(
                    'Contraseña actualizada',
                    'Por seguridad cerramos tu sesión en todos tus dispositivos. Inicia sesión con tu contraseña nueva.',
                    [{ text: 'Ir a iniciar sesión', onPress: () => navigation.navigate('Login') }]
                );
            } else {
                Alert.alert('No se pudo guardar', res?.error || 'No se pudo guardar la nueva contraseña.');
            }
        } catch (error) {
            console.error('Error cambiando contraseña:', error);
            Alert.alert('Error', 'Ocurrió un problema al actualizar la contraseña.');
        } finally {
            setLoading(false);
        }
    };

    const goBack = () => {
        if (step === 2) {
            // Si el código ya se usó, para volver a intentarlo hay que pedir otro.
            if (verified) cancelRecovery();
            setVerified(false);
            setCode('');
            setStep(1);
        } else if (navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate('Login');
        }
    };

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.flex}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View>
                        {/* Barra superior */}
                        <View style={styles.topBar}>
                            <PressableScale
                                onPress={goBack}
                                accessibilityLabel="Volver"
                                style={styles.backBtn}
                            >
                                <Icon name="arrow-back" size={20} color={Colors.primary} />
                            </PressableScale>
                            <Text style={styles.stepText}>PASO {step} DE 2</Text>
                        </View>

                        {/* Ilustración */}
                        <View style={styles.illustrationWrap}>
                            <Image
                                source={require('../../../assets/illustrations/sobre-candado.png')}
                                style={styles.illustration}
                                resizeMode="contain"
                                accessible={false}
                            />
                        </View>

                        {step === 1 ? (
                            <>
                                <View style={styles.header}>
                                    <Text style={styles.title} accessibilityRole="header">
                                        Recupera tu contraseña
                                    </Text>
                                    <Text style={styles.subtitle}>
                                        Escribe el correo con el que te registraste y te enviaremos un código de 6 dígitos.
                                    </Text>
                                </View>

                                <Text style={styles.label}>Correo electrónico</Text>
                                <View style={[styles.field, emailFocused && styles.fieldFocused]}>
                                    <Icon name="mail" size={16} color={PLACEHOLDER} />
                                    <TextInput
                                        style={styles.fieldInput}
                                        value={email}
                                        onChangeText={setEmail}
                                        placeholder="tucorreo@ejemplo.com"
                                        placeholderTextColor={PLACEHOLDER}
                                        autoCapitalize="none"
                                        autoComplete="email"
                                        keyboardType="email-address"
                                        textContentType="emailAddress"
                                        returnKeyType="send"
                                        onSubmitEditing={handleSendCode}
                                        onFocus={() => setEmailFocused(true)}
                                        onBlur={() => setEmailFocused(false)}
                                        accessibilityLabel="Correo electrónico"
                                    />
                                </View>
                            </>
                        ) : (
                            <>
                                <View style={styles.header}>
                                    <Text style={styles.title} accessibilityRole="header">
                                        Revisa tu correo
                                    </Text>
                                    <Text style={styles.subtitle}>
                                        Enviamos un código de 6 dígitos a{' '}
                                        <Text style={styles.subtitleStrong}>{maskEmail(recovery.destination)}</Text>
                                    </Text>
                                </View>

                                <CodeBoxes value={code} onChange={setCode} editable={!verified && !loading} />

                                <View style={styles.resendRow}>
                                    {verified ? (
                                        <Text style={styles.resendText}>Código verificado</Text>
                                    ) : resendIn > 0 ? (
                                        <Text style={styles.resendText}>
                                            Reenviar código en <Text style={styles.resendStrong}>{formatTime(resendIn)}</Text>
                                        </Text>
                                    ) : (
                                        <Pressable onPress={handleSendCode} disabled={loading} hitSlop={10} accessibilityRole="button">
                                            <Text style={styles.resendLink}>Reenviar código</Text>
                                        </Pressable>
                                    )}
                                </View>

                                <View style={styles.form}>
                                    <PasswordField
                                        label="Nueva contraseña"
                                        value={newPassword}
                                        onChangeText={setNewPassword}
                                        placeholder="Escribe tu nueva contraseña"
                                    />
                                    <PasswordField
                                        label="Repite tu nueva contraseña"
                                        value={confirmPassword}
                                        onChangeText={setConfirmPassword}
                                        placeholder="Confirma tu contraseña"
                                    />
                                    <View style={styles.rule}>
                                        <Icon
                                            name={longEnough ? 'checkmark-circle' : 'information-circle'}
                                            size={16}
                                            color={longEnough ? Colors.success : Colors.textMuted}
                                        />
                                        <Text style={[styles.ruleText, longEnough && styles.ruleTextOk]}>
                                            Mínimo {MIN_PASSWORD_LENGTH} caracteres
                                        </Text>
                                    </View>
                                </View>
                            </>
                        )}
                    </View>

                    {/* Acción principal */}
                    <View style={styles.bottom}>
                        <PressableScale
                            haptic="light"
                            onPress={step === 1 ? handleSendCode : handleChangePassword}
                            disabled={loading}
                            containerStyle={styles.ctaContainer}
                            style={[styles.cta, loading && styles.ctaDisabled]}
                        >
                            {loading ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <>
                                    <Text style={styles.ctaText}>
                                        {step === 1 ? 'Enviar código' : 'Cambiar contraseña'}
                                    </Text>
                                    <Icon name="arrow-forward" size={16} color="#FFFFFF" />
                                </>
                            )}
                        </PressableScale>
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
        paddingTop: 20,
        paddingBottom: 32,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
    },

    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepText: {
        ...Fonts.semibold,
        fontSize: 12,
        letterSpacing: 1.2,
        color: PLACEHOLDER,
    },

    illustrationWrap: { alignItems: 'center', marginVertical: 12 },
    illustration: { width: 144, height: 144 },

    header: { alignItems: 'center', marginBottom: 24 },
    title: {
        ...Fonts.extrabold,
        fontSize: 28,
        lineHeight: 34,
        letterSpacing: -0.7,
        color: Colors.primary,
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        ...Fonts.regular,
        fontSize: 14,
        lineHeight: 22,
        color: Colors.textSecondary,
        textAlign: 'center',
        paddingHorizontal: 8,
    },
    subtitleStrong: { ...Fonts.medium, color: Colors.primary },

    codeRow: {
        flexDirection: 'row',
        gap: 8,
        width: '100%',
        maxWidth: 340,
        alignSelf: 'center',
    },
    codeBox: {
        flex: 1,
        height: 56,
        borderRadius: Radius.input,
        backgroundColor: Colors.surfaceMuted,
        borderWidth: 2,
        borderColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },
    codeBoxActive: { borderColor: Colors.primary },
    codeDigit: { ...Fonts.bold, fontSize: 20, color: Colors.primary },
    caret: { width: 2, height: 24, backgroundColor: Colors.primary },
    codeHiddenInput: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0,
        color: 'transparent',
    },

    resendRow: { alignItems: 'center', marginTop: 12, marginBottom: 20 },
    resendText: { ...Fonts.medium, fontSize: 12, color: Colors.textSecondary },
    resendStrong: { ...Fonts.semibold, color: Colors.text },
    resendLink: { ...Fonts.semibold, fontSize: 13, color: Colors.accent },

    form: { gap: 14 },
    label: {
        ...Fonts.semibold,
        fontSize: 12,
        color: Colors.text,
        marginBottom: 6,
        marginLeft: 4,
    },
    field: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        height: 52,
        borderRadius: 16,
        backgroundColor: Colors.surfaceMuted,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    fieldFocused: { borderColor: Colors.primary, backgroundColor: Colors.surface },
    fieldInput: {
        ...Fonts.medium,
        flex: 1,
        height: '100%',
        fontSize: 14,
        color: Colors.primary,
        ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
    },
    rule: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 4 },
    ruleText: { ...Fonts.medium, fontSize: 12, color: Colors.textMuted },
    ruleTextOk: { color: Colors.success },

    bottom: { paddingTop: 24 },
    ctaContainer: { alignSelf: 'stretch' },
    cta: {
        height: 56,
        borderRadius: Radius.pill,
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        ...Shadow.float,
    },
    ctaDisabled: { opacity: 0.7 },
    ctaText: { ...Fonts.semibold, fontSize: 15, color: '#FFFFFF' },
});

export default ForgotPasswordScreen;
