// ===============================================
// SERVICE POUR LA GESTION DES PRODUITS/PLATS - VERSION SUPABASE OPTIMISÉE
// ===============================================

import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Interface pour un produit/plat - Alignée avec le schéma Supabase
 */
export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  promotional_price?: number;
  currency: string;
  image_url?: string;
  images?: string[];
  category_id?: string;
  category_name?: string;
  merchant_id: string;
  merchant_name?: string;
  merchant_logo?: string;
  merchant_is_open?: boolean;
  merchant_is_verified?: boolean;
  is_available: boolean;
  is_featured?: boolean;
  preparation_time?: number;
  sku?: string;
  inventory_count?: number;
  track_inventory?: boolean;
  weight_grams?: number;
  allergens?: string[];
  nutritional_info?: {
    calories?: number;
    proteins?: number;
    carbs?: number;
    fats?: number;
  };
  tags?: string[];
  rating?: number;
  reviews_count?: number;
  discount_percentage?: number;
  sort_order?: number;
  created_at: string;
  updated_at: string;
}

/**
 * Interface pour les filtres de recherche de produits - Version étendue
 */
export interface ProductFilters {
  category_id?: string;
  merchant_id?: string;
  min_price?: number;
  max_price?: number;
  is_available?: boolean;
  is_featured?: boolean;
  has_discount?: boolean;
  max_preparation_time?: number;
  allergen_free?: string[];
  tags?: string[];
  in_stock?: boolean;
  merchant_is_open?: boolean;
  merchant_is_verified?: boolean;
  sort_by?: 'name' | 'price' | 'rating' | 'created_at' | 'preparation_time' | 'popularity';
  sort_order?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

/**
 * Interface pour les résultats de recherche paginés
 */
export interface ProductSearchResult {
  products: Product[];
  total_count: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_more: boolean;
}

/**
 * Constantes pour le service produits
 */
export const PRODUCT_CONSTANTS = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  SEARCH_MIN_LENGTH: 2,
  DEFAULT_CURRENCY: 'XOF',
  DEFAULT_PREPARATION_TIME: 30,
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
  POPULAR_CACHE_DURATION: 15 * 60 * 1000, // 15 minutes
} as const;

/**
 * Service de gestion des produits/plats - Version Supabase optimisée
 */
class ProductService {
  private static instance: ProductService;

  static getInstance(): ProductService {
    if (!ProductService.instance) {
      ProductService.instance = new ProductService();
    }
    return ProductService.instance;
  }

  /**
   * Vérifier la disponibilité de Supabase
   */
  private isSupabaseAvailable(): boolean {
    if (!supabase) {
      console.error('❌ ProductService: Supabase client not available');
      return false;
    }
    return true;
  }

