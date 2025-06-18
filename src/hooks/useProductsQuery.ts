import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { productService } from '../services/database';
import { queryKeys } from '../providers/QueryProvider';
import { Produit } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache keys for offline storage
const PRODUCTS_CACHE_KEY = 'products_cache';
const PRODUCT_DETAIL_CACHE_KEY = 'product_detail_cache';
const CATEGORIES_CACHE_KEY = 'categories_cache';

interface ProductFilters {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  available?: boolean;
  search?: string;
  sortBy?: 'price_asc' | 'price_desc' | 'name' | 'featured' | 'newest';
}

interface UseProductsOptions {
  merchantId?: string;
  filters?: ProductFilters;
  enabled?: boolean;
}

/**
 * Enhanced hook for product data with React Query
 * Provides caching, offline support, and real-time updates
 */
export const useProductsQuery = (options: UseProductsOptions = {}) => {
  const { merchantId, filters, enabled = true } = options;
  const queryClient = useQueryClient();

  // Main products query
  const productsQuery = useQuery({
    queryKey: queryKeys.products.list(merchantId || '', filters),
    queryFn: async () => {
      if (!merchantId) {
        throw new Error('Merchant ID is required');
      }

      try {
        console.log('🍽️ Fetching products from database...', { merchantId, filters });
        const products = await productService.getByMerchant(merchantId, filters);
        
        // Cache results for offline use
        await AsyncStorage.setItem(
          `${PRODUCTS_CACHE_KEY}_${merchantId}_${JSON.stringify(filters || {})}`,
          JSON.stringify(products)
        );
        
        console.log('✅ Products fetched successfully:', products.length);
        return products;
      } catch (error) {
        console.error('❌ Error fetching products:', error);
        
        // Try to load from cache
        try {
          const cached = await AsyncStorage.getItem(
            `${PRODUCTS_CACHE_KEY}_${merchantId}_${JSON.stringify(filters || {})}`
          );
          if (cached) {
            console.log('📱 Loading products from cache');
            return JSON.parse(cached) as Produit[];
          }
        } catch (cacheError) {
          console.error('Cache error:', cacheError);
        }
        
        throw error;
      }
    },
    enabled: enabled && !!merchantId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 2,
    meta: {
      errorMessage: 'Erreur lors du chargement des produits'
    }
  });

  // Categories query
  const categoriesQuery = useQuery({
    queryKey: queryKeys.products.categories(merchantId || ''),
    queryFn: async () => {
      if (!merchantId) return [];

      try {
        console.log('📂 Fetching categories...', merchantId);
        const categories = await productService.getCategories(merchantId);
        
        // Cache categories
        await AsyncStorage.setItem(
          `${CATEGORIES_CACHE_KEY}_${merchantId}`,
          JSON.stringify(categories)
        );
        
        return categories;
      } catch (error) {
        console.error('❌ Error fetching categories:', error);
        
        // Try cache
        try {
          const cached = await AsyncStorage.getItem(`${CATEGORIES_CACHE_KEY}_${merchantId}`);
          if (cached) {
            return JSON.parse(cached);
          }
        } catch (cacheError) {
          console.error('Cache error:', cacheError);
        }
        
        return [];
      }
    },
    enabled: enabled && !!merchantId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
  });

  // Refresh products
  const refresh = useCallback(async () => {
    console.log('🔄 Refreshing products...');
    await queryClient.invalidateQueries({ 
      queryKey: queryKeys.products.lists() 
    });
    return productsQuery.refetch();
  }, [queryClient, productsQuery]);

  // Get product by ID with caching
  const getProductById = useCallback(async (productId: string): Promise<Produit | null> => {
    try {
      // Check if product is in current list
      const currentProducts = productsQuery.data || [];
      const found = currentProducts.find(p => p.id === productId);
      if (found) {
        return found;
      }

      // Check cache
      try {
        const cached = await AsyncStorage.getItem(`${PRODUCT_DETAIL_CACHE_KEY}_${productId}`);
        if (cached) {
          const product = JSON.parse(cached) as Produit;
          // Update query cache
          queryClient.setQueryData(queryKeys.products.detail(productId), product);
          return product;
        }
      } catch (cacheError) {
        console.error('Cache error:', cacheError);
      }

      // Fetch from database
      const product = await productService.getById(productId);
      if (product) {
        // Cache the result
        await AsyncStorage.setItem(
          `${PRODUCT_DETAIL_CACHE_KEY}_${productId}`,
          JSON.stringify(product)
        );
        // Update query cache
        queryClient.setQueryData(queryKeys.products.detail(productId), product);
      }
      return product;
    } catch (error) {
      console.error('Error getting product by ID:', error);
      return null;
    }
  }, [productsQuery.data, queryClient]);

  // Filter products locally (for immediate feedback)
  const filterProducts = useCallback((localFilters: Partial<ProductFilters>) => {
    const products = productsQuery.data || [];
    return products.filter(product => {
      if (localFilters.category && product.category_id !== localFilters.category && product.categorie !== localFilters.category) {
        return false;
      }
      if (localFilters.minPrice !== undefined && product.prix < localFilters.minPrice) {
        return false;
      }
      if (localFilters.maxPrice !== undefined && product.prix > localFilters.maxPrice) {
        return false;
      }
      if (localFilters.available !== undefined && product.is_disponible !== localFilters.available) {
        return false;
      }
      if (localFilters.search) {
        const searchTerm = localFilters.search.toLowerCase();
        return product.nom.toLowerCase().includes(searchTerm) ||
               (product.description && product.description.toLowerCase().includes(searchTerm));
      }
      return true;
    });
  }, [productsQuery.data]);

  // Search products locally
  const searchProducts = useCallback((query: string) => {
    if (!query.trim()) {
      return productsQuery.data || [];
    }
    return filterProducts({ search: query });
  }, [filterProducts, productsQuery.data]);

  // Get products by category
  const getProductsByCategory = useCallback((categoryId: string) => {
    return filterProducts({ category: categoryId });
  }, [filterProducts]);

  // Get available products
  const getAvailableProducts = useCallback(() => {
    return filterProducts({ available: true });
  }, [filterProducts]);

  // Get featured products
  const getFeaturedProducts = useCallback(() => {
    const products = productsQuery.data || [];
    return products.filter(p => p.is_featured || p.is_recommande);
  }, [productsQuery.data]);

  // Get products on sale
  const getProductsOnSale = useCallback(() => {
    const products = productsQuery.data || [];
    return products.filter(p =>
      (p.prix_reduit && p.prix_reduit < p.prix) ||
      (p.promotional_price && p.promotional_price < p.prix)
    );
  }, [productsQuery.data]);

  // Get popular products (mock implementation)
  const getPopularProducts = useCallback(() => {
    const products = productsQuery.data || [];
    return products
      .filter(p => p.is_disponible)
      .sort((a, b) => ((b.is_featured || b.is_recommande) ? 1 : 0) - ((a.is_featured || a.is_recommande) ? 1 : 0))
      .slice(0, 10);
  }, [productsQuery.data]);

  // Get recommended products (mock implementation)
  const getRecommendedProducts = useCallback(() => {
    const products = productsQuery.data || [];
    return products
      .filter(p => p.is_disponible)
      .sort(() => Math.random() - 0.5)
      .slice(0, 5);
  }, [productsQuery.data]);

  // Get price range
  const getPriceRange = useCallback(() => {
    const products = productsQuery.data || [];
    if (products.length === 0) {
      return { min: 0, max: 0 };
    }
    
    const prices = products.map(p => p.prix);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices)
    };
  }, [productsQuery.data]);

  // Sort products
  const sortProducts = useCallback((products: Produit[], sortBy: ProductFilters['sortBy']) => {
    const sorted = [...products];
    
    switch (sortBy) {
      case 'price_asc':
        return sorted.sort((a, b) => a.prix - b.prix);
      case 'price_desc':
        return sorted.sort((a, b) => b.prix - a.prix);
      case 'name':
        return sorted.sort((a, b) => a.nom.localeCompare(b.nom));
      case 'featured':
        return sorted.sort((a, b) => ((b.is_featured || b.is_recommande) ? 1 : 0) - ((a.is_featured || a.is_recommande) ? 1 : 0));
      case 'newest':
        return sorted; // Already sorted by creation date from API
      default:
        return sorted;
    }
  }, []);

  return {
    // Data
    products: productsQuery.data || [],
    categories: categoriesQuery.data || [],
    
    // Loading states
    loading: productsQuery.isLoading,
    refreshing: productsQuery.isFetching && !productsQuery.isLoading,
    loadingCategories: categoriesQuery.isLoading,
    
    // Error states
    error: productsQuery.error?.message || null,
    categoriesError: categoriesQuery.error?.message || null,
    
    // Actions
    refresh,
    getProductById,
    
    // Filters and utilities
    filterProducts,
    searchProducts,
    getProductsByCategory,
    getAvailableProducts,
    getFeaturedProducts,
    getProductsOnSale,
    getPopularProducts,
    getRecommendedProducts,
    getPriceRange,
    sortProducts,
    
    // Query info
    isStale: productsQuery.isStale,
    isFetching: productsQuery.isFetching,
    dataUpdatedAt: productsQuery.dataUpdatedAt,
  };
};

/**
 * Hook for a single product detail
 */
export const useProductQuery = (productId: string, enabled = true) => {
  const productQuery = useQuery({
    queryKey: queryKeys.products.detail(productId),
    queryFn: async () => {
      console.log('🍽️ Fetching product detail:', productId);
      const product = await productService.getById(productId);
      
      if (product) {
        // Cache for offline use
        await AsyncStorage.setItem(
          `${PRODUCT_DETAIL_CACHE_KEY}_${productId}`,
          JSON.stringify(product)
        );
      }
      
      return product;
    },
    enabled: enabled && !!productId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    retry: 2,
  });

  const refresh = useCallback(async () => {
    return productQuery.refetch();
  }, [productQuery]);

  return {
    product: productQuery.data,
    loading: productQuery.isLoading,
    error: productQuery.error?.message || null,
    refresh,
    isStale: productQuery.isStale,
  };
};
