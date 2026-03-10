import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from 'react-native';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const SeamstressProfileScreen = ({ navigation, route }) => {
    const { seamstress } = route.params || {};
    
    // Use mock data if no seamstress data is provided
    const seamstressData = seamstress || {
        name: 'Modista Demo',
        email: 'modista@hemly.com',
        phone: '+57 300 123 4567',
        experience: '5 años',
        specialties: ['Moda Femenina', 'Trajes', 'Alteraciones'],
        rating: 4.8,
        totalClients: 127,
        completedProjects: 156
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView>
                <Image
                    source={{ uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60' }}
                    style={styles.coverImage}
                />
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.surface} />
                </TouchableOpacity>

                <View style={styles.content}>
                    <View style={styles.headerRow}>
                        <Text style={styles.name}>{seamstressData.name}</Text>
                        <View style={styles.ratingBadge}>
                            <Ionicons name="star" size={16} color="#FFD700" />
                            <Text style={styles.ratingText}>{seamstressData.rating}</Text>
                        </View>
                    </View>

                    <Text style={styles.specialty}>Especialista en Vestidos de Fiesta y Alta Costura</Text>

                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>120+</Text>
                            <Text style={styles.statLabel}>Clientes</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>5 Años</Text>
                            <Text style={styles.statLabel}>Exp.</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>98%</Text>
                            <Text style={styles.statLabel}>A tiempo</Text>
                        </View>
                    </View>

                    <Text style={styles.sectionTitle}>Reseñas Recientes</Text>
                    <View style={styles.reviewCard}>
                        <Text style={styles.reviewUser}>Carolina M.</Text>
                        <Text style={styles.reviewText}>"Me encantó mi vestido, quedó perfecto a la primera prueba. Muy recomendada!"</Text>
                        <View style={styles.stars}>
                            {[1, 2, 3, 4, 5].map(i => <Ionicons key={i} name="star" size={14} color="#FFD700" />)}
                        </View>
                    </View>
                    <View style={styles.reviewCard}>
                        <Text style={styles.reviewUser}>Laura P.</Text>
                        <Text style={styles.reviewText}>"Excelente atención y muy cumplida con las fechas."</Text>
                        <View style={styles.stars}>
                            {[1, 2, 3, 4, 5].map(i => <Ionicons key={i} name="star" size={14} color="#FFD700" />)}
                        </View>
                    </View>

                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.chatButton}
                    onPress={() => navigation.navigate('Chat', { name: seamstressData.name })}
                >
                    <Ionicons name="chatbubble-ellipses" size={24} color={Colors.surface} />
                    <Text style={styles.chatButtonText}>Contactar</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    coverImage: {
        width: '100%',
        height: 250,
    },
    backButton: {
        position: 'absolute',
        top: 40,
        left: 20,
        backgroundColor: 'rgba(0,0,0,0.3)',
        padding: 8,
        borderRadius: 20,
    },
    content: {
        padding: 20,
        backgroundColor: Colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        marginTop: -24,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    name: {
        fontSize: 28,
        fontWeight: 'bold',
        color: Colors.text,
        flex: 1,
    },
    ratingBadge: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        alignItems: 'center',
        elevation: 2,
    },
    ratingText: {
        fontWeight: 'bold',
        marginLeft: 4,
        color: Colors.text,
    },
    specialty: {
        fontSize: 16,
        color: Colors.textSecondary,
        marginBottom: 24,
        fontStyle: 'italic',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 30,
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 16,
        elevation: 1,
    },
    statItem: {
        alignItems: 'center',
    },
    statNumber: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 16,
    },
    reviewCard: {
        backgroundColor: Colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
    },
    reviewUser: {
        fontWeight: 'bold',
        marginBottom: 4,
        color: Colors.text,
    },
    reviewText: {
        color: Colors.textSecondary,
        marginBottom: 8,
    },
    stars: {
        flexDirection: 'row',
    },
    footer: {
        padding: 20,
        backgroundColor: Colors.surface,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    chatButton: {
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
    },
    chatButtonText: {
        color: Colors.surface,
        fontSize: 18,
        fontWeight: 'bold',
        marginLeft: 10,
    },
});

export default SeamstressProfileScreen;
