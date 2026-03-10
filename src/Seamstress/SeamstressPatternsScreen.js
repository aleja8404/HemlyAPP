import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Image, RefreshControl } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
// import { PatternService } from '../services/PatternService';

const SeamstressPatternsScreen = ({ navigation }) => {
    const [patterns, setPatterns] = useState([]);
    const [filteredPatterns, setFilteredPatterns] = useState([]);
    const [search, setSearch] = useState('');
    const [refreshing, setRefreshing] = useState(false);

    const loadPatterns = async () => {
        // const data = await PatternService.getPatterns();
        const data = []; // Mock data for now
        setPatterns(data);
        setFilteredPatterns(data);
        setRefreshing(false);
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
            p.name.toLowerCase().includes(lower) ||
            p.type.toLowerCase().includes(lower)
        );
        setFilteredPatterns(filtered);
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadPatterns();
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => { /* View details later */ }}>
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
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Biblioteca de Moldes</Text>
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
                    placeholder="Buscar moldes..."
                    value={search}
                    onChangeText={handleSearch}
                />
            </View>

            <FlatList
                data={filteredPatterns}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="folder-open-outline" size={64} color={Colors.border} />
                        <Text style={styles.emptyText}>
                            {search ? 'No se encontraron moldes' : 'No hay moldes guardados'}
                        </Text>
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
        padding: 20,
        paddingBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text,
    },
    addButton: {
        backgroundColor: Colors.primary,
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        marginHorizontal: 20,
        marginBottom: 10,
        paddingHorizontal: 12,
        borderRadius: 12,
        height: 46,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: Colors.text,
    },
    listContent: {
        padding: 20,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        marginBottom: 16,
        overflow: 'hidden',
        elevation: 2,
        height: 120,
    },
    cardImage: {
        width: 100,
        height: '100%',
        backgroundColor: Colors.textSecondary,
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
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    type: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.primary,
        marginBottom: 8,
    },
    materials: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyText: {
        color: Colors.textSecondary,
        fontSize: 16,
        marginTop: 16,
    },
});

export default SeamstressPatternsScreen;
