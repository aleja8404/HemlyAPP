import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Modal,
    TextInput,
    Switch,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { Alert } from '../utils/Alert';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../constants/Colors';
import { useAuth } from '../context/AuthContext';
import { ProfileService } from '../services/ProfileService';
import ScreenHeader from '../components/ScreenHeader';

const SeamstressProfileScreen = ({ navigation }) => {
    const { user, logout } = useAuth();

    const [profile, setProfile] = useState({
        name: 'maria',
        email: 'maria@hotmail.com',
        phone: '+57 300 123 4567',
        specialties: ['Moda Femenina', 'Trajes', 'Alteraciones'],
        experience: '5 años',
        address: '',
    });
    const [stats, setStats] = useState({
        clientsCount: 127,
        projectsCount: 156,
        experience: '5 años',
    });
    const [settings, setSettings] = useState({
        pushNotifications: true,
        orderUpdates: true,
        chatNotifications: true,
        publicProfile: true,
        showPhone: true,
    });
    const [loading, setLoading] = useState(true);

    // Modales
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [notificationsModalVisible, setNotificationsModalVisible] = useState(false);
    const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
    const [helpModalVisible, setHelpModalVisible] = useState(false);

    // Campos de edición
    const [editName, setEditName] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [editSpecialties, setEditSpecialties] = useState('');
    const [editExperience, setEditExperience] = useState('');
    const [saving, setSaving] = useState(false);

    const loadProfileData = useCallback(async () => {
        try {
            const [profileData, statsData, settingsData] = await Promise.all([
                ProfileService.getProfile(user),
                ProfileService.getStats(),
                ProfileService.getSettings(),
            ]);

            setProfile(profileData);
            setStats(statsData);
            setSettings(settingsData);
        } catch (e) {
            console.error('Error cargando perfil:', e);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            loadProfileData();
        }, [loadProfileData])
    );

    const openEditModal = () => {
        setEditName(profile.name || '');
        setEditEmail(profile.email || '');
        setEditPhone(profile.phone || '');
        setEditSpecialties((profile.specialties || []).join(', '));
        setEditExperience(profile.experience || '5 años');
        setEditModalVisible(true);
    };

    const handleSaveProfile = async () => {
        if (!editName.trim()) {
            Alert.alert('Error', 'El nombre no puede estar vacío');
            return;
        }

        setSaving(true);
        try {
            const splittedSpecialties = editSpecialties
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);

            const updated = await ProfileService.updateProfile({
                name: editName.trim(),
                email: editEmail.trim(),
                phone: editPhone.trim(),
                specialties: splittedSpecialties.length > 0 ? splittedSpecialties : ['Moda Femenina'],
                experience: editExperience.trim() || '5 años',
            });

            setProfile(updated);
            setEditModalVisible(false);
            Alert.alert('Éxito', 'Perfil actualizado correctamente');
        } catch (e) {
            Alert.alert('Error', 'No se pudieron guardar los cambios');
        } finally {
            setSaving(false);
        }
    };

    const handleToggleSetting = async (key) => {
        const newSettings = { ...settings, [key]: !settings[key] };
        setSettings(newSettings);
        try {
            await ProfileService.updateSettings(newSettings);
        } catch (e) {
            console.error('Error actualizando configuración:', e);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Cerrar Sesión',
            '¿Estás seguro de que deseas salir de tu cuenta?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Cerrar Sesión',
                    style: 'destructive',
                    onPress: async () => {
                        await logout();
                    },
                },
            ]
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            </SafeAreaView>
        );
    }

    const initial = (profile.name || 'M')[0].toUpperCase();

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
            <ScreenHeader
                title="Mi perfil"
                subtitle="Así te ven tus clientes"
                secondaryAction={{ icon: 'settings-outline', label: 'Editar perfil', onPress: openEditModal }}
            />

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* TARJETA PRINCIPAL DEL PERFIL */}
                <View style={styles.profileCard}>
                    <View style={styles.avatarWrapper}>
                        <View style={styles.avatarCircle}>
                            <Text style={styles.avatarLetter}>{initial}</Text>
                        </View>
                    </View>

                    {/* Nombre, Email y Teléfono */}
                    <Text style={styles.profileName}>{profile.name}</Text>
                    <Text style={styles.profileEmail}>{profile.email}</Text>
                    <Text style={styles.profilePhone}>{profile.phone}</Text>

                    {/* Especialidades en Chips */}
                    <View style={styles.specialtiesRow}>
                        {(profile.specialties || ['Moda Femenina', 'Trajes', 'Alteraciones']).map((spec, index) => (
                            <View key={index} style={styles.specialtyChip}>
                                <Text style={styles.specialtyChipText}>{spec}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* TARJETA DE ESTADÍSTICAS */}
                <View style={styles.statsCard}>
                    <View style={styles.statCol}>
                        <Text style={styles.statNumber}>{stats.clientsCount}</Text>
                        <Text style={styles.statLabel}>Clientes</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statCol}>
                        <Text style={styles.statNumber}>{stats.projectsCount}</Text>
                        <Text style={styles.statLabel}>Proyectos</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statCol}>
                        <Text style={styles.statNumber}>{profile.experience || stats.experience}</Text>
                        <Text style={styles.statLabel}>Experiencia</Text>
                    </View>
                </View>

                {/* LISTA DE ACCIONES Y MENÚ */}
                <View style={styles.menuCard}>
                    {/* 1. Editar Perfil */}
                    <TouchableOpacity style={styles.menuRow} onPress={openEditModal}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="create-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Editar Perfil</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 2. Notificaciones */}
                    <TouchableOpacity style={styles.menuRow} onPress={() => setNotificationsModalVisible(true)}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="notifications-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Notificaciones</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 3. Privacidad y Seguridad */}
                    <TouchableOpacity style={styles.menuRow} onPress={() => setPrivacyModalVisible(true)}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="lock-closed-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Privacidad y Seguridad</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 4. Ayuda y Soporte */}
                    <TouchableOpacity style={styles.menuRow} onPress={() => setHelpModalVisible(true)}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="help-circle-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Ayuda y Soporte</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 5. Cerrar Sesión */}
                    <TouchableOpacity style={styles.menuRow} onPress={handleLogout}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="log-out-outline" size={22} color={Colors.error} />
                            <Text style={[styles.menuTitle, { color: Colors.error }]}>Cerrar Sesión</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={Colors.error} />
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* MODAL 1: EDITAR PERFIL */}
            <Modal visible={editModalVisible} animationType="slide" transparent={true}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Editar Perfil</Text>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar" onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 400 }}>
                            <Text style={styles.inputLabel}>Nombre completo</Text>
                            <TextInput accessibilityLabel="Tu nombre"
                                style={styles.modalInput}
                                value={editName}
                                onChangeText={setEditName}
                                placeholder="Tu nombre"
                            />

                            <Text style={styles.inputLabel}>Correo electrónico</Text>
                            <TextInput accessibilityLabel="correo@ejemplo.com"
                                style={styles.modalInput}
                                value={editEmail}
                                onChangeText={setEditEmail}
                                placeholder="correo@ejemplo.com"
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />

                            <Text style={styles.inputLabel}>Teléfono de contacto</Text>
                            <TextInput accessibilityLabel="+57 300 000 0000"
                                style={styles.modalInput}
                                value={editPhone}
                                onChangeText={setEditPhone}
                                placeholder="+57 300 000 0000"
                                keyboardType="phone-pad"
                            />

                            <Text style={styles.inputLabel}>Años de Experiencia</Text>
                            <TextInput accessibilityLabel="5 años"
                                style={styles.modalInput}
                                value={editExperience}
                                onChangeText={setEditExperience}
                                placeholder="Ej. 5 años"
                            />

                            <Text style={styles.inputLabel}>Especialidades (separadas por coma)</Text>
                            <TextInput accessibilityLabel="Moda Femenina, Trajes, Alteraciones"
                                style={[styles.modalInput, { height: 60 }]}
                                value={editSpecialties}
                                onChangeText={setEditSpecialties}
                                placeholder="Moda Femenina, Trajes, Alteraciones"
                                multiline
                            />
                        </ScrollView>

                        <TouchableOpacity
                            style={[styles.modalButton, saving && styles.modalButtonDisabled]}
                            onPress={handleSaveProfile}
                            disabled={saving}
                        >
                            {saving ? (
                                <ActivityIndicator color={Colors.surface} />
                            ) : (
                                <Text style={styles.modalButtonText}>Guardar Cambios</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* MODAL 2: NOTIFICACIONES */}
            <Modal visible={notificationsModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Notificaciones</Text>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar" onPress={() => setNotificationsModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.settingRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingTitle}>Notificaciones Push</Text>
                                <Text style={styles.settingSub}>Alertas en tiempo real en tu teléfono</Text>
                            </View>
                            <Switch
                                value={settings.pushNotifications}
                                onValueChange={() => handleToggleSetting('pushNotifications')}
                                trackColor={{ false: Colors.border, true: Colors.primary }}
                            />
                        </View>

                        <View style={styles.settingRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingTitle}>Mensajes de Clientes</Text>
                                <Text style={styles.settingSub}>Avisos cuando un cliente te escriba</Text>
                            </View>
                            <Switch
                                value={settings.chatNotifications}
                                onValueChange={() => handleToggleSetting('chatNotifications')}
                                trackColor={{ false: Colors.border, true: Colors.primary }}
                            />
                        </View>

                        <View style={styles.settingRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingTitle}>Recordatorios de Entregas</Text>
                                <Text style={styles.settingSub}>Notificaciones de fechas pactadas</Text>
                            </View>
                            <Switch
                                value={settings.orderUpdates}
                                onValueChange={() => handleToggleSetting('orderUpdates')}
                                trackColor={{ false: Colors.border, true: Colors.primary }}
                            />
                        </View>
                    </View>
                </View>
            </Modal>

            {/* MODAL 3: PRIVACIDAD Y SEGURIDAD */}
            <Modal visible={privacyModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Privacidad y Seguridad</Text>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar" onPress={() => setPrivacyModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.settingRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingTitle}>Perfil Público</Text>
                                <Text style={styles.settingSub}>Permite que los clientes te encuentren</Text>
                            </View>
                            <Switch
                                value={settings.publicProfile}
                                onValueChange={() => handleToggleSetting('publicProfile')}
                                trackColor={{ false: Colors.border, true: Colors.primary }}
                            />
                        </View>

                        <View style={styles.settingRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingTitle}>Mostrar Teléfono en Perfil</Text>
                                <Text style={styles.settingSub}>Visible para clientes al solicitar citas</Text>
                            </View>
                            <Switch
                                value={settings.showPhone}
                                onValueChange={() => handleToggleSetting('showPhone')}
                                trackColor={{ false: Colors.border, true: Colors.primary }}
                            />
                        </View>

                        <TouchableOpacity
                            style={styles.actionOutlineBtn}
                            onPress={() => Alert.alert('Seguridad', 'Se ha enviado un enlace para restablecer tu contraseña a tu correo registrado.')}
                        >
                            <Ionicons name="key-outline" size={18} color={Colors.primary} style={{ marginRight: 8 }} />
                            <Text style={styles.actionOutlineText}>Cambiar Contraseña</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* MODAL 4: AYUDA Y SOPORTE */}
            <Modal visible={helpModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Ayuda y Soporte</Text>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar" onPress={() => setHelpModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.helpSubtitle}>¿Tienes preguntas o necesitas asistencia?</Text>

                        <View style={styles.helpCard}>
                            <Ionicons name="mail-outline" size={22} color={Colors.primary} />
                            <View style={{ marginLeft: 12, flex: 1 }}>
                                <Text style={styles.helpCardTitle}>Soporte Técnico</Text>
                                <Text style={styles.helpCardText}>soporte@hemly.app</Text>
                            </View>
                        </View>

                        <View style={styles.helpCard}>
                            <Ionicons name="logo-whatsapp" size={22} color={Colors.success} />
                            <View style={{ marginLeft: 12, flex: 1 }}>
                                <Text style={styles.helpCardTitle}>Atención por WhatsApp</Text>
                                <Text style={styles.helpCardText}>+57 300 987 6543</Text>
                            </View>
                        </View>

                        <View style={styles.helpCard}>
                            <Ionicons name="book-outline" size={22} color={Colors.info} />
                            <View style={{ marginLeft: 12, flex: 1 }}>
                                <Text style={styles.helpCardTitle}>Guía para Modistas</Text>
                                <Text style={styles.helpCardText}>Aprende a gestionar moldes, medidas y pagos</Text>
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    topHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 14,
    },
    screenTitle: {
        fontWeight: '700',
        fontSize: 22,
        color: Colors.text,
    },
    scrollContent: {
        paddingTop: 16,
        paddingBottom: 30,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // TARJETA DE PERFIL
    profileCard: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        marginHorizontal: 16,
        paddingVertical: 24,
        paddingHorizontal: 20,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        borderWidth: 1,
        borderColor: Colors.background,
    },
    avatarWrapper: {
        marginBottom: 14,
    },
    avatarCircle: {
        width: 86,
        height: 86,
        borderRadius: 43,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarLetter: {
        color: '#FFFFFF',
        fontSize: 36,
        fontWeight: 'bold',
    },
    profileName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    profileEmail: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 2,
    },
    profilePhone: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 14,
    },
    specialtiesRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 8,
    },
    specialtyChip: {
        borderWidth: 1.5,
        borderColor: Colors.primary,
        borderRadius: 18,
        paddingHorizontal: 12,
        paddingVertical: 5,
        backgroundColor: '#FFFFFF',
    },
    specialtyChipText: {
        color: Colors.primary,
        fontSize: 12,
        fontWeight: '600',
    },

    // TARJETA DE ESTADÍSTICAS
    statsCard: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        marginHorizontal: 16,
        marginTop: 14,
        paddingVertical: 16,
        paddingHorizontal: 10,
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        borderWidth: 1,
        borderColor: Colors.background,
    },
    statCol: {
        alignItems: 'center',
        flex: 1,
    },
    statNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 3,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    statDivider: {
        width: 1,
        height: 28,
        backgroundColor: Colors.border,
    },

    // TARJETA DE MENÚ
    menuCard: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        marginHorizontal: 16,
        marginTop: 14,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        borderWidth: 1,
        borderColor: Colors.background,
        overflow: 'hidden',
    },
    menuRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 18,
    },
    menuLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    menuTitle: {
        fontSize: 15,
        fontWeight: '500',
        color: Colors.text,
        marginLeft: 14,
    },
    menuSeparator: {
        height: 1,
        backgroundColor: Colors.background,
        marginHorizontal: 16,
    },

    // ESTILOS DE MODALES
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 20,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.background,
        paddingBottom: 10,
    },
    modalTitle: {
        fontWeight: '700',
        fontSize: 18,
        color: Colors.text,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 4,
        marginTop: 10,
    },
    modalInput: {
        backgroundColor: Colors.background,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 15,
        color: Colors.text,
    },
    modalButton: {
        backgroundColor: Colors.primary,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 20,
    },
    modalButtonDisabled: {
        opacity: 0.6,
    },
    modalButtonText: {
        color: Colors.surface,
        fontWeight: 'bold',
        fontSize: 15,
    },

    // CONFIGURACIONES Y SWITCHES
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: Colors.background,
    },
    settingTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text,
    },
    settingSub: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    actionOutlineBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.primary,
        paddingVertical: 12,
        borderRadius: 10,
        marginTop: 20,
    },
    actionOutlineText: {
        color: Colors.primary,
        fontWeight: 'bold',
        fontSize: 14,
    },

    // AYUDA Y SOPORTE
    helpSubtitle: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 14,
    },
    helpCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        padding: 14,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    helpCardTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.text,
    },
    helpCardText: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 1,
    },
});

export default SeamstressProfileScreen;
