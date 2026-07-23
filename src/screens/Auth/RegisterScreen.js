import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const RegisterScreen = ({ navigation, route }) => {
    const { role } = route?.params || { role: 'seamstress' };
    const { register } = useAuth();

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
    const [emergencyContactName, setEmergencyContactName] = useState('');
    const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
    const [emergencyContactRelation, setEmergencyContactRelation] = useState('');

    const handleRegister = async () => {
        if (!firstName || !lastName || !email || !password || !phone) {
            Alert.alert('Error', 'Por favor completa los campos obligatorios');
            return;
        }

        // Mock register with complete customer data
        await register({
            firstName,
            lastName,
            name: `${firstName} ${lastName}`,
            email,
            phone,
            role,
            gender,
            birthDate,
            address,
            neighborhood,
            city,
            emergencyContact: {
                name: emergencyContactName,
                phone: emergencyContactPhone,
                relationship: emergencyContactRelation,
            },
            hasMeasurements: false,
            id: Math.random().toString()
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent}>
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
                        <Text style={styles.title}>Crear Cuenta</Text>
                        <Text style={styles.subtitle}>Registro para {role === 'seamstress' ? 'Modista' : 'Cliente'}</Text>
                    </View>

                    <View style={styles.form}>
                        {/* Basic Information */}
                        <Text style={styles.sectionTitle}>Información Básica</Text>

                        <View style={styles.row}>
                            <View style={[styles.inputContainer, styles.halfWidth]}>
                                <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Nombres"
                                    value={firstName}
                                    onChangeText={setFirstName}
                                />
                            </View>
                            <View style={[styles.inputContainer, styles.halfWidth]}>
                                <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Apellidos"
                                    value={lastName}
                                    onChangeText={setLastName}
                                />
                            </View>
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Email"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="call-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Teléfono"
                                value={phone}
                                onChangeText={setPhone}
                                keyboardType="phone-pad"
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

                        {/* Additional Information for Customers */}
                        {role === 'customer' && (
                            <>
                                <Text style={styles.sectionTitle}>Información Adicional</Text>

                                <View style={styles.row}>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Género"
                                            value={gender}
                                            onChangeText={setGender}
                                        />
                                    </View>

                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Fecha de Nac."
                                            value={birthDate}
                                            onChangeText={setBirthDate}
                                        />
                                    </View>
                                </View>

                                <View style={styles.inputContainer}>
                                    <Ionicons name="location" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Dirección completa"
                                        value={address}
                                        onChangeText={setAddress}
                                    />
                                </View>

                                <View style={styles.row}>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="home" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Barrio"
                                            value={neighborhood}
                                            onChangeText={setNeighborhood}
                                        />
                                    </View>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="business" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Ciudad"
                                            value={city}
                                            onChangeText={setCity}
                                        />
                                    </View>
                                </View>

                                <Text style={styles.sectionTitle}>Contacto de Emergencia</Text>

                                <View style={styles.inputContainer}>
                                    <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Nombre del contacto"
                                        value={emergencyContactName}
                                        onChangeText={setEmergencyContactName}
                                    />
                                </View>

                                <View style={styles.row}>
                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="call-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Teléfono"
                                            value={emergencyContactPhone}
                                            onChangeText={setEmergencyContactPhone}
                                            keyboardType="phone-pad"
                                        />
                                    </View>

                                    <View style={[styles.inputContainer, styles.halfWidth]}>
                                        <Ionicons name="people-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Parentesco"
                                            value={emergencyContactRelation}
                                            onChangeText={setEmergencyContactRelation}
                                        />
                                    </View>
                                </View>
                            </>
                        )}

                        <TouchableOpacity style={styles.button} onPress={handleRegister}>
                            <Text style={styles.buttonText}>Registrarse</Text>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={() => navigation.navigate('Login', { role })}>
                            <Text style={styles.linkText}>
                                Ya tienes cuenta? <Text style={styles.linkBold}>Inicia Sesión</Text>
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
        padding: 24,
        flexGrow: 1,
        justifyContent: 'center',
    },
    backButton: {
        position: 'absolute',
        top: 20,
        left: 20,
        zIndex: 10,
    },
    header: {
        marginBottom: 40,
        alignItems: 'center',
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: Colors.textSecondary,
    },
    form: {
        width: '100%',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 16,
        marginTop: 20,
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
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    inputIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: Colors.text,
    },
    button: {
        backgroundColor: Colors.primary,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 20,
    },
    buttonText: {
        color: Colors.surface,
        fontSize: 18,
        fontWeight: 'bold',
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

export default RegisterScreen;
