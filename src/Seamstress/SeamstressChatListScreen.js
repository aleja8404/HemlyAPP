import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../constants/Colors';
import { useAuth } from '../context/AuthContext';
import { ChatService } from '../services/ChatService';

const SeamstressChatListScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadConversations = useCallback(async () => {
        try {
            const data = await ChatService.getConversations('seamstress', user);
            setConversations(data);
        } catch (e) {
            console.error('Error cargando conversaciones de modista:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            loadConversations();
        }, [loadConversations])
    );

    // Escuchar nuevas conversaciones en tiempo real
    useEffect(() => {
        const unsubscribe = ChatService.subscribeToConversations(() => {
            loadConversations();
        });
        return () => {
            unsubscribe();
        };
    }, [loadConversations]);

    const onRefresh = () => {
        setRefreshing(true);
        loadConversations();
    };

    const filteredConversations = conversations.filter((conv) =>
        (conv.clientName || 'Cliente').toLowerCase().includes(searchText.toLowerCase()) ||
        (conv.lastMessage || '').toLowerCase().includes(searchText.toLowerCase())
    );

    const renderConversation = ({ item }) => (
        <TouchableOpacity
            style={styles.conversationItem}
            onPress={() =>
                navigation.navigate('ChatScreen', {
                    clientId: item.clientId,
                    clientName: item.clientName || 'Cliente',
                    conversationId: item.id,
                })
            }
        >
            <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{(item.clientName || 'C')[0].toUpperCase()}</Text>
                </View>
                <View style={styles.activeIndicator} />
            </View>

            <View style={styles.conversationContent}>
                <View style={styles.conversationHeader}>
                    <Text style={styles.clientName}>{item.clientName || 'Cliente'}</Text>
                    <Text style={styles.timestamp}>{item.lastMessageTime || ''}</Text>
                </View>
                <View style={styles.messageContainer}>
                    <Text style={styles.lastMessage} numberOfLines={1}>
                        {item.lastMessage || 'Conversación iniciada'}
                    </Text>
                    {item.unreadCount > 0 && (
                        <View style={styles.unreadBadge}>
                            <Text style={styles.unreadCount}>{item.unreadCount}</Text>
                        </View>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Mensajes con Clientes</Text>
            </View>

            <View style={styles.searchContainer}>
                <View style={styles.searchInputContainer}>
                    <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Buscar conversaciones..."
                        value={searchText}
                        onChangeText={setSearchText}
                        placeholderTextColor={Colors.textSecondary}
                    />
                </View>
            </View>

            {loading && !refreshing ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filteredConversations}
                    renderItem={renderConversation}
                    keyExtractor={(item) => item.id.toString()}
                    style={styles.conversationsList}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
                    ListEmptyComponent={() => (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="chatbubbles-outline" size={48} color={Colors.border} />
                            <Text style={styles.emptyText}>No tienes mensajes aún</Text>
                            <Text style={styles.emptySubtext}>
                                Cuando los clientes te escriban o inicies un chat, aparecerán aquí en tiempo real.
                            </Text>
                        </View>
                    )}
                />
            )}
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
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        backgroundColor: Colors.surface,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    searchContainer: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        color: Colors.text,
    },
    conversationsList: {
        flex: 1,
    },
    conversationItem: {
        flexDirection: 'row',
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        backgroundColor: Colors.surface,
        alignItems: 'center',
    },
    avatarContainer: {
        marginRight: 14,
        position: 'relative',
    },
    avatar: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.surface,
    },
    activeIndicator: {
        position: 'absolute',
        bottom: 1,
        right: 1,
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: Colors.success,
        borderWidth: 2,
        borderColor: Colors.surface,
    },
    conversationContent: {
        flex: 1,
        justifyContent: 'center',
    },
    conversationHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    clientName: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.text,
    },
    timestamp: {
        fontSize: 11,
        color: Colors.textSecondary,
    },
    messageContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    lastMessage: {
        flex: 1,
        fontSize: 13,
        color: Colors.textSecondary,
        marginRight: 8,
    },
    unreadBadge: {
        backgroundColor: Colors.primary,
        borderRadius: 10,
        minWidth: 18,
        height: 18,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 5,
    },
    unreadCount: {
        fontSize: 10,
        fontWeight: 'bold',
        color: Colors.surface,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 80,
        paddingHorizontal: 30,
    },
    emptyText: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.text,
        marginTop: 14,
    },
    emptySubtext: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginTop: 6,
        textAlign: 'center',
        lineHeight: 18,
    },
});

export default SeamstressChatListScreen;
