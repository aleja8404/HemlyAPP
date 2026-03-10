import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const ChatListScreen = ({ navigation }) => {
    const [searchText, setSearchText] = useState('');

    const conversations = [
        {
            id: '1',
            seamstressName: 'María García',
            lastMessage: 'Perfecto, el vestido estará listo el viernes',
            time: '10:30 AM',
            unread: 2,
            avatar: 'MG',
            orderId: '001',
            status: 'online'
        },
        {
            id: '2',
            seamstressName: 'Ana López',
            lastMessage: '¿Podemos agendar una prueba para mañana?',
            time: 'Ayer',
            unread: 0,
            avatar: 'AL',
            orderId: '002',
            status: 'offline'
        },
        {
            id: '3',
            seamstressName: 'Carmen Rodríguez',
            lastMessage: 'Gracias por las medidas, ya comencé con el trabajo',
            time: 'Lunes',
            unread: 1,
            avatar: 'CR',
            orderId: '003',
            status: 'online'
        },
        {
            id: '4',
            seamstressName: 'Laura Martínez',
            lastMessage: 'El traje quedó perfecto, ¡muchas gracias!',
            time: 'Domingo',
            unread: 0,
            avatar: 'LM',
            orderId: '004',
            status: 'offline'
        }
    ];

    const filteredConversations = conversations.filter(conv =>
        conv.seamstressName.toLowerCase().includes(searchText.toLowerCase()) ||
        conv.lastMessage.toLowerCase().includes(searchText.toLowerCase())
    );

    const ConversationCard = ({ conversation }) => (
        <TouchableOpacity
            style={styles.conversationCard}
            onPress={() => navigation.navigate('ChatScreen', {
                seamstressName: conversation.seamstressName,
                seamstressId: conversation.id,
                conversationId: conversation.id,
                orderId: conversation.orderId
            })}
        >
            <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{conversation.avatar}</Text>
                </View>
                {conversation.status === 'online' && (
                    <View style={styles.onlineIndicator} />
                )}
            </View>
            
            <View style={styles.conversationContent}>
                <View style={styles.conversationHeader}>
                    <Text style={styles.seamstressName}>{conversation.seamstressName}</Text>
                    <Text style={styles.time}>{conversation.time}</Text>
                </View>
                <View style={styles.messageContainer}>
                    <Text style={styles.lastMessage} numberOfLines={1}>
                        {conversation.lastMessage}
                    </Text>
                    {conversation.unread > 0 && (
                        <View style={styles.unreadBadge}>
                            <Text style={styles.unreadText}>{conversation.unread}</Text>
                        </View>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Mensajes</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Map')}>
                    <Ionicons name="person-add" size={24} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            {/* Barra de búsqueda */}
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={Colors.textSecondary} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar conversaciones..."
                    value={searchText}
                    onChangeText={setSearchText}
                />
            </View>

            {/* Lista de conversaciones */}
            <FlatList
                data={filteredConversations}
                renderItem={({ item }) => <ConversationCard conversation={item} />}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContainer}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={() => (
                    <View style={styles.emptyState}>
                        <Ionicons name="chatbubbles-outline" size={48} color={Colors.textSecondary} />
                        <Text style={styles.emptyText}>No hay conversaciones</Text>
                        <TouchableOpacity 
                            style={styles.startChatButton}
                            onPress={() => navigation.navigate('Map')}
                        >
                            <Text style={styles.startChatButtonText}>Empezar a chatear</Text>
                        </TouchableOpacity>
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
        padding: 20,
        paddingBottom: 10,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        paddingHorizontal: 15,
        marginHorizontal: 20,
        marginBottom: 15,
        elevation: 2,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 10,
        fontSize: 16,
        color: Colors.text,
    },
    listContainer: {
        paddingHorizontal: 20,
    },
    conversationCard: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        elevation: 2,
    },
    avatarContainer: {
        marginRight: 15,
        position: 'relative',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: Colors.surface,
        fontSize: 18,
        fontWeight: 'bold',
    },
    onlineIndicator: {
        position: 'absolute',
        bottom: 2,
        right: 2,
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
        marginBottom: 5,
    },
    seamstressName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    time: {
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
        marginRight: 10,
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
    unreadText: {
        color: Colors.surface,
        fontSize: 10,
        fontWeight: 'bold',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        color: Colors.textSecondary,
        marginTop: 10,
        fontSize: 16,
        marginBottom: 20,
    },
    startChatButton: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
    },
    startChatButtonText: {
        color: Colors.surface,
        fontSize: 14,
        fontWeight: 'bold',
    },
});

export default ChatListScreen;
