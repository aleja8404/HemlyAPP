import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    RefreshControl,
    Modal,
    Linking,
    Alert,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { ClientService } from '../services/ClientService';

const SeamstressClientsScreen = ({ navigation }) => {
    const [clients, setClients] = useState([]);
    const [filteredClients, setFilteredClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [selectedClient, setSelectedClient] = useState(null);
    const [detailModalVisible, setDetailModalVisible] = useState(false);

    const loadClients = async () => {
        try {
            const data = await ClientService.getClients();
            setClients(data);
            setFilteredClients(data);
        } catch (e) {
            console.error('Failed to load clients', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadClients();
        }, [])
    );

    const handleSearch = (text) => {
        setSearch(text);
        if (!text) {
            setFilteredClients(clients);
            return;
        }
        const lowerText = text.toLowerCase();
        const filtered = clients.filter((client) =>
            (client.name || '').toLowerCase().includes(lowerText) ||
            (client.email || '').toLowerCase().includes(lowerText) ||
            (client.phone || '').includes(text) ||
            (client.notes || '').toLowerCase().includes(lowerText)
        );
        setFilteredClients(filtered);
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadClients();
    };

    const handleOpenDetail = (client) => {
        setSelectedClient(client);
        setDetailModalVisible(true);
    };

    const handleCall = (phone) => {
        if (!phone) {
            Alert.alert('Sin teléfono', 'Este cliente no tiene un teléfono registrado.');
            return;
        }
        Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {
            Alert.alert('No disponible', 'No se pudo abrir la app de llamadas.');
        });
    };

    const handleWhatsApp = (phone, name) => {
        if (!phone) {
            Alert.alert('Sin teléfono', 'Este cliente no tiene un número registrado.');
            return;
        }
        const clean = phone.replace(/[^0-9]/g, '');
        const fullNumber = clean.startsWith('57') ? clean : `57${clean}`;
        const url = `whatsapp://send?phone=${fullNumber}&text=${encodeURIComponent(`Hola ${name || ''}, te escribo desde mi taller de costura en Hemly.`)}`;
        Linking.openURL(url).catch(() => {
            Alert.alert('WhatsApp no disponible', 'Por favor asegúrate de tener WhatsApp instalado.');
        });
    };

    const handleChat = (client) => {
        setDetailModalVisible(false);
        navigation.navigate('ChatScreen', {
            clientId: String(client.id),
            clientName: client.name || 'Cliente',
            clientPhone: client.phone,
            clientEmail: client.email,
        });
    };

    const handleDelete = (client) => {
        Alert.alert(
            'Eliminar Cliente',
            `¿Estás segura de eliminar a ${client.name}?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        setDetailModalVisible(false);
                        await ClientService.deleteClient(client.id);
                        loadClients();
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => handleOpenDetail(item)}
            activeOpacity={0.85}
        >
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(item.name || 'C')[0].toUpperCase()}</Text>
            </View>
            <View style={styles.cardContent}>
                <Text style={styles.name}>{item.name}</Text>
                {item.phone ? (
                    <View style={styles.infoRow}>
                        <Ionicons name="call-outline" size={13} color={Colors.textSecondary} />
                        <Text style={styles.infoText}>{item.phone}</Text>
                    </View>
                ) : null}
                {item.notes ? (
                    <Text style={styles.notesPreview} numberOfLines={1}>
                        📝 {item.notes}
                    </Text>
                ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.border} />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <Text style={styles.title}>Mis Clientes</Text>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => navigation.navigate('AddClient', { onGoBack: loadClients })}
                    activeOpacity={0.8}
                >
                    <Ionicons name="add" size={24} color={Colors.surface} />
                </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar cliente por nombre o teléfono..."
                    placeholderTextColor="#94A3B8"
                    value={search}
                    onChangeText={handleSearch}
                />
            </View>

            {loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filteredClients}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="people-outline" size={64} color={Colors.border} />
                            <Text style={styles.emptyText}>
                                {search ? 'No se encontraron clientes' : 'No hay clientes registrados'}
                            </Text>
                            {!search && (
                                <TouchableOpacity onPress={() => navigation.navigate('AddClient', { onGoBack: loadClients })}>
                                    <Text style={styles.emptyLink}>Agregar el primero</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    }
                />
            )}

            {/* MODAL DETALLES DEL CLIENTE */}
            <Modal
                visible={detailModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setDetailModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalBackdrop}
                    activeOpacity={1}
                    onPress={() => setDetailModalVisible(false)}
                >
                    <View style={styles.clientDetailCard}>
                        {selectedClient && (
                            <>
                                <View style={styles.detailAvatarWrap}>
                                    <View style={styles.detailAvatar}>
                                        <Text style={styles.detailAvatarText}>
                                            {(selectedClient.name || 'C')[0].toUpperCase()}
                                        </Text>
                                    </View>
                                </View>

                                <Text style={styles.detailName}>{selectedClient.name}</Text>
                                {selectedClient.email ? (
                                    <Text style={styles.detailEmail}>{selectedClient.email}</Text>
                                ) : null}

                                <View style={styles.detailInfoBox}>
                                    {selectedClient.phone ? (
                                        <View style={styles.detailInfoRow}>
                                            <Ionicons name="call-outline" size={16} color="#3B2896" />
                                            <Text style={styles.detailInfoVal}>{selectedClient.phone}</Text>
                                        </View>
                                    ) : null}

                                    {selectedClient.address ? (
                                        <View style={styles.detailInfoRow}>
                                            <Ionicons name="location-outline" size={16} color="#3B2896" />
                                            <Text style={styles.detailInfoVal}>{selectedClient.address}</Text>
                                        </View>
                                    ) : null}

                                    {selectedClient.notes ? (
                                        <View style={styles.detailNotesBox}>
                                            <Text style={styles.detailNotesTitle}>Notas & Medidas:</Text>
                                            <Text style={styles.detailNotesVal}>{selectedClient.notes}</Text>
                                        </View>
                                    ) : null}
                                </View>

                                <View style={styles.quickActionsGrid}>
                                    <TouchableOpacity
                                        style={[styles.quickBtn, { backgroundColor: '#EEF2FF' }]}
                                        onPress={() => handleCall(selectedClient.phone)}
                                    >
                                        <Ionicons name="call" size={18} color="#3B2896" />
                                        <Text style={[styles.quickBtnText, { color: '#3B2896' }]}>Llamar</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.quickBtn, { backgroundColor: '#ECFDF5' }]}
                                        onPress={() => handleWhatsApp(selectedClient.phone, selectedClient.name)}
                                    >
                                        <Ionicons name="logo-whatsapp" size={18} color="#10B981" />
                                        <Text style={[styles.quickBtnText, { color: '#10B981' }]}>WhatsApp</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.quickBtn, { backgroundColor: '#3B2896' }]}
                                        onPress={() => handleChat(selectedClient)}
                                    >
                                        <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
                                        <Text style={[styles.quickBtnText, { color: '#FFFFFF' }]}>Chatear</Text>
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.modalBottomActions}>
                                    <TouchableOpacity
                                        style={styles.deleteClientBtn}
                                        onPress={() => handleDelete(selectedClient)}
                                    >
                                        <Ionicons name="trash-outline" size={16} color="#DC2626" style={{ marginRight: 4 }} />
                                        <Text style={styles.deleteClientText}>Eliminar Cliente</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.closeModalBtn}
                                        onPress={() => setDetailModalVisible(false)}
                                    >
                                        <Text style={styles.closeModalText}>Cerrar</Text>
                                    </TouchableOpacity>
                                </View>
                            </>
                        )}
                    </View>
                </TouchableOpacity>
            </Modal>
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
        fontSize: 28,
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
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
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
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 20,
        paddingTop: 10,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    cardContent: {
        flex: 1,
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 4,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoText: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginLeft: 4,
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
    emptyLink: {
        color: Colors.primary,
        fontWeight: 'bold',
        marginTop: 8,
        fontSize: 16,
    },
    notesPreview: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 3,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    clientDetailCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        width: '100%',
        maxWidth: 380,
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    detailAvatarWrap: {
        marginBottom: 12,
    },
    detailAvatar: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#EEF2FF',
        borderWidth: 2,
        borderColor: '#C7D2FE',
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailAvatarText: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#3B2896',
    },
    detailName: {
        fontSize: 19,
        fontWeight: 'bold',
        color: '#1E293B',
        textAlign: 'center',
    },
    detailEmail: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 2,
        textAlign: 'center',
    },
    detailInfoBox: {
        width: '100%',
        backgroundColor: '#F8FAFC',
        borderRadius: 14,
        padding: 12,
        marginVertical: 16,
    },
    detailInfoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 4,
    },
    detailInfoVal: {
        fontSize: 13.5,
        color: '#334155',
        marginLeft: 8,
        flex: 1,
    },
    detailNotesBox: {
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    detailNotesTitle: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#475569',
        marginBottom: 2,
    },
    detailNotesVal: {
        fontSize: 13,
        color: '#334155',
        lineHeight: 18,
    },
    quickActionsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 16,
    },
    quickBtn: {
        flex: 1,
        marginHorizontal: 4,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quickBtnText: {
        fontSize: 12,
        fontWeight: 'bold',
        marginTop: 4,
    },
    modalBottomActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        alignItems: 'center',
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    deleteClientBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 8,
    },
    deleteClientText: {
        fontSize: 13,
        color: '#DC2626',
        fontWeight: '600',
    },
    closeModalBtn: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        backgroundColor: '#F1F5F9',
        borderRadius: 10,
    },
    closeModalText: {
        fontSize: 13,
        color: '#475569',
        fontWeight: '600',
    },
});

export default SeamstressClientsScreen;
