import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Colors } from '../../../constants/Colors';

const { width: screenWidth } = Dimensions.get('window');

const SimpleChart = ({ title, type, data, height = 220, style }) => {
    const renderSimpleChart = () => {
        switch (type) {
            case 'line':
                return (
                    <View style={[styles.chartPlaceholder, { height }]}>
                        <Text style={styles.placeholderText}>📈 Gráfico de Líneas</Text>
                        <Text style={styles.placeholderSubtext}>
                            {data?.labels?.[0]} - {data?.labels?.[data?.labels?.length - 1]}
                        </Text>
                        <Text style={styles.placeholderData}>
                            Máximo: {Math.max(...(data?.datasets?.[0]?.data || [0]))}
                        </Text>
                    </View>
                );
            case 'bar':
                return (
                    <View style={[styles.chartPlaceholder, { height }]}>
                        <Text style={styles.placeholderText}>📊 Gráfico de Barras</Text>
                        <Text style={styles.placeholderSubtext}>
                            Datos: {data?.labels?.length || 0} categorías
                        </Text>
                    </View>
                );
            case 'pie':
                return (
                    <View style={[styles.chartPlaceholder, { height }]}>
                        <Text style={styles.placeholderText}>🥧 Gráfico de Pastel</Text>
                        <View style={styles.pieData}>
                            {data?.map((item, index) => (
                                <View key={index} style={styles.pieItem}>
                                    <View style={[styles.pieColor, { backgroundColor: item.color }]} />
                                    <Text style={styles.pieLabel}>
                                        {item.name}: {item.population}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </View>
                );
            case 'progress':
                return (
                    <View style={[styles.chartPlaceholder, { height }]}>
                        <Text style={styles.placeholderText}>📈 Gráfico de Progreso</Text>
                        <Text style={styles.placeholderSubtext}>
                            Progreso general
                        </Text>
                    </View>
                );
            default:
                return null;
        }
    };

    return (
        <View style={[styles.chartContainer, style]}>
            <Text style={styles.chartTitle}>{title}</Text>
            {renderSimpleChart()}
        </View>
    );
};

const styles = StyleSheet.create({
    chartContainer: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 15,
        marginBottom: 25,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 15,
    },
    chartPlaceholder: {
        backgroundColor: Colors.background,
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    placeholderText: {
        fontSize: 24,
        marginBottom: 10,
    },
    placeholderSubtext: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginBottom: 5,
    },
    placeholderData: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    pieData: {
        marginTop: 10,
        width: '100%',
    },
    pieItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 5,
    },
    pieColor: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 8,
    },
    pieLabel: {
        fontSize: 12,
        color: Colors.text,
    },
});

export default SimpleChart;
