import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { 
  deliveryTrackingService, 
  DeliveryTrackingPoint,
  TrackingConfig 
} from '../services/deliveryTrackingService';
import { useEffect, useRef } from 'react';

// Query keys pour le tracking
export const trackingQueryKeys = {
  all: ['tracking'] as const,
  deliveries: () => [...trackingQueryKeys.all, 'deliveries'] as const,
  delivery: (deliveryId: string) => [...trackingQueryKeys.deliveries(), deliveryId] as const,
  history: (deliveryId: string) => [...trackingQueryKeys.delivery(deliveryId), 'history'] as const,
  latest: (deliveryId: string) => [...trackingQueryKeys.delivery(deliveryId), 'latest'] as const,
};

/**
 * Hook pour récupérer l'historique de tracking d'une livraison
 */
export const useDeliveryTrackingQuery = (deliveryId: string, enabled = true) => {
  const queryClient = useQueryClient();

  const trackingQuery = useQuery({
    queryKey: trackingQueryKeys.history(deliveryId),
    queryFn: async () => {
      if (!deliveryId) {
        throw new Error('Delivery ID is required');
      }
      return deliveryTrackingService.getTrackingHistory(deliveryId);
    },
    enabled: enabled && !!deliveryId,
    staleTime: 10 * 1000, // 10 secondes
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 3,
    refetchInterval: 15 * 1000, // Refetch toutes les 15 secondes
    refetchIntervalInBackground: false,
  });

  const refresh = async () => {
    return trackingQuery.refetch();
  };

  const invalidateTracking = () => {
    queryClient.invalidateQueries({ queryKey: trackingQueryKeys.delivery(deliveryId) });
  };

  return {
    trackingHistory: trackingQuery.data || [],
    loading: trackingQuery.isLoading,
    error: trackingQuery.error?.message || null,
    refreshing: trackingQuery.isFetching && !trackingQuery.isLoading,
    refresh,
    invalidateTracking,
    isStale: trackingQuery.isStale,
    dataUpdatedAt: trackingQuery.dataUpdatedAt,
  };
};

/**
 * Hook pour récupérer la dernière position d'une livraison
 */
export const useLatestLocationQuery = (deliveryId: string, enabled = true) => {
  const latestQuery = useQuery({
    queryKey: trackingQueryKeys.latest(deliveryId),
    queryFn: async () => {
      if (!deliveryId) {
        throw new Error('Delivery ID is required');
      }
      return deliveryTrackingService.getLatestLocation(deliveryId);
    },
    enabled: enabled && !!deliveryId,
    staleTime: 5 * 1000, // 5 secondes
    gcTime: 2 * 60 * 1000, // 2 minutes
    retry: 3,
    refetchInterval: 10 * 1000, // Refetch toutes les 10 secondes
    refetchIntervalInBackground: false,
  });

  return {
    latestLocation: latestQuery.data,
    loading: latestQuery.isLoading,
    error: latestQuery.error?.message || null,
    refresh: latestQuery.refetch,
  };
};

/**
 * Hook pour démarrer le tracking d'une livraison (côté livreur)
 */
export const useStartTrackingMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      deliveryId, 
      orderId, 
      config 
    }: { 
      deliveryId: string; 
      orderId: string; 
      config?: Partial<TrackingConfig> 
    }) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return deliveryTrackingService.startTracking(deliveryId, orderId, user.id, config);
    },
    onSuccess: (success, { deliveryId }) => {
      if (success) {
        // Invalider les queries de tracking pour cette livraison
        queryClient.invalidateQueries({ queryKey: trackingQueryKeys.delivery(deliveryId) });
      }
    },
    onError: (error) => {
      console.error('❌ Error starting tracking:', error);
    },
  });
};

/**
 * Hook pour arrêter le tracking
 */
export const useStopTrackingMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      return deliveryTrackingService.stopTracking();
    },
    onSuccess: () => {
      // Invalider toutes les queries de tracking
      queryClient.invalidateQueries({ queryKey: trackingQueryKeys.all });
    },
    onError: (error) => {
      console.error('❌ Error stopping tracking:', error);
    },
  });
};

/**
 * Hook pour mettre à jour manuellement la position
 */
export const useUpdateLocationMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return deliveryTrackingService.updateLocation(user.id);
    },
    onSuccess: () => {
      // Invalider toutes les queries de tracking
      queryClient.invalidateQueries({ queryKey: trackingQueryKeys.all });
    },
    onError: (error) => {
      console.error('❌ Error updating location:', error);
    },
  });
};

/**
 * Hook pour calculer la distance et l'ETA
 */
export const useCalculateDistanceAndETA = () => {
  return useMutation({
    mutationFn: async ({ 
      currentLocation, 
      destination 
    }: { 
      currentLocation: { latitude: number; longitude: number };
      destination: { latitude: number; longitude: number };
    }) => {
      return deliveryTrackingService.calculateDistanceAndETA(currentLocation, destination);
    },
    onError: (error) => {
      console.error('❌ Error calculating distance and ETA:', error);
    },
  });
};

