// ===============================================
// HOOK REACT QUERY POUR LES PROMOTIONS
// ===============================================

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { promotionService } from '../services/promotionService';
import { 
  Promotion, 
  UsePromotionsResult, 
  UsePromotionsOptions,
  PROMOTION_CONSTANTS 
} from '../types/promotion';

/**
 * Clés de requête pour React Query
 */
export const promotionQueryKeys = {
  all: ['promotions'] as const,
  active: () => [...promotionQueryKeys.all, 'active'] as const,
  byServiceType: (serviceTypeId: string) => [...promotionQueryKeys.all, 'service-type', serviceTypeId] as const,
  byId: (id: string) => [...promotionQueryKeys.all, 'detail', id] as const,
  stats: () => [...promotionQueryKeys.all, 'stats'] as const,
};

/**
 * Hook principal pour récupérer les promotions actives
 */
export const usePromotionsQuery = (options: UsePromotionsOptions = {}): UsePromotionsResult => {
  const {
    limit = PROMOTION_CONSTANTS.DEFAULT_LIMIT,
    service_type_id,
    auto_refresh = false,
    cache_time = PROMOTION_CONSTANTS.CACHE_TTL,
    stale_time = PROMOTION_CONSTANTS.STALE_TIME,
    enabled = true,
  } = options;

  const queryClient = useQueryClient();

  // Construire la clé de requête basée sur les paramètres
  const queryKey = service_type_id 
    ? promotionQueryKeys.byServiceType(service_type_id)
    : promotionQueryKeys.active();

  const {
    data: promotions = [],
    isLoading: loading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey,
    queryFn: async (): Promise<Promotion[]> => {
      console.log('🎁 usePromotionsQuery: Fetching promotions', { limit, service_type_id });
      
      if (service_type_id) {
        return promotionService.getPromotionsByServiceType(service_type_id);
      }
      
      return promotionService.getActivePromotions({ 
        limit,
        service_type_id,
        is_active: true,
        include_expired: false 
      });
    },
    enabled,
    staleTime: stale_time,
    cacheTime: cache_time,
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    onError: (error) => {
      console.error('❌ usePromotionsQuery: Query error', error);
    },
    onSuccess: (data) => {
      console.log(`✅ usePromotionsQuery: Successfully loaded ${data.length} promotions`);
    },
  });

  // Fonction de rafraîchissement
  const refresh = useCallback(async (): Promise<void> => {
    try {
      console.log('🔄 usePromotionsQuery: Refreshing promotions');
      await refetch();
    } catch (error) {
      console.error('❌ usePromotionsQuery: Error refreshing promotions', error);
      throw error;
    }
  }, [refetch]);

  // Fonction pour invalider le cache
  const invalidateCache = useCallback((): void => {
    queryClient.invalidateQueries({ queryKey: promotionQueryKeys.all });
  }, [queryClient]);

  // Fonction pour précharger les promotions
  const prefetchPromotions = useCallback(async (prefetchOptions: UsePromotionsOptions = {}): Promise<void> => {
    const prefetchKey = prefetchOptions.service_type_id 
      ? promotionQueryKeys.byServiceType(prefetchOptions.service_type_id)
      : promotionQueryKeys.active();

    await queryClient.prefetchQuery({
      queryKey: prefetchKey,
      queryFn: () => promotionService.getActivePromotions({
        limit: prefetchOptions.limit || limit,
        service_type_id: prefetchOptions.service_type_id,
      }),
      staleTime: stale_time,
    });
  }, [queryClient, limit, stale_time]);

  return {
    promotions,
    loading: loading || isRefetching,
    error: error?.message || null,
    refresh,
    invalidateCache,
    prefetchPromotions,
  };
};

/**
 * Hook pour récupérer une promotion spécifique par ID
 */
