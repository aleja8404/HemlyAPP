import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const ForgotPasswordScreen = ({ navigation, route }) => {
    const { initialEmail = '' } = route?.params || {};
    const { sendRecoveryCode, verifyRecoveryCode, updateAccountPassword } = useAuth();

    // 1: Solicitar código, 2: Ingresar código de 6 dígitos, 3: Crear nueva contraseña
    const [step, setStep] = useState(1);

    const [input, setInput] = useState(initialEmail);
    const [recoveryData, setRecoveryData] = useState({
        destination: '',
        method: 'email',
        email: '',
    });

    const [code, setCode] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [loading, setLoading] = useState(false);

    // ========================================================
    // PASO 1: Enviar Código
    // ========================================================
    const handleSendCode = async () => {
        if (!input.trim()) {
            Alert.alert('Campo Requerido', 'Por favor ingresa tu correo electrónico o número de celular registrado.');
            return;
        }

        setLoading(true);
        try {
            const res = await sendRecoveryCode({ input: input.trim() });
            if (res && res.success) {
                setRecoveryData({
                    destination: res.destination,
                    method: res.method,
                    email: res.email,
                });
                setStep(2);
                Alert.alert(
                    'Código Enviado',
                    res.message || 'Se ha enviado el código de 6 dígitos a tus datos registrados.'
                );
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

    // ========================================================
    // PASO 2: Verificar Código de 6 Dígitos
    // ========================================================
    const handleVerifyCode = async () => {
        if (!code.trim() || code.trim().length < 6) {
            Alert.alert('Código Incompleto', 'Por favor ingresa el código de 6 dígitos enviado.');
            return;
        }

        setLoading(true);
        try {
            const res = await verifyRecoveryCode({
                destination: recoveryData.destination,
                token: code.trim(),
                method: recoveryData.method,
            });

            if (res && res.success) {
                setStep(3);
                Alert.alert(
                    'Código Verificado',
                    'El código es correcto. Ahora puedes establecer tu nueva contraseña.'
                );
            } else {
                Alert.alert('Código Incorrecto', res?.error || 'El código ingresado no es válido o ha expirado.');
            }
        } catch (error) {
            console.error('Error verificando código:', error);
            Alert.alert('Error', 'No se pudo verificar el código ingresado.');
        } finally {
            setLoading(false);
        }
    };

    // ========================================================
    // PASO 3: Guardar Nueva Contraseña
    // ========================================================
    const handleSaveNewPassword = async () => {
        if (!newPassword || newPassword.length < 6) {
            Alert.alert('Contraseña Corta', 'La nueva contraseña debe tener al menos 6 caracteres.');
            return;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert('Contraseñas no coinciden', 'Por favor asegúrate de que las contraseñas sean idénticas.');
            return;
        }

        setLoading(true);
        try {
            const res = await updateAccountPassword({ newPassword });
            if (res && res.success) {
                Alert.alert(
                    '¡Contraseña Actualizada!',
                    'Tu contraseña ha sido cambiada exitosamente. Ya puedes iniciar sesión con tu nueva contraseña.',
                    [
                        {
                            text: 'Ir a Iniciar Sesión',
                            onPress: () => navigation.navigate('Login'),
                        },
                    ]
                );
            } else {
                Alert.alert('Error al Actualizar', res?.error || 'No se pudo guardar la nueva contraseña.');
            }
        } catch (error) {
            console.error('Error guardando nueva contraseña:', error);
            Alert.alert('Error', 'Ocurrió un problema al actualizar la contraseña.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {/* Botón de Regreso */}
                    <TouchableOpacity
                        onPress={() => {
                            if (step === 3) {
                                setStep(2);
                            } else if (step === 2) {
                                setStep(1);
                            } else if (navigation.canGoBack()) {
                                navigation.goBack();
                            } else {
                                navigation.navigate('Login');
                            }
                        }}
                        style={styles.backButton}
                    >
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>

                    {/* Indicador de Pasos 1, 2, 3 */}
                    <View style={styles.stepIndicatorRow}>
                        <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]}>
                            <Text style={[styles.stepDotText, step >= 1 && styles.stepDotTextActive]}>1</Text>
                        </View>
                        <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
                        <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]}>
                            <Text style={[styles.stepDotText, step >= 2 && styles.stepDotTextActive]}>2</Text>
                        </View>
                        <View style={[styles.stepLine, step >= 3 && styles.stepLineActive]} />
                        <View style={[styles.stepDot, step >= 3 && styles.stepDotActive]}>
                            <Text style={[styles.stepDotText, step >= 3 && styles.stepDotTextActive]}>3</Text>
                        </View>
                    </View>

                    {/* Encabezado */}
                    <View style={styles.header}>
                        <View style={styles.iconCircle}>
                            <Ionicons
                                name={
                                    step === 1
                                        ? 'key-outline'
                                        : step === 2
                                        ? 'chatbubble-ellipses-outline'
                                        : 'shield-checkmark-outline'
                                }
                                size={32}
                                color="#3B2896"
                            />
                        </View>
                        <Text style={styles.title}>
                            {step === 1 && 'Recuperar Contraseña'}
                            {step === 2 && 'Ingresar Código de 6 Dígitos'}
                            {step === 3 && 'Crear Nueva Contraseña'}
                        </Text>
                        <Text style={styles.subtitle}>
                            {step === 1 && 'Ingresa tu correo electrónico registrado para enviarte el código de verificación de 6 dígitos.'}
                            {step === 2 && `Ingresa a continuación el código de 6 dígitos enviado a tu correo ${recoveryData.destination}.`}
                            {step === 3 && 'Define tu nueva contraseña segura para ingresar a Hemly.'}
                        </Text>
                    </View>

                    {/* PASO 1: Solicitar Código */}
                    {step === 1 && (
                        <View style={styles.form}>
                            <Text style={styles.fieldLabel}>Correo Electrónico Registrado</Text>
                            <View style={styles.inputContainer}>
                                <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="ejemplo@correo.com"
                                    placeholderTextColor={Colors.textSecondary}
                                    value={input}
                                    onChangeText={setInput}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                />
                                <TouchableOpacity
                                    style={styles.atButton}
                                    onPress={() => setInput((prev) => prev + '@')}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.atButtonText}>@</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.quickChipsRow}>
                                <TouchableOpacity
                                    style={styles.quickChip}
                                    onPress={() => setInput((prev) => (prev.includes('@') ? prev : prev + '@gmail.com'))}
                                >
                                    <Text style={styles.quickChipText}>+ @gmail.com</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.quickChip}
                                    onPress={() => setInput((prev) => (prev.includes('@') ? prev : prev + '@hotmail.com'))}
                                >
                                    <Text style={styles.quickChipText}>+ @hotmail.com</Text>
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity
                                style={[styles.actionButton, loading && styles.buttonDisabled]}
                                onPress={handleSendCode}
                                disabled={loading}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <>
                                        <Text style={styles.actionButtonText}>Enviar Código al Correo</Text>
                                        <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* PASO 2: Ingresar Código */}
                    {step === 2 && (
                        <View style={styles.form}>
                            <Text style={styles.fieldLabel}>Código de Verificación (6 dígitos)</Text>
                            <View style={styles.inputContainer}>
                                <Ionicons name="key-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                <TextInput
                                    style={[styles.input, styles.codeInput]}
                                    placeholder="1 2 3 4 5 6"
                                    placeholderTextColor={Colors.textSecondary}
                                    value={code}
                                    onChangeText={setCode}
                                    keyboardType="number-pad"
                                    maxLength={6}
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.actionButton, loading && styles.buttonDisabled]}
                                onPress={handleVerifyCode}
                                disabled={loading}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.actionButtonText}>Verificar Código</Text>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.resendBtn}
                                onPress={handleSendCode}
                                disabled={loading}
                            >
                                <Text style={styles.resendText}>¿No recibiste el código? Reenviar</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* PASO 3: Crear Nueva Contraseña */}
                    {step === 3 && (
                        <View style={styles.form}>
                            <View style={styles.verifiedBadge}>
                                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                                <Text style={styles.verifiedBadgeText}>Código verificado correctamente</Text>
                            </View>

                            <Text style={styles.fieldLabel}>Nueva Contraseña</Text>
                            <View style={styles.inputContainer}>
                                <Ionicons name="lock-closed-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Mínimo 6 caracteres"
                                    placeholderTextColor={Colors.textSecondary}
                                    value={newPassword}
                                    onChangeText={setNewPassword}
                                    secureTextEntry
                                />
                            </View>

                            <Text style={styles.fieldLabel}>Confirmar Nueva Contraseña</Text>
                            <View style={styles.inputContainer}>
                                <Ionicons name="checkmark-circle-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Repite tu nueva contraseña"
                                    placeholderTextColor={Colors.textSecondary}
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    secureTextEntry
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.actionButton, loading && styles.buttonDisabled]}
                                onPress={handleSaveNewPassword}
                                disabled={loading}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.actionButtonText}>Guardar Nueva Contraseña</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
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
    stepIndicatorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    stepDot: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#E2E8F0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepDotActive: {
        backgroundColor: '#3B2896',
    },
    stepDotText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#64748B',
    },
    stepDotTextActive: {
        color: '#FFFFFF',
    },
    stepLine: {
        width: 40,
        height: 3,
        backgroundColor: '#E2E8F0',
        marginHorizontal: 6,
    },
    stepLineActive: {
        backgroundColor: '#3B2896',
    },
    header: {
        marginBottom: 24,
        alignItems: 'center',
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 14,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 6,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        paddingHorizontal: 12,
    },
    form: {
        width: '100%',
    },
    fieldLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 6,
        marginLeft: 2,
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
    atButton: {
        backgroundColor: '#EEF2FF',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#C7D2FE',
        marginLeft: 6,
    },
    atButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#3B2896',
    },
    quickChipsRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
        marginTop: -6,
    },
    quickChip: {
        backgroundColor: '#F1F5F9',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    quickChipText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#475569',
    },
    codeInput: {
        letterSpacing: 6,
        fontSize: 18,
        fontWeight: 'bold',
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ECFDF5',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#A7F3D0',
        gap: 8,
    },
    verifiedBadgeText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#065F46',
    },
    actionButton: {
        flexDirection: 'row',
        backgroundColor: '#3B2896',
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#3B2896',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    resendBtn: {
        paddingVertical: 8,
        alignItems: 'center',
    },
    resendText: {
        color: '#3B2896',
        fontSize: 14,
        fontWeight: '600',
    },
});

export default ForgotPasswordScreen;
