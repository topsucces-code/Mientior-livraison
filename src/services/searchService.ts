// ===============================================
// SERVICE DE RECHERCHE UNIFIÉ - VERSION SUPABASE OPTIMISÉE
// ===============================================

import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Restaurant } from './restaurantService';
import { Product } from './productService';
import { Shop } from './shopService';
import { Category } from '../types/category';

/**
 * Interface pour les résultats de recherche unifiés
 */
export interface UnifiedSearchResult {
  restaurants: Restaurant[];
  products: Product[];
  shops: Shop[];
  categories: Category[];
  total: number;
  query: string;
  timestamp: number;
}

/**
 * Interface pour les suggestions de recherche
 */
export interface SearchSuggestion {
  id: string;
  text: string;
  type: 'restaurant' | 'product' | 'shop' | 'category' | 'history' | 'popular';
  category?: string;
  icon?: string;
  metadata?: any;
}

/**
 * Interface pour les filtres de recherche avancés
 */
export interface AdvancedSearchFilters {
  // Filtres généraux
  location?: { latitude: number; longitude: number };
  radius_km?: number;
  
  // Filtres de prix
  min_price?: number;
  max_price?: number;
  
  // Filtres de qualité
  min_rating?: number;
  max_delivery_fee?: number;
  max_delivery_time?: number;
  
  // Filtres de disponibilité
  is_open?: boolean;
  is_verified?: boolean;
  is_available?: boolean;
  
  // Filtres de catégorie
  categories?: string[];
  business_types?: string[];
  
  // Filtres spéciaux
  has_promotion?: boolean;
  is_featured?: boolean;
  
  // Tri et pagination
  sort_by?: 'relevance' | 'rating' | 'distance' | 'price' | 'delivery_time' | 'popularity';
  sort_order?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

/**
 * Constantes pour le service de recherche
 */
const SEARCH_CONSTANTS = {
  MIN_QUERY_LENGTH: 2,
  MAX_QUERY_LENGTH: 100,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  SUGGESTION_LIMIT: 5,
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
  HISTORY_MAX_ITEMS: 20,
  DEBOUNCE_DELAY: 300,
} as const;

/**
 * Service de recherche unifié optimisé pour Supabase
 */
class SearchService {
  private static instance: SearchService;
  private searchCache = new Map<string, UnifiedSearchResult>();
  private suggestionCache = new Map<string, SearchSuggestion[]>();

  static getInstance(): SearchService {
    if (!SearchService.instance) {
      SearchService.instance = new SearchService();
    }
    return SearchService.instance;
  }

  /**
   * Recherche unifiée avec full-text search optimisé
   */
  async searchAll(query: string, filters?: AdvancedSearchFilters): Promise<UnifiedSearchResult> {
    try {
      // Validation de la requête
      if (!query || query.trim().length < SEARCH_CONSTANTS.MIN_QUERY_LENGTH) {
        return this.getEmptyResult(query);
      }

      const searchTerm = query.trim().substring(0, SEARCH_CONSTANTS.MAX_QUERY_LENGTH);
      const cacheKey = this.getCacheKey(searchTerm, filters);

      // Vérifier le cache
      const cached = this.searchCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < SEARCH_CONSTANTS.CACHE_DURATION) {
        console.log('🎯 Using cached search results for:', searchTerm);
        return cached;
      }

      console.log('🔍 Performing unified search for:', searchTerm);

      if (!supabase) {
        throw new Error('Supabase client not available');
      }

      const limit = Math.min(filters?.limit || SEARCH_CONSTANTS.DEFAULT_LIMIT, SEARCH_CONSTANTS.MAX_LIMIT);
      const offset = filters?.offset || 0;

      // Recherche parallèle optimisée avec gestion d'erreur
      const [restaurantsResult, productsResult, shopsResult, categoriesResult] = await Promise.allSettled([
        this.searchRestaurants(searchTerm, filters, limit, offset),
        this.searchProducts(searchTerm, filters, limit, offset),
        this.searchShops(searchTerm, filters, limit, offset),
        this.searchCategories(searchTerm, limit)
      ]);

      // Traitement des résultats avec gestion d'erreur
      const restaurants = restaurantsResult.status === 'fulfilled' ? restaurantsResult.value : [];
      const products = productsResult.status === 'fulfilled' ? productsResult.value : [];
      const shops = shopsResult.status === 'fulfilled' ? shopsResult.value : [];
      const categories = categoriesResult.status === 'fulfilled' ? categoriesResult.value : [];

      const result: UnifiedSearchResult = {
        restaurants,
        products,
        shops,
        categories,
        total: restaurants.length + products.length + shops.length + categories.length,
        query: searchTerm,
        timestamp: Date.now()
      };

      // Mettre en cache
      this.searchCache.set(cacheKey, result);

      console.log(`✅ Search completed: ${result.total} total results`);
      return result;

    } catch (error) {
      console.error('❌ Error in unified search:', error);
      return this.getEmptyResult(query);
    }
  }