  /**
   * Rechercher des produits avec recherche full-text optimisée
   */
  async searchProducts(query: string, filters?: ProductFilters): Promise<Product[]> {
    try {
      if (!query || query.trim().length < PRODUCT_CONSTANTS.SEARCH_MIN_LENGTH) {
        return [];
      }

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const searchTerm = query.trim();
      console.log('🍽️ ProductService: Searching products for:', searchTerm, 'with filters:', filters);

      // Construire la requête Supabase optimisée
      let query_builder = supabase!
        .from('products')
        .select(`
          id,
          name,
          description,
          price,
          promotional_price,
          images,
          sku,
          is_available,
          is_featured,
          preparation_time_minutes,
          inventory_count,
          track_inventory,
          weight_grams,
          allergens,
          nutritional_info,
          tags,
          sort_order,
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
            rating,
            delivery_fee,
            average_preparation_time
          )
        `)
        .eq('is_available', true);

      // Recherche full-text optimisée
      if (searchTerm) {
        query_builder = query_builder.or(
          `name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`
        );
      }

      // Appliquer les filtres avancés
      if (filters?.category_id) {
        query_builder = query_builder.eq('category_id', filters.category_id);
      }

      if (filters?.merchant_id) {
        query_builder = query_builder.eq('merchant_id', filters.merchant_id);
      }

      if (filters?.min_price !== undefined) {
        query_builder = query_builder.gte('price', filters.min_price);
      }

      if (filters?.max_price !== undefined) {
        query_builder = query_builder.lte('price', filters.max_price);
      }

      if (filters?.is_featured) {
        query_builder = query_builder.eq('is_featured', true);
      }

      if (filters?.max_preparation_time) {
        query_builder = query_builder.lte('preparation_time_minutes', filters.max_preparation_time);
      }

      if (filters?.has_discount) {
        query_builder = query_builder.not('promotional_price', 'is', null);
      }

      if (filters?.in_stock && filters?.track_inventory) {
        query_builder = query_builder.gt('inventory_count', 0);
      }

      if (filters?.tags && filters.tags.length > 0) {
        query_builder = query_builder.contains('tags', filters.tags);
      }

      if (filters?.allergen_free && filters.allergen_free.length > 0) {
        // Exclure les produits contenant ces allergènes
        for (const allergen of filters.allergen_free) {
          query_builder = query_builder.not('allergens', 'cs', `["${allergen}"]`);
        }
      }

      // Filtres sur le marchand
      if (filters?.merchant_is_open !== undefined) {
        // Cette condition sera appliquée après la récupération des données
      }

      if (filters?.merchant_is_verified !== undefined) {
        // Cette condition sera appliquée après la récupération des données
      }

      // Tri et pagination
      const sortBy = filters?.sort_by || 'name';
      const sortOrder = filters?.sort_order || 'asc';
      const limit = Math.min(filters?.limit || PRODUCT_CONSTANTS.DEFAULT_LIMIT, PRODUCT_CONSTANTS.MAX_LIMIT);
      const offset = filters?.offset || 0;

      // Appliquer le tri
      switch (sortBy) {
        case 'price':
          query_builder = query_builder.order('price', { ascending: sortOrder === 'asc' });
          break;
        case 'created_at':
          query_builder = query_builder.order('created_at', { ascending: sortOrder === 'asc' });
          break;
        case 'preparation_time':
          query_builder = query_builder.order('preparation_time_minutes', { ascending: sortOrder === 'asc' });
          break;
        case 'popularity':
          query_builder = query_builder.order('sort_order', { ascending: false });
          break;
        default:
          query_builder = query_builder.order('name', { ascending: sortOrder === 'asc' });
      }

      // Appliquer la pagination
      query_builder = query_builder.range(offset, offset + limit - 1);

      const { data, error } = await query_builder;

      if (error) {
        console.error('❌ ProductService: Error searching products', error);
        throw new Error(`Erreur lors de la recherche de produits: ${error.message}`);
      }

      if (!data || data.length === 0) {
        console.log('📭 ProductService: No products found');
        return [];
      }

      // Transformer et filtrer les données
      let products = data
        .filter(item => {
          // Filtrer par statut du marchand si spécifié
          if (filters?.merchant_is_open !== undefined && item.merchant?.is_open !== filters.merchant_is_open) {
            return false;
          }
          if (filters?.merchant_is_verified !== undefined && item.merchant?.is_verified !== filters.merchant_is_verified) {
            return false;
          }
          return true;
        })
        .map(this.transformProductData);

      console.log(`✅ ProductService: Found ${products.length} products`);

      return products;

    } catch (error) {
      console.error('❌ ProductService: Error in searchProducts', error);
      throw error; // Ne plus utiliser de fallback mock
    }
  }

