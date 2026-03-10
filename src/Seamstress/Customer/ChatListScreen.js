import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';

const ChatListScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [searchText, setSearchText] = useState('');

    useEffect(() => {
        // Mock conversations data
        setConversations([
            {
                id: 1,
                seamstress: {
                    id: 1,
                    name: 'Modas Elena',
                    avatar: null,
                },
                lastMessage: 'Tu vestido estará listo el viernes',
                timestamp: '10:30 AM',
                unreadCount: 2,
                isActive: true,
            },
            {
                id: 2,
                seamstress: {
                    id: 2,
                    name: 'Confecciones Ana',
                    avatar: null,
                },
                lastMessage: '¿Podemos agendar una cita para tomar medidas?',
                timestamp: 'Ayer',
                unreadCount: 0,
                isActive: true,
            },
            {
                id: 3,
                seamstress: {
                    id: 3,
                    name: 'Sastrería Express',
                    avatar: null,
                },
                lastMessage: 'Las alteraciones están completas',
                timestamp: 'Lun',
                unreadCount: 1,
                isActive: false,
            },
        ]);
    }, []);

    const filteredConversations = conversations.filter(conv =>
        conv.seamstress.name.toLowerCase().includes(searchText.toLowerCase())
    );

    const renderConversation = ({ item }) => (
        <TouchableOpacity 
            style={styles.conversationItem}
            onPress={() => navigation.navigate('ChatScreen', { 
                seamstressId: item.seamstress.id,
                seamstressName: item.seamstress.name,
                conversationId: item.id 
            })}
        >
            <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                    <Ionicons name="person" size={24} color={Colors.surface} />
                </View>
                {item.isActive && <View style={styles.activeIndicator} />}
            </View>
            
            <View style={styles.conversationContent}>
                <View style={styles.conversationHeader}>
                    <Text style={styles.seamstressName}>{item.seamstress.name}</Text>
                    <Text style={styles.timestamp}>{item.timestamp}</Text>
                </View>
                <View style={styles.messageContainer}>
                    <Text style={styles.lastMessage} numberOfLines={1}>
                        {item.lastMessage}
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
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Mensajes</Text>
                <TouchableOpacity style={styles.searchButton}>
                    <Ionicons name="search" size={20} color={Colors.primary} />
                </TouchableOpacity>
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

            <FlatList
                data={filteredConversations}
                renderItem={renderConversation}
                keyExtractor={(item) => item.id.toString()}
                style={styles.conversationsList}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={() => (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="chatbubbles-outline" size={48} color={Colors.textSecondary} />
                        <Text style={styles.emptyText}>No tienes conversaciones</Text>
                        <Text style={styles.emptySubtext}>
                            Chatea con modistas para comenzar
                        </Text>
                    </View>
                )}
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
    },
    searchButton: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: Colors.surface,
    },
    searchContainer: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: Colors.text,
    },
    conversationsList: {
        flex: 1,
        paddingHorizontal: 20,
    },
    conversationItem: {
        flexDirection: 'row',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    avatarContainer: {
        marginRight: 16,
        position: 'relative',
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    activeIndicator: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: Colors.success,
        borderWidth: 2,
        borderColor: Colors.background,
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
    seamstressName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.text,
    },
    timestamp: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    messageContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    lastMessage: {
        flex: 1,
        fontSize: 14,
        color: Colors.textSecondary,
        marginRight: 8,
    },
    unreadBadge: {
        backgroundColor: Colors.primary,
        borderRadius: 10,
        minWidth: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 6,
    },
    unreadCount: {
        fontSize: 12,
        fontWeight: 'bold',
        color: Colors.surface,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 100,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
        color: Colors.textSecondary,
        marginTop: 16,
    },
    emptySubtext: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginTop: 8,
        textAlign: 'center',
    },
});

export default ChatListScreen;