  /**
   * Recherche de restaurants optimisée
   */
  private async searchRestaurants(
    query: string, 
    filters?: AdvancedSearchFilters, 
    limit: number = 20, 
    offset: number = 0
  ): Promise<Restaurant[]> {
    try {
      let queryBuilder = supabase!
        .from('restaurants_simple_view')
        .select(`
          user_id,
          business_name,
          business_type,
          description,
          address,
          phone,
          email,
          is_verified,
          is_available,
          delivery_fee,
          rating,
          logo_url,
          cover_image_url,
          estimated_delivery_time,
          distance,
          total_orders
        `)
        .or(`business_name.ilike.%${query}%,description.ilike.%${query}%`)
        .eq('is_verified', true);

      // Appliquer les filtres
      if (filters?.is_open !== undefined) {
        queryBuilder = queryBuilder.eq('is_open', filters.is_open);
      }

      if (filters?.min_rating) {
        queryBuilder = queryBuilder.gte('rating', filters.min_rating);
      }

      if (filters?.max_delivery_fee) {
        queryBuilder = queryBuilder.lte('delivery_fee', filters.max_delivery_fee);
      }

      if (filters?.business_types?.length) {
        queryBuilder = queryBuilder.in('business_type', filters.business_types);
      }

      // Tri
      const sortBy = filters?.sort_by || 'relevance';
      switch (sortBy) {
        case 'rating':
          queryBuilder = queryBuilder.order('rating', { ascending: filters?.sort_order === 'asc' });
          break;
        case 'distance':
          queryBuilder = queryBuilder.order('distance', { ascending: true });
          break;
        case 'delivery_time':
          queryBuilder = queryBuilder.order('estimated_delivery_time', { ascending: true });
          break;
        case 'popularity':
          queryBuilder = queryBuilder.order('total_orders', { ascending: false });
          break;
        default:
          queryBuilder = queryBuilder.order('rating', { ascending: false });
      }

      queryBuilder = queryBuilder.range(offset, offset + limit - 1);

      const { data, error } = await queryBuilder;

      if (error) {
        console.error('❌ Error searching restaurants:', error);
        return [];
      }

      return (data || []).map(this.transformRestaurantData);

    } catch (error) {
      console.error('❌ Error in searchRestaurants:', error);
      return [];
    }
  }

