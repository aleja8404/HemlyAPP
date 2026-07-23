import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Platform } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

const MapScreen = ({ navigation }) => {

    const [region, setRegion] = useState(null);
    const [seamstresses, setSeamstresses] = useState([]);

    useEffect(() => {
        getLocation();
    }, []);

    const getLocation = async () => {

        if (Platform.OS === 'web') {
            setRegion({
                latitude: 4.6097,
                longitude: -74.0817,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
            });

            setSeamstresses([
                { id: 1, name: 'Modas Elena', lat: 4.6097, lon: -74.0817, rating: 4.8 },
                { id: 2, name: 'Confecciones Ana', lat: 4.6120, lon: -74.0850, rating: 4.5 },
                { id: 3, name: 'Sastrería Express', lat: 4.6050, lon: -74.0800, rating: 4.2 },
            ]);

            return;
        }

        try {
            let { status } = await Location.requestForegroundPermissionsAsync();

            if (status !== 'granted') {
                console.log("Permiso de ubicación denegado");

                setRegion({
                    latitude: 4.6097,
                    longitude: -74.0817,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                });

                return;
            }

            const loc = await Location.getCurrentPositionAsync({});

            const userRegion = {
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
            };

            setRegion(userRegion);

            setSeamstresses([
                {
                    id: 1,
                    name: 'Modas Elena',
                    lat: loc.coords.latitude + 0.002,
                    lon: loc.coords.longitude + 0.002,
                    rating: 4.8,
                },
                {
                    id: 2,
                    name: 'Confecciones Ana',
                    lat: loc.coords.latitude - 0.003,
                    lon: loc.coords.longitude - 0.001,
                    rating: 4.5,
                },
                {
                    id: 3,
                    name: 'Sastrería Express',
                    lat: loc.coords.latitude + 0.001,
                    lon: loc.coords.longitude - 0.003,
                    rating: 4.2,
                },
            ]);
        } catch (error) {
            console.error("Error obteniendo ubicación:", error);
            setRegion({
                latitude: 4.6097,
                longitude: -74.0817,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
            });
            setSeamstresses([
                { id: 1, name: 'Modas Elena', lat: 4.6097, lon: -74.0817, rating: 4.8 },
                { id: 2, name: 'Confecciones Ana', lat: 4.6120, lon: -74.0850, rating: 4.5 },
                { id: 3, name: 'Sastrería Express', lat: 4.6050, lon: -74.0800, rating: 4.2 },
            ]);
        }
    };

    if (!region) {
        return (
            <View style={styles.loading}>
                <Text>Cargando mapa...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>

            <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                region={region}
                showsUserLocation={true}
                showsMyLocationButton={true}
            >

                {seamstresses.map((s) => (
                    <Marker
                        key={s.id}
                        coordinate={{
                            latitude: s.lat,
                            longitude: s.lon,
                        }}
                        title={s.name}
                        description={`⭐ ${s.rating}`}
                        onCalloutPress={() =>
                            navigation.navigate('ChatScreen', {
                                seamstressName: s.name,
                                seamstressId: String(s.id),
                                conversationId: `seamstress-${s.id}`,
                                orderId: null,
                            })
                        }
                    >
                        <View style={styles.markerContainer}>
                            <Ionicons name="cut" size={20} color="#fff" />
                        </View>
                    </Marker>
                ))}

            </MapView>

            <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
            >
                <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>

            <View style={styles.footer}>
                <Text style={styles.footerText}>
                    Explora modistas cercanas
                </Text>
            </View>

        </SafeAreaView>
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
        top: 20,
        left: 20,
        backgroundColor: Colors.surface,
        padding: 10,
        borderRadius: 25,
        elevation: 5,
    },

    markerContainer: {
        backgroundColor: Colors.primary,
        padding: 8,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: "#fff",
    },

    footer: {
        position: 'absolute',
        bottom: 30,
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