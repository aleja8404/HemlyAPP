import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
    Linking,
} from 'react-native';
import { Alert } from '../../utils/Alert';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import * as Location from 'expo-location';
import RegisterSuccessModal from '../../components/RegisterSuccessModal';
import { SupabaseAuthService } from '../../services/supabaseClient';
import { MIN_PASSWORD_LENGTH } from '../../utils/authErrors';

const RegisterScreen = ({ navigation, route }) => {
    const { role } = route?.params || { role: 'seamstress' };
    const { register, completeAuth, loginWithGoogle } = useAuth();

    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [gender, setGender] = useState('');
    const [birthDate, setBirthDate] = useState('');
    const [address, setAddress] = useState('');
    const [neighborhood, setNeighborhood] = useState('');
    const [city, setCity] = useState('');
    const [workshopName, setWorkshopName] = useState('');
    const [specialties, setSpecialties] = useState('');
    const [locationCoords, setLocationCoords] = useState(null);
    const [isFetchingLocation, setIsFetchingLocation] = useState(false);
    const [emergencyContactName, setEmergencyContactName] = useState('');
    const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
    const [emergencyContactRelation, setEmergencyContactRelation] = useState('');

    const [isRegistering, setIsRegistering] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const [successModalVisible, setSuccessModalVisible] = useState(false);
    const [registeredUserData, setRegisteredUserData] = useState(null);

    const handleGoogleRegister = async () => {
        setIsGoogleLoading(true);
        try {
            const res = await loginWithGoogle(role);
            if (res?.cancelled) {
                console.log('Registro con Google cancelado');
            } else if (res?.error) {
                Alert.alert('Error con Google OAuth', res.error || 'Ocurrió un error al registrarse con Google.');
            }
        } catch (error) {
            console.error('Google Auth Register error:', error);
            Alert.alert('Error', 'No se pudo completar el registro con Google.');
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const handleRequestLocation = async () => {
        setIsFetchingLocation(true);
        try {
            // Solicitar permisos en el sistema operativo del dispositivo
            const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                if (!canAskAgain) {
                    Alert.alert(
                        'Permiso de Ubicación Requerido',
                        role === 'seamstress'
                            ? 'Has denegado el acceso a la ubicación. Para que los clientes encuentren tu taller en el mapa, habilita el permiso en la configuración de tu dispositivo.'
                            : 'Has denegado el acceso a la ubicación. Para ver las modistas más cercanas a ti en el mapa, habilita el permiso en la configuración de tu dispositivo.',
                        [
                            { text: 'Cancelar', style: 'cancel' },
                            { text: 'Abrir Configuración', onPress: () => Linking.openSettings() },
                        ]
                    );
                } else {
                    Alert.alert(
                        'Permiso de Ubicación',
                        role === 'seamstress'
                            ? 'Para que los clientes cercanos puedan ver tu taller en el mapa, necesitamos el permiso de ubicación del sistema.'
                            : 'Para mostrarte las modistas y talleres más cercanos a ti, necesitamos el permiso de ubicación del sistema.'
                    );
                }
                return;
            }

            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
            });

            if (loc?.coords) {
                const { latitude, longitude } = loc.coords;
                setLocationCoords({ latitude, longitude });

                // Intentar geocodificación inversa para auto-completar dirección y barrio
                try {
                    const reverse = await Location.reverseGeocodeAsync({ latitude, longitude });
                    if (reverse && reverse.length > 0) {
                        const place = reverse[0];
                        if (place.street && !address) {
                            const streetText = `${place.street} ${place.streetNumber || ''}`.trim();
                            setAddress(streetText);
                        }
                        if (place.district || place.subregion) {
                            setNeighborhood(place.district || place.subregion || '');
                        }
                        if (place.city || place.region) {
                            setCity(place.city || place.region || 'Bogotá');
                        }
                    }
                } catch (geoErr) {
                    console.log('Reverse geocode note:', geoErr.message);
                }
            }
        } catch (err) {
            console.warn('Error obteniendo ubicación GPS:', err.message);
            Alert.alert(
                'Aviso de GPS',
                role === 'seamstress'
                    ? 'No se pudo obtener la señal GPS automáticamente. Por favor escribe la dirección de tu taller manualmente.'
                    : 'No se pudo obtener la señal GPS automáticamente. Por favor escribe tu dirección manualmente.'
            );
        } finally {
            setIsFetchingLocation(false);
        }
    };

    const handleRegister = async () => {
        if (!firstName.trim() || !lastName.trim() || !email.trim() || !password || !phone.trim()) {
            Alert.alert('Campos incompletos', 'Por favor completa todos los campos obligatorios (*).');
            return;
        }

        if (!email.includes('@') || !email.includes('.')) {
            Alert.alert('Correo inválido', 'Por favor ingresa una dirección de correo electrónico válida.');
            return;
        }

        if (password.length < MIN_PASSWORD_LENGTH) {
            Alert.alert('Contraseña corta', `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
            return;
        }

        setIsRegistering(true);
        try {
            const userProfile = {
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                name: `${firstName.trim()} ${lastName.trim()}`,
                email: email.trim().toLowerCase(),
                password: password,
                phone: phone.trim(),
                role,
                gender: gender.trim(),
                birthDate: birthDate.trim(),
                address: address.trim(),
                neighborhood: neighborhood.trim(),
                city: city.trim() || '',
                workshopName: workshopName.trim() || (role === 'seamstress' ? `Taller de ${firstName.trim()}` : ''),
                specialties: specialties.trim() || (role === 'seamstress' ? 'Moda Femenina, Trajes, Alteraciones' : ''),
                latitude: locationCoords?.latitude || null,
                longitude: locationCoords?.longitude || null,
                hasLocation: !!locationCoords,
                hasMeasurements: false,
            };

            // autoSetUser = false para poder mostrar el modal de éxito primero
            const res = await register(userProfile, false);
            if (res && res.success === false) {
                // Mismo aviso exista o no el correo, para no revelar qué cuentas hay.
                Alert.alert(
                    res.needsConfirmation ? 'Confirma tu correo' : 'No se pudo crear la cuenta',
                    res.error || 'No pudimos crear la cuenta. Si ya tienes una, inicia sesión o recupera tu contraseña.',
                    [
                        { text: 'Cerrar', style: 'cancel' },
                        {
                            text: 'Iniciar Sesión',
                            onPress: () => navigation.navigate('Login', { role })
                        }
                    ]
                );
                return;
            }

            const createdUser = res?.user || userProfile;
            setRegisteredUserData(createdUser);
            setSuccessModalVisible(true);
        } catch (e) {
            console.error('Error en registro:', e);
            Alert.alert('Error', 'Ocurrió un inconveniente al guardar el registro. Inténtalo nuevamente.');
        } finally {
            setIsRegistering(false);
        }
    };


    const handleContinueToDashboard = async () => {
        setSuccessModalVisible(false);
        if (registeredUserData) {
            await completeAuth(registeredUserData);
        }
    };

    const handleGoToLogin = () => {
        setSuccessModalVisible(false);
        navigation.navigate('Login', { role });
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
                        <Text style={styles.title}>Crear Cuenta</Text>
                        <Text style={styles.subtitle}>Registro para {role === 'seamstress' ? 'Modista' : 'Cliente'}</Text>
                    </View>

                    <View style={styles.form}>
                        {/* Botón de Google OAuth 2.0 */}
                        <TouchableOpacity
                            style={[styles.googleButton, isGoogleLoading && styles.buttonDisabled]}
                            onPress={handleGoogleRegister}
                            disabled={isGoogleLoading}
                            activeOpacity={0.85}
                        >
                            {isGoogleLoading ? (
                                <ActivityIndicator size="small" color="#4285F4" />
                            ) : (
                                <>
                                    <Ionicons name="logo-google" size={20} color="#EA4335" style={{ marginRight: 10 }} />
                                    <Text style={styles.googleButtonText}>Registrarse con Google</Text>
                                </>
                            )}
                        </TouchableOpacity>

                        <View style={styles.dividerContainer}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>o completa tus datos</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        {/* Basic Information */}
                        <Text style={styles.sectionTitle}>Información Personal</Text>

                        <View style={styles.row}>
                            <View style={[styles.inputContainer, styles.halfWidth]}>
                                <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                <TextInput accessibilityLabel="Nombres *"
                                    style={styles.input}
                                    placeholder="Nombres *"
                                    value={firstName}
                                    onChangeText={setFirstName}
                                />
                            </View>
                            <View style={[styles.inputContainer, styles.halfWidth]}>
                                <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                <TextInput accessibilityLabel="Apellidos *"
                                    style={styles.input}
                                    placeholder="Apellidos *"
                                    value={lastName}
                                    onChangeText={setLastName}
                                />
                            </View>
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput accessibilityLabel="Correo electrónico *"
                                style={styles.input}
                                placeholder="Correo electrónico *"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                style={styles.atButton}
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
                            <Ionicons name="call-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput accessibilityLabel="Teléfono / WhatsApp *"
                                style={styles.input}
                                placeholder="Teléfono / WhatsApp *"
                                value={phone}
                                onChangeText={setPhone}
                                keyboardType="phone-pad"
                            />
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="lock-closed-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput accessibilityLabel={`Contraseña (mínimo ${MIN_PASSWORD_LENGTH} caracteres) *`}
                                style={styles.input}
                                placeholder={`Contraseña (mínimo ${MIN_PASSWORD_LENGTH} caracteres) *`}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                            />
                        </View>

                        {/* Seamstress Specific Workshop & GPS Location Section */}
                        {role === 'seamstress' && (
                            <>
                                <View style={styles.sectionHeaderRow}>
                                    <Ionicons name="location" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                                    <Text style={styles.sectionTitle}>Ubicación de tu Taller de Costura</Text>
                                </View>
                                <Text style={styles.sectionSubtitle}>
                                    Tu dirección y GPS permitirán que los clientes cercanos te encuentren en el mapa.
                                </Text>

                                <View style={styles.inputContainer}>
                                    <Ionicons name="storefront-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                    <TextInput accessibilityLabel="Nombre de tu Taller o Estudio (Opcional)"
                                        style={styles.input}
                                        placeholder="Nombre de tu Taller o Estudio (Opcional)"
                                        value={workshopName}
                                        onChangeText={setWorkshopName}
                                    />
                                </View>

                                <View style={styles.inputContainer}>
                                    <Ionicons name="ribbon-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                    <TextInput accessibilityLabel="Especialidades (ej. Vestidos, Trajes, Arreglos)"
                                        style={styles.input}
                                        placeholder="Especialidades (ej. Vestidos, Trajes, Arreglos)"
                                        value={specialties}
                                        onChangeText={setSpecialties}
                                    />
                                </View>

                                <View style={styles.inputContainer}>
                                    <Ionicons name="navigate-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                    <TextInput accessibilityLabel="Dirección del Taller (ej. Calle 72 # 11-86) *"
                                        style={styles.input}
                                        placeholder="Dirección del Taller (ej. Calle 72 # 11-86) *"
                                        value={address}
                                        onChangeText={setAddress}
                                    />
                                </View>

                                <View style={styles.row}>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="home-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput accessibilityLabel="Barrio / Sector"
                                            style={styles.input}
                                            placeholder="Barrio / Sector"
                                            value={neighborhood}
                                            onChangeText={setNeighborhood}
                                        />
                                    </View>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="business-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput accessibilityLabel="Ciudad"
                                            style={styles.input}
                                            placeholder="Ciudad"
                                            value={city}
                                            onChangeText={setCity}
                                        />
                                    </View>
                                </View>

                                {/* GPS Button for Seamstress Workshop */}
                                <TouchableOpacity
                                    style={[styles.locationButton, locationCoords && styles.locationButtonActive]}
                                    onPress={handleRequestLocation}
                                    disabled={isFetchingLocation}
                                    activeOpacity={0.8}
                                >
                                    {isFetchingLocation ? (
                                        <ActivityIndicator size="small" color={Colors.primary} style={{ marginRight: 8 }} />
                                    ) : (
                                        <Ionicons
                                            name={locationCoords ? "checkmark-circle" : "locate"}
                                            size={20}
                                            color={locationCoords ? Colors.success : Colors.primary}
                                            style={{ marginRight: 8 }}
                                        />
                                    )}
                                    <Text style={[styles.locationButtonText, locationCoords && styles.locationButtonTextActive]}>
                                        {isFetchingLocation
                                            ? 'Obteniendo GPS preciso...'
                                            : locationCoords
                                                ? '✓ Ubicación GPS del Taller Fijada'
                                                : '📍 Obtener Ubicación Precisa del Taller (GPS)'}
                                    </Text>
                                </TouchableOpacity>

                                {/* Location Status Card */}
                                {locationCoords && (
                                    <View style={styles.locationSuccessCard}>
                                        <Ionicons name="map" size={20} color={Colors.success} style={{ marginRight: 8 }} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.locationSuccessTitle}>Taller geolocalizado en el mapa</Text>
                                            <Text style={styles.locationSuccessCoords}>
                                                Lat: {locationCoords.latitude.toFixed(4)}, Lon: {locationCoords.longitude.toFixed(4)}
                                            </Text>
                                        </View>
                                    </View>
                                )}
                            </>
                        )}

                        {/* Additional Information for Customers */}
                        {role === 'customer' && (
                            <>
                                <Text style={styles.sectionTitle}>Ubicación e Información Personal</Text>

                                <View style={styles.row}>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput accessibilityLabel="Género"
                                            style={styles.input}
                                            placeholder="Género"
                                            value={gender}
                                            onChangeText={setGender}
                                        />
                                    </View>

                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput accessibilityLabel="Fecha Nac."
                                            style={styles.input}
                                            placeholder="Fecha Nac."
                                            value={birthDate}
                                            onChangeText={setBirthDate}
                                        />
                                    </View>
                                </View>

                                <View style={styles.inputContainer}>
                                    <Ionicons name="location" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                    <TextInput accessibilityLabel="Dirección completa"
                                        style={styles.input}
                                        placeholder="Dirección completa"
                                        value={address}
                                        onChangeText={setAddress}
                                    />
                                </View>

                                <View style={styles.row}>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="home" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput accessibilityLabel="Barrio"
                                            style={styles.input}
                                            placeholder="Barrio"
                                            value={neighborhood}
                                            onChangeText={setNeighborhood}
                                        />
                                    </View>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="business" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput accessibilityLabel="Ciudad"
                                            style={styles.input}
                                            placeholder="Ciudad"
                                            value={city}
                                            onChangeText={setCity}
                                        />
                                    </View>
                                </View>

                                <TouchableOpacity
                                    style={[styles.locationButton, locationCoords && styles.locationButtonActive]}
                                    onPress={handleRequestLocation}
                                    disabled={isFetchingLocation}
                                    activeOpacity={0.8}
                                >
                                    {isFetchingLocation ? (
                                        <ActivityIndicator size="small" color={Colors.primary} style={{ marginRight: 8 }} />
                                    ) : (
                                        <Ionicons
                                            name={locationCoords ? "checkmark-circle" : "locate"}
                                            size={18}
                                            color={locationCoords ? Colors.success : Colors.primary}
                                            style={{ marginRight: 8 }}
                                        />
                                    )}
                                    <Text style={[styles.locationButtonText, locationCoords && styles.locationButtonTextActive]}>
                                        {isFetchingLocation
                                            ? 'Obteniendo GPS...'
                                            : locationCoords
                                                ? '✓ Ubicación GPS Fijada'
                                                : '📍 Usar mi ubicación actual (GPS)'}
                                    </Text>
                                </TouchableOpacity>

                                {/* Location Status Card for Customers */}
                                {locationCoords && (
                                    <View style={styles.locationSuccessCard}>
                                        <Ionicons name="map" size={20} color={Colors.success} style={{ marginRight: 8 }} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.locationSuccessTitle}>Ubicación fijada en el mapa</Text>
                                            <Text style={styles.locationSuccessCoords}>
                                                Lat: {locationCoords.latitude.toFixed(4)}, Lon: {locationCoords.longitude.toFixed(4)} • Para buscar modistas cercanas
                                            </Text>
                                        </View>
                                    </View>
                                )}
                            </>
                        )}


                        {/* Botón Principal de Registrarse */}
                        <TouchableOpacity
                            style={[styles.button, isRegistering && styles.buttonDisabled]}
                            onPress={handleRegister}
                            disabled={isRegistering}
                            activeOpacity={0.85}
                        >
                            {isRegistering ? (
                                <View style={styles.buttonLoadingContent}>
                                    <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 10 }} />
                                    <Text style={styles.buttonText}>Registrando en el sistema...</Text>
                                </View>
                            ) : (
                                <Text style={styles.buttonText}>Registrarse</Text>
                            )}
                        </TouchableOpacity>

                        {/* Enlace para Iniciar Sesión */}
                        <TouchableOpacity
                            style={styles.loginLinkContainer}
                            onPress={() => navigation.navigate('Login', { role })}
                            disabled={isRegistering}
                        >
                            <Text style={styles.linkText}>
                                ¿Ya tienes cuenta? <Text style={styles.linkBold}>Inicia Sesión</Text>
                            </Text>
                        </TouchableOpacity>

                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Modal de Registro Exitoso */}
            <RegisterSuccessModal
                visible={successModalVisible}
                user={registeredUserData}
                role={role}
                onContinue={handleContinueToDashboard}
                onLoginAlternative={handleGoToLogin}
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
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 30,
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
        marginBottom: 18,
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
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 14,
        marginTop: 10,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    halfWidth: {
        flex: 1,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 13,
        marginBottom: 14,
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
        marginBottom: 14,
        marginTop: -4,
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
    button: {
        backgroundColor: Colors.primary,
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 14,
        marginBottom: 16,
        elevation: 2,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    buttonLoadingContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },

    loginLinkContainer: {
        paddingVertical: 8,
    },
    linkBold: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 14,
        marginBottom: 2,
    },
    sectionSubtitle: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 14,
        lineHeight: 18,
    },
    locationButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primarySoft,
        borderWidth: 1.5,
        borderColor: Colors.primaryMuted,
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginBottom: 14,
        elevation: 1,
    },
    locationButtonActive: {
        backgroundColor: Colors.successSoft,
        borderColor: Colors.successSoft,
    },
    locationButtonText: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.primary,
    },
    locationButtonTextActive: {
        color: Colors.success,
    },
    locationSuccessCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.successSoft,
        borderWidth: 1,
        borderColor: Colors.successSoft,
        borderRadius: 12,
        padding: 12,
        marginBottom: 16,
    },
    locationSuccessTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.success,
    },
    locationSuccessCoords: {
        fontSize: 12,
        color: Colors.success,
        marginTop: 1,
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
});

export default RegisterScreen;