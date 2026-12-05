import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    TextInput,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { Alert } from '../../utils/Alert';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../services/supabaseClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CustomerProfileScreen = ({ navigation }) => {
    const { user, logout } = useAuth();

    const [editModalVisible, setEditModalVisible] = useState(false);
    const [saving, setSaving] = useState(false);

    // Datos del formulario de edición
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [gender, setGender] = useState('');
    const [birthDate, setBirthDate] = useState('');
    const [address, setAddress] = useState('');
    const [neighborhood, setNeighborhood] = useState('');
    const [city, setCity] = useState('');

    useEffect(() => {
        if (user) {
            setName(user.name || user.firstName ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '');
            setPhone(user.phone || '');
            setGender(user.gender || '');
            setBirthDate(user.birthDate || '');
            setAddress(user.address || '');
            setNeighborhood(user.neighborhood || '');
            setCity(user.city || '');
        }
    }, [user]);

    const handleOpenEdit = () => {
        if (user) {
            setName(user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim());
            setPhone(user.phone || '');
            setGender(user.gender || '');
            setBirthDate(user.birthDate || '');
            setAddress(user.address || '');
            setNeighborhood(user.neighborhood || '');
            setCity(user.city || '');
        }
        setEditModalVisible(true);
    };

    const handleSaveProfile = async () => {
        setSaving(true);
        try {
            const updatedData = {
                name: name.trim(),
                phone: phone.trim(),
                gender: gender.trim(),
                birthDate: birthDate.trim(),
                address: address.trim(),
                neighborhood: neighborhood.trim(),
                city: city.trim(),
            };

            // 1. Guardar en AsyncStorage
            const stored = await AsyncStorage.getItem('@auth_user');
            if (stored) {
                const current = JSON.parse(stored);
                const merged = { ...current, ...updatedData };
                await AsyncStorage.setItem('@auth_user', JSON.stringify(merged));
            }

            // 2. Sincronizar en Supabase si tiene email
            if (user?.email) {
                try {
                    const cleanEmail = user.email.toLowerCase().trim();
                    const splitted = name.trim().split(' ');
                    const nombres = splitted[0] || name.trim();
                    const apellidos = splitted.slice(1).join(' ') || '';

                    await supabase
                        .from('clientes')
                        .update({
                            nombres,
                            apellidos,
                            telefono: updatedData.phone,
                            genero: updatedData.gender,
                            fecha_nacimiento: updatedData.birthDate,
                            direccion_completa: updatedData.address,
                            barrio: updatedData.neighborhood,
                            ciudad: updatedData.city,
                        })
                        .eq('email', cleanEmail);
                } catch (dbErr) {
                    console.log('Supabase profile update note:', dbErr.message);
                }
            }

            setEditModalVisible(false);
            Alert.alert('¡Perfil Actualizado!', 'Tus datos han sido actualizados con éxito.');
        } catch (e) {
            Alert.alert('Error', 'No se pudo guardar el perfil. Intenta nuevamente.');
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Cerrar Sesión',
            '¿Estás seguro de que quieres cerrar sesión?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Cerrar Sesión',
                    onPress: () => logout(),
                    style: 'destructive',
                },
            ]
        );
    };

    const getInitials = () => {
        if (!user) return 'C';
        const raw = (user.name || user.firstName || user.email || 'C').trim();
        return raw.charAt(0).toUpperCase();
    };

    const getDisplayName = () => {
        if (!user) return 'Cliente';
        if (name) return name;
        if (user.name) return user.name;
        if (user.firstName) return `${user.firstName} ${user.lastName || ''}`.trim();
        if (user.email) return user.email.split('@')[0];
        return 'Cliente';
    };

    const getCityBarrioDisplay = () => {
        const parts = [];
        if (city) parts.push(city);
        else if (user?.city) parts.push(user.city);

        if (neighborhood) parts.push(neighborhood);
        else if (user?.neighborhood) parts.push(user.neighborhood);

        return parts.length > 0 ? parts.join(', ') : 'Sin información de ciudad/barrio';
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Header / Tarjeta Principal del Perfil */}
                <View style={styles.profileHeaderCard}>
                    <View style={styles.avatarWrap}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>{getInitials()}</Text>
                        </View>
                    </View>

                    <View style={styles.profileDetails}>
                        <Text style={styles.profileName} numberOfLines={1}>
                            {getDisplayName()}
                        </Text>
                        <Text style={styles.profileEmail} numberOfLines={1}>
                            {user?.email || 'cliente@email.com'}
                        </Text>
                        <Text style={styles.profileStatus}>
                            {user?.phone || user?.address ? 'Cliente registrado' : 'Completa tu perfil'}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.editIconButton}
                        onPress={handleOpenEdit}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="create" size={20} color={Colors.primary} />
                    </TouchableOpacity>
                </View>

                {/* Sección 1: Información Personal */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Información Personal</Text>

                    {/* Nombre completo */}
                    <View style={styles.infoCard}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="person" size={20} color={Colors.text} />
                        </View>
                        <View style={styles.infoContent}>
                            <Text style={styles.infoTitle}>Nombre completo</Text>
                            <Text style={styles.infoValue}>{getDisplayName()}</Text>
                        </View>
                    </View>

                    {/* Género */}
                    <View style={styles.infoCard}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="male-female" size={20} color={Colors.text} />
                        </View>
                        <View style={styles.infoContent}>
                            <Text style={styles.infoTitle}>Género</Text>
                            <Text style={styles.infoValue}>{gender || user?.gender || 'Sin especificar'}</Text>
                        </View>
                    </View>

                    {/* Fecha de nacimiento */}
                    <View style={styles.infoCard}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="calendar" size={20} color={Colors.text} />
                        </View>
                        <View style={styles.infoContent}>
                            <Text style={styles.infoTitle}>Fecha de nacimiento</Text>
                            <Text style={styles.infoValue}>{birthDate || user?.birthDate || 'Sin especificar'}</Text>
                        </View>
                    </View>
                </View>

                {/* Sección 2: Contacto y Dirección */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Contacto y Dirección</Text>

                    {/* Teléfono */}
                    <View style={styles.infoCard}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="call" size={20} color={Colors.text} />
                        </View>
                        <View style={styles.infoContent}>
                            <Text style={styles.infoTitle}>Teléfono</Text>
                            <Text style={styles.infoValue}>{phone || user?.phone || 'Sin teléfono registrado'}</Text>
                        </View>
                    </View>

                    {/* Correo electrónico */}
                    <View style={styles.infoCard}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="mail" size={20} color={Colors.text} />
                        </View>
                        <View style={styles.infoContent}>
                            <Text style={styles.infoTitle}>Correo electrónico</Text>
                            <Text style={styles.infoValue}>{user?.email || 'Sin correo registrado'}</Text>
                        </View>
                    </View>

                    {/* Dirección */}
                    <View style={styles.infoCard}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="location" size={20} color={Colors.text} />
                        </View>
                        <View style={styles.infoContent}>
                            <Text style={styles.infoTitle}>Dirección</Text>
                            <Text style={styles.infoValue}>{address || user?.address || 'Sin dirección registrada'}</Text>
                        </View>
                    </View>

                    {/* Ciudad / Barrio */}
                    <View style={styles.infoCard}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="business" size={20} color={Colors.text} />
                        </View>
                        <View style={styles.infoContent}>
                            <Text style={styles.infoTitle}>Ciudad / Barrio</Text>
                            <Text style={styles.infoValue}>{getCityBarrioDisplay()}</Text>
                        </View>
                    </View>
                </View>

                {/* Sección 3: Botón Cerrar Sesión al final */}
                <View style={styles.logoutSection}>
                    <TouchableOpacity
                        style={styles.logoutCard}
                        onPress={handleLogout}
                        activeOpacity={0.85}
                    >
                        <Ionicons name="log-out-outline" size={22} color={Colors.error} style={{ marginRight: 8 }} />
                        <Text style={styles.logoutText}>Cerrar Sesión</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* MODAL DE EDICIÓN DE PERFIL */}
            <Modal
                visible={editModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setEditModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.modalOverlay}
                >
                    <View style={styles.editModalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Editar Mi Perfil</Text>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar" onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Nombre completo</Text>
                                <TextInput accessibilityLabel="Tu nombre completo"
                                    style={styles.modalInput}
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="Tu nombre completo"
                                    placeholderTextColor={Colors.textMuted}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Teléfono</Text>
                                <TextInput accessibilityLabel="300 123 4567"
                                    style={styles.modalInput}
                                    value={phone}
                                    onChangeText={setPhone}
                                    placeholder="Ej. 300 123 4567"
                                    placeholderTextColor={Colors.textMuted}
                                    keyboardType="phone-pad"
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Género</Text>
                                <TextInput accessibilityLabel="Femenino, Masculino, etc."
                                    style={styles.modalInput}
                                    value={gender}
                                    onChangeText={setGender}
                                    placeholder="Femenino, Masculino, etc."
                                    placeholderTextColor={Colors.textMuted}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Fecha de nacimiento</Text>
                                <TextInput accessibilityLabel="AAAA-MM-DD"
                                    style={styles.modalInput}
                                    value={birthDate}
                                    onChangeText={setBirthDate}
                                    placeholder="AAAA-MM-DD"
                                    placeholderTextColor={Colors.textMuted}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Dirección</Text>
                                <TextInput accessibilityLabel="Calle 123 # 45-67"
                                    style={styles.modalInput}
                                    value={address}
                                    onChangeText={setAddress}
                                    placeholder="Ej. Calle 123 # 45-67"
                                    placeholderTextColor={Colors.textMuted}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Ciudad / Barrio</Text>
                                <TextInput accessibilityLabel="Bogotá, Chapinero"
                                    style={styles.modalInput}
                                    value={city}
                                    onChangeText={setCity}
                                    placeholder="Ej. Bogotá, Chapinero"
                                    placeholderTextColor={Colors.textMuted}
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.saveModalButton, saving && { opacity: 0.7 }]}
                                onPress={handleSaveProfile}
                                disabled={saving}
                                activeOpacity={0.85}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.saveModalButtonText}>Guardar Cambios</Text>
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 24,
    },
    profileHeaderCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 18,
        marginBottom: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
    },
    avatarWrap: {
        marginRight: 14,
    },
    avatar: {
        width: 58,
        height: 58,
        borderRadius: 29,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#FFFFFF',
        fontSize: 24,
        fontWeight: 'bold',
    },
    profileDetails: {
        flex: 1,
    },
    profileName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 2,
    },
    profileEmail: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 3,
    },
    profileStatus: {
        fontSize: 12,
        color: Colors.textMuted,
    },
    editIconButton: {
        padding: 8,
        borderRadius: 10,
        backgroundColor: Colors.primarySoft,
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 12,
        marginLeft: 2,
    },
    infoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginBottom: 10,
        elevation: 1.5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        borderWidth: 1,
        borderColor: Colors.background,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    infoContent: {
        flex: 1,
    },
    infoTitle: {
        fontSize: 14.5,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 2,
    },
    infoValue: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    logoutSection: {
        marginTop: 10,
        marginBottom: 20,
    },
    logoutCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        paddingVertical: 14,
        borderWidth: 1.5,
        borderColor: Colors.errorSoft,
        elevation: 1,
        shadowColor: Colors.error,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
    },
    logoutText: {
        fontSize: 15,
        fontWeight: 'bold',
        color: Colors.error,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    editModalContainer: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '85%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {

        fontWeight: '700',
        fontSize: 19,

        color: Colors.text,
    },
    modalScroll: {
        marginBottom: 10,
    },
    inputGroup: {
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.textSecondary,
        marginBottom: 6,
    },
    modalInput: {
        backgroundColor: Colors.background,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 15,
        color: Colors.text,
    },
    saveModalButton: {
        backgroundColor: Colors.primary,
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 24,
    },
    saveModalButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: 'bold',
    },
});

export default CustomerProfileScreen;
