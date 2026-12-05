import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Modal,
    Linking,
} from 'react-native';
import { Alert } from '../../utils/Alert';
import { Colors } from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/Icon';
import { useAuth } from '../../context/AuthContext';
import { ChatService } from '../../services/ChatService';

const ChatScreen = ({ navigation, route }) => {
    const { user } = useAuth();
    const {
        seamstressName = 'Bernarda Arnedo',
        seamstressId,
        seamstressPhone,
        seamstressEmail,
        conversationId: routeConvId,
        orderId,
    } = route.params || {};

    const [conversationId, setConversationId] = useState(routeConvId || null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [optionsModalVisible, setOptionsModalVisible] = useState(false);
    const flatListRef = useRef(null);

    // Nombre del cliente autenticado (ej. Daniel)
    const clientDisplayName = user?.name || user?.nombre || user?.firstName || 'Daniel';

    // Inicializar o cargar conversación
    useEffect(() => {
        let isMounted = true;

        const initChat = async () => {
            try {
                const conv = await ChatService.getOrCreateConversation({
                    clientId: user?.id || 'client_daniel',
                    clientName: clientDisplayName,
                    clientEmail: user?.email || '',
                    seamstressId: seamstressId || 'seamstress_bernarda',
                    seamstressName: seamstressName,
                    seamstressEmail: seamstressEmail || '',
                });

                if (isMounted) {
                    setConversationId(conv.id);
                    const initialMessages = await ChatService.getMessages(conv.id);
                    setMessages(initialMessages);
                    setLoading(false);
                }
            } catch (e) {
                console.error('Error inicializando chat cliente:', e);
                if (isMounted) setLoading(false);
            }
        };

        initChat();

        return () => {
            isMounted = false;
        };
    }, [routeConvId, seamstressId, seamstressName, seamstressEmail, user, clientDisplayName]);

    // Suscripción a mensajes en tiempo real
    useEffect(() => {
        if (!conversationId) return;

        const unsubscribe = ChatService.subscribeToMessages(conversationId, (newMsg) => {
            setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) return prev;
                return [...prev, newMsg];
            });
        });

        return () => {
            unsubscribe();
        };
    }, [conversationId]);

    const sendMessage = async () => {
        if (!input.trim()) return;

        const textToSend = input.trim();
        setInput('');

        try {
            let activeConvId = conversationId;
            if (!activeConvId) {
                const conv = await ChatService.getOrCreateConversation({
                    clientId: user?.id || 'client_daniel',
                    clientName: clientDisplayName,
                    clientEmail: user?.email || '',
                    seamstressId: seamstressId || 'seamstress_bernarda',
                    seamstressName: seamstressName,
                    seamstressEmail: seamstressEmail || '',
                });
                activeConvId = conv.id;
                setConversationId(conv.id);
            }

            await ChatService.sendMessage({
                conversationId: activeConvId,
                senderId: user?.id || 'customer',
                senderName: clientDisplayName,
                senderRole: 'customer',
                text: textToSend,
            });
        } catch (e) {
            console.error('Error enviando mensaje cliente:', e);
        }
    };

    const handleCall = () => {
        setOptionsModalVisible(false);
        if (!seamstressPhone) {
            Alert.alert('Sin teléfono', 'Esta modista no registró un número de teléfono. Escríbele por aquí.');
            return;
        }
        Linking.openURL(`tel:${seamstressPhone.replace(/[^\d+]/g, '')}`).catch(() => {
            Alert.alert('No disponible', 'No se pudo abrir la aplicación de llamadas.');
        });
    };

    const handleWhatsApp = () => {
        setOptionsModalVisible(false);
        if (!seamstressPhone) {
            Alert.alert('Sin teléfono', 'Esta modista no registró un número de WhatsApp. Escríbele por aquí.');
            return;
        }
        const phone = seamstressPhone.replace(/[^0-9]/g, '');
        const cleanPhone = phone.startsWith('57') ? phone : `57${phone}`;
        const url = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(`Hola ${seamstressName}, te escribo desde la app Hemly.`)}`;
        Linking.openURL(url).catch(() => {
            Alert.alert('WhatsApp no disponible', 'Por favor asegúrate de tener WhatsApp instalado.');
        });
    };

    const handleClearChat = () => {
        setOptionsModalVisible(false);
        Alert.alert(
            'Vaciar chat',
            '¿Deseas limpiar todos los mensajes de esta conversación en tu dispositivo?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Vaciar',
                    style: 'destructive',
                    onPress: () => setMessages([]),
                },
            ]
        );
    };

    const renderItem = ({ item }) => {
        const isMe = item.senderRole === 'customer';

        return (
            <View style={[styles.bubbleWrapper, isMe ? styles.bubbleWrapperMe : styles.bubbleWrapperOther]}>
                <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                    <Text style={[styles.msgText, isMe ? styles.msgTextMe : styles.msgTextOther]}>
                        {item.text}
                    </Text>
                    <Text style={[styles.timeText, isMe ? styles.timeMe : styles.timeOther]}>
                        {item.time || ''}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Cabecera del Chat */}
            <View style={styles.header}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.headerInfo}
                    onPress={() =>
                        navigation.navigate('SeamstressDetail', {
                            seamstressId: String(seamstressId || '1'),
                            seamstress: {
                                id: String(seamstressId || '1'),
                                name: seamstressName,
                                phone: seamstressPhone,
                                email: seamstressEmail,
                            },
                        })
                    }
                    activeOpacity={0.8}
                >
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{(seamstressName || 'M')[0].toUpperCase()}</Text>
                    </View>
                    <View>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={styles.title}>{seamstressName || 'Modista'}</Text>
                            <Ionicons name="chevron-forward" size={14} color={Colors.primary} style={{ marginLeft: 3 }} />
                        </View>
                        <Text style={styles.onlineStatus}>Modista • Ver perfil</Text>
                    </View>
                </TouchableOpacity>

                {/* Botón de 3 Puntos */}
                <TouchableOpacity
                    style={styles.moreButton}
                    onPress={() => setOptionsModalVisible(true)}
                    activeOpacity={0.7}
                >
                    <Ionicons name="ellipsis-vertical" size={22} color={Colors.text} />
                </TouchableOpacity>
            </View>

            {/* MODAL DE OPCIONES DE LOS 3 PUNTOS */}
            <Modal
                visible={optionsModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setOptionsModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalBackdrop}
                    activeOpacity={1}
                    onPress={() => setOptionsModalVisible(false)}
                >
                    <View style={styles.optionsPopup}>
                        <View style={styles.popupHeader}>
                            <Text style={styles.popupTitle}>{seamstressName}</Text>
                            <Text style={styles.popupSubtitle}>Modista Profesional</Text>
                        </View>

                        <TouchableOpacity
                            style={styles.optionItem}
                            onPress={() => {
                                setOptionsModalVisible(false);
                                navigation.navigate('SeamstressDetail', {
                                    seamstressId: String(seamstressId || '1'),
                                    seamstress: {
                                        id: String(seamstressId || '1'),
                                        name: seamstressName,
                                        phone: seamstressPhone,
                                        email: seamstressEmail,
                                    },
                                });
                            }}
                        >
                            <Ionicons name="person-outline" size={20} color={Colors.primary} />
                            <Text style={styles.optionText}>Ver perfil completo de la modista</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.optionItem} onPress={handleCall}>
                            <View style={[styles.optionIconBox, { backgroundColor: Colors.primarySoft }]}>
                                <Ionicons name="call-outline" size={20} color={Colors.primary} />
                            </View>
                            <View style={styles.optionTextBox}>
                                <Text style={styles.optionTitle}>Llamar por Teléfono</Text>
                                <Text style={styles.optionSub}>Contactar directamente a la modista</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.optionItem} onPress={handleWhatsApp}>
                            <View style={[styles.optionIconBox, { backgroundColor: Colors.successSoft }]}>
                                <Ionicons name="logo-whatsapp" size={20} color={Colors.success} />
                            </View>
                            <View style={styles.optionTextBox}>
                                <Text style={styles.optionTitle}>Enviar WhatsApp</Text>
                                <Text style={styles.optionSub}>Chatear por mensajería externa</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.optionItem} onPress={handleClearChat}>
                            <View style={[styles.optionIconBox, { backgroundColor: Colors.errorSoft }]}>
                                <Ionicons name="trash-outline" size={20} color={Colors.error} />
                            </View>
                            <View style={styles.optionTextBox}>
                                <Text style={[styles.optionTitle, { color: Colors.error }]}>Vaciar Conversación</Text>
                                <Text style={styles.optionSub}>Borrar mensajes de la pantalla</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.closeOptionBtn}
                            onPress={() => setOptionsModalVisible(false)}
                        >
                            <Text style={styles.closeOptionText}>Cerrar</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.loadingText}>Cargando mensajes...</Text>
                </View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
                    ListEmptyComponent={() => (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="chatbubbles-outline" size={48} color={Colors.border} />
                            <Text style={styles.emptyTitle}>Chat en directo con la modista</Text>
                            <Text style={styles.emptySubtitle}>
                                Envía un mensaje para cotizaciones, citas o consultas de costura.
                            </Text>
                        </View>
                    )}
                />
            )}

            {/* Entrada de Mensaje */}
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={10}>
                <View style={styles.inputContainer}>
                    <TextInput accessibilityLabel="Escribe un mensaje a la modista"
                        style={styles.input}
                        value={input}
                        onChangeText={setInput}
                        placeholder="Escribe un mensaje a la modista..."
                        placeholderTextColor={Colors.textSecondary}
                        multiline
                    />
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Enviar mensaje"
                        style={[styles.sendButton, !input.trim() && styles.sendButtonDisabled]}
                        onPress={sendMessage}
                        disabled={!input.trim()}
                    >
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
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        elevation: 2,
    },
    backButton: {
        padding: 4,
        marginRight: 8,
    },
    headerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    avatarText: {
        color: Colors.surface,
        fontSize: 16,
        fontWeight: 'bold',
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    onlineStatus: {
        fontSize: 11,
        color: Colors.success,
        fontWeight: '500',
    },
    moreButton: {
        padding: 8,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 8,
        color: Colors.textSecondary,
        fontSize: 14,
    },
    listContent: {
        padding: 16,
        flexGrow: 1,
        justifyContent: 'flex-end',
    },
    bubbleWrapper: {
        marginVertical: 4,
        flexDirection: 'row',
    },
    bubbleWrapperMe: {
        justifyContent: 'flex-end',
    },
    bubbleWrapperOther: {
        justifyContent: 'flex-start',
    },
    bubble: {
        maxWidth: '80%',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 18,
    },
    bubbleMe: {
        backgroundColor: Colors.primary,
        borderBottomRightRadius: 4,
    },
    bubbleOther: {
        backgroundColor: Colors.surface,
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    msgText: {
        fontSize: 15,
        lineHeight: 20,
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
    },
    timeMe: {
        color: 'rgba(255,255,255,0.75)',
        alignSelf: 'flex-end',
    },
    timeOther: {
        color: Colors.textSecondary,
        alignSelf: 'flex-end',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginTop: 12,
    },
    emptySubtitle: {
        fontSize: 13,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginTop: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 12,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    input: {
        flex: 1,
        backgroundColor: Colors.background,
        borderRadius: 22,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginRight: 10,
        fontSize: 15,
        maxHeight: 100,
        color: Colors.text,
    },
    sendButton: {
        backgroundColor: Colors.primary,
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendButtonDisabled: {
        opacity: 0.5,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    optionsPopup: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 32,
        elevation: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    popupHeader: {
        alignItems: 'center',
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.background,
        marginBottom: 8,
    },
    popupTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: Colors.text,
    },
    popupSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    optionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 12,
    },
    optionIconBox: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    optionTextBox: {
        flex: 1,
    },
    optionTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.text,
    },
    optionSub: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 1,
    },
    closeOptionBtn: {
        marginTop: 12,
        paddingVertical: 12,
        backgroundColor: Colors.background,
        borderRadius: 12,
        alignItems: 'center',
    },
    closeOptionText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
});

export default ChatScreen;