  /**
   * Recherche paginée avec comptage total
   */
  async searchProductsPaginated(query: string, filters?: ProductFilters): Promise<ProductSearchResult> {
    try {
      if (!query || query.trim().length < PRODUCT_CONSTANTS.SEARCH_MIN_LENGTH) {
        return {
          products: [],
          total_count: 0,
          page: 1,
          per_page: filters?.limit || PRODUCT_CONSTANTS.DEFAULT_LIMIT,
          total_pages: 0,
          has_more: false,
        };
      }

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const limit = Math.min(filters?.limit || PRODUCT_CONSTANTS.DEFAULT_LIMIT, PRODUCT_CONSTANTS.MAX_LIMIT);
      const offset = filters?.offset || 0;
      const page = Math.floor(offset / limit) + 1;

      // Requête pour compter le total
      const countQuery = supabase!
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('is_available', true);

      if (query.trim()) {
        countQuery.or(
          `name.ilike.%${query.trim()}%,description.ilike.%${query.trim()}%`
        );
      }

      const { count: totalCount, error: countError } = await countQuery;

      if (countError) {
        console.error('❌ ProductService: Error counting products', countError);
        throw new Error(`Erreur lors du comptage: ${countError.message}`);
      }

      // Récupérer les produits
      const products = await this.searchProducts(query, filters);

      const totalPages = Math.ceil((totalCount || 0) / limit);
      const hasMore = page < totalPages;

      return {
        products,
        total_count: totalCount || 0,
        page,
        per_page: limit,
        total_pages: totalPages,
        has_more: hasMore,
      };

    } catch (error) {
      console.error('❌ ProductService: Error in searchProductsPaginated', error);
      throw error;
    }
  }

  /**
   * Récupérer les produits populaires
   */
  async getPopularProducts(limit: number = 10): Promise<Product[]> {
    try {
      console.log('🔥 ProductService: Fetching popular products');

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const { data, error } = await supabase!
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
          sort_order,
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
        .eq('is_available', true)
        .eq('is_featured', true)
        .eq('merchant.is_open', true)
        .eq('merchant.is_verified', true)
        .order('sort_order', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('❌ ProductService: Error fetching popular products', error);
        throw new Error(`Erreur lors de la récupération des produits populaires: ${error.message}`);
      }

      const products = (data || []).map(this.transformProductData);

      console.log(`✅ ProductService: Found ${products.length} popular products`);
      return products;

    } catch (error) {
      console.error('❌ ProductService: Error in getPopularProducts', error);
      throw error;
    }
  }

  /**
   * Récupérer un produit par ID
   */
  async getProductById(id: string): Promise<Product | null> {
    try {
      console.log('🍽️ ProductService: Fetching product by ID', id);

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const { data, error } = await supabase!
        .from('products')
        .select(`
          id,
          name,
          description,
          price,
          promotional_price,
          images,
          sku,
          is_available,
          is_featured,
          preparation_time_minutes,
          inventory_count,
          track_inventory,
          weight_grams,
          allergens,
          nutritional_info,
          tags,
          sort_order,
          created_at,
          updated_at,
          category:categories!category_id(
            id,
            name,
            icon_name,
            color,
            description
          ),
          merchant:merchant_profiles!merchant_id(
            user_id,
            business_name,
            logo_url,
            cover_image_url,
            description,
            is_open,
            is_verified,
            rating,
            phone,
            email,
            address,
            delivery_fee,
            minimum_order_amount,
            average_preparation_time
          )
        `)
        .eq('id', id)
        .single();

      if (error) {
        console.error('❌ ProductService: Error fetching product by ID', error);
        if (error.code === 'PGRST116') {
          return null; // Produit non trouvé
        }
        throw new Error(`Erreur lors de la récupération du produit: ${error.message}`);
      }

      return data ? this.transformProductData(data) : null;

    } catch (error) {
      console.error('❌ ProductService: Error in getProductById', error);
      throw error;
    }
  }

