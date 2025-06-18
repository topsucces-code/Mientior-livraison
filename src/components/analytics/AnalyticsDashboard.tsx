// 📊 Analytics Dashboard Component - Mientior Livraison
// Comprehensive analytics dashboard with real-time metrics

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
// import { LineChart, BarChart, PieChart } from 'react-native-chart-kit'; // Temporarily disabled
import { Dimensions } from 'react-native';
import useEnhancedAnalytics from '../../hooks/useEnhancedAnalytics';
import { useAuth } from '../../hooks/useAuth';

const screenWidth = Dimensions.get('window').width;

interface AnalyticsDashboardProps {
  userRole?: 'client' | 'livreur' | 'commercant' | 'admin';
  merchantId?: string;
  deliveryPersonId?: string;
}

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  userRole,
  merchantId,
  deliveryPersonId,
}) => {
  const { user } = useAuth();
  const {
    data,
    loading,
    error,
    lastUpdated,
    filters,
    updateFilters,
    refresh,
    trackEvent,
    exportData,
    generateInsights,
  } = useEnhancedAnalytics({
    timeframe: '24h',
    userRole: userRole || user?.role as any,
    merchantId,
    deliveryPersonId,
  });

  const [selectedTimeframe, setSelectedTimeframe] = useState<'1h' | '24h' | '7d' | '30d'>('24h');
  const [insights, setInsights] = useState<string[]>([]);

  useEffect(() => {
    if (data) {
      setInsights(generateInsights());
    }
  }, [data, generateInsights]);

  useEffect(() => {
    trackEvent('analytics_dashboard_viewed', {
      user_role: userRole,
      timeframe: selectedTimeframe,
    });
  }, [selectedTimeframe, userRole, trackEvent]);

  const handleTimeframeChange = (timeframe: '1h' | '24h' | '7d' | '30d') => {
    setSelectedTimeframe(timeframe);
    updateFilters({ timeframe });
    trackEvent('analytics_timeframe_changed', { timeframe });
  };

  const handleExport = async () => {
    try {
      const exportedData = await exportData('json');
      Alert.alert(
        'Export Réussi',
        'Les données analytiques ont été exportées avec succès.',
        [{ text: 'OK' }]
      );
      trackEvent('analytics_exported', { format: 'json' });
    } catch (error) {
      Alert.alert(
        'Erreur d\'Export',
        'Impossible d\'exporter les données analytiques.',
        [{ text: 'OK' }]
      );
    }
  };

  const renderMetricCard = (
    title: string,
    value: string | number,
    icon: string,
    color: string,
    subtitle?: string
  ) => (
    <View style={[styles.metricCard, { borderLeftColor: color }]}>
      <View style={styles.metricHeader}>
        <Ionicons name={icon as any} size={24} color={color} />
        <Text style={styles.metricTitle}>{title}</Text>
      </View>
      <Text style={styles.metricValue}>{value}</Text>
      {subtitle && <Text style={styles.metricSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderTimeframeSelector = () => (
    <View style={styles.timeframeSelector}>
      {(['1h', '24h', '7d', '30d'] as const).map((timeframe) => (
        <TouchableOpacity
          key={timeframe}
          style={[
            styles.timeframeButton,
            selectedTimeframe === timeframe && styles.timeframeButtonActive,
          ]}
          onPress={() => handleTimeframeChange(timeframe)}
        >
          <Text
            style={[
              styles.timeframeButtonText,
              selectedTimeframe === timeframe && styles.timeframeButtonTextActive,
            ]}
          >
            {timeframe}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderBusinessMetrics = () => {
    if (!data?.business) return null;

    const { business } = data;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📈 Métriques Business</Text>
        <View style={styles.metricsGrid}>
          {renderMetricCard(
            'Commandes Totales',
            business.totalOrders.toLocaleString(),
            'receipt-outline',
            '#0DCAA8'
          )}
          {renderMetricCard(
            'Chiffre d\'Affaires',
            `${business.totalRevenue.toLocaleString()} XOF`,
            'cash-outline',
            '#FF6B35'
          )}
          {renderMetricCard(
            'Panier Moyen',
            `${business.averageOrderValue.toLocaleString()} XOF`,
            'basket-outline',
            '#4ECDC4'
          )}
          {renderMetricCard(
            'Taux de Completion',
            `${business.orderCompletionRate.toFixed(1)}%`,
            'checkmark-circle-outline',
            '#45B7D1',
            business.orderCompletionRate >= 90 ? 'Excellent' : 'À améliorer'
          )}
        </View>
      </View>
    );
  };

  const renderPerformanceMetrics = () => {
    if (!data?.performance) return null;

    const { performance } = data;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>⚡ Performance</Text>
        <View style={styles.metricsGrid}>
          {renderMetricCard(
            'Temps de Réponse API',
            `${performance.apiResponseTime.toFixed(0)}ms`,
            'flash-outline',
            '#FFA726'
          )}
          {renderMetricCard(
            'Taux d\'Erreur',
            `${performance.errorRate.toFixed(2)}%`,
            'warning-outline',
            performance.errorRate > 5 ? '#F44336' : '#4CAF50'
          )}
          {renderMetricCard(
            'Temps de Chargement',
            `${performance.screenLoadTime.toFixed(1)}s`,
            'time-outline',
            '#9C27B0'
          )}
          {renderMetricCard(
            'Taux de Crash',
            `${performance.crashRate.toFixed(3)}%`,
            'bug-outline',
            performance.crashRate > 0.1 ? '#F44336' : '#4CAF50'
          )}
        </View>
      </View>
    );
  };

  const renderAfricanMarketMetrics = () => {
    if (!data?.africanMarket) return null;

    const { africanMarket } = data;

    // Prepare pie chart data for payment methods
    const paymentMethodsData = [
      {
        name: 'Orange Money',
        population: africanMarket.localPaymentMethods.orangeMoney,
        color: '#FF6B35',
        legendFontColor: '#333',
        legendFontSize: 12,
      },
      {
        name: 'MTN Money',
        population: africanMarket.localPaymentMethods.mtnMoney,
        color: '#FFD700',
        legendFontColor: '#333',
        legendFontSize: 12,
      },
      {
        name: 'Wave',
        population: africanMarket.localPaymentMethods.wave,
        color: '#4ECDC4',
        legendFontColor: '#333',
        legendFontSize: 12,
      },
      {
        name: 'Espèces',
        population: africanMarket.localPaymentMethods.cash,
        color: '#95A5A6',
        legendFontColor: '#333',
        legendFontSize: 12,
      },
    ];

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🌍 Marché Africain</Text>
        <View style={styles.metricsGrid}>
          {renderMetricCard(
            'Mobile Money',
            `${africanMarket.mobileMoneyUsage.toFixed(1)}%`,
            'phone-portrait-outline',
            '#0DCAA8'
          )}
          {renderMetricCard(
            'Commandes Hors Ligne',
            `${africanMarket.offlineOrdersRate.toFixed(1)}%`,
            'cloud-offline-outline',
            '#FF6B35'
          )}
          {renderMetricCard(
            'Usage Français',
            `${africanMarket.frenchLanguageUsage.toFixed(1)}%`,
            'language-outline',
            '#4ECDC4'
          )}
        </View>

        {paymentMethodsData.some(item => item.population > 0) && (
          <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Méthodes de Paiement</Text>
            <View style={styles.paymentMethodsList}>
              {paymentMethodsData.map((method, index) => (
                <View key={index} style={styles.paymentMethodItem}>
                  <View style={[styles.paymentMethodColor, { backgroundColor: method.color }]} />
                  <Text style={styles.paymentMethodName}>{method.name}</Text>
                  <Text style={styles.paymentMethodValue}>{method.population}%</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderInsights = () => {
    if (insights.length === 0) return null;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>💡 Insights</Text>
        {insights.map((insight, index) => (
          <View key={index} style={styles.insightCard}>
            <Ionicons name="bulb-outline" size={20} color="#FFA726" />
            <Text style={styles.insightText}>{insight}</Text>
          </View>
        ))}
      </View>
    );
  };

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#F44336" />
        <Text style={styles.errorText}>Erreur de chargement des analytics</Text>
        <Text style={styles.errorSubtext}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refresh}>
          <Text style={styles.retryButtonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={refresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>📊 Analytics Dashboard</Text>
        <TouchableOpacity style={styles.exportButton} onPress={handleExport}>
          <Ionicons name="download-outline" size={20} color="#0DCAA8" />
          <Text style={styles.exportButtonText}>Exporter</Text>
        </TouchableOpacity>
      </View>

      {renderTimeframeSelector()}

      {lastUpdated && (
        <Text style={styles.lastUpdated}>
          Dernière mise à jour: {lastUpdated.toLocaleTimeString()}
        </Text>
      )}

      {renderBusinessMetrics()}
      {renderPerformanceMetrics()}
      {renderAfricanMarketMetrics()}
      {renderInsights()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0DCAA8',
  },
  exportButtonText: {
    marginLeft: 4,
    color: '#0DCAA8',
    fontWeight: '600',
  },
  timeframeSelector: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  timeframeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },
  timeframeButtonActive: {
    backgroundColor: '#0DCAA8',
    borderColor: '#0DCAA8',
  },
  timeframeButtonText: {
    color: '#666',
    fontWeight: '600',
  },
  timeframeButtonTextActive: {
    color: '#FFFFFF',
  },
  lastUpdated: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    paddingVertical: 8,
  },
  section: {
    backgroundColor: '#FFFFFF',
    marginVertical: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  metricCard: {
    width: '48%',
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricTitle: {
    marginLeft: 8,
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  metricSubtitle: {
    fontSize: 10,
    color: '#999',
    marginTop: 2,
  },
  chartContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  paymentMethodsList: {
    width: '100%',
  },
  paymentMethodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    marginBottom: 8,
  },
  paymentMethodColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  paymentMethodName: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  paymentMethodValue: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  insightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  insightText: {
    marginLeft: 8,
    flex: 1,
    color: '#333',
    fontSize: 14,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F44336',
    marginTop: 16,
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#0DCAA8',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 16,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default AnalyticsDashboard;
