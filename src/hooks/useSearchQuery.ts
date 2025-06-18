// ===============================================
// HOOKS REACT QUERY POUR LA RECHERCHE - VERSION OPTIMISÉE
// ===============================================

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  searchService, 
  UnifiedSearchResult, 
  SearchSuggestion, 
  AdvancedSearchFilters 
} from '../services/searchService';
import { Restaurant } from '../services/restaurantService';
import { Product } from '../services/productService';
import { Shop } from '../services/shopService';
import { Category } from '../types/category';

/**
 * Clés de requête pour React Query
 */
export const searchQueryKeys = {
  all: ['search'] as const,
  unified: (query: string, filters?: AdvancedSearchFilters) => 
    ['search', 'unified', query, filters] as const,
  suggestions: (query: string, limit?: number) => 
    ['search', 'suggestions', query, limit] as const,
  history: () => ['search', 'history'] as const,
  restaurants: (query: string, filters?: AdvancedSearchFilters) => 
    ['search', 'restaurants', query, filters] as const,
  products: (query: string, filters?: AdvancedSearchFilters) => 
    ['search', 'products', query, filters] as const,
  shops: (query: string, filters?: AdvancedSearchFilters) => 
    ['search', 'shops', query, filters] as const,
  categories: (query: string) => 
    ['search', 'categories', query] as const,
};

/**
 * Configuration par défaut pour les requêtes de recherche
 */
const DEFAULT_SEARCH_CONFIG = {
  staleTime: 3 * 60 * 1000, // 3 minutes
  gcTime: 10 * 60 * 1000, // 10 minutes
  retry: 2,
  retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
};

/**
 * Hook principal pour la recherche unifiée
 */
export const useUnifiedSearch = (
  query: string, 
  filters?: AdvancedSearchFilters,
  options?: {
    enabled?: boolean;
    debounceMs?: number;
  }
) => {
  const queryClient = useQueryClient();

  // Recherche unifiée avec cache optimisé
  const searchQuery = useQuery({
    queryKey: searchQueryKeys.unified(query, filters),
    queryFn: async (): Promise<UnifiedSearchResult> => {
      console.log('🔍 Executing unified search for:', query);
      return await searchService.searchAll(query, filters);
    },
    enabled: (options?.enabled !== false) && query.trim().length >= 2,
    ...DEFAULT_SEARCH_CONFIG,
    staleTime: 2 * 60 * 1000, // 2 minutes pour la recherche active
  });

  // Mutation pour sauvegarder dans l'historique
  const saveToHistoryMutation = useMutation({
    mutationFn: async (searchQuery: string) => {
      await searchService.saveToHistory(searchQuery);
      // Invalider le cache de l'historique
      queryClient.invalidateQueries({ queryKey: searchQueryKeys.history() });
    },
    onError: (error) => {
      console.error('❌ Error saving to search history:', error);
    }
  });

  // Fonction pour effectuer une recherche et sauvegarder dans l'historique
  const performSearch = useCallback(async (searchQuery: string) => {
    if (searchQuery.trim()) {
      await saveToHistoryMutation.mutateAsync(searchQuery);
    }
  }, [saveToHistoryMutation]);

  // Fonction pour invalider le cache de recherche
  const invalidateSearch = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: searchQueryKeys.all });
  }, [queryClient]);

  // Fonction pour précharger une recherche
  const prefetchSearch = useCallback(async (searchQuery: string, searchFilters?: AdvancedSearchFilters) => {
    await queryClient.prefetchQuery({
      queryKey: searchQueryKeys.unified(searchQuery, searchFilters),
      queryFn: () => searchService.searchAll(searchQuery, searchFilters),
      ...DEFAULT_SEARCH_CONFIG,
    });
  }, [queryClient]);

  return {
    // Données de recherche
    data: searchQuery.data,
    restaurants: searchQuery.data?.restaurants || [],
    products: searchQuery.data?.products || [],
    shops: searchQuery.data?.shops || [],
    categories: searchQuery.data?.categories || [],
    total: searchQuery.data?.total || 0,

    // États de chargement
    isLoading: searchQuery.isLoading,
    isFetching: searchQuery.isFetching,
    isError: searchQuery.isError,
    error: searchQuery.error,

    // Fonctions utilitaires
    refetch: searchQuery.refetch,
    performSearch,
    invalidateSearch,
    prefetchSearch,

    // Métadonnées
    query: searchQuery.data?.query || query,
    timestamp: searchQuery.data?.timestamp,
  };
};

/**
 * Hook pour les suggestions de recherche en temps réel
 */
export const useSearchSuggestions = (
  query: string,
  options?: {
    enabled?: boolean;
    limit?: number;
  }
) => {
  const limit = options?.limit || 5;

  const suggestionsQuery = useQuery({
    queryKey: searchQueryKeys.suggestions(query, limit),
    queryFn: async (): Promise<SearchSuggestion[]> => {
      return await searchService.getSuggestions(query, limit);
    },
    enabled: (options?.enabled !== false),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 1,
  });

  return {
    suggestions: suggestionsQuery.data || [],
    isLoading: suggestionsQuery.isLoading,
    isFetching: suggestionsQuery.isFetching,
    isError: suggestionsQuery.isError,
    error: suggestionsQuery.error,
    refetch: suggestionsQuery.refetch,
  };
};

