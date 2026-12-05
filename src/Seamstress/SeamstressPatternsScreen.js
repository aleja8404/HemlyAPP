import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Image, RefreshControl } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';
import { useFocusEffect } from '@react-navigation/native';
import { PatternService } from '../services/PatternService';
import ScreenHeader from '../components/ScreenHeader';
import HeaderSearch from '../components/HeaderSearch';
import PressableScale from '../components/PressableScale';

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
        <View style={styles.card}>
            {item.imageUri ? (
                <Image source={{ uri: item.imageUri }} style={styles.cardImage} />
            ) : (
                <View style={[styles.cardImage, styles.placeholderImage]}>
                    <Ionicons name="cut-outline" size={30} color={Colors.primary} />
                </View>
            )}
            <View style={styles.cardContent}>
                <Text style={styles.name}>{item.name}</Text>
                {!!item.type && (
                    <View style={styles.typeChip}>
                        <Text style={styles.type}>{item.type}</Text>
                    </View>
                )}
                <Text style={styles.materials} numberOfLines={2}>
                    {item.materials || 'Sin materiales especificados'}
                </Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
            <ScreenHeader
                title="Moldes"
                subtitle={patterns.length ? `${patterns.length} guardados` : 'Tu biblioteca de moldes'}
                action={{ icon: 'add', label: 'Agregar molde', onPress: () => navigation.navigate('AddPattern', { onGoBack: loadPatterns }) }}
            >
                <HeaderSearch value={search} onChangeText={handleSearch} placeholder="Buscar moldes" />
            </ScreenHeader>

            <PressableScale
                containerStyle={styles.fabricLinkWrap}
                style={styles.fabricLink}
                onPress={() => navigation.navigate('FabricAI')}
                accessibilityLabel="Identificar una tela con una foto"
            >
                <View style={styles.fabricIcon}>
                    <Ionicons name="sparkles" size={20} color={Colors.onPrimary} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.fabricLinkTitle}>Identificar una tela</Text>
                    <Text style={styles.fabricLinkText}>Toma una foto y te decimos qué tela es y cómo cuidarla.</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.accent} />
            </PressableScale>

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
                            {search ? 'Ningún molde coincide con tu búsqueda' : 'Aún no tienes moldes guardados'}
                        </Text>
                        <Text style={styles.emptySubtitle}>
                            Guarda tus moldes con medidas, materiales y fotos para tenerlos a mano en cada confección.
                        </Text>
                        <TouchableOpacity
                            style={styles.emptyButton}
                            onPress={() => navigation.navigate('AddPattern', { onGoBack: loadPatterns })}
                        >
                            <Ionicons name="add" size={20} color={Colors.surface} style={{ marginRight: 6 }} />
                            <Text style={styles.emptyButtonText}>Nuevo molde</Text>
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

        fontWeight: '700',
        fontSize: 20,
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
    fabricLinkWrap: {
        marginHorizontal: 16,
        marginTop: 18,
        marginBottom: 6,
    },
    fabricLink: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.accentSoft,
        paddingVertical: 14,
        paddingHorizontal: 14,
        borderRadius: 18,
    },
    fabricIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: Colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fabricLinkTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.text,
    },
    fabricLinkText: {
        fontSize: 13,
        lineHeight: 18,
        color: Colors.textSecondary,
        marginTop: 2,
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
        borderColor: Colors.border,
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
        paddingTop: 12,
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
        minHeight: 100,
        borderWidth: 1,
        borderColor: Colors.background,
    },
    cardImage: {
        width: 90,
        height: '100%',
        backgroundColor: Colors.border,
    },
    placeholderImage: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primarySoft,
    },
    typeChip: {
        alignSelf: 'flex-start',
        backgroundColor: Colors.primarySoft,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 2,
        marginVertical: 4,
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
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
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
