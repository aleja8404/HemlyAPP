import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';

const WebMapScreen = ({ navigation }) => {
    const [seamstresses, setSeamstresses] = useState([
        { id: 1, name: 'Modas Elena', lat: 4.6097, lon: -74.0817, rating: 4.8, distance: '0.5 km', specialty: 'Vestidos de noche' },
        { id: 2, name: 'Confecciones Ana', lat: 4.6120, lon: -74.0850, rating: 4.5, distance: '1.2 km', specialty: 'Trajes masculinos' },
        { id: 3, name: 'Sastrería Express', lat: 4.6050, lon: -74.0800, rating: 4.2, distance: '2.0 km', specialty: 'Alteraciones rápidas' },
    ]);

    const handleSeamstressPress = (seamstress) => {
        navigation.navigate('SeamstressProfile', { seamstressId: seamstress.id });
    };

    const renderSeamstressCard = (seamstress) => (
        <TouchableOpacity 
            key={seamstress.id}
            style={styles.seamstressCard}
            onPress={() => handleSeamstressPress(seamstress)}
        >
            <View style={styles.seamstressHeader}>
                <View style={styles.seamstressInfo}>
                    <Text style={styles.seamstressName}>{seamstress.name}</Text>
                    <Text style={styles.seamstressSpecialty}>{seamstress.specialty}</Text>
                </View>
                <View style={styles.seamstressRating}>
                    <Ionicons name="star" size={16} color={Colors.warning} />
                    <Text style={styles.ratingText}>{seamstress.rating}</Text>
                </View>
            </View>
            <View style={styles.seamstressLocation}>
                <Ionicons name="location" size={16} color={Colors.textSecondary} />
                <Text style={styles.distanceText}>{seamstress.distance}</Text>
            </View>
            <View style={styles.seamstressActions}>
                <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="call" size={16} color={Colors.primary} />
                    <Text style={styles.actionText}>Llamar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="chatbubble" size={16} color={Colors.primary} />
                    <Text style={styles.actionText}>Chat</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="information-circle" size={16} color={Colors.primary} />
                    <Text style={styles.actionText}>Ver perfil</Text>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                <Text style={styles.title}>Modistas Cerca</Text>
                <TouchableOpacity style={styles.filterButton}>
                    <Ionicons name="filter" size={24} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            <View style={styles.mapPlaceholder}>
                <View style={styles.mapContent}>
                    <Ionicons name="map" size={48} color={Colors.textSecondary} />
                    <Text style={styles.mapTitle}>Mapa de Modistas</Text>
                    <Text style={styles.mapSubtitle}>Encontramos {seamstresses.length} modistas cerca de tu ubicación</Text>
                </View>
            </View>

            <View style={styles.listContainer}>
                <View style={styles.listHeader}>
                    <Text style={styles.listTitle}>Modistas Disponibles</Text>
                    <Text style={styles.listSubtitle}>Ordenado por distancia</Text>
                </View>
                
                <ScrollView style={styles.seamstressList} showsVerticalScrollIndicator={false}>
                    {seamstresses.map(renderSeamstressCard)}
                </ScrollView>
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
    filterButton: {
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
    seamstressList: {
        flex: 1,
    },
    seamstressCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    seamstressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    seamstressInfo: {
        flex: 1,
    },
    seamstressName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    seamstressSpecialty: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    seamstressRating: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingText: {
        fontSize: 14,
        fontWeight: '500',
        color: Colors.text,
        marginLeft: 4,
    },
    seamstressLocation: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    distanceText: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '500',
        marginLeft: 4,
    },
    seamstressActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.border,
        flex: 1,
        marginHorizontal: 2,
        justifyContent: 'center',
    },
    actionText: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: '500',
        marginLeft: 4,
    },
});

export default WebMapScreen;
