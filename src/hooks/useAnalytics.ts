import { useState, useEffect } from 'react';
import { statistiqueService } from '../services/supabase';
import { useAuth } from './useAuth';

interface AnalyticsData {
  // Métriques générales
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  customerSatisfaction: number;
  
  // Métriques temporelles
  dailyOrders: number;
  weeklyOrders: number;
  monthlyOrders: number;
  
  // Métriques de performance
  averageDeliveryTime: number;
  onTimeDeliveryRate: number;
  cancellationRate: number;
  
  // Métriques par période
  periodData: PeriodMetrics[];
  
  // Top performers
  topProducts: ProductMetrics[];
  topRestaurants: RestaurantMetrics[];
  topDeliveryPersons: DeliveryPersonMetrics[];
}

interface PeriodMetrics {
  date: string;
  orders: number;
  revenue: number;
  averageDeliveryTime: number;
  customerSatisfaction: number;
}

interface ProductMetrics {
  id: string;
  name: string;
  orders: number;
  revenue: number;
  rating: number;
}

interface RestaurantMetrics {
  id: string;
  name: string;
  orders: number;
  revenue: number;
  rating: number;
  averagePreparationTime: number;
}

interface DeliveryPersonMetrics {
  id: string;
  name: string;
  deliveries: number;
  rating: number;
  averageDeliveryTime: number;
  earnings: number;
}

interface AnalyticsState {
  data: AnalyticsData | null;
  loading: boolean;
  error: string | null;
  period: 'day' | 'week' | 'month' | 'year';
  dateRange: {
    start: Date;
    end: Date;
  };
}

interface AnalyticsFilters {
  period?: 'day' | 'week' | 'month' | 'year';
  startDate?: Date;
  endDate?: Date;
  restaurantId?: string;
  deliveryPersonId?: string;
  region?: string;
}

