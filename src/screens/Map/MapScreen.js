import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { Platform } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

// Conditionally import MapView only for native platforms
let MapView, Marker;
try {
    if (Platform.OS !== 'web') {
        const maps = require('react-native-maps');
        MapView = maps.default;
        Marker = maps.Marker;
    }
} catch (error) {
    console.log('react-native-maps not available, using fallback');
}

const MapScreen = ({ navigation }) => {
    const [location, setLocation] = useState(null);
    const [errorMsg, setErrorMsg] = useState(null);

    // Mock seamstresses near a central point (Bogota approx coords for demo or just delta from user)
    const [seamstresses, setSeamstresses] = useState([
        { id: 1, name: 'Modas Elena', lat: 4.6097, lon: -74.0817, rating: 4.8 },
        { id: 2, name: 'Confecciones Ana', lat: 4.6120, lon: -74.0850, rating: 4.5 },
        { id: 3, name: 'Sastrería Express', lat: 4.6050, lon: -74.0800, rating: 4.2 },
    ]);

    useEffect(() => {
        (async () => {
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

            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setErrorMsg('Permission to access location was denied');
                // Default to Bogota
                setLocation({
                    latitude: 4.6097,
                    longitude: -74.0817,
                    latitudeDelta: 0.0922,
                    longitudeDelta: 0.0421,
                });
                return;
            }

            let location = await Location.getCurrentPositionAsync({});
            setLocation({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
            });

            // Generate mock pins around user
            setSeamstresses([
                { id: 1, name: 'Modas Elena', lat: location.coords.latitude + 0.002, lon: location.coords.longitude + 0.002, rating: 4.8 },
                { id: 2, name: 'Confecciones Ana', lat: location.coords.latitude - 0.003, lon: location.coords.longitude - 0.001, rating: 4.5 },
                { id: 3, name: 'Sastrería Express', lat: location.coords.latitude + 0.001, lon: location.coords.longitude - 0.003, rating: 4.2 },
            ]);

        })();
    }, []);

    return (
        <View style={styles.container}>
            {location ? (
                Platform.OS !== 'web' ? (
                    <MapView style={styles.map} initialRegion={location} showsUserLocation={true}>
                        {seamstresses.map(s => (
                            <Marker
                                key={s.id}
                                coordinate={{ latitude: s.lat, longitude: s.lon }}
                                title={s.name}
                                description={`⭐ ${s.rating}`}
                                onCalloutPress={() => navigation.navigate('SeamstressProfile', { seamstress: s })}
                            >
                                <View style={styles.markerContainer}>
                                    <Ionicons name="cut" size={20} color={Colors.surface} />
                                </View>
                            </Marker>
                        ))}
                    </MapView>
                ) : (
                    <View style={styles.webMapPlaceholder}>
                        <Text style={styles.webMapTitle}>Mapa no disponible en web</Text>
                        <Text style={styles.webMapSubtitle}>Modistas cercanas:</Text>
                        {seamstresses.map(s => (
                            <View key={s.id} style={styles.webMapItem}>
                                <Text style={styles.webMapItemText}>{s.name} - ⭐ {s.rating}</Text>
                            </View>
                        ))}
                    </View>
                )
            ) : (
                <View style={styles.loading}>
                    <Text>Cargando mapa...</Text>
                </View>
            )}

            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>

            <View style={styles.footer}>
                <Text style={styles.footerText}>Explora modistas cercanas</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    map: {
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
    },
    loading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        backgroundColor: Colors.surface,
        padding: 10,
        borderRadius: 20,
        elevation: 4,
    },
    markerContainer: {
        backgroundColor: Colors.primary,
        padding: 6,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: Colors.surface,
    },
    webMapPlaceholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    webMapTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 10,
    },
    webMapSubtitle: {
        fontSize: 16,
        color: Colors.textSecondary,
        marginBottom: 20,
    },
    webMapItem: {
        backgroundColor: Colors.surface,
        padding: 10,
        marginBottom: 10,
        borderRadius: 8,
        width: '100%',
    },
    webMapItemText: {
        fontSize: 14,
        color: Colors.text,
    },
    footer: {
        position: 'absolute',
        bottom: 40,
        alignSelf: 'center',
        backgroundColor: Colors.surface,
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 20,
        elevation: 4,
    },
    footerText: {
        fontWeight: 'bold',
        color: Colors.text,
    },
});

export default MapScreen;
