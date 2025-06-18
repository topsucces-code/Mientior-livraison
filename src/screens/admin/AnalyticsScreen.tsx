// 📊 Analytics Screen - Mientior Livraison Admin
// Comprehensive analytics dashboard for administrators

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import AnalyticsDashboard from '../../components/analytics/AnalyticsDashboard';
import useEnhancedAnalytics from '../../hooks/useEnhancedAnalytics';
import { useAuth } from '../../hooks/useAuth';
import { colors } from '../../constants/theme';

const AnalyticsScreen: React.FC = () => {
  const navigation = useNavigation();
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
    getAnalyticsSummary,
  } = useEnhancedAnalytics({
    userRole: 'admin',
    timeframe: '24h',
  });

  const [selectedView, setSelectedView] = useState<'overview' | 'business' | 'performance' | 'african'>('overview');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    // Track analytics screen view
    trackEvent('admin_analytics_viewed', {
      user_id: user?.id,
      view: selectedView,
      timeframe: filters.timeframe,
    });
  }, [selectedView, filters.timeframe, trackEvent, user?.id]);

  const handleExport = async (format: 'csv' | 'json' | 'pdf') => {
    try {
      setIsExporting(true);
      
      const exportedData = await exportData(format);
      
      if (exportedData) {
        Alert.alert(
          'Export Réussi',
          `Les données analytiques ont été exportées au format ${format.toUpperCase()}.`,
          [{ text: 'OK' }]
        );
        
        await trackEvent('analytics_exported', {
          format,
          timeframe: filters.timeframe,
          data_size: JSON.stringify(exportedData).length,
        });
      }
    } catch (error) {
      Alert.alert(
        'Erreur d\'Export',
        'Impossible d\'exporter les données analytiques.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleViewChange = (view: typeof selectedView) => {
    setSelectedView(view);
    trackEvent('analytics_view_changed', { view });
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
      </TouchableOpacity>
      
      <View style={styles.headerContent}>
        <Text style={styles.headerTitle}>📊 Analytics Dashboard</Text>
        <Text style={styles.headerSubtitle}>
          Vue d'ensemble des performances
        </Text>
      </View>

      <TouchableOpacity
        style={styles.refreshButton}
        onPress={refresh}
        disabled={loading}
      >
        <Ionicons 
          name="refresh" 
          size={24} 
          color={loading ? colors.text.secondary : colors.primary[500]} 
        />
      </TouchableOpacity>
    </View>
  );

  const renderViewSelector = () => (
    <View style={styles.viewSelector}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {[
          { key: 'overview', label: '📈 Vue d\'ensemble', icon: 'analytics-outline' },
          { key: 'business', label: '💼 Business', icon: 'business-outline' },
          { key: 'performance', label: '⚡ Performance', icon: 'flash-outline' },
          { key: 'african', label: '🌍 Marché Africain', icon: 'globe-outline' },
        ].map((view) => (
          <TouchableOpacity
            key={view.key}
            style={[
              styles.viewButton,
              selectedView === view.key && styles.viewButtonActive,
            ]}
            onPress={() => handleViewChange(view.key as typeof selectedView)}
          >
            <Ionicons
              name={view.icon as any}
              size={20}
              color={selectedView === view.key ? colors.surface.primary : colors.text.secondary}
            />
            <Text
              style={[
                styles.viewButtonText,
                selectedView === view.key && styles.viewButtonTextActive,
              ]}
            >
              {view.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderExportOptions = () => (
    <View style={styles.exportSection}>
      <Text style={styles.exportTitle}>📤 Exporter les Données</Text>
      <View style={styles.exportButtons}>
        {[
          { format: 'csv', label: 'CSV', icon: 'document-text-outline' },
          { format: 'json', label: 'JSON', icon: 'code-outline' },
          { format: 'pdf', label: 'PDF', icon: 'document-outline' },
        ].map((option) => (
          <TouchableOpacity
            key={option.format}
            style={styles.exportButton}
            onPress={() => handleExport(option.format as any)}
            disabled={isExporting || loading}
          >
            <Ionicons
              name={option.icon as any}
              size={20}
              color={colors.primary[500]}
            />
            <Text style={styles.exportButtonText}>{option.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderQuickStats = () => {
    if (!data) return null;

    const stats = [
      {
        label: 'Commandes Totales',
        value: data.business.totalOrders.toLocaleString(),
        icon: 'receipt-outline',
        color: colors.primary[500],
      },
      {
        label: 'Chiffre d\'Affaires',
        value: `${data.business.totalRevenue.toLocaleString()} XOF`,
        icon: 'cash-outline',
        color: colors.secondary[500],
      },
      {
        label: 'Taux de Succès',
        value: `${data.business.orderCompletionRate.toFixed(1)}%`,
        icon: 'checkmark-circle-outline',
        color: data.business.orderCompletionRate >= 90 ? '#4CAF50' : '#FF6B35',
      },
      {
        label: 'Mobile Money',
        value: `${data.africanMarket.mobileMoneyUsage.toFixed(1)}%`,
        icon: 'phone-portrait-outline',
        color: '#0DCAA8',
      },
    ];

    return (
      <View style={styles.quickStats}>
        <Text style={styles.quickStatsTitle}>📊 Statistiques Rapides</Text>
        <View style={styles.statsGrid}>
          {stats.map((stat, index) => (
            <View key={index} style={styles.statCard}>
              <Ionicons name={stat.icon as any} size={24} color={stat.color} />
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderLastUpdated = () => {
    if (!lastUpdated) return null;

    return (
      <View style={styles.lastUpdatedContainer}>
        <Ionicons name="time-outline" size={16} color={colors.text.secondary} />
        <Text style={styles.lastUpdatedText}>
          Dernière mise à jour: {lastUpdated.toLocaleString('fr-FR')}
        </Text>
      </View>
    );
  };

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={colors.error} />
          <Text style={styles.errorTitle}>Erreur de Chargement</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={refresh}>
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refresh} />
        }
      >
        {renderViewSelector()}
        {renderLastUpdated()}
        {renderQuickStats()}
        {renderExportOptions()}
        
        {/* Main Analytics Dashboard */}
        <View style={styles.dashboardContainer}>
          <AnalyticsDashboard userRole="admin" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.surface.primary,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 2,
  },
  refreshButton: {
    padding: 8,
    marginLeft: 12,
  },
  content: {
    flex: 1,
  },
  viewSelector: {
    backgroundColor: colors.surface.primary,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 8,
    borderRadius: 20,
    backgroundColor: colors.background.secondary,
  },
  viewButtonActive: {
    backgroundColor: colors.primary[500],
  },
  viewButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  viewButtonTextActive: {
    color: colors.surface.primary,
  },
  lastUpdatedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: colors.surface.primary,
  },
  lastUpdatedText: {
    marginLeft: 4,
    fontSize: 12,
    color: colors.text.secondary,
  },
  quickStats: {
    backgroundColor: colors.surface.primary,
    margin: 16,
    borderRadius: 12,
    padding: 16,
  },
  quickStatsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.background.secondary,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 4,
  },
  exportSection: {
    backgroundColor: colors.surface.primary,
    margin: 16,
    borderRadius: 12,
    padding: 16,
  },
  exportTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 12,
  },
  exportButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary[500],
  },
  exportButtonText: {
    marginLeft: 4,
    color: colors.primary[500],
    fontWeight: '600',
  },
  dashboardContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.error,
    marginTop: 16,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.primary[500],
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 16,
  },
  retryButtonText: {
    color: colors.surface.primary,
    fontWeight: '600',
  },
});

export default AnalyticsScreen;
