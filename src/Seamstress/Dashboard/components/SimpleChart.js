import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/Colors';

const formatCurrency = (val) => {
    if (val === undefined || val === null || isNaN(val)) return '$0';
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}k`;
    return `$${Math.round(val)}`;
};

const SimpleChart = ({ title, type, data, paymentsInfo, style }) => {
    // 1. RENDERIZADO: GRÁFICO DE COLUMNAS (INGRESOS)
    if (type === 'bar' || type === 'line' || type === 'column') {
        const labels = data?.labels || [];
        const values = data?.datasets?.[0]?.data || data?.data || [];
        const maxValue = Math.max(...values, 0);
        const totalRevenue = values.reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
        const hasData = maxValue > 0;

        return (
            <View style={[styles.chartContainer, style]}>
                <View style={styles.chartHeader}>
                    <View>
                        <Text style={styles.chartTitle}>{title}</Text>
                        <Text style={styles.chartSubtitle}>
                            {hasData ? `Total período: $${totalRevenue.toLocaleString()}` : 'Sin ingresos en este período'}
                        </Text>
                    </View>
                    {hasData && (
                        <View style={styles.maxBadge}>
                            <Ionicons name="trending-up" size={14} color={Colors.success} />
                            <Text style={styles.maxBadgeText}>Máx: {formatCurrency(maxValue)}</Text>
                        </View>
                    )}
                </View>

                {/* Área de Gráfico de Columnas */}
                <View style={styles.columnChartWrapper}>
                    {/* Líneas guía de fondo */}
                    <View style={styles.gridLinesContainer}>
                        <View style={styles.gridLine} />
                        <View style={styles.gridLine} />
                        <View style={[styles.gridLine, styles.gridLineBase]} />
                    </View>

                    {/* Contenedor de las Columnas */}
                    <View style={styles.columnsRow}>
                        {labels.map((label, index) => {
                            const val = parseFloat(values[index]) || 0;
                            const heightPercent = maxValue > 0 ? (val / maxValue) * 100 : 0;
                            const isNonZero = val > 0;

                            return (
                                <View key={index} style={styles.columnItem}>
                                    {/* Etiqueta de valor sobre la barra */}
                                    <View style={styles.columnValueContainer}>
                                        {isNonZero ? (
                                            <Text style={styles.columnValueText}>{formatCurrency(val)}</Text>
                                        ) : (
                                            <Text style={styles.columnValueTextMuted}>$0</Text>
                                        )}
                                    </View>

                                    {/* Barra / Columna */}
                                    <View style={styles.columnTrack}>
                                        <View
                                            style={[
                                                styles.columnBar,
                                                {
                                                    height: isNonZero ? `${Math.max(heightPercent, 12)}%` : 4,
                                                    backgroundColor: isNonZero ? Colors.primary : Colors.border,
                                                },
                                            ]}
                                        />
                                    </View>

                                    {/* Etiqueta del eje X */}
                                    <Text style={[styles.columnLabel, isNonZero && styles.columnLabelActive]} numberOfLines={1}>
                                        {label}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {!hasData && (
                    <View style={styles.emptyNotice}>
                        <Ionicons name="information-circle-outline" size={16} color={Colors.textSecondary} />
                        <Text style={styles.emptyNoticeText}>
                            Registra tus primeros pagos para ver las columnas crecer.
                        </Text>
                    </View>
                )}
            </View>
        );
    }

    // 2. RENDERIZADO: GRÁFICO DE ESTADO DE PAGOS
    if (type === 'pie' || type === 'payments' || type === 'status') {
        const info = paymentsInfo || {};
        const paidCount = info.paidCount || 0;
        const pendingCount = info.pendingCount || 0;
        const advanceCount = info.advanceCount || 0;
        const totalCount = info.totalCount || (paidCount + pendingCount + advanceCount);

        const paidAmount = info.paidAmount || 0;
        const pendingAmount = info.pendingAmount || 0;
        const advanceAmount = info.advanceAmount || 0;
        const totalAmount = info.totalAmount || (paidAmount + pendingAmount + advanceAmount);

        const paidPct = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;
        const pendingPct = totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 0;
        const advancePct = totalCount > 0 ? Math.round((advanceCount / totalCount) * 100) : 0;

        const hasPayments = totalCount > 0;

        return (
            <View style={[styles.chartContainer, style]}>
                <View style={styles.chartHeader}>
                    <View>
                        <Text style={styles.chartTitle}>{title}</Text>
                        <Text style={styles.chartSubtitle}>
                            {hasPayments 
                                ? `${totalCount} ${totalCount === 1 ? 'transacción registrada' : 'transacciones registradas'}`
                                : 'Sin registros en la base de datos'}
                        </Text>
                    </View>
                    {hasPayments && (
                        <View style={styles.totalBadge}>
                            <Text style={styles.totalBadgeText}>Total: ${totalAmount.toLocaleString()}</Text>
                        </View>
                    )}
                </View>

                {hasPayments ? (
                    <>
                        {/* Barra segmentada proporcional */}
                        <View style={styles.segmentedProgressBar}>
                            {paidCount > 0 && (
                                <View style={[styles.segment, { flex: paidCount, backgroundColor: Colors.success }]} />
                            )}
                            {advanceCount > 0 && (
                                <View style={[styles.segment, { flex: advanceCount, backgroundColor: '#0288D1' }]} />
                            )}
                            {pendingCount > 0 && (
                                <View style={[styles.segment, { flex: pendingCount, backgroundColor: Colors.warning }]} />
                            )}
                        </View>

                        {/* Tarjetas de desglose de estado */}
                        <View style={styles.statusCardsRow}>
                            {/* Pagados */}
                            <View style={[styles.statusCard, { borderColor: Colors.success + '40' }]}>
                                <View style={styles.statusCardHeader}>
                                    <View style={[styles.statusDot, { backgroundColor: Colors.success }]} />
                                    <Text style={styles.statusName}>Pagados</Text>
                                    <Text style={[styles.statusPctBadge, { color: Colors.success }]}>{paidPct}%</Text>
                                </View>
                                <Text style={styles.statusAmount}>${paidAmount.toLocaleString()}</Text>
                                <Text style={styles.statusCount}>{paidCount} {paidCount === 1 ? 'pago' : 'pagos'}</Text>
                            </View>

                            {/* Adelantos */}
                            <View style={[styles.statusCard, { borderColor: '#0288D140' }]}>
                                <View style={styles.statusCardHeader}>
                                    <View style={[styles.statusDot, { backgroundColor: '#0288D1' }]} />
                                    <Text style={styles.statusName}>Adelantos</Text>
                                    <Text style={[styles.statusPctBadge, { color: '#0288D1' }]}>{advancePct}%</Text>
                                </View>
                                <Text style={styles.statusAmount}>${advanceAmount.toLocaleString()}</Text>
                                <Text style={styles.statusCount}>{advanceCount} {advanceCount === 1 ? 'pago' : 'pagos'}</Text>
                            </View>

                            {/* Pendientes */}
                            <View style={[styles.statusCard, { borderColor: Colors.warning + '40' }]}>
                                <View style={styles.statusCardHeader}>
                                    <View style={[styles.statusDot, { backgroundColor: Colors.warning }]} />
                                    <Text style={styles.statusName}>Pendientes</Text>
                                    <Text style={[styles.statusPctBadge, { color: '#C97D00' }]}>{pendingPct}%</Text>
                                </View>
                                <Text style={styles.statusAmount}>${pendingAmount.toLocaleString()}</Text>
                                <Text style={styles.statusCount}>{pendingCount} {pendingCount === 1 ? 'pendiente' : 'pendientes'}</Text>
                            </View>
                        </View>
                    </>
                ) : (
                    <View style={styles.emptyPaymentsContainer}>
                        <Ionicons name="receipt-outline" size={44} color={Colors.border} />
                        <Text style={styles.emptyPaymentsTitle}>No hay pagos registrados</Text>
                        <Text style={styles.emptyPaymentsSub}>
                            Registra transacciones en la sección de Pagos para ver el estado financiero en tiempo real.
                        </Text>
                    </View>
                )}
            </View>
        );
    }

    return null;
};

const styles = StyleSheet.create({
    chartContainer: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    chartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text,
    },
    chartSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    maxBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 4,
    },
    maxBadgeText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: Colors.success,
    },
    totalBadge: {
        backgroundColor: '#EDE7F6',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    totalBadgeText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: Colors.primary,
    },

    // ESTILOS DEL GRÁFICO DE COLUMNAS
    columnChartWrapper: {
        height: 160,
        position: 'relative',
        justifyContent: 'flex-end',
        paddingTop: 24,
        paddingBottom: 2,
    },
    gridLinesContainer: {
        position: 'absolute',
        top: 24,
        left: 0,
        right: 0,
        bottom: 24,
        justifyContent: 'space-between',
    },
    gridLine: {
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        borderStyle: 'dashed',
    },
    gridLineBase: {
        borderBottomColor: '#E0E0E0',
        borderStyle: 'solid',
    },
    columnsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        height: '100%',
    },
    columnItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'flex-end',
        height: '100%',
        paddingHorizontal: 2,
    },
    columnValueContainer: {
        height: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
    },
    columnValueText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    columnValueTextMuted: {
        fontSize: 9,
        color: Colors.textSecondary,
        opacity: 0.5,
    },
    columnTrack: {
        width: '70%',
        maxWidth: 28,
        height: 100,
        backgroundColor: '#F3F4F6',
        borderRadius: 6,
        justifyContent: 'flex-end',
        overflow: 'hidden',
    },
    columnBar: {
        width: '100%',
        borderTopLeftRadius: 6,
        borderTopRightRadius: 6,
    },
    columnLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        marginTop: 6,
        textAlign: 'center',
    },
    columnLabelActive: {
        color: Colors.text,
        fontWeight: '600',
    },
    emptyNotice: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
        padding: 8,
        borderRadius: 8,
        marginTop: 12,
        gap: 6,
    },
    emptyNoticeText: {
        fontSize: 11,
        color: Colors.textSecondary,
        flex: 1,
    },

    // ESTILOS DE ESTADOS DE PAGO
    segmentedProgressBar: {
        flexDirection: 'row',
        height: 12,
        borderRadius: 6,
        overflow: 'hidden',
        backgroundColor: '#E0E0E0',
        marginBottom: 16,
    },
    segment: {
        height: '100%',
    },
    statusCardsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
    },
    statusCard: {
        flex: 1,
        backgroundColor: '#FAFAFA',
        borderRadius: 12,
        padding: 10,
        borderWidth: 1,
    },
    statusCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 4,
    },
    statusName: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.text,
        flex: 1,
    },
    statusPctBadge: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    statusAmount: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 2,
    },
    statusCount: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    emptyPaymentsContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 24,
    },
    emptyPaymentsTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.text,
        marginTop: 8,
    },
    emptyPaymentsSub: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginTop: 4,
        paddingHorizontal: 20,
    },
});

export default SimpleChart;
