import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart, LineChart, PieChart, ProgressChart } from 'react-native-chart-kit';
import { Colors } from '../../../constants/Colors';

const { width: screenWidth } = Dimensions.get('window');

const ChartCard = ({ title, type, data, height = 220, style }) => {
    const chartConfig = {
        backgroundColor: Colors.surface,
        backgroundGradientFrom: Colors.surface,
        backgroundGradientTo: Colors.surface,
        decimalPlaces: 0,
        color: (opacity = 1) => Colors.primary,
        labelColor: (opacity = 1) => Colors.textSecondary,
        style: {
            borderRadius: 16
        },
        propsForDots: {
            r: '6',
            strokeWidth: '2',
            stroke: Colors.primary
        },
        propsForLabels: {
            fontSize: 10,
        }
    };

    const renderChart = () => {
        switch (type) {
            case 'line':
                return (
                    <LineChart
                        data={data}
                        width={screenWidth - 40}
                        height={height}
                        chartConfig={chartConfig}
                        bezier
                        style={styles.chart}
                    />
                );
            case 'bar':
                return (
                    <BarChart
                        data={data}
                        width={screenWidth - 40}
                        height={height}
                        chartConfig={chartConfig}
                        style={styles.chart}
                    />
                );
            case 'pie':
                return (
                    <PieChart
                        data={data}
                        width={screenWidth - 40}
                        height={height}
                        chartConfig={chartConfig}
                        accessor="population"
                        backgroundColor="transparent"
                        paddingLeft="15"
                        style={styles.chart}
                    />
                );
            case 'progress':
                return (
                    <ProgressChart
                        data={data}
                        width={screenWidth - 40}
                        height={height}
                        chartConfig={chartConfig}
                        style={styles.chart}
                    />
                );
            default:
                return null;
        }
    };

    return (
        <View style={[styles.chartContainer, style]}>
            <Text style={styles.chartTitle}>{title}</Text>
            {renderChart()}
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
    chart: {
        borderRadius: 16,
    },
});

export default ChartCard;
