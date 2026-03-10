import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Alert } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';

const SeamstressMapScreen = ({ navigation }) => {
    const [location, setLocation] = useState(null);
    const [errorMsg, setErrorMsg] = useState(null);

    // Mock clients near a central point
    const [clients, setClients] = useState([
        { id: 1, name: 'Juan Pérez', lat: 4.6097, lon: -74.0817, phone: '+57 300 123 4567', address: 'Calle 123 #45-67' },
        { id: 2, name: 'María García', lat: 4.6120, lon: -74.0850, phone: '+57 300 987 6543', address: 'Carrera 78 #90-12' },
        { id: 3, name: 'Carlos Rodríguez', lat: 4.6050, lon: -74.0800, phone: '+57 300 555 1234', address: 'Avenida 45 #67-89' },
    ]);

    useEffect(() => {
        // For web, use default location without requesting permissions
        if (Platform.OS === 'web') {
            setLocation({
                latitude: 4.6097,
                longitude: -74.0817,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
            });
            return;
        }

        // Mock location for mobile
        setLocation({
            latitude: 4.6097,
            longitude: -74.0817,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
        });
    }, []);

    const handleClientPress = (client) => {
        Alert.alert(
            'Información del Cliente',
            `${client.name}\n${client.address}\n${client.phone}`,
            [
                { text: 'Llamar', onPress: () => console.log('Call client') },
                { text: 'Ver Perfil', onPress: () => console.log('View profile') },
                { text: 'Cancelar', style: 'cancel' }
            ]
        );
    };

    const renderClientCard = (client) => (
        <TouchableOpacity 
            key={client.id}
            style={styles.clientCard}
            onPress={() => handleClientPress(client)}
        >
            <View style={styles.clientHeader}>
                <View style={styles.clientInfo}>
                    <Text style={styles.clientName}>{client.name}</Text>
                    <Text style={styles.clientAddress}>{client.address}</Text>
                </View>
                <View style={styles.clientActions}>
                    <TouchableOpacity style={styles.actionButton}>
                        <Ionicons name="call" size={16} color={Colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton}>
                        <Ionicons name="chatbubble" size={16} color={Colors.primary} />
                    </TouchableOpacity>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                <Text style={styles.title}>Mis Clientes</Text>
                <TouchableOpacity style={styles.addButton}>
                    <Ionicons name="add" size={24} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            <View style={styles.mapPlaceholder}>
                <View style={styles.mapContent}>
                    <Ionicons name="map" size={48} color={Colors.textSecondary} />
                    <Text style={styles.mapTitle}>Mapa de Clientes</Text>
                    <Text style={styles.mapSubtitle}>Tienes {clients.length} clientes en tu área</Text>
                </View>
            </View>

            <View style={styles.listContainer}>
                <View style={styles.listHeader}>
                    <Text style={styles.listTitle}>Clientes Cercanos</Text>
                    <Text style={styles.listSubtitle}>Ordenados por distancia</Text>
                </View>
                
                <View style={styles.clientList}>
                    {clients.map(renderClientCard)}
                </View>
            </View>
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
    backButton: {
        padding: 8,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    addButton: {
        padding: 8,
    },
    mapPlaceholder: {
        height: 300,
        backgroundColor: Colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        margin: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    mapContent: {
        alignItems: 'center',
    },
    mapTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
        marginTop: 16,
    },
    mapSubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginTop: 8,
        textAlign: 'center',
    },
    listContainer: {
        flex: 1,
        paddingHorizontal: 20,
    },
    listHeader: {
        marginBottom: 16,
    },
    listTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    listSubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginTop: 4,
    },
    clientList: {
        flex: 1,
    },
    clientCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    clientHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    clientInfo: {
        flex: 1,
    },
    clientName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    clientAddress: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    clientActions: {
        flexDirection: 'row',
        gap: 8,
    },
    actionButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
});

export default SeamstressMapScreen;