/**
 * Hook pour l'historique de recherche
 */
export const useSearchHistory = () => {
  const queryClient = useQueryClient();

  const historyQuery = useQuery({
    queryKey: searchQueryKeys.history(),
    queryFn: async (): Promise<string[]> => {
      return await searchService.getSearchHistory();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });

  const clearHistoryMutation = useMutation({
    mutationFn: async () => {
      await searchService.clearSearchHistory();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: searchQueryKeys.history() });
    },
    onError: (error) => {
      console.error('❌ Error clearing search history:', error);
    }
  });

  const removeFromHistoryMutation = useMutation({
    mutationFn: async (searchTerm: string) => {
      await searchService.removeFromHistory(searchTerm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: searchQueryKeys.history() });
    },
    onError: (error) => {
      console.error('❌ Error removing item from search history:', error);
    }
  });

  return {
    history: historyQuery.data || [],
    isLoading: historyQuery.isLoading,
    isError: historyQuery.isError,
    error: historyQuery.error,
    refetch: historyQuery.refetch,
    clearHistory: clearHistoryMutation.mutate,
    isClearingHistory: clearHistoryMutation.isPending,
    removeFromHistory: removeFromHistoryMutation.mutate,
    isRemovingFromHistory: removeFromHistoryMutation.isPending,
  };
};

/**
 * Hook pour la recherche de restaurants uniquement
 */
export const useRestaurantSearch = (
  query: string,
  filters?: AdvancedSearchFilters,
  enabled: boolean = true
) => {
  const searchQuery = useQuery({
    queryKey: searchQueryKeys.restaurants(query, filters),
    queryFn: async (): Promise<Restaurant[]> => {
      const result = await searchService.searchAll(query, filters);
      return result.restaurants;
    },
    enabled: enabled && query.trim().length >= 2,
    ...DEFAULT_SEARCH_CONFIG,
  });

  return {
    restaurants: searchQuery.data || [],
    isLoading: searchQuery.isLoading,
    isFetching: searchQuery.isFetching,
    isError: searchQuery.isError,
    error: searchQuery.error,
    refetch: searchQuery.refetch,
  };
};

/**
 * Hook pour la recherche de produits uniquement
 */
export const useProductSearch = (
  query: string,
  filters?: AdvancedSearchFilters,
  enabled: boolean = true
) => {
  const searchQuery = useQuery({
    queryKey: searchQueryKeys.products(query, filters),
    queryFn: async (): Promise<Product[]> => {
      const result = await searchService.searchAll(query, filters);
      return result.products;
    },
    enabled: enabled && query.trim().length >= 2,
    ...DEFAULT_SEARCH_CONFIG,
  });

  return {
    products: searchQuery.data || [],
    isLoading: searchQuery.isLoading,
    isFetching: searchQuery.isFetching,
    isError: searchQuery.isError,
    error: searchQuery.error,
    refetch: searchQuery.refetch,
  };
};

/**
 * Hook pour la recherche de boutiques uniquement
 */
export const useShopSearch = (
  query: string,
  filters?: AdvancedSearchFilters,
  enabled: boolean = true
) => {
  const searchQuery = useQuery({
    queryKey: searchQueryKeys.shops(query, filters),
    queryFn: async (): Promise<Shop[]> => {
      const result = await searchService.searchAll(query, filters);
      return result.shops;
    },
    enabled: enabled && query.trim().length >= 2,
    ...DEFAULT_SEARCH_CONFIG,
  });

  return {
    shops: searchQuery.data || [],
    isLoading: searchQuery.isLoading,
    isFetching: searchQuery.isFetching,
    isError: searchQuery.isError,
    error: searchQuery.error,
    refetch: searchQuery.refetch,
  };
};

/**
 * Hook pour la recherche de catégories uniquement
 */
export const useCategorySearch = (
  query: string,
  enabled: boolean = true
) => {
  const searchQuery = useQuery({
    queryKey: searchQueryKeys.categories(query),
    queryFn: async (): Promise<Category[]> => {
      const result = await searchService.searchAll(query);
      return result.categories;
    },
    enabled: enabled && query.trim().length >= 2,
    ...DEFAULT_SEARCH_CONFIG,
  });

  return {
    categories: searchQuery.data || [],
    isLoading: searchQuery.isLoading,
    isFetching: searchQuery.isFetching,
    isError: searchQuery.isError,
    error: searchQuery.error,
    refetch: searchQuery.refetch,
  };
};

/**
 * Hook pour les suggestions populaires basées sur les données Supabase
 */
