import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { orderService, Order } from '../services/orderService';
import { queryKeys, realtimeIntervals } from '../providers/QueryProvider';
import { Commande, StatutCommande } from '../types';
import { useAuthStore } from '../store/authStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache keys for offline storage
const ORDERS_CACHE_KEY = 'orders_cache';
const ORDER_DETAIL_CACHE_KEY = 'order_detail_cache';

interface UseOrdersOptions {
  userId?: string;
  role?: 'client' | 'merchant' | 'livreur';
  enabled?: boolean;
  refetchInterval?: number;
}

/**
 * Enhanced hook for order data with React Query
 * Provides caching, offline support, and real-time updates
 */
export const useOrdersQuery = (options: UseOrdersOptions = {}) => {
  const { user } = useAuthStore();
  const { 
    userId = user?.id, 
    role = user?.role || 'client', 
    enabled = true, 
    refetchInterval 
  } = options;
  const queryClient = useQueryClient();

  // Main orders query
  const ordersQuery = useQuery({
    queryKey: queryKeys.orders.list(userId || '', role),
    queryFn: async () => {
      if (!userId) {
        throw new Error('User ID is required');
      }

      try {
        console.log('📦 Fetching orders from database...', { userId, role });
        const orders = await orderService.getByUser(userId, role);
        
        // Cache results for offline use
        await AsyncStorage.setItem(
          `${ORDERS_CACHE_KEY}_${userId}_${role}`,
          JSON.stringify(orders)
        );
        
        console.log('✅ Orders fetched successfully:', orders.length);
        return orders;
      } catch (error) {
        console.error('❌ Error fetching orders:', error);
        
        // Try to load from cache
        try {
          const cached = await AsyncStorage.getItem(`${ORDERS_CACHE_KEY}_${userId}_${role}`);
          if (cached) {
            console.log('📱 Loading orders from cache');
            return JSON.parse(cached) as Commande[];
          }
        } catch (cacheError) {
          console.error('Cache error:', cacheError);
        }
        
        throw error;
      }
    },
    enabled: enabled && !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes (augmenté pour réduire les appels)
    gcTime: 15 * 60 * 1000, // 15 minutes
    refetchInterval: false, // Désactivé par défaut pour éviter les appels excessifs
    refetchOnWindowFocus: false, // Désactivé pour réduire les appels
    refetchOnReconnect: true,
    retry: 2,
    meta: {
      errorMessage: 'Erreur lors du chargement des commandes'
    }
  });

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async (orderData: {
      userId: string;
      merchantId: string;
      items: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unitPrice: number;
        specialInstructions?: string;
      }>;
      deliveryAddressId: string;
      paymentMethod: string;
      subtotal: number;
      deliveryFee: number;
      serviceFee: number;
      promoDiscount: number;
      total: number;
      specialInstructions?: string;
      promoCode?: string;
    }) => {
      console.log('🛒 Creating new order:', orderData);
      const result = await orderService.createOrder(orderData);
      if (!result.success) {
        throw new Error(result.error || 'Erreur lors de la création de la commande');
      }
      return result;
    },
    onSuccess: (result, variables) => {
      console.log('✅ Order created successfully:', result.orderId);
      // Invalidate and refetch orders to include the new order
      queryClient.invalidateQueries({
        queryKey: queryKeys.orders.lists()
      });
      // If we have the order ID, invalidate its detail cache
      if (result.orderId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.orders.detail(result.orderId)
        });
      }
    },
    onError: (error) => {
      console.error('❌ Error creating order:', error);
    },
    meta: {
      errorMessage: 'Erreur lors de la création de la commande'
    }
  });

  // Update order status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: StatutCommande }) => {
      console.log('🔄 Updating order status:', { orderId, status });
      const success = await orderService.updateStatus(orderId, status as any);
      if (!success) {
        throw new Error('Échec de la mise à jour du statut');
      }
      return { orderId, status };
    },
    onSuccess: (data) => {
      console.log('✅ Order status updated:', data);
      // Invalidate and refetch orders
      queryClient.invalidateQueries({
        queryKey: queryKeys.orders.lists()
      });
      // Update specific order in cache
      queryClient.invalidateQueries({
        queryKey: queryKeys.orders.detail(data.orderId)
      });
    },
    onError: (error) => {
      console.error('❌ Error updating order status:', error);
    },
    meta: {
      errorMessage: 'Erreur lors de la mise à jour du statut'
    }
  });

  // Refresh orders
  const refresh = useCallback(async () => {
    console.log('🔄 Refreshing orders...');
    await queryClient.invalidateQueries({ 
      queryKey: queryKeys.orders.lists() 
    });
    return ordersQuery.refetch();
  }, [queryClient, ordersQuery]);

  // Get order by ID with caching
  const getOrderById = useCallback(async (orderId: string): Promise<Commande | null> => {
    try {
      // Check if order is in current list
      const currentOrders = ordersQuery.data || [];
      const found = currentOrders.find(o => o.id === orderId);
      if (found) {
        return found;
      }

      // Check cache
      try {
        const cached = await AsyncStorage.getItem(`${ORDER_DETAIL_CACHE_KEY}_${orderId}`);
        if (cached) {
          const order = JSON.parse(cached) as Commande;
          // Update query cache
          queryClient.setQueryData(queryKeys.orders.detail(orderId), order);
          return order;
        }
      } catch (cacheError) {
        console.error('Cache error:', cacheError);
      }

      // Fetch from database
      const order = await orderService.getById(orderId);
      if (order) {
        // Cache the result
        await AsyncStorage.setItem(
          `${ORDER_DETAIL_CACHE_KEY}_${orderId}`,
          JSON.stringify(order)
        );
        // Update query cache
        queryClient.setQueryData(queryKeys.orders.detail(orderId), order);
      }
      return order;
    } catch (error) {
      console.error('Error getting order by ID:', error);
      return null;
    }
  }, [ordersQuery.data, queryClient]);

  // Create order
  const createOrder = useCallback(async (orderData: Parameters<typeof createOrderMutation.mutateAsync>[0]) => {
    return createOrderMutation.mutateAsync(orderData);
  }, [createOrderMutation]);

  // Update order status
  const updateOrderStatus = useCallback(async (orderId: string, status: StatutCommande) => {
    return updateStatusMutation.mutateAsync({ orderId, status });
  }, [updateStatusMutation]);

  // Filter orders by status
  const getOrdersByStatus = useCallback((status: StatutCommande) => {
    const orders = ordersQuery.data || [];
    return orders.filter(order => order.statut === status);
  }, [ordersQuery.data]);

  // Get active orders (not completed or cancelled)
  const getActiveOrders = useCallback(() => {
    const orders = ordersQuery.data || [];
    return orders.filter(order => 
      !['livree', 'annulee'].includes(order.statut)
    );
  }, [ordersQuery.data]);

  // Get completed orders
  const getCompletedOrders = useCallback(() => {
    return getOrdersByStatus('livree');
  }, [getOrdersByStatus]);

  // Get cancelled orders
  const getCancelledOrders = useCallback(() => {
    return getOrdersByStatus('annulee');
  }, [getOrdersByStatus]);

  // Get orders in delivery
  const getOrdersInDelivery = useCallback(() => {
    return getOrdersByStatus('en_cours_livraison');
  }, [getOrdersByStatus]);

  // Get pending orders
  const getPendingOrders = useCallback(() => {
    const orders = ordersQuery.data || [];
    return orders.filter(order => 
      ['en_attente', 'confirmee'].includes(order.statut)
    );
  }, [ordersQuery.data]);

  // Get orders being prepared
  const getOrdersInPreparation = useCallback(() => {
    const orders = ordersQuery.data || [];
    return orders.filter(order => 
      ['en_preparation', 'prete'].includes(order.statut)
    );
  }, [ordersQuery.data]);

  // Calculate order statistics
  const getOrderStats = useCallback(() => {
    const orders = ordersQuery.data || [];
    const total = orders.length;
    const completed = orders.filter(o => o.statut === 'livree').length;
    const cancelled = orders.filter(o => o.statut === 'annulee').length;
    const active = orders.filter(o => !['livree', 'annulee'].includes(o.statut)).length;
    
    const totalRevenue = orders
      .filter(o => o.statut === 'livree')
      .reduce((sum, order) => sum + order.total, 0);
    
    const averageOrderValue = completed > 0 ? totalRevenue / completed : 0;
    
    return {
      total,
      completed,
      cancelled,
      active,
      totalRevenue,
      averageOrderValue,
      completionRate: total > 0 ? (completed / total) * 100 : 0,
      cancellationRate: total > 0 ? (cancelled / total) * 100 : 0
    };
  }, [ordersQuery.data]);

  // Get recent orders (last 7 days)
  const getRecentOrders = useCallback(() => {
    const orders = ordersQuery.data || [];
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    return orders.filter(order => 
      new Date(order.created_at) >= sevenDaysAgo
    );
  }, [ordersQuery.data]);

  return {
    // Data
    orders: ordersQuery.data || [],
    
    // Loading states
    loading: ordersQuery.isLoading,
    refreshing: ordersQuery.isFetching && !ordersQuery.isLoading,
    creatingOrder: createOrderMutation.isPending,
    updatingStatus: updateStatusMutation.isPending,

    // Error states
    error: ordersQuery.error?.message || null,
    createError: createOrderMutation.error?.message || null,
    updateError: updateStatusMutation.error?.message || null,

    // Actions
    refresh,
    getOrderById,
    createOrder,
    updateOrderStatus,
    
    // Filters and utilities
    getOrdersByStatus,
    getActiveOrders,
    getCompletedOrders,
    getCancelledOrders,
    getOrdersInDelivery,
    getPendingOrders,
    getOrdersInPreparation,
    getOrderStats,
    getRecentOrders,
    
    // Query info
    isStale: ordersQuery.isStale,
    isFetching: ordersQuery.isFetching,
    dataUpdatedAt: ordersQuery.dataUpdatedAt,
  };
};

/**
 * Hook for a single order detail with real-time updates
 */
export const useOrderQuery = (orderId: string, enabled = true) => {
  const queryClient = useQueryClient();

  const orderQuery = useQuery({
    queryKey: queryKeys.orders.detail(orderId),
    queryFn: async () => {
      console.log('📦 Fetching order detail:', orderId);
      const order = await orderService.getById(orderId);
      
      if (order) {
        // Cache for offline use
        await AsyncStorage.setItem(
          `${ORDER_DETAIL_CACHE_KEY}_${orderId}`,
          JSON.stringify(order)
        );
      }
      
      return order;
    },
    enabled: enabled && !!orderId,
    staleTime: 1 * 60 * 1000, // 1 minute (order details change frequently)
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: realtimeIntervals.orderStatus,
    retry: 2,
  });

  const refresh = useCallback(async () => {
    return orderQuery.refetch();
  }, [orderQuery]);

  return {
    order: orderQuery.data,
    loading: orderQuery.isLoading,
    error: orderQuery.error?.message || null,
    refresh,
    isStale: orderQuery.isStale,
  };
};
