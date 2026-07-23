import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';
import { useAuth } from '../context/AuthContext';

const SeamstressChatListScreen = ({ navigation }) => {
    const { user } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [searchText, setSearchText] = useState('');

    useEffect(() => {
        // Mock conversations data from the Seamstress perspective
        setConversations([
            {
                id: 1,
                client: {
                    id: 101,
                    name: 'Carolina M.',
                    avatar: null,
                },
                lastMessage: 'Tu vestido estará listo el viernes',
                timestamp: '10:30 AM',
                unreadCount: 0,
                isActive: true,
            },
            {
                id: 2,
                client: {
                    id: 102,
                    name: 'Laura P.',
                    avatar: null,
                },
                lastMessage: '¿Podemos agendar una cita para tomar medidas?',
                timestamp: 'Ayer',
                unreadCount: 1,
                isActive: true,
            },
            {
                id: 3,
                client: {
                    id: 103,
                    name: 'Sofía R.',
                    avatar: null,
                },
                lastMessage: 'Las alteraciones están completas',
                timestamp: 'Lun',
                unreadCount: 0,
                isActive: false,
            },
        ]);
    }, []);

    const filteredConversations = conversations.filter(conv =>
        conv.client.name.toLowerCase().includes(searchText.toLowerCase())
    );

    const renderConversation = ({ item }) => (
        <TouchableOpacity 
            style={styles.conversationItem}
            onPress={() => navigation.navigate('Chat', { 
                clientId: item.client.id,
                clientName: item.client.name,
                conversationId: item.id 
            })}
        >
            <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.client.name[0]}</Text>
                </View>
                {item.isActive && <View style={styles.activeIndicator} />}
            </View>
            
            <View style={styles.conversationContent}>
                <View style={styles.conversationHeader}>
                    <Text style={styles.clientName}>{item.client.name}</Text>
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
                <Text style={styles.headerTitle}>Mensajes de Clientes</Text>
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
                        <Text style={styles.emptyText}>No tienes mensajes</Text>
                        <Text style={styles.emptySubtext}>
                            Tus mensajes con clientes aparecerán aquí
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
        fontSize: 16,
        color: Colors.text,
    },
    conversationsList: {
        flex: 1,
        backgroundColor: Colors.surface,
    },
    conversationItem: {
        flexDirection: 'row',
        paddingVertical: 16,
        paddingHorizontal: 20,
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
        backgroundColor: Colors.secondary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text,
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
    clientName: {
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

export default SeamstressChatListScreen;
