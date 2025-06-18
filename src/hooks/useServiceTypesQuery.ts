// Hook for service types with React Query integration
import { useQuery, useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ServiceTypesService, ServiceType } from '../services/database';

// Query keys for service types
const serviceTypesQueryKeys = {
  all: ['serviceTypes'] as const,
  list: () => [...serviceTypesQueryKeys.all, 'list'] as const,
};

// Cache keys
const SERVICE_TYPES_CACHE_KEY = 'service_types_offline_cache';

/**
 * Hook for service types data with React Query
 * Provides caching, offline support, and real-time updates
 */
export const useServiceTypesQuery = (enabled = true) => {
  const queryClient = useQueryClient();
  const serviceTypesService = new ServiceTypesService();

  // Main service types query
  const serviceTypesQuery = useQuery({
    queryKey: serviceTypesQueryKeys.list(),
    queryFn: async () => {
      try {
        console.log('🏷️ Fetching service types from database...');
        const serviceTypes = await serviceTypesService.getAll();

        // Cache results for offline use
        await AsyncStorage.setItem(
          SERVICE_TYPES_CACHE_KEY,
          JSON.stringify(serviceTypes)
        );

        console.log('✅ Service types fetched successfully:', serviceTypes.length);
        return serviceTypes;
      } catch (error) {
        console.error('❌ Error fetching service types:', error);
        
        // Try to load from cache
        try {
          const cached = await AsyncStorage.getItem(SERVICE_TYPES_CACHE_KEY);
          if (cached) {
            console.log('📱 Loading service types from cache');
            return JSON.parse(cached) as ServiceType[];
          }
        } catch (cacheError) {
          console.error('Cache error:', cacheError);
        }
        
        throw error;
      }
    },
    enabled,
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    refetchOnWindowFocus: false, // Service types don't change often
    refetchOnReconnect: true,
    retry: 2,
    meta: {
      errorMessage: 'Erreur lors du chargement des types de services'
    }
  });

  // Refresh function
  const refresh = async () => {
    return serviceTypesQuery.refetch();
  };

  // Get service type by ID
  const getServiceTypeById = (id: string): ServiceType | undefined => {
    return serviceTypesQuery.data?.find(type => type.id === id);
  };

  // Get service type by business type
  const getServiceTypeByBusinessType = (businessType: string): ServiceType | undefined => {
    return serviceTypesQuery.data?.find(type => type.business_type === businessType);
  };

  // Filter service types
  const filterServiceTypes = (predicate: (type: ServiceType) => boolean): ServiceType[] => {
    return serviceTypesQuery.data?.filter(predicate) || [];
  };

  // Get active service types only
  const getActiveServiceTypes = (): ServiceType[] => {
    return filterServiceTypes(type => type.is_active !== false);
  };

  return {
    // Data
    serviceTypes: serviceTypesQuery.data || [],
    
    // Loading states
    loading: serviceTypesQuery.isLoading,
    refreshing: serviceTypesQuery.isFetching && !serviceTypesQuery.isLoading,
    
    // Error states
    error: serviceTypesQuery.error?.message || null,
    
    // Actions
    refresh,
    
    // Utilities
    getServiceTypeById,
    getServiceTypeByBusinessType,
    filterServiceTypes,
    getActiveServiceTypes,
    
    // Query info
    isStale: serviceTypesQuery.isStale,
    isFetching: serviceTypesQuery.isFetching,
    dataUpdatedAt: serviceTypesQuery.dataUpdatedAt,
  };
};

/**
 * Hook to prefetch service types
 */
export const usePrefetchServiceTypes = () => {
  const queryClient = useQueryClient();
  const serviceTypesService = new ServiceTypesService();

  const prefetchServiceTypes = () => {
    return queryClient.prefetchQuery({
      queryKey: serviceTypesQueryKeys.list(),
      queryFn: () => serviceTypesService.getAll(),
      staleTime: 30 * 60 * 1000, // 30 minutes
    });
  };

  return { prefetchServiceTypes };
};

/**
 * Hook to invalidate service types cache
 */
export const useInvalidateServiceTypes = () => {
  const queryClient = useQueryClient();

  const invalidateServiceTypes = () => {
    return queryClient.invalidateQueries({
      queryKey: serviceTypesQueryKeys.all
    });
  };

  return { invalidateServiceTypes };
};
