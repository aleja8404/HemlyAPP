import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const ChatScreen = ({ navigation, route }) => {
    const { seamstressName, seamstressId, conversationId, orderId } = route.params;
    const [messages, setMessages] = useState([
        { id: '1', text: 'Hola! Vi tu perfil y me gustaría cotizar un vestido.', sender: 'me', time: '10:00 AM' },
        { id: '2', text: `Hola! Claro que sí, cuéntame qué tienes en mente.`, sender: 'other', time: '10:05 AM' },
    ]);
    const [input, setInput] = useState('');

    const sendMessage = () => {
        if (!input.trim()) return;
        const newMsg = { id: Date.now().toString(), text: input, sender: 'me', time: 'Justo ahora' };
        setMessages([...messages, newMsg]);
        setInput('');

        // Mock reply
        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: Date.now().toString(),
                text: 'Perfecto, envíame una foto de referencia por favor.',
                sender: 'other',
                time: 'Justo ahora'
            }]);
        }, 1500);
    };

    const renderItem = ({ item }) => (
        <View style={[styles.bubble, item.sender === 'me' ? styles.bubbleMe : styles.bubbleOther]}>
            <Text style={[styles.msgText, item.sender === 'me' ? styles.msgTextMe : styles.msgTextOther]}>{item.text}</Text>
            <Text style={[styles.timeText, item.sender === 'me' ? styles.timeMe : styles.timeOther]}>{item.time}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{(seamstressName || 'Chat')[0]}</Text>
                    </View>
                    <Text style={styles.title}>{seamstressName || 'Chat'}</Text>
                </View>
            </View>

            <FlatList
                data={messages}
                keyExtractor={item => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
            />

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={10}>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        value={input}
                        onChangeText={setInput}
                        placeholder="Escribe un mensaje..."
                    />
                    <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
                        <Ionicons name="send" size={20} color={Colors.surface} />
                    </TouchableOpacity>
                </View>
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
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 16,
    },
    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    avatarText: {
        color: Colors.surface,
        fontWeight: 'bold',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
    },
    listContent: {
        padding: 16,
    },
    bubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 10,
    },
    bubbleMe: {
        alignSelf: 'flex-end',
        backgroundColor: Colors.primary,
        borderBottomRightRadius: 2,
    },
    bubbleOther: {
        alignSelf: 'flex-start',
        backgroundColor: Colors.surface,
        borderBottomLeftRadius: 2,
    },
    msgText: {
        fontSize: 16,
    },
    msgTextMe: {
        color: Colors.surface,
    },
    msgTextOther: {
        color: Colors.text,
    },
    timeText: {
        fontSize: 10,
        marginTop: 4,
        alignSelf: 'flex-end',
    },
    timeMe: {
        color: 'rgba(255,255,255,0.7)',
    },
    timeOther: {
        color: Colors.textSecondary,
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 10,
        backgroundColor: Colors.surface,
        alignItems: 'center',
    },
    input: {
        flex: 1,
        backgroundColor: Colors.background,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginRight: 10,
        fontSize: 16,
    },
    sendButton: {
        backgroundColor: Colors.primary,
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default ChatScreen;
