import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';

const CustomerProfileScreen = ({ navigation }) => {
    const { user, logout } = useAuth();
    const [notifications, setNotifications] = useState(true);
    const [locationSharing, setLocationSharing] = useState(false);

    const handleLogout = () => {
        Alert.alert(
            'Cerrar Sesión',
            '¿Estás seguro de que quieres cerrar sesión?',
            [
                {
                    text: 'Cancelar',
                    style: 'cancel',
                },
                {
                    text: 'Cerrar Sesión',
                    onPress: () => logout(),
                    style: 'destructive',
                },
            ]
        );
    };

    const ProfileOption = ({ icon, title, subtitle, onPress, showArrow = true, color = Colors.text }) => (
        <TouchableOpacity style={styles.profileOption} onPress={onPress}>
            <View style={styles.optionLeft}>
                <Ionicons name={icon} size={24} color={color} />
                <View style={styles.optionText}>
                    <Text style={styles.optionTitle}>{title}</Text>
                    {subtitle && <Text style={styles.optionSubtitle}>{subtitle}</Text>}
                </View>
            </View>
            {showArrow && <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />}
        </TouchableOpacity>
    );

    const ToggleOption = ({ icon, title, value, onToggle, color = Colors.text }) => (
        <View style={styles.profileOption}>
            <View style={styles.optionLeft}>
                <Ionicons name={icon} size={24} color={color} />
                <Text style={styles.optionTitle}>{title}</Text>
            </View>
            <Switch
                value={value}
                onValueChange={onToggle}
                trackColor={{ false: Colors.border, true: Colors.primary + '40' }}
                thumbColor={value ? Colors.primary : Colors.textSecondary}
            />
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header con información del usuario */}
                <View style={styles.header}>
                    <View style={styles.profileInfo}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                                {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'}
                            </Text>
                        </View>
                        <View style={styles.userInfo}>
                            <Text style={styles.userName}>{user?.name || 'Usuario'}</Text>
                            <Text style={styles.userEmail}>{user?.email || 'usuario@email.com'}</Text>
                            <Text style={styles.memberSince}>Miembro desde Jun 2024</Text>
                        </View>
                    </View>
                    <TouchableOpacity onPress={() => navigation.navigate('EditProfile')}>
                        <Ionicons name="create" size={24} color={Colors.primary} />
                    </TouchableOpacity>
                </View>

                {/* Estadísticas */}
                <View style={styles.statsContainer}>
                    <View style={styles.statCard}>
                        <Text style={styles.statValue}>12</Text>
                        <Text style={styles.statLabel}>Pedidos</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Text style={styles.statValue}>3</Text>
                        <Text style={styles.statLabel}>Modistas</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Text style={styles.statValue}>4.8</Text>
                        <Text style={styles.statLabel}>Rating</Text>
                    </View>
                </View>

                {/* Sección de Preferencias */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Preferencias</Text>
                    <ToggleOption
                        icon="notifications"
                        title="Notificaciones Push"
                        value={notifications}
                        onToggle={setNotifications}
                        color={Colors.primary}
                    />
                    <ToggleOption
                        icon="location"
                        title="Compartir Ubicación"
                        value={locationSharing}
                        onToggle={setLocationSharing}
                        color={Colors.secondary}
                    />
                </View>

                {/* Sección de Medidas */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Mis Medidas</Text>
                    <ProfileOption
                        icon="resize"
                        title="Gestionar Medidas"
                        subtitle="Actualiza tus medidas personalizadas"
                        onPress={() => navigation.navigate('Measurements')}
                        color={Colors.warning}
                    />
                </View>

                {/* Sección de Pedidos */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Pedidos</Text>
                    <ProfileOption
                        icon="list"
                        title="Historial de Pedidos"
                        subtitle="Ver todos tus pedidos anteriores"
                        onPress={() => navigation.navigate('Orders')}
                        color={Colors.success}
                    />
                    <ProfileOption
                        icon="card"
                        title="Métodos de Pago"
                        subtitle="Gestiona tus tarjetas y métodos de pago"
                        onPress={() => Alert.alert('Próximamente', 'Esta función estará disponible pronto')}
                        color={Colors.text}
                    />
                </View>

                {/* Sección de Soporte */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Soporte</Text>
                    <ProfileOption
                        icon="help-circle"
                        title="Centro de Ayuda"
                        subtitle="Preguntas frecuentes y tutoriales"
                        onPress={() => Alert.alert('Próximamente', 'Esta función estará disponible pronto')}
                        color={Colors.text}
                    />
                    <ProfileOption
                        icon="chatbubbles"
                        title="Contactar Soporte"
                        subtitle="Chatea con nuestro equipo de soporte"
                        onPress={() => Alert.alert('Próximamente', 'Esta función estará disponible pronto')}
                        color={Colors.text}
                    />
                    <ProfileOption
                        icon="document-text"
                        title="Términos y Condiciones"
                        onPress={() => Alert.alert('Próximamente', 'Esta función estará disponible pronto')}
                        color={Colors.text}
                    />
                    <ProfileOption
                        icon="shield-checkmark"
                        title="Política de Privacidad"
                        onPress={() => Alert.alert('Próximamente', 'Esta función estará disponible pronto')}
                        color={Colors.text}
                    />
                </View>

                {/* Cerrar Sesión */}
                <View style={styles.section}>
                    <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                        <Ionicons name="log-out" size={24} color={Colors.error} />
                        <Text style={styles.logoutText}>Cerrar Sesión</Text>
                    </TouchableOpacity>
                </View>

                {/* Versión de la app */}
                <View style={styles.versionContainer}>
                    <Text style={styles.versionText}>Versión 1.0.0</Text>
                </View>
            </ScrollView>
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
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 25,
    },
    profileInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    avatarText: {
        color: Colors.surface,
        fontSize: 20,
        fontWeight: 'bold',
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 3,
    },
    userEmail: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 3,
    },
    memberSince: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 25,
    },
    statCard: {
        flex: 1,
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        alignItems: 'center',
        marginHorizontal: 5,
        elevation: 2,
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 5,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    section: {
        marginBottom: 25,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 15,
    },
    profileOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        elevation: 2,
    },
    optionLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    optionText: {
        marginLeft: 15,
        flex: 1,
    },
    optionTitle: {
        fontSize: 16,
        color: Colors.text,
        marginBottom: 2,
    },
    optionSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        elevation: 2,
    },
    logoutText: {
        fontSize: 16,
        color: Colors.error,
        fontWeight: 'bold',
        marginLeft: 15,
    },
    versionContainer: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    versionText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
});

export default CustomerProfileScreen;
