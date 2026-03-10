import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { MockAIService } from '../services/MockAIService';

const FabricAIScreen = ({ navigation }) => {
    const [imageUri, setImageUri] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState(null);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
            setResult(null); // Reset previous result
        }
    };

    const takePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (permission.granted === false) {
            Alert.alert("Se requiere permiso de cámara");
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
            setResult(null);
        }
    };

    const analyzeImage = async () => {
        if (!imageUri) return;

        setAnalyzing(true);
        try {
            const data = await MockAIService.analyzeFabric(imageUri);
            setResult(data);
        } catch (e) {
            Alert.alert('Error', 'No se pudo analizar la tela');
        } finally {
            setAnalyzing(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                <Text style={styles.title}>Identificador de Telas</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.imageContainer}>
                    {imageUri ? (
                        <Image source={{ uri: imageUri }} style={styles.previewImage} />
                    ) : (
                        <View style={styles.placeholder}>
                            <Ionicons name="image-outline" size={60} color={Colors.textSecondary} />
                            <Text style={styles.placeholderText}>Sube o toma una foto</Text>
                        </View>
                    )}
                </View>

                <View style={styles.buttonsContainer}>
                    <TouchableOpacity style={styles.iconButton} onPress={pickImage}>
                        <Ionicons name="images" size={24} color={Colors.primary} />
                        <Text style={styles.iconButtonText}>Galería</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconButton} onPress={takePhoto}>
                        <Ionicons name="camera" size={24} color={Colors.primary} />
                        <Text style={styles.iconButtonText}>Cámara</Text>
                    </TouchableOpacity>
                </View>

                {imageUri && !result && (
                    <TouchableOpacity
                        style={[styles.analyzeButton, analyzing && styles.disabledButton]}
                        onPress={analyzeImage}
                        disabled={analyzing}
                    >
                        {analyzing ? (
                            <ActivityIndicator color={Colors.surface} />
                        ) : (
                            <>
                                <Ionicons name="sparkles" size={20} color={Colors.surface} style={{ marginRight: 8 }} />
                                <Text style={styles.analyzeButtonText}>Analizar con IA</Text>
                            </>
                        )}
                    </TouchableOpacity>
                )}

                {result && (
                    <View style={styles.resultCard}>
                        <View style={styles.resultHeader}>
                            <Text style={styles.resultTitle}>{result.type}</Text>
                            <View style={styles.confidenceBadge}>
                                <Text style={styles.confidenceText}>{(result.confidence * 100).toFixed(0)}% Confianza</Text>
                            </View>
                        </View>

                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Composición:</Text>
                            <Text style={styles.resultValue}>{result.composition}</Text>
                        </View>
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Textura:</Text>
                            <Text style={styles.resultValue}>{result.texture}</Text>
                        </View>
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Usos:</Text>
                            <Text style={styles.resultValue}>{result.uses}</Text>
                        </View>
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Cuidado:</Text>
                            <Text style={styles.resultValue}>{result.care}</Text>
                        </View>
                    </View>
                )}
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
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.surface,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    content: {
        padding: 20,
    },
    imageContainer: {
        width: '100%',
        height: 300,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#E0E0E0',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    placeholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderText: {
        marginTop: 10,
        color: Colors.textSecondary,
        fontSize: 16,
    },
    buttonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 30,
    },
    iconButton: {
        alignItems: 'center',
        backgroundColor: Colors.surface,
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 12,
        elevation: 2,
        flexDirection: 'row',
    },
    iconButtonText: {
        marginLeft: 8,
        color: Colors.primary,
        fontWeight: '600',
    },
    analyzeButton: {
        backgroundColor: Colors.secondary,
        padding: 18,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 20,
        elevation: 4,
    },
    disabledButton: {
        opacity: 0.7,
    },
    analyzeButtonText: {
        color: Colors.text,
        fontSize: 18,
        fontWeight: 'bold',
    },
    resultCard: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 20,
        elevation: 4,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    resultHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        paddingBottom: 10,
    },
    resultTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    confidenceBadge: {
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    confidenceText: {
        color: '#388E3C',
        fontSize: 12,
        fontWeight: 'bold',
    },
    resultRow: {
        marginBottom: 12,
    },
    resultLabel: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: 2,
    },
    resultValue: {
        fontSize: 16,
        color: Colors.text,
        fontWeight: '500',
    },
});

export default FabricAIScreen;