export const usePopularSuggestions = (limit: number = 6) => {
  const suggestionsQuery = useQuery({
    queryKey: ['search', 'popular-suggestions', limit],
    queryFn: async (): Promise<string[]> => {
      try {
        // Récupérer les catégories populaires et les restaurants les mieux notés
        const [categoriesResult, restaurantsResult] = await Promise.allSettled([
          searchService.searchAll('', { limit: 3, sort_by: 'popularity' }),
          searchService.searchAll('restaurant', { limit: 3, min_rating: 4.0, sort_by: 'rating' })
        ]);

        const suggestions: string[] = [];

        // Ajouter des suggestions basées sur les catégories
        if (categoriesResult.status === 'fulfilled' && categoriesResult.value.categories.length > 0) {
          categoriesResult.value.categories.forEach(category => {
            suggestions.push(category.name);
          });
        }

        // Ajouter des suggestions basées sur les restaurants populaires
        if (restaurantsResult.status === 'fulfilled' && restaurantsResult.value.restaurants.length > 0) {
          restaurantsResult.value.restaurants.forEach(restaurant => {
            if (restaurant.business_name) {
              suggestions.push(restaurant.business_name);
            }
          });
        }

        // Ajouter des suggestions génériques si pas assez de données
        const genericSuggestions = [
          'Restaurants africains',
          'Plats traditionnels',
          'Cuisine sénégalaise',
          'Street food',
          'Boissons locales',
          'Desserts'
        ];

        // Compléter avec des suggestions génériques si nécessaire
        const remainingSlots = limit - suggestions.length;
        if (remainingSlots > 0) {
          suggestions.push(...genericSuggestions.slice(0, remainingSlots));
        }

        return suggestions.slice(0, limit);
      } catch (error) {
        console.error('❌ Error fetching popular suggestions:', error);
        // Retourner des suggestions génériques en cas d'erreur
        return [
          'Restaurants africains',
          'Plats traditionnels',
          'Cuisine sénégalaise',
          'Street food',
          'Boissons locales',
          'Desserts'
        ].slice(0, limit);
      }
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 1,
  });

  return {
    popularSuggestions: suggestionsQuery.data || [],
    isLoading: suggestionsQuery.isLoading,
    isError: suggestionsQuery.isError,
    error: suggestionsQuery.error,
    refetch: suggestionsQuery.refetch,
  };
};

/**
 * Hook pour les catégories populaires avec compteurs
 */
export const usePopularCategories = (limit: number = 6) => {
  const categoriesQuery = useQuery({
    queryKey: ['search', 'popular-categories', limit],
    queryFn: async () => {
      try {
        // Récupérer les catégories avec des compteurs approximatifs
        const result = await searchService.searchAll('', { limit: 20 });

        // Grouper par type de business et compter
        const categoryStats = new Map<string, { count: number; image?: string }>();

        result.restaurants.forEach(restaurant => {
          const type = restaurant.business_type || 'restaurant';
          const current = categoryStats.get(type) || { count: 0 };
          categoryStats.set(type, { count: current.count + 1 });
        });

        result.shops.forEach(shop => {
          const type = shop.business_type || 'boutique';
          const current = categoryStats.get(type) || { count: 0 };
          categoryStats.set(type, { count: current.count + 1 });
        });

        // Convertir en format attendu
        const categories = Array.from(categoryStats.entries()).map(([name, stats], index) => ({
          id: `category_${index}`,
          name: name.charAt(0).toUpperCase() + name.slice(1),
          count: `${stats.count} établissements`,
          image: getCategoryImage(name)
        }));

        return categories.slice(0, limit);
      } catch (error) {
        console.error('❌ Error fetching popular categories:', error);
        return [];
      }
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    retry: 1,
  });

  return {
    categories: categoriesQuery.data || [],
    isLoading: categoriesQuery.isLoading,
    isError: categoriesQuery.isError,
    error: categoriesQuery.error,
    refetch: categoriesQuery.refetch,
  };
};

/**
 * Fonction utilitaire pour obtenir l'image d'une catégorie
 */
function getCategoryImage(categoryName: string): string {
  const imageMap: Record<string, string> = {
    restaurant: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=300&h=200&fit=crop',
    boutique: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&h=200&fit=crop',
    épicerie: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=200&fit=crop',
    pharmacie: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=300&h=200&fit=crop',
    boulangerie: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&h=200&fit=crop',
    coiffure: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=300&h=200&fit=crop'
  };

  return imageMap[categoryName.toLowerCase()] ||
         'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=200&fit=crop';
}

/**
 * Hook utilitaire pour gérer le cache de recherche
 */
export const useSearchCache = () => {
  const queryClient = useQueryClient();

  const clearSearchCache = useCallback(() => {
    queryClient.removeQueries({ queryKey: searchQueryKeys.all });
    searchService.clearCache();
  }, [queryClient]);

  const prefetchPopularSearches = useCallback(async () => {
    const popularQueries = [
      'restaurant africain',
      'plats traditionnels',
      'cuisine sénégalaise',
      'street food',
      'boissons locales'
    ];

    await Promise.all(
      popularQueries.map(query =>
        queryClient.prefetchQuery({
          queryKey: searchQueryKeys.unified(query),
          queryFn: () => searchService.searchAll(query),
          ...DEFAULT_SEARCH_CONFIG,
        })
      )
    );
  }, [queryClient]);

  return {
    clearSearchCache,
    prefetchPopularSearches,
  };
};
