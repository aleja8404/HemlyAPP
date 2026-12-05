import React from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import { Ionicons } from './Icon';
import { Colors } from '../constants/Colors';

const { width } = Dimensions.get('window');

const RegisterSuccessModal = ({
    visible,
    user,
    role = 'seamstress',
    onContinue,
    onLoginAlternative,
}) => {
    if (!visible) return null;

    const isSeamstress = (role === 'seamstress' || user?.role === 'seamstress');
    const userName = user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Nuevo Usuario';
    const userEmail = user?.email || '';

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            statusBarTranslucent={true}
        >
            <View style={styles.overlay}>
                <View style={styles.card}>
                    {/* Glowing Icon Badge */}
                    <View style={styles.iconContainer}>
                        <View style={styles.iconPulse}>
                            <Ionicons name="checkmark-circle" size={64} color={Colors.success} />
                        </View>
                    </View>

                    {/* Header Texts */}
                    <Text style={styles.title}>¡Registro Exitoso!</Text>
                    <Text style={styles.subtitle}>
                        {isSeamstress
                            ? 'Tu cuenta de Modista ha sido creada y sincronizada correctamente.'
                            : 'Tu cuenta de Cliente ha sido creada y sincronizada correctamente.'}
                    </Text>

                    {/* User Summary Card */}
                    <View style={styles.userCard}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                                {userName.charAt(0).toUpperCase()}
                            </Text>
                        </View>
                        <View style={styles.userInfo}>
                            <Text style={styles.userName} numberOfLines={1}>{userName}</Text>
                            <Text style={styles.userEmail} numberOfLines={1}>{userEmail}</Text>
                            <View style={[styles.roleBadge, isSeamstress ? styles.roleBadgeSeamstress : styles.roleBadgeCustomer]}>
                                <Ionicons
                                    name={isSeamstress ? "cut-outline" : "person-outline"}
                                    size={13}
                                    color={isSeamstress ? Colors.primary : Colors.info}
                                    style={{ marginRight: 4 }}
                                />
                                <Text style={[styles.roleBadgeText, isSeamstress ? styles.roleTextSeamstress : styles.roleTextCustomer]}>
                                    {isSeamstress ? 'Modista Profesional' : 'Cliente'}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Feature Highlight List */}
                    <View style={styles.featuresList}>
                        <View style={styles.featureItem}>
                            <Ionicons name="shield-checkmark-outline" size={18} color={Colors.success} style={styles.featureIcon} />
                            <Text style={styles.featureText}>Base de datos conectada en tiempo real</Text>
                        </View>
                        <View style={styles.featureItem}>
                            <Ionicons
                                name={isSeamstress ? "sparkles-outline" : "search-outline"}
                                size={18}
                                color={Colors.primary}
                                style={styles.featureIcon}
                            />
                            <Text style={styles.featureText}>
                                {isSeamstress
                                    ? 'Perfil listo para gestionar clientes y moldes'
                                    : 'Acceso inmediato a modistas y presupuestos'}
                            </Text>
                        </View>
                    </View>

                    {/* Action Button */}
                    <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={onContinue}
                        activeOpacity={0.85}
                    >
                        <Text style={styles.primaryButtonText}>
                            {isSeamstress ? 'Entrar a mi Panel de Modista' : 'Comenzar a Explorar'}
                        </Text>
                        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                    </TouchableOpacity>

                    {/* Optional Alternative Login */}
                    {onLoginAlternative && (
                        <TouchableOpacity
                            style={styles.secondaryButton}
                            onPress={onLoginAlternative}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.secondaryButtonText}>Ir a Iniciar Sesión</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    card: {
        width: Math.min(width - 40, 380),
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 26,
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
    },
    iconContainer: {
        marginBottom: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconPulse: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.successSoft,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: Colors.successSoft,
    },
    title: {

        fontWeight: '700',
        fontSize: 22,

        color: Colors.text,
        marginBottom: 6,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 20,
        paddingHorizontal: 6,
    },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        borderRadius: 16,
        padding: 14,
        width: '100%',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    avatarText: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: 'bold',
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 2,
    },
    userEmail: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: 6,
    },
    roleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 12,
    },
    roleBadgeSeamstress: {
        backgroundColor: Colors.primarySoft,
    },
    roleBadgeCustomer: {
        backgroundColor: Colors.successSoft,
    },
    roleBadgeText: {
        fontSize: 11,
        fontWeight: '700',
    },
    roleTextSeamstress: {
        color: Colors.primary,
    },
    roleTextCustomer: {
        color: Colors.info,
    },
    featuresList: {
        width: '100%',
        backgroundColor: Colors.background,
        borderRadius: 12,
        padding: 12,
        marginBottom: 22,
        gap: 8,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    featureIcon: {
        marginRight: 8,
    },
    featureText: {
        fontSize: 12.5,
        color: Colors.textSecondary,
        flex: 1,
    },
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primary,
        width: '100%',
        paddingVertical: 15,
        borderRadius: 14,
        elevation: 3,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
    },
    primaryButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: 'bold',
    },
    secondaryButton: {
        marginTop: 12,
        paddingVertical: 6,
    },
    secondaryButtonText: {
        color: Colors.textSecondary,
        fontSize: 13,
        fontWeight: '600',
    },
});

export default RegisterSuccessModal;