  /**
   * Recherche de produits optimisée
   */
  private async searchProducts(
    query: string, 
    filters?: AdvancedSearchFilters, 
    limit: number = 20, 
    offset: number = 0
  ): Promise<Product[]> {
    try {
      let queryBuilder = supabase!
        .from('products')
        .select(`
          id,
          name,
          description,
          price,
          promotional_price,
          images,
          is_available,
          is_featured,
          preparation_time_minutes,
          tags,
          created_at,
          updated_at,
          category:categories!category_id(
            id,
            name,
            icon_name,
            color
          ),
          merchant:merchant_profiles!merchant_id(
            user_id,
            business_name,
            logo_url,
            is_open,
            is_verified,
            rating
          )
        `)
        .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
        .eq('is_available', true);

      // Appliquer les filtres
      if (filters?.min_price !== undefined) {
        queryBuilder = queryBuilder.gte('price', filters.min_price);
      }

      if (filters?.max_price !== undefined) {
        queryBuilder = queryBuilder.lte('price', filters.max_price);
      }

      if (filters?.is_featured) {
        queryBuilder = queryBuilder.eq('is_featured', true);
      }

      if (filters?.max_delivery_time) {
        queryBuilder = queryBuilder.lte('preparation_time_minutes', filters.max_delivery_time);
      }

      if (filters?.categories?.length) {
        queryBuilder = queryBuilder.in('category_id', filters.categories);
      }

      // Tri
      const sortBy = filters?.sort_by || 'relevance';
      switch (sortBy) {
        case 'price':
          queryBuilder = queryBuilder.order('price', { ascending: filters?.sort_order === 'asc' });
          break;
        case 'rating':
          // Correct syntax for ordering by referenced table column
          queryBuilder = queryBuilder.order('rating', {
            ascending: false,
            referencedTable: 'merchant'
          });
          break;
        case 'delivery_time':
          queryBuilder = queryBuilder.order('preparation_time_minutes', { ascending: true });
          break;
        default:
          queryBuilder = queryBuilder.order('name', { ascending: true });
      }

      queryBuilder = queryBuilder.range(offset, offset + limit - 1);

      const { data, error } = await queryBuilder;

      if (error) {
        console.error('❌ Error searching products:', error);
        return [];
      }

      return (data || []).map(this.transformProductData);

    } catch (error) {
      console.error('❌ Error in searchProducts:', error);
      return [];
    }
  }

  /**
   * Recherche de boutiques optimisée
   */
  private async searchShops(
    query: string, 
    filters?: AdvancedSearchFilters, 
    limit: number = 20, 
    offset: number = 0
  ): Promise<Shop[]> {
    try {
      // Utiliser la même table que les restaurants car les boutiques sont des merchant_profiles
      let queryBuilder = supabase!
        .from('merchant_profiles')
        .select(`
          user_id,
          business_name,
          business_type,
          description,
          address,
          phone,
          email,
          is_verified,
          is_open,
          delivery_fee,
          rating,
          logo_url,
          cover_image_url,
          total_orders
        `)
        .or(`business_name.ilike.%${query}%,description.ilike.%${query}%`)
        .eq('is_verified', true)
        .neq('business_type', 'restaurant'); // Exclure les restaurants

      // Appliquer les filtres similaires aux restaurants
      if (filters?.is_open !== undefined) {
        queryBuilder = queryBuilder.eq('is_open', filters.is_open);
      }

      if (filters?.min_rating) {
        queryBuilder = queryBuilder.gte('rating', filters.min_rating);
      }

      if (filters?.business_types?.length) {
        queryBuilder = queryBuilder.in('business_type', filters.business_types);
      }

      queryBuilder = queryBuilder
        .order('rating', { ascending: false })
        .range(offset, offset + limit - 1);

      const { data, error } = await queryBuilder;

      if (error) {
        console.error('❌ Error searching shops:', error);
        return [];
      }

      return (data || []).map(this.transformShopData);

    } catch (error) {
      console.error('❌ Error in searchShops:', error);
      return [];
    }
  }

  /**
   * Recherche de catégories optimisée
   */
  private async searchCategories(query: string, limit: number = 10): Promise<Category[]> {
    try {
      const { data, error } = await supabase!
        .from('categories')
        .select(`
          id,
          name,
          description,
          icon_name,
          color,
          is_active,
          sort_order
        `)
        .ilike('name', `%${query}%`)
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .limit(limit);

      if (error) {
        console.error('❌ Error searching categories:', error);
        return [];
      }

      return (data || []).map(this.transformCategoryData);

    } catch (error) {
      console.error('❌ Error in searchCategories:', error);
      return [];
    }
  }

