import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/Colors';

const StatCard = ({ title, value, subtitle, icon, color, trend, size = 'medium' }) => {
    const cardSizes = {
        small: {
            width: '100%',
            padding: 12,
        },
        medium: {
            width: '48%',
            padding: 15,
        },
        large: {
            width: '100%',
            padding: 20,
        }
    };

    const textSizes = {
        small: {
            value: 20,
            title: 11,
            subtitle: 9,
        },
        medium: {
            value: 24,
            title: 12,
            subtitle: 10,
        },
        large: {
            value: 28,
            title: 14,
            subtitle: 11,
        }
    };

    return (
        <LinearGradient
            colors={[color, color + '88']}
            style={[styles.statCard, cardSizes[size]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
        >
            <View style={styles.statHeader}>
                <View style={styles.statIcon}>
                    <Ionicons name={icon} size={size === 'large' ? 28 : 24} color={Colors.surface} />
                </View>
                {trend !== undefined && (
                    <View style={[styles.trendBadge, { backgroundColor: trend > 0 ? Colors.success : Colors.error }]}>
                        <Ionicons 
                            name={trend > 0 ? 'trending-up' : 'trending-down'} 
                            size={size === 'large' ? 14 : 12} 
                            color={Colors.surface} 
                        />
                        <Text style={styles.trendText}>{Math.abs(trend)}%</Text>
                    </View>
                )}
            </View>
            <Text style={[styles.statValue, { fontSize: textSizes[size].value }]}>{value}</Text>
            <Text style={[styles.statTitle, { fontSize: textSizes[size].title }]}>{title}</Text>
            {subtitle && (
                <Text style={[styles.statSubtitle, { fontSize: textSizes[size].subtitle }]}>{subtitle}</Text>
            )}
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    statCard: {
        borderRadius: 16,
        marginBottom: 15,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    statHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    statIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    trendBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 12,
    },
    trendText: {
        color: Colors.surface,
        fontSize: 10,
        fontWeight: 'bold',
        marginLeft: 2,
    },
    statValue: {
        fontWeight: 'bold',
        color: Colors.surface,
        marginBottom: 4,
    },
    statTitle: {
        color: Colors.surface,
        opacity: 0.9,
        marginBottom: 2,
    },
    statSubtitle: {
        color: Colors.surface,
        opacity: 0.7,
    },
});

export default StatCard;