/**
 * Hook pour le tracking automatique en temps réel (côté livreur)
 */
export const useAutoTracking = (
  deliveryId: string | null,
  orderId: string | null,
  config?: Partial<TrackingConfig>
) => {
  const { user } = useAuthStore();
  const startTrackingMutation = useStartTrackingMutation();
  const stopTrackingMutation = useStopTrackingMutation();
  const updateLocationMutation = useUpdateLocationMutation();
  
  const isTrackingRef = useRef(false);

  // Démarrer le tracking automatiquement
  useEffect(() => {
    if (deliveryId && orderId && user?.id && user.role === 'livreur' && !isTrackingRef.current) {
      isTrackingRef.current = true;
      startTrackingMutation.mutate({ deliveryId, orderId, config });
    }

    // Cleanup: arrêter le tracking quand le composant se démonte
    return () => {
      if (isTrackingRef.current) {
        isTrackingRef.current = false;
        stopTrackingMutation.mutate();
      }
    };
  }, [deliveryId, orderId, user?.id, user?.role]);

  const startTracking = async () => {
    if (deliveryId && orderId) {
      isTrackingRef.current = true;
      return startTrackingMutation.mutateAsync({ deliveryId, orderId, config });
    }
    return false;
  };

  const stopTracking = async () => {
    isTrackingRef.current = false;
    return stopTrackingMutation.mutateAsync();
  };

  const updateLocation = async () => {
    return updateLocationMutation.mutateAsync();
  };

  return {
    isTracking: isTrackingRef.current,
    startTracking,
    stopTracking,
    updateLocation,
    
    // Mutation states
    startingTracking: startTrackingMutation.isPending,
    stoppingTracking: stopTrackingMutation.isPending,
    updatingLocation: updateLocationMutation.isPending,
    
    // Errors
    startError: startTrackingMutation.error?.message,
    stopError: stopTrackingMutation.error?.message,
    updateError: updateLocationMutation.error?.message,
  };
};

/**
 * Hook combiné pour toutes les opérations de tracking
 */
export const useDeliveryTracking = (deliveryId: string, orderId?: string, enabled = true) => {
  const { user } = useAuthStore();
  const trackingQuery = useDeliveryTrackingQuery(deliveryId, enabled);
  const latestLocationQuery = useLatestLocationQuery(deliveryId, enabled);
  const autoTracking = useAutoTracking(
    user?.role === 'livreur' ? deliveryId : null,
    user?.role === 'livreur' ? orderId || null : null
  );
  const calculateMutation = useCalculateDistanceAndETA();

  const calculateDistanceAndETA = async (
    currentLocation: { latitude: number; longitude: number },
    destination: { latitude: number; longitude: number }
  ) => {
    return calculateMutation.mutateAsync({ currentLocation, destination });
  };

  const getLatestPosition = (): { latitude: number; longitude: number } | null => {
    const latest = latestLocationQuery.latestLocation;
    return latest ? latest.current_location : null;
  };

  const getTrackingPath = (): { latitude: number; longitude: number }[] => {
    return trackingQuery.trackingHistory.map(point => point.current_location);
  };

  const isDriverOnline = (): boolean => {
    const latest = latestLocationQuery.latestLocation;
    return latest ? latest.is_online : false;
  };

  const getEstimatedArrival = (): string | null => {
    const latest = latestLocationQuery.latestLocation;
    return latest?.estimated_arrival || null;
  };

  const getDistanceToDestination = (): number | null => {
    const latest = latestLocationQuery.latestLocation;
    return latest?.distance_to_destination || null;
  };

  return {
    // Data
    trackingHistory: trackingQuery.trackingHistory,
    latestLocation: latestLocationQuery.latestLocation,
    
    // Loading states
    loading: trackingQuery.loading || latestLocationQuery.loading,
    refreshing: trackingQuery.refreshing,
    
    // Error states
    error: trackingQuery.error || latestLocationQuery.error,
    
    // Auto tracking (for drivers)
    isTracking: autoTracking.isTracking,
    startTracking: autoTracking.startTracking,
    stopTracking: autoTracking.stopTracking,
    updateLocation: autoTracking.updateLocation,
    
    // Calculation
    calculateDistanceAndETA,
    calculating: calculateMutation.isPending,
    calculationResult: calculateMutation.data,
    
    // Actions
    refresh: trackingQuery.refresh,
    invalidateTracking: trackingQuery.invalidateTracking,
    
    // Utilities
    getLatestPosition,
    getTrackingPath,
    isDriverOnline,
    getEstimatedArrival,
    getDistanceToDestination,
    
    // Query info
    isStale: trackingQuery.isStale,
    dataUpdatedAt: trackingQuery.dataUpdatedAt,
  };
};