  /**
   * Obtenir des suggestions de recherche en temps réel
   */
  async getSuggestions(query: string, limit: number = SEARCH_CONSTANTS.SUGGESTION_LIMIT): Promise<SearchSuggestion[]> {
    try {
      if (!query || query.trim().length < 2) {
        return await this.getPopularSuggestions(limit);
      }

      const searchTerm = query.trim();
      const cacheKey = `suggestions_${searchTerm}_${limit}`;

      // Vérifier le cache
      const cached = this.suggestionCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      if (!supabase) {
        return [];
      }

      // Recherche parallèle de suggestions
      const [restaurantSuggestions, productSuggestions, categorySuggestions] = await Promise.allSettled([
        supabase
          .from('restaurants_simple_view')
          .select('business_name')
          .ilike('business_name', `%${searchTerm}%`)
          .eq('is_verified', true)
          .limit(Math.ceil(limit / 3)),

        supabase
          .from('products')
          .select('name')
          .ilike('name', `%${searchTerm}%`)
          .eq('is_available', true)
          .limit(Math.ceil(limit / 3)),

        supabase
          .from('categories')
          .select('name, icon_name')
          .ilike('name', `%${searchTerm}%`)
          .eq('is_active', true)
          .limit(Math.ceil(limit / 3))
      ]);

      const suggestions: SearchSuggestion[] = [];

      // Traiter les suggestions de restaurants
      if (restaurantSuggestions.status === 'fulfilled' && restaurantSuggestions.value.data) {
        restaurantSuggestions.value.data.forEach((item, index) => {
          suggestions.push({
            id: `restaurant_${index}`,
            text: item.business_name,
            type: 'restaurant',
            icon: 'restaurant-outline'
          });
        });
      }

      // Traiter les suggestions de produits
      if (productSuggestions.status === 'fulfilled' && productSuggestions.value.data) {
        productSuggestions.value.data.forEach((item, index) => {
          suggestions.push({
            id: `product_${index}`,
            text: item.name,
            type: 'product',
            icon: 'fast-food-outline'
          });
        });
      }

      // Traiter les suggestions de catégories
      if (categorySuggestions.status === 'fulfilled' && categorySuggestions.value.data) {
        categorySuggestions.value.data.forEach((item, index) => {
          suggestions.push({
            id: `category_${index}`,
            text: item.name,
            type: 'category',
            icon: item.icon_name || 'grid-outline'
          });
        });
      }

      // Limiter et mettre en cache
      const limitedSuggestions = suggestions.slice(0, limit);
      this.suggestionCache.set(cacheKey, limitedSuggestions);

      return limitedSuggestions;

    } catch (error) {
      console.error('❌ Error getting suggestions:', error);
      return [];
    }
  }

  /**
   * Obtenir des suggestions populaires
   */
  private async getPopularSuggestions(limit: number): Promise<SearchSuggestion[]> {
    try {
      // Récupérer l'historique de recherche
      const history = await this.getSearchHistory();
      const historySuggestions = history.slice(0, Math.ceil(limit / 2)).map((item, index) => ({
        id: `history_${index}`,
        text: item,
        type: 'history' as const,
        icon: 'time-outline'
      }));

      // Ajouter des suggestions populaires prédéfinies
      const popularSuggestions: SearchSuggestion[] = [
        { id: 'popular_1', text: 'Restaurants africains', type: 'popular', icon: 'restaurant-outline' },
        { id: 'popular_2', text: 'Plats traditionnels', type: 'popular', icon: 'fast-food-outline' },
        { id: 'popular_3', text: 'Cuisine sénégalaise', type: 'popular', icon: 'restaurant-outline' },
        { id: 'popular_4', text: 'Street food', type: 'popular', icon: 'fast-food-outline' },
        { id: 'popular_5', text: 'Boissons locales', type: 'popular', icon: 'wine-outline' },
        { id: 'popular_6', text: 'Desserts', type: 'popular', icon: 'ice-cream-outline' }
      ];

      const remainingSlots = limit - historySuggestions.length;
      const selectedPopular = popularSuggestions.slice(0, remainingSlots);

      return [...historySuggestions, ...selectedPopular];

    } catch (error) {
      console.error('❌ Error getting popular suggestions:', error);
      return [];
    }
  }

  /**
   * Gestion de l'historique de recherche
   */
  async saveToHistory(query: string): Promise<void> {
    try {
      if (!query.trim()) return;

      const history = await this.getSearchHistory();
      const newHistory = [query, ...history.filter(item => item !== query)]
        .slice(0, SEARCH_CONSTANTS.HISTORY_MAX_ITEMS);

      await AsyncStorage.setItem('search_history', JSON.stringify(newHistory));
    } catch (error) {
      console.error('❌ Error saving search history:', error);
    }
  }

  async getSearchHistory(): Promise<string[]> {
    try {
      const history = await AsyncStorage.getItem('search_history');
      return history ? JSON.parse(history) : [];
    } catch (error) {
      console.error('❌ Error getting search history:', error);
      return [];
    }
  }