export const useAnalytics = (filters?: AnalyticsFilters) => {
  const { user } = useAuth();
  const [state, setState] = useState<AnalyticsState>({
    data: null,
    loading: false,
    error: null,
    period: filters?.period || 'month',
    dateRange: {
      start: filters?.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      end: filters?.endDate || new Date(),
    },
  });

  useEffect(() => {
    if (user) {
      loadAnalytics();
    }
  }, [user, state.period, state.dateRange, filters]);

  const loadAnalytics = async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      const analyticsData = await fetchAnalyticsData();
      
      setState(prev => ({
        ...prev,
        data: analyticsData,
        loading: false,
      }));

    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Erreur lors du chargement des analytics',
        loading: false,
      }));
    }
  };

  const fetchAnalyticsData = async (): Promise<AnalyticsData> => {
    const { start, end } = state.dateRange;
    
    // Récupérer les métriques selon le rôle de l'utilisateur
    if (user?.role === 'admin') {
      return await fetchGlobalAnalytics(start, end);
    } else if (user?.role === 'marchand') {
      return await fetchMerchantAnalytics(user.id, start, end);
    } else if (user?.role === 'livreur') {
      return await fetchDeliveryPersonAnalytics(user.id, start, end);
    } else {
      return await fetchClientAnalytics(user?.id || '', start, end);
    }
  };

  const fetchGlobalAnalytics = async (start: Date, end: Date): Promise<AnalyticsData> => {
    try {
      // Métriques globales pour les administrateurs
      const [
        orderStats,
        revenueStats,
        deliveryStats,
        periodData,
        topProducts,
        topRestaurants,
        topDeliveryPersons
      ] = await Promise.all([
        statistiqueService.getOrderStats(start, end),
        statistiqueService.getRevenueStats(start, end),
        statistiqueService.getDeliveryStats(start, end),
        statistiqueService.getPeriodMetrics(start, end, state.period),
        statistiqueService.getTopProducts(start, end, 10),
        statistiqueService.getTopRestaurants(start, end, 10),
        statistiqueService.getTopDeliveryPersons(start, end, 10),
      ]);

      return {
        totalOrders: orderStats.total || 0,
        totalRevenue: revenueStats.total || 0,
        averageOrderValue: revenueStats.average || 0,
        customerSatisfaction: orderStats.averageRating || 0,
        dailyOrders: orderStats.daily || 0,
        weeklyOrders: orderStats.weekly || 0,
        monthlyOrders: orderStats.monthly || 0,
        averageDeliveryTime: deliveryStats.averageTime || 0,
        onTimeDeliveryRate: deliveryStats.onTimeRate || 0,
        cancellationRate: orderStats.cancellationRate || 0,
        periodData: periodData || [],
        topProducts: topProducts || [],
        topRestaurants: topRestaurants || [],
        topDeliveryPersons: topDeliveryPersons || [],
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des analytics globales:', error);
      return getEmptyAnalytics();
    }
  };

  const fetchMerchantAnalytics = async (merchantId: string, start: Date, end: Date): Promise<AnalyticsData> => {
    try {
      // Métriques spécifiques aux marchands
      const [
        orderStats,
        revenueStats,
        productStats,
        periodData
      ] = await Promise.all([
        statistiqueService.getMerchantOrderStats(merchantId, start, end),
        statistiqueService.getMerchantRevenueStats(merchantId, start, end),
        statistiqueService.getMerchantProductStats(merchantId, start, end),
        statistiqueService.getMerchantPeriodMetrics(merchantId, start, end, state.period),
      ]);

      return {
        totalOrders: orderStats.total || 0,
        totalRevenue: revenueStats.total || 0,
        averageOrderValue: revenueStats.average || 0,
        customerSatisfaction: orderStats.averageRating || 0,
        dailyOrders: orderStats.daily || 0,
        weeklyOrders: orderStats.weekly || 0,
        monthlyOrders: orderStats.monthly || 0,
        averageDeliveryTime: orderStats.averageDeliveryTime || 0,
        onTimeDeliveryRate: orderStats.onTimeRate || 0,
        cancellationRate: orderStats.cancellationRate || 0,
        periodData: periodData || [],
        topProducts: productStats || [],
        topRestaurants: [],
        topDeliveryPersons: [],
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des analytics marchand:', error);
      return getEmptyAnalytics();
    }
  };

  const fetchDeliveryPersonAnalytics = async (deliveryPersonId: string, start: Date, end: Date): Promise<AnalyticsData> => {
    try {
      // Métriques spécifiques aux livreurs
      const [
        deliveryStats,
        earningsStats,
        periodData
      ] = await Promise.all([
        statistiqueService.getDeliveryPersonStats(deliveryPersonId, start, end),
        statistiqueService.getDeliveryPersonEarnings(deliveryPersonId, start, end),
        statistiqueService.getDeliveryPersonPeriodMetrics(deliveryPersonId, start, end, state.period),
      ]);

      return {
        totalOrders: deliveryStats.totalDeliveries || 0,
        totalRevenue: earningsStats.total || 0,
        averageOrderValue: earningsStats.averagePerDelivery || 0,
        customerSatisfaction: deliveryStats.averageRating || 0,
        dailyOrders: deliveryStats.daily || 0,
        weeklyOrders: deliveryStats.weekly || 0,
        monthlyOrders: deliveryStats.monthly || 0,
        averageDeliveryTime: deliveryStats.averageTime || 0,
        onTimeDeliveryRate: deliveryStats.onTimeRate || 0,
        cancellationRate: deliveryStats.cancellationRate || 0,
        periodData: periodData || [],
        topProducts: [],
        topRestaurants: [],
        topDeliveryPersons: [],
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des analytics livreur:', error);
      return getEmptyAnalytics();
    }
  };

  const fetchClientAnalytics = async (clientId: string, start: Date, end: Date): Promise<AnalyticsData> => {
    try {
      // Métriques spécifiques aux clients
      const [
        orderStats,
        spendingStats,
        favoriteRestaurants,
        favoriteProducts
      ] = await Promise.all([
        statistiqueService.getClientOrderStats(clientId, start, end),
        statistiqueService.getClientSpendingStats(clientId, start, end),
        statistiqueService.getClientFavoriteRestaurants(clientId, start, end),
        statistiqueService.getClientFavoriteProducts(clientId, start, end),
      ]);

      return {
        totalOrders: orderStats.total || 0,
        totalRevenue: spendingStats.total || 0,
        averageOrderValue: spendingStats.average || 0,
        customerSatisfaction: orderStats.averageRating || 0,
        dailyOrders: orderStats.daily || 0,
        weeklyOrders: orderStats.weekly || 0,
        monthlyOrders: orderStats.monthly || 0,
        averageDeliveryTime: orderStats.averageDeliveryTime || 0,
        onTimeDeliveryRate: orderStats.onTimeRate || 0,
        cancellationRate: orderStats.cancellationRate || 0,
        periodData: [],
        topProducts: favoriteProducts || [],
        topRestaurants: favoriteRestaurants || [],
        topDeliveryPersons: [],
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des analytics client:', error);
      return getEmptyAnalytics();
    }
  };

  const getEmptyAnalytics = (): AnalyticsData => ({
    totalOrders: 0,
    totalRevenue: 0,
    averageOrderValue: 0,
    customerSatisfaction: 0,
    dailyOrders: 0,
    weeklyOrders: 0,
    monthlyOrders: 0,
    averageDeliveryTime: 0,
    onTimeDeliveryRate: 0,
    cancellationRate: 0,
    periodData: [],
    topProducts: [],
    topRestaurants: [],
    topDeliveryPersons: [],
  });

  const setPeriod = (period: 'day' | 'week' | 'month' | 'year') => {
    const now = new Date();
    let start: Date;

    switch (period) {
      case 'day':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        start = new Date(now.getFullYear(), 0, 1);
        break;
    }

    setState(prev => ({
      ...prev,
      period,
      dateRange: { start, end: now },
    }));
  };

  const setDateRange = (start: Date, end: Date) => {
    setState(prev => ({
      ...prev,
      dateRange: { start, end },
    }));
  };

  const getGrowthRate = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const getPerformanceIndicator = (value: number, target: number): 'good' | 'average' | 'poor' => {
    const percentage = (value / target) * 100;
    if (percentage >= 90) return 'good';
    if (percentage >= 70) return 'average';
    return 'poor';
  };

  const exportData = async (format: 'csv' | 'pdf' | 'excel') => {
    try {
      if (!state.data) return;

      // Préparer les données pour l'export
      const exportData = {
        summary: {
          totalOrders: state.data.totalOrders,
          totalRevenue: state.data.totalRevenue,
          averageOrderValue: state.data.averageOrderValue,
          customerSatisfaction: state.data.customerSatisfaction,
        },
        periodData: state.data.periodData,
        topProducts: state.data.topProducts,
        topRestaurants: state.data.topRestaurants,
      };

      // Ici, vous implémenteriez la logique d'export selon le format
      console.log(`Export des données en format ${format}:`, exportData);
      
      return exportData;
    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      throw error;
    }
  };

  const generateReport = async (reportType: 'daily' | 'weekly' | 'monthly') => {
    try {
      if (!state.data) return null;

      const report = {
        type: reportType,
        generatedAt: new Date(),
        period: state.dateRange,
        summary: state.data,
        insights: generateInsights(),
        recommendations: generateRecommendations(),
      };

      return report;
    } catch (error) {
      console.error('Erreur lors de la génération du rapport:', error);
      throw error;
    }
  };

  const generateInsights = (): string[] => {
    if (!state.data) return [];

    const insights: string[] = [];

    // Analyse des tendances
    if (state.data.totalOrders > 0) {
      insights.push(`Vous avez traité ${state.data.totalOrders} commandes sur la période`);
    }

    if (state.data.customerSatisfaction >= 4.5) {
      insights.push('Excellente satisfaction client maintenue');
    } else if (state.data.customerSatisfaction < 3.5) {
      insights.push('La satisfaction client nécessite une attention particulière');
    }

    if (state.data.onTimeDeliveryRate >= 90) {
      insights.push('Excellent taux de livraison à temps');
    } else if (state.data.onTimeDeliveryRate < 70) {
      insights.push('Le taux de livraison à temps peut être amélioré');
    }

    return insights;
  };

  const generateRecommendations = (): string[] => {
    if (!state.data) return [];

    const recommendations: string[] = [];

    if (state.data.cancellationRate > 10) {
      recommendations.push('Réduire le taux d\'annulation en améliorant la communication');
    }

    if (state.data.averageDeliveryTime > 45) {
      recommendations.push('Optimiser les temps de livraison pour améliorer l\'expérience client');
    }

    if (state.data.customerSatisfaction < 4.0) {
      recommendations.push('Mettre en place des actions pour améliorer la satisfaction client');
    }

    return recommendations;
  };

  const trackEvent = async (eventName: string, properties?: Record<string, any>) => {
    try {
      // Enregistrer un événement analytics
      const eventData = {
        user_id: user?.id,
        event_name: eventName,
        properties: properties || {},
        timestamp: new Date().toISOString(),
      };

      // Ici, vous enverriez les données vers votre service d'analytics
      console.log('Événement tracké:', eventData);
      
    } catch (error) {
      console.error('Erreur lors du tracking d\'événement:', error);
    }
  };

  return {
    ...state,
    loadAnalytics,
    setPeriod,
    setDateRange,
    getGrowthRate,
    getPerformanceIndicator,
    exportData,
    generateReport,
    generateInsights,
    generateRecommendations,
    trackEvent,
    refresh: loadAnalytics,
  };
};
