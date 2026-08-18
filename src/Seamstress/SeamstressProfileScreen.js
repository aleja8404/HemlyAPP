import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Modal,
    TextInput,
    Alert,
    Switch,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { Colors } from '../constants/Colors';
import { useAuth } from '../context/AuthContext';
import { ProfileService } from '../services/ProfileService';
import { supabase } from '../services/supabaseClient';

const SeamstressProfileScreen = ({ navigation }) => {
    const { user, logout } = useAuth();

    const [profile, setProfile] = useState({
        name: 'maria',
        email: 'maria@hotmail.com',
        phone: '+57 300 123 4567',
        specialties: ['Moda Femenina', 'Trajes', 'Alteraciones'],
        experience: '5 años',
        rating: 4.8,
        address: '',
    });
    const [stats, setStats] = useState({
        clientsCount: 127,
        projectsCount: 156,
        experience: '5 años',
        rating: 4.8,
    });
    const [reviews, setReviews] = useState([]);
    const [settings, setSettings] = useState({
        pushNotifications: true,
        orderUpdates: true,
        chatNotifications: true,
        publicProfile: true,
        showPhone: true,
    });
    const [loading, setLoading] = useState(true);
    const [locationActive, setLocationActive] = useState(false);
    const [isActivatingLocation, setIsActivatingLocation] = useState(false);

    // Modales
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [reviewsModalVisible, setReviewsModalVisible] = useState(false);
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
            const [profileData, statsData, reviewsData, settingsData] = await Promise.all([
                ProfileService.getProfile(user),
                ProfileService.getStats(),
                ProfileService.getReviews(),
                ProfileService.getSettings(),
            ]);

            setProfile(profileData);
            setStats(statsData);
            setReviews(reviewsData);
            setSettings(settingsData);

            // Verificar si la ubicación del taller está activa
            const hasGps = (profileData.address || '').includes('GPS:') || !!profileData.latitude;
            if (hasGps) {
                setLocationActive(true);
            } else {
                const { status } = await Location.getForegroundPermissionsAsync();
                setLocationActive(status === 'granted');
            }
        } catch (e) {
            console.error('Error cargando perfil:', e);
        } finally {
            setLoading(false);
        }
    }, [user]);

    const handleActivateLocation = async () => {
        setIsActivatingLocation(true);
        try {
            const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                if (!canAskAgain) {
                    Alert.alert(
                        'Permiso de Ubicación',
                        'Para que los clientes cercanos puedan ver tu taller en el mapa, habilita el permiso de ubicación en la configuración.',
                        [
                            { text: 'Cancelar', style: 'cancel' },
                            { text: 'Abrir Configuración', onPress: () => Linking.openSettings() }
                        ]
                    );
                } else {
                    Alert.alert('Permiso Requerido', 'Necesitamos acceso a la ubicación para que los clientes puedan ubicar tu taller.');
                }
                setLocationActive(false);
                return;
            }

            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
            });

            if (loc?.coords) {
                const { latitude, longitude } = loc.coords;
                let fullAddr = profile.address || 'Taller de Costura';

                try {
                    const reverse = await Location.reverseGeocodeAsync({ latitude, longitude });
                    if (reverse && reverse.length > 0) {
                        const p = reverse[0];
                        const street = p.street ? `${p.street} ${p.streetNumber || ''}`.trim() : '';
                        const city = p.city || p.region || 'Bogotá';
                        const barrio = p.district || p.subregion || '';
                        fullAddr = [street, barrio, city].filter(Boolean).join(', ');
                    }
                } catch (geoErr) {
                    console.log('Reverse geocode note:', geoErr.message);
                }

                const newAddressWithGps = `${fullAddr} (GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;

                await ProfileService.updateProfile({
                    ...profile,
                    address: newAddressWithGps,
                    latitude,
                    longitude,
                });

                // Sincronizar en Supabase
                if (profile.email) {
                    await supabase
                        .from('modistas')
                        .update({ direccion: newAddressWithGps })
                        .eq('email', profile.email.toLowerCase().trim());
                }

                setProfile((prev) => ({
                    ...prev,
                    address: newAddressWithGps,
                }));
                setLocationActive(true);
            }
        } catch (err) {
            console.warn('Error activando ubicación:', err.message);
            Alert.alert('Error', 'No se pudo obtener la ubicación GPS.');
        } finally {
            setIsActivatingLocation(false);
        }
    };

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
            <SafeAreaView style={styles.container}>
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            </SafeAreaView>
        );
    }

    const initial = (profile.name || 'M')[0].toUpperCase();

    return (
        <SafeAreaView style={styles.container}>
            {/* Cabecera Superior */}
            <View style={styles.topHeader}>
                <Text style={styles.screenTitle}>Mi Perfil</Text>
                <TouchableOpacity onPress={openEditModal}>
                    <Ionicons name="settings-outline" size={24} color={Colors.text} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* TARJETA PRINCIPAL DEL PERFIL */}
                <View style={styles.profileCard}>
                    {/* Avatar con insignia de calificación */}
                    <View style={styles.avatarWrapper}>
                        <View style={styles.avatarCircle}>
                            <Text style={styles.avatarLetter}>{initial}</Text>
                        </View>
                        <View style={styles.ratingBadge}>
                            <Ionicons name="star" size={12} color="#FFB300" />
                            <Text style={styles.ratingText}>{profile.rating || 4.8}</Text>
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

                {/* TARJETA DE REQUISITO/ESTADO DE UBICACIÓN DEL TALLER */}
                {!locationActive ? (
                    <View style={styles.locationPendingCard}>
                        <View style={styles.locationAlertHeader}>
                            <View style={styles.alertIconCircle}>
                                <Ionicons name="location" size={20} color="#DC2626" />
                            </View>
                            <View style={{ flex: 1, marginLeft: 10 }}>
                                <Text style={styles.locationPendingTitle}>Ubicación del Taller Pendiente</Text>
                                <Text style={styles.locationPendingText}>
                                    Requisito indispensable para que los clientes cercanos puedan ver tu taller en el mapa y hacerte pedidos.
                                </Text>
                            </View>
                        </View>
                        <TouchableOpacity
                            style={styles.activateLocationButton}
                            onPress={handleActivateLocation}
                            disabled={isActivatingLocation}
                            activeOpacity={0.85}
                        >
                            {isActivatingLocation ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <>
                                    <Ionicons name="navigate" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                                    <Text style={styles.activateLocationButtonText}>Activar Ubicación GPS del Taller</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.locationActiveCard}>
                        <View style={styles.locationActiveHeader}>
                            <Ionicons name="checkmark-circle" size={22} color="#10B981" />
                            <View style={{ flex: 1, marginLeft: 10 }}>
                                <Text style={styles.locationActiveTitle}>Taller Visible en el Mapa</Text>
                                <Text style={styles.locationActiveSubtitle} numberOfLines={1}>
                                    {profile.address?.replace(/GPS:.*?(\)|$)/g, '').replace(/\[|\]/g, '').trim() || 'Ubicación GPS sincronizada'}
                                </Text>
                            </View>
                            <TouchableOpacity
                                onPress={handleActivateLocation}
                                style={styles.updateLocationBtn}
                                disabled={isActivatingLocation}
                            >
                                {isActivatingLocation ? (
                                    <ActivityIndicator size="small" color="#3B2896" />
                                ) : (
                                    <>
                                        <Ionicons name="refresh" size={14} color="#3B2896" style={{ marginRight: 3 }} />
                                        <Text style={styles.updateLocationBtnText}>Actualizar</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* LISTA DE ACCIONES Y MENÚ */}
                <View style={styles.menuCard}>
                    {/* 1. Editar Perfil */}
                    <TouchableOpacity style={styles.menuRow} onPress={openEditModal}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="create-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Editar Perfil</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#C0C0C0" />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 2. Mis Reseñas */}
                    <TouchableOpacity style={styles.menuRow} onPress={() => setReviewsModalVisible(true)}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="star-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Mis Reseñas</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#C0C0C0" />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 3. Notificaciones */}
                    <TouchableOpacity style={styles.menuRow} onPress={() => setNotificationsModalVisible(true)}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="notifications-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Notificaciones</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#C0C0C0" />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 4. Privacidad y Seguridad */}
                    <TouchableOpacity style={styles.menuRow} onPress={() => setPrivacyModalVisible(true)}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="lock-closed-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Privacidad y Seguridad</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#C0C0C0" />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 5. Ayuda y Soporte */}
                    <TouchableOpacity style={styles.menuRow} onPress={() => setHelpModalVisible(true)}>
                        <View style={styles.menuLeft}>
                            <Ionicons name="help-circle-outline" size={22} color={Colors.primary} />
                            <Text style={styles.menuTitle}>Ayuda y Soporte</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#C0C0C0" />
                    </TouchableOpacity>
                    <View style={styles.menuSeparator} />

                    {/* 6. Cerrar Sesión */}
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
                            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 400 }}>
                            <Text style={styles.inputLabel}>Nombre completo</Text>
                            <TextInput
                                style={styles.modalInput}
                                value={editName}
                                onChangeText={setEditName}
                                placeholder="Tu nombre"
                            />

                            <Text style={styles.inputLabel}>Correo electrónico</Text>
                            <TextInput
                                style={styles.modalInput}
                                value={editEmail}
                                onChangeText={setEditEmail}
                                placeholder="correo@ejemplo.com"
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />

                            <Text style={styles.inputLabel}>Teléfono de contacto</Text>
                            <TextInput
                                style={styles.modalInput}
                                value={editPhone}
                                onChangeText={setEditPhone}
                                placeholder="+57 300 000 0000"
                                keyboardType="phone-pad"
                            />

                            <Text style={styles.inputLabel}>Años de Experiencia</Text>
                            <TextInput
                                style={styles.modalInput}
                                value={editExperience}
                                onChangeText={setEditExperience}
                                placeholder="Ej. 5 años"
                            />

                            <Text style={styles.inputLabel}>Especialidades (separadas por coma)</Text>
                            <TextInput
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

            {/* MODAL 2: MIS RESEÑAS */}
            <Modal visible={reviewsModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Mis Reseñas</Text>
                            <TouchableOpacity onPress={() => setReviewsModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.reviewSummaryHeader}>
                            <Text style={styles.reviewAverageNum}>{profile.rating || 4.8}</Text>
                            <View style={styles.starsRow}>
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <Ionicons key={i} name="star" size={18} color="#FFB300" />
                                ))}
                            </View>
                            <Text style={styles.reviewAverageSub}>Basado en las opiniones de tus clientes</Text>
                        </View>

                        <ScrollView style={{ maxHeight: 350 }}>
                            {reviews.map((rev) => (
                                <View key={rev.id} style={styles.reviewCardItem}>
                                    <View style={styles.reviewCardTop}>
                                        <Text style={styles.reviewAuthor}>{rev.clientName}</Text>
                                        <Text style={styles.reviewDate}>{rev.date}</Text>
                                    </View>
                                    <View style={styles.starsRowMini}>
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <Ionicons
                                                key={s}
                                                name={s <= rev.rating ? 'star' : 'star-outline'}
                                                size={13}
                                                color="#FFB300"
                                            />
                                        ))}
                                    </View>
                                    <Text style={styles.reviewComment}>"{rev.comment}"</Text>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* MODAL 3: NOTIFICACIONES */}
            <Modal visible={notificationsModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Notificaciones</Text>
                            <TouchableOpacity onPress={() => setNotificationsModalVisible(false)}>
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
                                trackColor={{ false: '#E0E0E0', true: Colors.primary }}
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
                                trackColor={{ false: '#E0E0E0', true: Colors.primary }}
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
                                trackColor={{ false: '#E0E0E0', true: Colors.primary }}
                            />
                        </View>
                    </View>
                </View>
            </Modal>

            {/* MODAL 4: PRIVACIDAD Y SEGURIDAD */}
            <Modal visible={privacyModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Privacidad y Seguridad</Text>
                            <TouchableOpacity onPress={() => setPrivacyModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.settingRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingTitle}>Perfil Público en el Mapa</Text>
                                <Text style={styles.settingSub}>Permite que clientes cercanos te encuentren</Text>
                            </View>
                            <Switch
                                value={settings.publicProfile}
                                onValueChange={() => handleToggleSetting('publicProfile')}
                                trackColor={{ false: '#E0E0E0', true: Colors.primary }}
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
                                trackColor={{ false: '#E0E0E0', true: Colors.primary }}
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

            {/* MODAL 5: AYUDA Y SOPORTE */}
            <Modal visible={helpModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Ayuda y Soporte</Text>
                            <TouchableOpacity onPress={() => setHelpModalVisible(false)}>
                                <Ionicons name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.helpSubtitle}>¿Tienes preguntas o necesitas asistencia?</Text>

                        <View style={styles.helpCard}>
                            <Ionicons name="mail-outline" size={22} color={Colors.primary} />
                            <View style={{ marginLeft: 12, flex: 1 }}>
                                <Text style={styles.helpCardTitle}>Soporte Técnico</Text>
                                <Text style={styles.helpCardText}>soporte@hemlymoda.com</Text>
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
                            <Ionicons name="book-outline" size={22} color="#0288D1" />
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
        backgroundColor: '#F7F8FA',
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
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.text,
    },
    scrollContent: {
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
        borderColor: '#F0F0F0',
    },
    avatarWrapper: {
        position: 'relative',
        marginBottom: 14,
    },
    avatarCircle: {
        width: 86,
        height: 86,
        borderRadius: 43,
        backgroundColor: '#3B2896', // Púrpura elegante exacto
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarLetter: {
        color: '#FFFFFF',
        fontSize: 36,
        fontWeight: 'bold',
    },
    ratingBadge: {
        position: 'absolute',
        bottom: -4,
        right: -4,
        backgroundColor: '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 12,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
        borderWidth: 1,
        borderColor: '#F0F0F0',
        gap: 3,
    },
    ratingText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: Colors.text,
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
        borderColor: '#3B2896',
        borderRadius: 18,
        paddingHorizontal: 12,
        paddingVertical: 5,
        backgroundColor: '#FFFFFF',
    },
    specialtyChipText: {
        color: '#3B2896',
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
        borderColor: '#F0F0F0',
    },
    statCol: {
        alignItems: 'center',
        flex: 1,
    },
    statNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#3B2896',
        marginBottom: 3,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    statDivider: {
        width: 1,
        height: 28,
        backgroundColor: '#EEEEEE',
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
        borderColor: '#F0F0F0',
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
        backgroundColor: '#F5F5F7',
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
        borderBottomColor: '#F0F0F0',
        paddingBottom: 10,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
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
        backgroundColor: '#F7F8FA',
        borderWidth: 1,
        borderColor: '#E8E8E8',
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

    // RESEÑAS
    reviewSummaryHeader: {
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        marginBottom: 12,
    },
    reviewAverageNum: {
        fontSize: 32,
        fontWeight: 'bold',
        color: Colors.text,
    },
    starsRow: {
        flexDirection: 'row',
        gap: 3,
        marginVertical: 4,
    },
    starsRowMini: {
        flexDirection: 'row',
        gap: 2,
        marginVertical: 4,
    },
    reviewAverageSub: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    reviewCardItem: {
        backgroundColor: '#F9F9FB',
        padding: 12,
        borderRadius: 10,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#EFEFEF',
    },
    reviewCardTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    reviewAuthor: {
        fontWeight: 'bold',
        fontSize: 14,
        color: Colors.text,
    },
    reviewDate: {
        fontSize: 11,
        color: Colors.textSecondary,
    },
    reviewComment: {
        fontSize: 13,
        color: Colors.text,
        marginTop: 2,
        fontStyle: 'italic',
    },

    // CONFIGURACIONES Y SWITCHES
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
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
        backgroundColor: '#F9F9FB',
        padding: 14,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#EFEFEF',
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
    locationPendingCard: {
        backgroundColor: '#FEF2F2',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1.5,
        borderColor: '#FECACA',
    },
    locationAlertHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    alertIconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FEE2E2',
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationPendingTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#991B1B',
    },
    locationPendingText: {
        fontSize: 12,
        color: '#B91C1C',
        marginTop: 2,
        lineHeight: 16,
    },
    activateLocationButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#DC2626',
        borderRadius: 12,
        paddingVertical: 12,
        marginTop: 6,
    },
    activateLocationButtonText: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: 'bold',
    },
    locationActiveCard: {
        backgroundColor: '#ECFDF5',
        borderRadius: 16,
        padding: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#A7F3D0',
    },
    locationActiveHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    locationActiveTitle: {
        fontSize: 13.5,
        fontWeight: 'bold',
        color: '#065F46',
    },
    locationActiveSubtitle: {
        fontSize: 12,
        color: '#047857',
        marginTop: 1,
    },
    updateLocationBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#C7D2FE',
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 8,
    },
    updateLocationBtnText: {
        fontSize: 11.5,
        color: '#3B2896',
        fontWeight: '700',
    },
});

export default SeamstressProfileScreen;
