import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

const SeamstressOwnProfileScreen = ({ navigation }) => {
    const { user, logout } = useAuth();

    const profileData = {
        name: user?.name || 'Modista',
        email: user?.email || 'modista@hemly.com',
        phone: user?.phone || '+57 300 123 4567',
        experience: user?.experience || '5 años',
        specialties: user?.specialties || ['Moda Femenina', 'Trajes', 'Alteraciones'],
        rating: 4.8,
        totalClients: 127,
        completedProjects: 156,
    };

    const handleLogout = () => {
        Alert.alert(
            'Cerrar Sesión',
            '¿Estás seguro de que quieres cerrar sesión?',
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Cerrar Sesión', style: 'destructive', onPress: logout },
            ]
        );
    };

    const menuItems = [
        { icon: 'create-outline', label: 'Editar Perfil', action: () => Alert.alert('Próximamente', 'Función de edición en desarrollo') },
        { icon: 'star-outline', label: 'Mis Reseñas', action: () => Alert.alert('Reseñas', 'Ver reseñas de clientes') },
        { icon: 'notifications-outline', label: 'Notificaciones', action: () => Alert.alert('Notificaciones', 'Configurar notificaciones') },
        { icon: 'lock-closed-outline', label: 'Privacidad y Seguridad', action: () => Alert.alert('Privacidad', 'Configuración de privacidad') },
        { icon: 'help-circle-outline', label: 'Ayuda y Soporte', action: () => Alert.alert('Ayuda', 'Centro de ayuda') },
        { icon: 'information-circle-outline', label: 'Acerca de Hemly', action: () => Alert.alert('Hemly Moda', 'Versión 1.0.0') },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Mi Perfil</Text>
                    <TouchableOpacity onPress={() => Alert.alert('Configuración', 'Ajustes de la app')}>
                        <Ionicons name="settings-outline" size={24} color={Colors.text} />
                    </TouchableOpacity>
                </View>

                {/* Profile Card */}
                <View style={styles.profileCard}>
                    <View style={styles.avatarContainer}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                                {profileData.name?.[0]?.toUpperCase() || 'M'}
                            </Text>
                        </View>
                        <View style={styles.ratingBadge}>
                            <Ionicons name="star" size={12} color="#FFD700" />
                            <Text style={styles.ratingText}>{profileData.rating}</Text>
                        </View>
                    </View>
                    <Text style={styles.profileName}>{profileData.name}</Text>
                    <Text style={styles.profileEmail}>{profileData.email}</Text>
                    <Text style={styles.profilePhone}>{profileData.phone}</Text>

                    <View style={styles.specialtiesContainer}>
                        {profileData.specialties.map((specialty, index) => (
                            <View key={index} style={styles.specialtyTag}>
                                <Text style={styles.specialtyText}>{specialty}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Stats */}
                <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>{profileData.totalClients}</Text>
                        <Text style={styles.statLabel}>Clientes</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>{profileData.completedProjects}</Text>
                        <Text style={styles.statLabel}>Proyectos</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>{profileData.experience}</Text>
                        <Text style={styles.statLabel}>Experiencia</Text>
                    </View>
                </View>

                {/* Menu Items */}
                <View style={styles.menuSection}>
                    {menuItems.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={styles.menuItem}
                            onPress={item.action}
                        >
                            <View style={styles.menuIconContainer}>
                                <Ionicons name={item.icon} size={20} color={Colors.primary} />
                            </View>
                            <Text style={styles.menuLabel}>{item.label}</Text>
                            <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Logout Button */}
                <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                    <Ionicons name="log-out-outline" size={22} color={Colors.error} />
                    <Text style={styles.logoutText}>Cerrar Sesión</Text>
                </TouchableOpacity>

                <View style={{ height: 30 }} />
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
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.text,
    },
    profileCard: {
        backgroundColor: Colors.surface,
        marginHorizontal: 20,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        marginBottom: 16,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 12,
    },
    avatar: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 36,
        fontWeight: 'bold',
        color: Colors.surface,
    },
    ratingBadge: {
        position: 'absolute',
        bottom: 0,
        right: -4,
        backgroundColor: Colors.surface,
        borderRadius: 12,
        paddingHorizontal: 6,
        paddingVertical: 3,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 2,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    ratingText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: Colors.text,
        marginLeft: 2,
    },
    profileName: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    profileEmail: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    profilePhone: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 16,
    },
    specialtiesContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 8,
    },
    specialtyTag: {
        backgroundColor: Colors.background,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: Colors.primary + '40',
    },
    specialtyText: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: '500',
    },
    statsRow: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        marginHorizontal: 20,
        borderRadius: 16,
        paddingVertical: 16,
        marginBottom: 20,
        elevation: 2,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statDivider: {
        width: 1,
        backgroundColor: Colors.border,
        marginVertical: 4,
    },
    statNumber: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    menuSection: {
        backgroundColor: Colors.surface,
        marginHorizontal: 20,
        borderRadius: 16,
        marginBottom: 16,
        overflow: 'hidden',
        elevation: 2,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    menuIconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: Colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    menuLabel: {
        flex: 1,
        fontSize: 15,
        color: Colors.text,
        fontWeight: '400',
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 20,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.error,
        backgroundColor: Colors.error + '10',
        gap: 8,
    },
    logoutText: {
        fontSize: 16,
        color: Colors.error,
        fontWeight: '600',
    },
});

export default SeamstressOwnProfileScreen;
