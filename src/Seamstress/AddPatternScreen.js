import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { Alert } from '../utils/Alert';
import { Colors } from '../constants/Colors';
import { PatternService } from '../services/PatternService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';
import * as ImagePicker from 'expo-image-picker';

const AddPatternScreen = ({ navigation, route }) => {
    const [name, setName] = useState('');
    const [type, setType] = useState('');
    const [materials, setMaterials] = useState('');
    const [instructions, setInstructions] = useState('');
    const [imageUri, setImageUri] = useState(null);
    const [saving, setSaving] = useState(false);

    const pickImage = async () => {
        // Request permission (pseudo-check as Expo handles this mostly)
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 1,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
        }
    };

    const handleSave = async () => {
        if (!name.trim() || !type.trim()) {
            Alert.alert('Error', 'Nombre y Tipo son obligatorios');
            return;
        }

        setSaving(true);
        try {
            await PatternService.addPattern({
                name,
                type,
                materials,
                instructions,
                imageUri
            });
            if (route.params?.onGoBack) {
                route.params.onGoBack();
            }
            navigation.goBack();
        } catch (e) {
            Alert.alert('Error', 'No se pudo guardar el molde');
        } finally {
            setSaving(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Nuevo Molde</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                        {imageUri ? (
                            <Image source={{ uri: imageUri }} style={styles.imageConfig} />
                        ) : (
                            <View style={styles.imagePlaceholder}>
                                <Ionicons name="camera-outline" size={40} color={Colors.textSecondary} />
                                <Text style={styles.imageText}>Agregar Foto</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Nombre del Molde *</Text>
                        <TextInput accessibilityLabel="Vestido de Verano"
                            style={styles.input}
                            value={name}
                            onChangeText={setName}
                            placeholder="Ej. Vestido de Verano"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Tipo de Prenda *</Text>
                        <TextInput accessibilityLabel="Vestido, Pantalón, Blusa"
                            style={styles.input}
                            value={type}
                            onChangeText={setType}
                            placeholder="Ej. Vestido, Pantalón, Blusa"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Materiales Necesarios</Text>
                        <TextInput accessibilityLabel="2m de tela de algodón, cierre invisible"
                            style={[styles.input, styles.textArea]}
                            value={materials}
                            onChangeText={setMaterials}
                            placeholder="Ej. 2m de tela de algodón, cierre invisible..."
                            multiline
                            textAlignVertical="top"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Instrucciones de Corte</Text>
                        <TextInput accessibilityLabel="Pasos para cortar y armar"
                            style={[styles.input, styles.textArea]}
                            value={instructions}
                            onChangeText={setInstructions}
                            placeholder="Pasos para cortar y armar..."
                            multiline
                            textAlignVertical="top"
                        />
                    </View>

                    <TouchableOpacity
                        style={[styles.saveButton, saving && styles.disabledButton]}
                        onPress={handleSave}
                        disabled={saving}
                    >
                        <Text style={styles.saveButtonText}>{saving ? 'Guardando...' : 'Guardar Molde'}</Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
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
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {

        fontWeight: '700',
        fontSize: 18,

        color: Colors.text,
    },
    content: {
        padding: 20,
    },
    imagePicker: {
        alignSelf: 'center',
        marginBottom: 24,
        width: 200,
        height: 200,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderStyle: 'dashed',
    },
    imageConfig: {
        width: '100%',
        height: '100%',
    },
    imagePlaceholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageText: {
        marginTop: 8,
        color: Colors.textSecondary,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 8,
    },
    input: {
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: Colors.text,
    },
    textArea: {
        height: 100,
    },
    saveButton: {
        backgroundColor: Colors.primary,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 40,
    },
    disabledButton: {
        opacity: 0.7,
    },
    saveButtonText: {
        color: Colors.surface,
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default AddPatternScreen;
