import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const MeasurementsScreen = ({ navigation }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [measurements, setMeasurements] = useState({
        bust: '90',
        waist: '70',
        hips: '95',
        length: '150',
        shoulders: '40',
        sleeveLength: '60',
        neck: '35',
        armhole: '45'
    });

    const [profiles, setProfiles] = useState([
        {
            id: '1',
            name: 'Perfil Principal',
            measurements: measurements,
            isDefault: true
        },
        {
            id: '2',
            name: 'Perfil Verano',
            measurements: {
                bust: '88',
                waist: '68',
                hips: '93',
                length: '148',
                shoulders: '39',
                sleeveLength: '58',
                neck: '34',
                armhole: '44'
            },
            isDefault: false
        }
    ]);

    const [selectedProfile, setSelectedProfile] = useState(profiles[0]);

    const handleSave = () => {
        Alert.alert(
            'Guardar Medidas',
            '¿Deseas guardar estos cambios?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Guardar',
                    onPress: () => {
                        setIsEditing(false);
                        Alert.alert('Éxito', 'Medidas guardadas correctamente');
                    }
                }
            ]
        );
    };

    const handleAddProfile = () => {
        Alert.prompt(
            'Nuevo Perfil',
            'Nombre del nuevo perfil:',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Crear',
                    onPress: (profileName) => {
                        if (profileName) {
                            const newProfile = {
                                id: Date.now().toString(),
                                name: profileName,
                                measurements: { ...measurements },
                                isDefault: false
                            };
                            setProfiles([...profiles, newProfile]);
                            Alert.alert('Éxito', 'Perfil creado correctamente');
                        }
                    }
                }
            ]
        );
    };

    const MeasurementInput = ({ label, value, onChangeText, unit = 'cm' }) => (
        <View style={styles.measurementInput}>
            <Text style={styles.measurementLabel}>{label}</Text>
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChangeText}
                    editable={isEditing}
                    keyboardType="numeric"
                />
                <Text style={styles.unit}>{unit}</Text>
            </View>
        </View>
    );

    const ProfileCard = ({ profile }) => (
        <TouchableOpacity
            style={[
                styles.profileCard,
                selectedProfile.id === profile.id && styles.selectedProfileCard
            ]}
            onPress={() => {
                setSelectedProfile(profile);
                setMeasurements(profile.measurements);
            }}
        >
            <View style={styles.profileHeader}>
                <Text style={styles.profileName}>{profile.name}</Text>
                {profile.isDefault && (
                    <View style={styles.defaultBadge}>
                        <Text style={styles.defaultText}>Principal</Text>
                    </View>
                )}
            </View>
            <Text style={styles.profileDate}>
                Actualizado: {new Date().toLocaleDateString('es-ES')}
            </Text>
        </TouchableOpacity>
    );

    const hasMeasurements = true; // en una implementación real vendría del backend/modista

    if (!hasMeasurements) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={[styles.header, { marginTop: 20 }]}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Mis Medidas</Text>
                    <View style={{ width: 24 }} />
                </View>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
                    <Ionicons name="resize" size={48} color={Colors.textSecondary} />
                    <Text style={{ marginTop: 16, fontSize: 16, color: Colors.text, textAlign: 'center' }}>
                        Tu modista aún no ha registrado tus medidas. Cuando lo haga, podrás verlas aquí.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Mis Medidas</Text>
                    <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
                        <Ionicons 
                            name={isEditing ? 'checkmark' : 'create'} 
                            size={24} 
                            color={isEditing ? Colors.success : Colors.primary} 
                        />
                    </TouchableOpacity>
                </View>

                {/* Perfiles de medidas */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Perfiles de Medidas</Text>
                        <TouchableOpacity onPress={handleAddProfile}>
                            <Ionicons name="add-circle" size={24} color={Colors.primary} />
                        </TouchableOpacity>
                    </View>
                    <ScrollView 
                        horizontal 
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.profilesContainer}
                    >
                        {profiles.map((profile) => (
                            <ProfileCard key={profile.id} profile={profile} />
                        ))}
                    </ScrollView>
                </View>

                {/* Medidas principales */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Medidas Principales</Text>
                    <View style={styles.measurementsGrid}>
                        <MeasurementInput
                            label="Busto"
                            value={measurements.bust}
                            onChangeText={(text) => setMeasurements({...measurements, bust: text})}
                        />
                        <MeasurementInput
                            label="Cintura"
                            value={measurements.waist}
                            onChangeText={(text) => setMeasurements({...measurements, waist: text})}
                        />
                        <MeasurementInput
                            label="Cadera"
                            value={measurements.hips}
                            onChangeText={(text) => setMeasurements({...measurements, hips: text})}
                        />
                        <MeasurementInput
                            label="Largo total"
                            value={measurements.length}
                            onChangeText={(text) => setMeasurements({...measurements, length: text})}
                        />
                    </View>
                </View>

                {/* Medidas adicionales */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Medidas Adicionales</Text>
                    <View style={styles.measurementsGrid}>
                        <MeasurementInput
                            label="Hombros"
                            value={measurements.shoulders}
                            onChangeText={(text) => setMeasurements({...measurements, shoulders: text})}
                        />
                        <MeasurementInput
                            label="Largo de manga"
                            value={measurements.sleeveLength}
                            onChangeText={(text) => setMeasurements({...measurements, sleeveLength: text})}
                        />
                        <MeasurementInput
                            label="Cuello"
                            value={measurements.neck}
                            onChangeText={(text) => setMeasurements({...measurements, neck: text})}
                        />
                        <MeasurementInput
                            label="Sisa"
                            value={measurements.armhole}
                            onChangeText={(text) => setMeasurements({...measurements, armhole: text})}
                        />
                    </View>
                </View>

                {/* Guía de medición */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Guía de Medición</Text>
                    <View style={styles.guideCard}>
                        <View style={styles.guideItem}>
                            <Ionicons name="help-circle" size={20} color={Colors.primary} />
                            <Text style={styles.guideText}>
                                Usa una cinta métrica flexible para obtener medidas precisas
                            </Text>
                        </View>
                        <View style={styles.guideItem}>
                            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                            <Text style={styles.guideText}>
                                Mide sobre la ropa interior o ajustada a la piel
                            </Text>
                        </View>
                        <View style={styles.guideItem}>
                            <Ionicons name="alert-circle" size={20} color={Colors.warning} />
                            <Text style={styles.guideText}>
                                Mantén la cinta firme pero sin apretar demasiado
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Botones de acción */}
                {isEditing && (
                    <View style={styles.actionsContainer}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.cancelButton]}
                            onPress={() => {
                                setIsEditing(false);
                                setMeasurements(selectedProfile.measurements);
                            }}
                        >
                            <Text style={styles.cancelButtonText}>Cancelar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.saveButton]}
                            onPress={handleSave}
                        >
                            <Text style={styles.saveButtonText}>Guardar Cambios</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Compartir medidas */}
                <View style={styles.section}>
                    <TouchableOpacity style={styles.shareButton}>
                        <Ionicons name="share-social" size={20} color={Colors.surface} />
                        <Text style={styles.shareButtonText}>Compartir Medidas</Text>
                    </TouchableOpacity>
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
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    section: {
        marginBottom: 25,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    profilesContainer: {
        paddingRight: 10,
    },
    profileCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        marginRight: 15,
        width: 200,
        elevation: 2,
    },
    selectedProfileCard: {
        borderWidth: 2,
        borderColor: Colors.primary,
    },
    profileHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    profileName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    defaultBadge: {
        backgroundColor: Colors.success,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
    },
    defaultText: {
        color: Colors.surface,
        fontSize: 10,
        fontWeight: 'bold',
    },
    profileDate: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    measurementsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    measurementInput: {
        width: '48%',
        marginBottom: 15,
    },
    measurementLabel: {
        fontSize: 14,
        color: Colors.text,
        marginBottom: 8,
        fontWeight: '500',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 8,
        paddingHorizontal: 12,
        elevation: 2,
    },
    input: {
        flex: 1,
        paddingVertical: 12,
        fontSize: 16,
        color: Colors.text,
    },
    unit: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginLeft: 8,
    },
    guideCard: {
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        elevation: 2,
    },
    guideItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    guideText: {
        flex: 1,
        fontSize: 14,
        color: Colors.text,
        marginLeft: 10,
        lineHeight: 20,
    },
    actionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    actionButton: {
        flex: 1,
        paddingVertical: 15,
        borderRadius: 12,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    cancelButton: {
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    saveButton: {
        backgroundColor: Colors.primary,
    },
    cancelButtonText: {
        color: Colors.text,
        fontSize: 16,
        fontWeight: 'bold',
    },
    saveButtonText: {
        color: Colors.surface,
        fontSize: 16,
        fontWeight: 'bold',
    },
    shareButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.secondary,
        paddingVertical: 15,
        borderRadius: 12,
        elevation: 2,
    },
    shareButtonText: {
        color: Colors.surface,
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 10,
    },
});

export default MeasurementsScreen;
