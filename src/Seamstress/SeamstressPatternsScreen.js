import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Image, RefreshControl } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { PatternService } from '../services/PatternService';

const SeamstressPatternsScreen = ({ navigation }) => {
    const [patterns, setPatterns] = useState([]);
    const [filteredPatterns, setFilteredPatterns] = useState([]);
    const [search, setSearch] = useState('');
    const [refreshing, setRefreshing] = useState(false);

    const loadPatterns = async () => {
        try {
            const data = await PatternService.getPatterns();
            setPatterns(data);
            setFilteredPatterns(data);
        } catch (e) {
            console.error('Error cargando moldes:', e);
        } finally {
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadPatterns();
        }, [])
    );

    const handleSearch = (text) => {
        setSearch(text);
        if (!text) {
            setFilteredPatterns(patterns);
            return;
        }
        const lower = text.toLowerCase();
        const filtered = patterns.filter(p =>
            (p.name || '').toLowerCase().includes(lower) ||
            (p.type || '').toLowerCase().includes(lower)
        );
        setFilteredPatterns(filtered);
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadPatterns();
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => { /* Detalle */ }}>
            {item.imageUri ? (
                <Image source={{ uri: item.imageUri }} style={styles.cardImage} />
            ) : (
                <View style={[styles.cardImage, styles.placeholderImage]}>
                    <Ionicons name="cut-outline" size={32} color={Colors.surface} />
                </View>
            )}
            <View style={styles.cardContent}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.type}>{item.type}</Text>
                <Text style={styles.materials} numberOfLines={2}>
                    {item.materials || 'Sin materiales especificados'}
                </Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <Text style={styles.title}>Biblioteca de Patrones</Text>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => navigation.navigate('AddPattern', { onGoBack: loadPatterns })}
                >
                    <Ionicons name="add" size={24} color={Colors.surface} />
                </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar patrones o moldes..."
                    value={search}
                    onChangeText={handleSearch}
                    placeholderTextColor={Colors.textSecondary}
                />
            </View>

            <FlatList
                data={filteredPatterns}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="folder-open-outline" size={64} color={Colors.border} />
                        <Text style={styles.emptyTitle}>
                            {search ? 'No se encontraron patrones' : 'No hay patrones guardados'}
                        </Text>
                        <Text style={styles.emptySubtitle}>
                            Crea y guarda patrones con medidas y fotos para tus confecciones.
                        </Text>
                        <TouchableOpacity
                            style={styles.emptyButton}
                            onPress={() => navigation.navigate('AddPattern', { onGoBack: loadPatterns })}
                        >
                            <Ionicons name="add" size={20} color={Colors.surface} style={{ marginRight: 6 }} />
                            <Text style={styles.emptyButtonText}>Nuevo Patrón</Text>
                        </TouchableOpacity>
                    </View>
                }
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    addButton: {
        backgroundColor: Colors.primary,
        width: 38,
        height: 38,
        borderRadius: 19,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        marginHorizontal: 16,
        marginVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 12,
        height: 46,
        borderWidth: 1,
        borderColor: '#EFEFEF',
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        color: Colors.text,
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 20,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        marginBottom: 12,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
        height: 100,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    cardImage: {
        width: 90,
        height: '100%',
        backgroundColor: '#E0E0E0',
    },
    placeholderImage: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primary,
    },
    cardContent: {
        flex: 1,
        padding: 12,
        justifyContent: 'center',
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 2,
    },
    type: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.primary,
        marginBottom: 4,
    },
    materials: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
        paddingHorizontal: 30,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: Colors.text,
        marginTop: 16,
    },
    emptySubtitle: {
        fontSize: 13,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginTop: 6,
        lineHeight: 18,
    },
    emptyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 20,
        marginTop: 18,
        elevation: 2,
    },
    emptyButtonText: {
        color: Colors.surface,
        fontSize: 14,
        fontWeight: 'bold',
    },
});

export default SeamstressPatternsScreen;
