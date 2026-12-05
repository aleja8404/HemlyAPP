import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator } from 'react-native';
import { Alert } from '../utils/Alert';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';
import * as ImagePicker from 'expo-image-picker';
import { FabricAIService } from '../services/FabricAIService';

// Calidad reducida: la foto viaja en base64 y la API acepta hasta ~5 MB por imagen.
const PICKER_OPTIONS = {
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.5,
    base64: true,
};

const FabricAIScreen = ({ navigation }) => {
    const [image, setImage] = useState(null); // { uri, base64, mimeType }
    const imageUri = image?.uri;
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState([]);

    useEffect(() => {
        FabricAIService.getHistory().then(setHistory);
    }, []);

    const setPickedImage = (asset) => {
        setImage({ uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType || 'image/jpeg' });
        setResult(null);
    };

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            ...PICKER_OPTIONS,
        });

        if (!result.canceled) {
            setPickedImage(result.assets[0]);
        }
    };

    const takePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (permission.granted === false) {
            Alert.alert("Se requiere permiso de cámara");
            return;
        }

        const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);

        if (!result.canceled) {
            setPickedImage(result.assets[0]);
        }
    };

    const analyzeImage = async () => {
        if (!image?.base64) {
            Alert.alert('Error', 'No se pudo leer la imagen. Vuelve a elegirla.');
            return;
        }

        setAnalyzing(true);
        try {
            const data = await FabricAIService.analyzeFabric(image.base64, image.mimeType);
            setResult(data);
            if (data.isFabric !== false) {
                setHistory(await FabricAIService.saveToHistory(data, image.uri));
            }
        } catch (e) {
            Alert.alert('Error', e.message || 'No se pudo analizar la tela');
        } finally {
            setAnalyzing(false);
        }
    };

    const showFromHistory = (entry) => {
        setImage({ uri: entry.imageUri });
        setResult(entry);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" onPress={() => navigation.goBack()} style={styles.backButton}>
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
                        {!!result.sewingTips && (
                            <View style={styles.resultRow}>
                                <Text style={styles.resultLabel}>Consejos de costura:</Text>
                                <Text style={styles.resultValue}>{result.sewingTips}</Text>
                            </View>
                        )}
                    </View>
                )}

                {history.length > 0 && (
                    <View style={styles.historySection}>
                        <Text style={styles.historyTitle}>Telas analizadas</Text>
                        {history.map((entry) => (
                            <TouchableOpacity key={entry.id} style={styles.historyItem} onPress={() => showFromHistory(entry)}>
                                {entry.imageUri ? (
                                    <Image source={{ uri: entry.imageUri }} style={styles.historyThumb} />
                                ) : (
                                    <View style={[styles.historyThumb, styles.placeholder]}>
                                        <Ionicons name="shirt-outline" size={20} color={Colors.textSecondary} />
                                    </View>
                                )}
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.historyName}>{entry.type}</Text>
                                    <Text style={styles.historyMeta} numberOfLines={1}>{entry.composition}</Text>
                                </View>
                                <Text style={styles.historyMeta}>
                                    {new Date(entry.analyzedAt).toLocaleDateString()}
                                </Text>
                            </TouchableOpacity>
                        ))}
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

        fontWeight: '700',
        fontSize: 20,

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
        backgroundColor: Colors.border,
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
        color: Colors.onPrimary,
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

        fontWeight: '700',
        fontSize: 24,

        color: Colors.primary,
    },
    confidenceBadge: {
        backgroundColor: Colors.successSoft,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    confidenceText: {
        color: Colors.success,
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
    historySection: {
        marginTop: 30,
    },
    historyTitle: {

        fontWeight: '700',
        fontSize: 18,

        color: Colors.text,
        marginBottom: 12,
    },
    historyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 10,
        marginBottom: 8,
    },
    historyThumb: {
        width: 44,
        height: 44,
        borderRadius: 8,
        marginRight: 12,
        backgroundColor: Colors.border,
    },
    historyName: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.text,
    },
    historyMeta: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
});

export default FabricAIScreen;
