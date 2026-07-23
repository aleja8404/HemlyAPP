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
                            <Text style={styles.userEmail}>{user?.email || 'sin correo'}</Text>
                            <Text style={styles.memberSince}>{user?.city || user?.address ? `${user?.city || ''} ${user?.address ? '· ' + user.address : ''}` : 'Completa tu perfil'}</Text>
                        </View>
                    </View>
                    <TouchableOpacity onPress={() => navigation.navigate('EditProfile')}>
                        <Ionicons name="create" size={24} color={Colors.primary} />
                    </TouchableOpacity>
                </View>

                {/* Información básica del perfil */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Información Personal</Text>
                    <ProfileOption
                        icon="person"
                        title="Nombre completo"
                        subtitle={user?.name || 'Sin nombre registrado'}
                        onPress={null}
                        showArrow={false}
                    />
                    <ProfileOption
                        icon="male-female"
                        title="Género"
                        subtitle={user?.gender || 'Sin especificar'}
                        onPress={null}
                        showArrow={false}
                    />
                    <ProfileOption
                        icon="calendar"
                        title="Fecha de nacimiento"
                        subtitle={user?.birthDate || 'Sin especificar'}
                        onPress={null}
                        showArrow={false}
                    />
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Contacto y Dirección</Text>
                    <ProfileOption
                        icon="call"
                        title="Teléfono"
                        subtitle={user?.phone || 'Sin teléfono registrado'}
                        onPress={null}
                        showArrow={false}
                    />
                    <ProfileOption
                        icon="mail"
                        title="Correo electrónico"
                        subtitle={user?.email || 'Sin correo registrado'}
                        onPress={null}
                        showArrow={false}
                    />
                    <ProfileOption
                        icon="location"
                        title="Dirección"
                        subtitle={user?.address || 'Sin dirección registrada'}
                        onPress={null}
                        showArrow={false}
                    />
                    <ProfileOption
                        icon="business"
                        title="Ciudad / Barrio"
                        subtitle={
                            user?.city || user?.neighborhood
                                ? `${user?.city || ''}${user?.city && user?.neighborhood ? ' · ' : ''}${user?.neighborhood || ''}`
                                : 'Sin información de ciudad/barrio'
                        }
                        onPress={null}
                        showArrow={false}
                    />
                </View>

                {/* Medidas: solo visibles cuando la modista ya las tomó */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Medidas</Text>
                    {user?.hasMeasurements ? (
                        <ProfileOption
                            icon="resize"
                            title="Ver mis medidas"
                            subtitle="Tus medidas tomadas por tu modista"
                            onPress={() => navigation.navigate('Measurements')}
                            color={Colors.warning}
                        />
                    ) : (
                        <ProfileOption
                            icon="resize"
                            title="Sin medidas registradas"
                            subtitle="Tus medidas aparecerán aquí cuando tu modista las tome"
                            onPress={null}
                            showArrow={false}
                            color={Colors.textSecondary}
                        />
                    )}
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