export const usePromotionQuery = (id: string, enabled: boolean = true) => {
  const {
    data: promotion,
    isLoading: loading,
    error,
    refetch,
  } = useQuery({
    queryKey: promotionQueryKeys.byId(id),
    queryFn: () => promotionService.getPromotionById(id),
    enabled: enabled && !!id,
    staleTime: PROMOTION_CONSTANTS.STALE_TIME,
    cacheTime: PROMOTION_CONSTANTS.CACHE_TTL,
    retry: 1,
  });

  const refresh = useCallback(async (): Promise<void> => {
    await refetch();
  }, [refetch]);

  return {
    promotion,
    loading,
    error: error?.message || null,
    refresh,
  };
};

/**
 * Hook pour récupérer les promotions par type de service
 */
export const usePromotionsByServiceType = (serviceTypeId: string, enabled: boolean = true) => {
  return usePromotionsQuery({
    service_type_id: serviceTypeId,
    enabled: enabled && !!serviceTypeId,
  });
};

/**
 * Hook pour récupérer les statistiques des promotions
 */
export const usePromotionStats = (enabled: boolean = true) => {
  const {
    data: stats,
    isLoading: loading,
    error,
    refetch,
  } = useQuery({
    queryKey: promotionQueryKeys.stats(),
    queryFn: () => promotionService.getPromotionStats(),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });

  const refresh = useCallback(async (): Promise<void> => {
    await refetch();
  }, [refetch]);

  return {
    stats: stats || { active: 0, total: 0 },
    loading,
    error: error?.message || null,
    refresh,
  };
};

/**
 * Hook pour gérer le cache des promotions
 */
export const usePromotionCache = () => {
  const queryClient = useQueryClient();

  const clearCache = useCallback(async (): Promise<void> => {
    // Vider le cache React Query
    queryClient.removeQueries({ queryKey: promotionQueryKeys.all });
    
    // Vider le cache du service
    await promotionService.clearCache();
    
    console.log('🧹 usePromotionCache: All promotion caches cleared');
  }, [queryClient]);

  const invalidateAll = useCallback((): void => {
    queryClient.invalidateQueries({ queryKey: promotionQueryKeys.all });
  }, [queryClient]);

  const prefetchActive = useCallback(async (): Promise<void> => {
    await queryClient.prefetchQuery({
      queryKey: promotionQueryKeys.active(),
      queryFn: () => promotionService.getActivePromotions(),
      staleTime: PROMOTION_CONSTANTS.STALE_TIME,
    });
  }, [queryClient]);

  return {
    clearCache,
    invalidateAll,
    prefetchActive,
  };
};

/**
 * Hook pour les actions de promotion (tracking, analytics, etc.)
 */
export const usePromotionActions = () => {
  const queryClient = useQueryClient();

  const trackPromotionView = useCallback((promotionId: string): void => {
    console.log('👁️ Promotion viewed:', promotionId);
    // Ici on pourrait ajouter du tracking analytics
  }, []);

  const trackPromotionClick = useCallback((promotionId: string): void => {
    console.log('👆 Promotion clicked:', promotionId);
    // Ici on pourrait ajouter du tracking analytics
  }, []);

  const markPromotionAsUsed = useCallback(async (promotionId: string): Promise<void> => {
    console.log('✅ Promotion used:', promotionId);
    // Ici on pourrait marquer la promotion comme utilisée
    // et invalider le cache si nécessaire
    queryClient.invalidateQueries({ queryKey: promotionQueryKeys.byId(promotionId) });
  }, [queryClient]);

  return {
    trackPromotionView,
    trackPromotionClick,
    markPromotionAsUsed,
  };
};

// Export des types étendus pour le hook
export interface UsePromotionsResultExtended extends UsePromotionsResult {
  invalidateCache: () => void;
  prefetchPromotions: (options?: UsePromotionsOptions) => Promise<void>;
}

// Re-export des types principaux
export type {
  UsePromotionsResult,
  UsePromotionsOptions,
  Promotion,
} from '../types/promotion';