  /**
   * Transformer les données brutes de Supabase - Version optimisée
   */
  private transformProductData = (raw: any): Product => {
    // Calculer l'URL de l'image principale
    let imageUrl = '';
    if (raw.images && Array.isArray(raw.images) && raw.images.length > 0) {
      imageUrl = raw.images[0];
    }

    // Calculer le pourcentage de réduction
    let discountPercentage = 0;
    if (raw.promotional_price && raw.price && raw.promotional_price < raw.price) {
      discountPercentage = Math.round(((raw.price - raw.promotional_price) / raw.price) * 100);
    }

    return {
      id: raw.id,
      name: raw.name,
      description: raw.description,
      price: parseFloat(raw.price) || 0,
      promotional_price: raw.promotional_price ? parseFloat(raw.promotional_price) : undefined,
      currency: PRODUCT_CONSTANTS.DEFAULT_CURRENCY,
      image_url: imageUrl,
      images: raw.images || [],
      category_id: raw.category?.id,
      category_name: raw.category?.name,
      merchant_id: raw.merchant_id,
      merchant_name: raw.merchant?.business_name,
      merchant_logo: raw.merchant?.logo_url,
      merchant_is_open: raw.merchant?.is_open,
      merchant_is_verified: raw.merchant?.is_verified,
      is_available: raw.is_available,
      is_featured: raw.is_featured || false,
      preparation_time: raw.preparation_time_minutes || PRODUCT_CONSTANTS.DEFAULT_PREPARATION_TIME,
      sku: raw.sku,
      inventory_count: raw.inventory_count,
      track_inventory: raw.track_inventory || false,
      weight_grams: raw.weight_grams,
      allergens: raw.allergens || [],
      nutritional_info: raw.nutritional_info || {},
      tags: raw.tags || [],
      rating: raw.merchant?.rating ? parseFloat(raw.merchant.rating) : 4.0,
      reviews_count: 0, // À implémenter avec une table reviews
      discount_percentage: discountPercentage,
      sort_order: raw.sort_order || 0,
      created_at: raw.created_at,
      updated_at: raw.updated_at,
    };
  };

  /**
   * Récupérer les produits par catégorie
   */
  async getProductsByCategory(categoryId: string, filters?: ProductFilters): Promise<Product[]> {
    try {
      console.log('📂 ProductService: Fetching products by category', categoryId);

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const enhancedFilters = {
        ...filters,
        category_id: categoryId,
        merchant_is_open: true,
        merchant_is_verified: true,
      };

      return this.searchProducts('', enhancedFilters);

    } catch (error) {
      console.error('❌ ProductService: Error in getProductsByCategory', error);
      throw error;
    }
  }

  /**
   * Récupérer les produits par marchand
   */
  async getProductsByMerchant(merchantId: string, filters?: ProductFilters): Promise<Product[]> {
    try {
      console.log('🏪 ProductService: Fetching products by merchant', merchantId);

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const enhancedFilters = {
        ...filters,
        merchant_id: merchantId,
      };

      return this.searchProducts('', enhancedFilters);

    } catch (error) {
      console.error('❌ ProductService: Error in getProductsByMerchant', error);
      throw error;
    }
  }

  /**
   * Vérifier la santé du service
   */
  async healthCheck(): Promise<{ status: 'ok' | 'error'; message: string; timestamp: string }> {
    try {
      if (!this.isSupabaseAvailable()) {
        return {
          status: 'error',
          message: 'Supabase client non disponible',
          timestamp: new Date().toISOString(),
        };
      }

      // Test simple de connexion
      const { data, error } = await supabase!
        .from('products')
        .select('id')
        .limit(1);

      if (error) {
        return {
          status: 'error',
          message: `Erreur de connexion: ${error.message}`,
          timestamp: new Date().toISOString(),
        };
      }

      return {
        status: 'ok',
        message: 'Service opérationnel',
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      return {
        status: 'error',
        message: `Erreur inattendue: ${error}`,
        timestamp: new Date().toISOString(),
      };
    }
  }
}

// Export de l'instance singleton
export const productService = ProductService.getInstance();

// Export par défaut
export default productService;
