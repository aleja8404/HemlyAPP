import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';

const CustomerProfileScreen = ({ navigation }) => {
    const { user, logout } = useAuth();
    const [profileData, setProfileData] = useState({
        name: 'Juan Pérez',
        lastName: 'García',
        email: 'juan.perez@email.com',
        phone: '+57 300 123 4567',
        gender: 'Masculino',
        birthDate: '1990-05-15',
        address: 'Calle 123 #45-67, Bogotá, Colombia',
        neighborhood: 'Chapinero',
        city: 'Bogotá',
        emergencyContact: {
            name: 'María García',
            phone: '+57 300 987 6543',
            relationship: 'Esposa',
        },
        preferences: {
            style: 'Casual elegante',
            preferredColors: ['Azul', 'Negro', 'Gris'],
            size: 'M',
            fit: 'Regular',
        },
        measurements: {
            available: false,
            lastUpdated: null,
        },
        stats: {
            totalOrders: 12,
            activeOrders: 2,
            completedOrders: 10,
            favoriteSeamstress: 'Modas Elena',
            memberSince: '2023-06-15',
        }
    });

    const handleEditProfile = () => {
        Alert.alert('Editar Perfil', 'Función de edición en desarrollo');
    };

    const handleViewMeasurements = () => {
        if (profileData.measurements.available) {
            navigation.navigate('Measurements');
        } else {
            Alert.alert(
                'Medidas no disponibles',
                'Aún no has tomado medidas con ninguna modista. Contacta a una modista para tomar tus medidas.'
            );
        }
    };

    const handleViewOrders = () => {
        navigation.navigate('Orders');
    };

    const handleViewChat = () => {
        navigation.navigate('Chat');
    };

    const handleLogout = () => {
        Alert.alert(
            'Cerrar Sesión',
            '¿Estás seguro de que quieres cerrar sesión?',
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Cerrar Sesión', onPress: logout },
            ]
        );
    };

    const handlePickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });

        if (!result.canceled) {
            // Handle image upload
            Alert.alert('Foto actualizada', 'Tu foto de perfil ha sido actualizada');
        }
    };

    const renderProfileSection = () => (
        <View style={styles.profileSection}>
            <View style={styles.profileHeader}>
                <TouchableOpacity onPress={handlePickImage} style={styles.avatarContainer}>
                    <View style={styles.avatar}>
                        <Ionicons name="person" size={40} color={Colors.surface} />
                    </View>
                    <TouchableOpacity style={styles.cameraButton}>
                        <Ionicons name="camera" size={16} color={Colors.primary} />
                    </TouchableOpacity>
                </TouchableOpacity>
                <View style={styles.profileInfo}>
                    <Text style={styles.userName}>{profileData.name} {profileData.lastName}</Text>
                    <Text style={styles.userEmail}>{profileData.email}</Text>
                    <TouchableOpacity style={styles.editButton} onPress={handleEditProfile}>
                        <Ionicons name="create-outline" size={16} color={Colors.primary} />
                        <Text style={styles.editButtonText}>Editar perfil</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    const renderPersonalInfo = () => (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Información Personal</Text>
            <View style={styles.infoGrid}>
                <View style={styles.infoItem}>
                    <Ionicons name="call" size={16} color={Colors.textSecondary} />
                    <Text style={styles.infoLabel}>Teléfono:</Text>
                    <Text style={styles.infoValue}>{profileData.phone}</Text>
                </View>
                <View style={styles.infoItem}>
                    <Ionicons name="person" size={16} color={Colors.textSecondary} />
                    <Text style={styles.infoLabel}>Género:</Text>
                    <Text style={styles.infoValue}>{profileData.gender}</Text>
                </View>
                <View style={styles.infoItem}>
                    <Ionicons name="calendar" size={16} color={Colors.textSecondary} />
                    <Text style={styles.infoLabel}>Fecha de nacimiento:</Text>
                    <Text style={styles.infoValue}>{profileData.birthDate}</Text>
                </View>
                <View style={styles.infoItem}>
                    <Ionicons name="location" size={16} color={Colors.textSecondary} />
                    <Text style={styles.infoLabel}>Dirección:</Text>
                    <Text style={styles.infoValue}>{profileData.address}</Text>
                </View>
                <View style={styles.infoItem}>
                    <Ionicons name="home" size={16} color={Colors.textSecondary} />
                    <Text style={styles.infoLabel}>Barrio:</Text>
                    <Text style={styles.infoValue}>{profileData.neighborhood}</Text>
                </View>
                <View style={styles.infoItem}>
                    <Ionicons name="business" size={16} color={Colors.textSecondary} />
                    <Text style={styles.infoLabel}>Ciudad:</Text>
                    <Text style={styles.infoValue}>{profileData.city}</Text>
                </View>
            </View>
        </View>
    );

    const renderEmergencyContact = () => (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contacto de Emergencia</Text>
            <View style={styles.emergencyCard}>
                <View style={styles.emergencyInfo}>
                    <Text style={styles.emergencyName}>{profileData.emergencyContact.name}</Text>
                    <Text style={styles.emergencyRelation}>{profileData.emergencyContact.relationship}</Text>
                    <Text style={styles.emergencyPhone}>{profileData.emergencyContact.phone}</Text>
                </View>
                <TouchableOpacity style={styles.emergencyCallButton}>
                    <Ionicons name="call" size={20} color={Colors.surface} />
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderPreferences = () => (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preferencias de Estilo</Text>
            <View style={styles.preferencesCard}>
                <View style={styles.preferenceItem}>
                    <Text style={styles.preferenceLabel}>Estilo preferido:</Text>
                    <Text style={styles.preferenceValue}>{profileData.preferences.style}</Text>
                </View>
                <View style={styles.preferenceItem}>
                    <Text style={styles.preferenceLabel}>Colores favoritos:</Text>
                    <View style={styles.colorsContainer}>
                        {profileData.preferences.preferredColors.map((color, index) => (
                            <View key={index} style={styles.colorTag}>
                                <Text style={styles.colorText}>{color}</Text>
                            </View>
                        ))}
                    </View>
                </View>
                <View style={styles.preferenceItem}>
                    <Text style={styles.preferenceLabel}>Talla:</Text>
                    <Text style={styles.preferenceValue}>{profileData.preferences.size}</Text>
                </View>
                <View style={styles.preferenceItem}>
                    <Text style={styles.preferenceLabel}>Ajuste:</Text>
                    <Text style={styles.preferenceValue}>{profileData.preferences.fit}</Text>
                </View>
            </View>
        </View>
    );

    const renderStats = () => (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Estadísticas</Text>
            <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{profileData.stats.totalOrders}</Text>
                    <Text style={styles.statLabel}>Pedidos totales</Text>
                </View>
                <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{profileData.stats.activeOrders}</Text>
                    <Text style={styles.statLabel}>Pedidos activos</Text>
                </View>
                <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{profileData.stats.completedOrders}</Text>
                    <Text style={styles.statLabel}>Completados</Text>
                </View>
            </View>
            <View style={styles.favoriteInfo}>
                <Text style={styles.favoriteLabel}>Modista favorita:</Text>
                <Text style={styles.favoriteValue}>{profileData.stats.favoriteSeamstress}</Text>
            </View>
            <View style={styles.memberInfo}>
                <Text style={styles.memberLabel}>Miembro desde:</Text>
                <Text style={styles.memberValue}>{profileData.stats.memberSince}</Text>
            </View>
        </View>
    );

    const renderActions = () => (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Acciones</Text>
            <View style={styles.actionsList}>
                <TouchableOpacity style={styles.actionItem} onPress={handleViewMeasurements}>
                    <Ionicons name="body" size={20} color={Colors.primary} />
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Mis Medidas</Text>
                        <Text style={styles.actionSubtitle}>
                            {profileData.measurements.available ? 'Ver medidas guardadas' : 'Aún no disponibles'}
                        </Text>
                    </View>
                    <Ionicons name="arrow-forward" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.actionItem} onPress={handleViewOrders}>
                    <Ionicons name="list" size={20} color={Colors.primary} />
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Historial de Pedidos</Text>
                        <Text style={styles.actionSubtitle}>Ver todos tus pedidos</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.actionItem} onPress={handleViewChat}>
                    <Ionicons name="chatbubbles" size={20} color={Colors.primary} />
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Mensajes</Text>
                        <Text style={styles.actionSubtitle}>Chatea con modistas</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
                
                <TouchableOpacity style={[styles.actionItem, styles.logoutItem]} onPress={handleLogout}>
                    <Ionicons name="log-out" size={20} color={Colors.error} />
                    <View style={styles.actionContent}>
                        <Text style={[styles.actionTitle, { color: Colors.error }]}>Cerrar Sesión</Text>
                        <Text style={styles.actionSubtitle}>Salir de tu cuenta</Text>
                    </View>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Mi Perfil</Text>
                <TouchableOpacity>
                    <Ionicons name="settings-outline" size={24} color={Colors.text} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {renderProfileSection()}
                {renderPersonalInfo()}
                {renderEmergencyContact()}
                {renderPreferences()}
                {renderStats()}
                {renderActions()}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    content: {
        flex: 1,
        padding: 20,
    },
    profileSection: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 20,
        marginBottom: 20,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarContainer: {
        position: 'relative',
        marginRight: 16,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cameraButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.surface,
        borderWidth: 2,
        borderColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    userEmail: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 12,
    },
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 4,
    },
    editButtonText: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '500',
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 12,
    },
    infoGrid: {
        gap: 12,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    infoLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
        minWidth: 120,
    },
    infoValue: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '500',
        flex: 1,
    },
    emergencyCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        justifyContent: 'space-between',
    },
    emergencyInfo: {
        flex: 1,
    },
    emergencyName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 4,
    },
    emergencyRelation: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    emergencyPhone: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '500',
    },
    emergencyCallButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    preferencesCard: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        gap: 12,
    },
    preferenceItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    preferenceLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    preferenceValue: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '500',
    },
    colorsContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    colorTag: {
        backgroundColor: Colors.background,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    colorText: {
        fontSize: 12,
        color: Colors.text,
    },
    statsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    statItem: {
        alignItems: 'center',
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        flex: 1,
        marginHorizontal: 4,
    },
    statNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    favoriteInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        padding: 12,
        borderRadius: 12,
        marginBottom: 8,
    },
    favoriteLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    favoriteValue: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '500',
    },
    memberInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        padding: 12,
        borderRadius: 12,
    },
    memberLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    memberValue: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '500',
    },
    actionsList: {
        gap: 4,
    },
    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
    },
    actionContent: {
        flex: 1,
        marginLeft: 16,
    },
    actionTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: Colors.text,
        marginBottom: 2,
    },
    actionSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    logoutItem: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: Colors.error,
    },
});

export default CustomerProfileScreen;