  async clearSearchHistory(): Promise<void> {
    try {
      await AsyncStorage.removeItem('search_history');
    } catch (error) {
      console.error('❌ Error clearing search history:', error);
    }
  }

  async removeFromHistory(searchTerm: string): Promise<void> {
    try {
      const history = await this.getSearchHistory();
      const updatedHistory = history.filter(item => item !== searchTerm);
      await AsyncStorage.setItem('search_history', JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('❌ Error removing item from search history:', error);
    }
  }

  /**
   * Méthodes utilitaires
   */
  private getEmptyResult(query: string): UnifiedSearchResult {
    return {
      restaurants: [],
      products: [],
      shops: [],
      categories: [],
      total: 0,
      query,
      timestamp: Date.now()
    };
  }

  private getCacheKey(query: string, filters?: AdvancedSearchFilters): string {
    return `search_${query}_${JSON.stringify(filters || {})}`;
  }

  /**
   * Méthodes de transformation des données
   */
  private transformRestaurantData(data: any): Restaurant {
    return {
      id: data.user_id,
      user_id: data.user_id,
      business_name: data.business_name || 'Restaurant',
      business_type: data.business_type || 'restaurant',
      description: data.description || 'Restaurant africain authentique',
      logo_url: data.logo_url,
      cover_image_url: data.cover_image_url || data.logo_url,
      address: data.address || '',
      coordinates: undefined,
      phone: data.phone,
      email: data.email,
      is_verified: data.is_verified || false,
      is_open: data.is_available !== false,
      opening_hours: {},
      average_preparation_time: 30,
      minimum_order_amount: 1000,
      delivery_fee: data.delivery_fee || 500,
      delivery_radius_km: 10,
      rating: data.rating || 4.0,
      total_orders: data.total_orders || 0,
      distance: data.distance || 0,
      estimated_delivery_time: data.estimated_delivery_time || 30,
      is_available: data.is_available !== false,
      created_at: data.created_at || new Date().toISOString(),
      updated_at: data.updated_at || new Date().toISOString()
    };
  }

  private transformProductData(data: any): Product {
    return {
      id: data.id,
      name: data.name,
      description: data.description || '',
      price: data.price || 0,
      promotional_price: data.promotional_price,
      currency: 'XOF',
      image_url: data.images?.[0] || data.image_url,
      images: data.images || [],
      category_id: data.category_id,
      category_name: data.category?.name,
      merchant_id: data.merchant_id,
      merchant_name: data.merchant?.business_name,
      merchant_logo: data.merchant?.logo_url,
      merchant_is_open: data.merchant?.is_open,
      merchant_is_verified: data.merchant?.is_verified,
      is_available: data.is_available || false,
      is_featured: data.is_featured || false,
      preparation_time: data.preparation_time_minutes || 30,
      tags: data.tags || [],
      rating: data.merchant?.rating || 4.0,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  }

  private transformShopData(data: any): Shop {
    return {
      id: data.user_id,
      business_name: data.business_name || 'Boutique',
      business_type: data.business_type || 'boutique',
      description: data.description || 'Boutique africaine',
      logo_url: data.logo_url,
      cover_image_url: data.cover_image_url || data.logo_url,
      address: data.address || '',
      phone: data.phone,
      email: data.email,
      is_verified: data.is_verified || false,
      is_open: data.is_open !== false,
      rating: data.rating || 4.0,
      delivery_fee: data.delivery_fee || 500,
      total_orders: data.total_orders || 0,
      created_at: data.created_at || new Date().toISOString(),
      updated_at: data.updated_at || new Date().toISOString()
    };
  }

  private transformCategoryData(data: any): Category {
    return {
      id: data.id,
      name: data.name,
      description: data.description || '',
      icon_name: data.icon_name || 'grid-outline',
      color: data.color || '#0DCAA8',
      is_active: data.is_active !== false,
      sort_order: data.sort_order || 0
    };
  }

  /**
   * Nettoyage du cache
   */
  clearCache(): void {
    this.searchCache.clear();
    this.suggestionCache.clear();
  }
}

// Export de l'instance singleton
export const searchService = SearchService.getInstance();
export default searchService;
