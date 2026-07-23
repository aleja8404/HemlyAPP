import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Colors } from '../../constants/Colors';
import { Typography } from '../../constants/Typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const RoleSelectionScreen = ({ navigation }) => {
    const selectRole = (role) => {
        navigation.navigate('Login', { role });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Ionicons name="cut" size={60} color={Colors.primary} />
                <Text style={styles.title}>Hemly Moda</Text>
                <Text style={styles.subtitle}>Tu asistente de costura y moda</Text>
            </View>

            <View style={styles.content}>
                <Text style={styles.question}>¿Cómo deseas usar la app?</Text>

                <TouchableOpacity
                    style={styles.card}
                    onPress={() => selectRole('seamstress')}
                >
                    <View style={styles.iconContainer}>
                        <Ionicons name="construct" size={40} color={Colors.surface} />
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.roleTitle}>Soy Modista</Text>
                        <Text style={styles.roleDesc}>Gestiona clientes, medidas y moldes.</Text>
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.card, styles.clientCard]}
                    onPress={() => selectRole('customer')}
                >
                    <View style={[styles.iconContainer, styles.clientIcon]}>
                        <Ionicons name="person" size={40} color={Colors.surface} />
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.roleTitle}>Soy Cliente</Text>
                        <Text style={styles.roleDesc}>Busca modistas cercanas y gestiona tus pedidos.</Text>
                    </View>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        padding: 20,
    },
    header: {
        alignItems: 'center',
        marginTop: 40,
        marginBottom: 60,
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        color: Colors.primary,
        marginTop: 10,
    },
    subtitle: {
        fontSize: 16,
        color: Colors.textSecondary,
        marginTop: 5,
    },
    content: {
        flex: 1,
    },
    question: {
        fontSize: 20,
        fontWeight: '600',
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 30,
    },
    card: {
        backgroundColor: Colors.primary,
        borderRadius: 16,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    clientCard: {
        backgroundColor: Colors.secondary,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 20,
    },
    clientIcon: {
        backgroundColor: 'rgba(0,0,0,0.1)',
    },
    textContainer: {
        flex: 1,
    },
    roleTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.surface,
        marginBottom: 4,
    },
    roleDesc: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.9)',
    },
});

export default RoleSelectionScreen;
