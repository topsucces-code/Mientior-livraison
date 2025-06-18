// ===============================================
// SERVICE POUR LA GESTION DES BOUTIQUES/SHOPS - VERSION SUPABASE OPTIMISÉE
// ===============================================

import { supabase } from './supabase';

/**
 * Interface pour une boutique/shop - Alignée avec le schéma Supabase
 */
export interface Shop {
  id: string;
  business_name: string;
  business_type: string;
  description?: string;
  logo_url?: string;
  cover_image_url?: string;
  address: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  phone?: string;
  email?: string;
  website?: string;
  rating?: number;
  reviews_count?: number;
  total_orders?: number;
  total_revenue?: number;
  is_open: boolean;
  is_verified: boolean;
  delivery_fee?: number;
  minimum_order_amount?: number;
  average_delivery_time?: number;
  distance?: number;
  opening_hours?: {
    [key: string]: {
      open: string;
      close: string;
      is_closed: boolean;
    };
  };
  specialties?: string[];
  payment_methods?: string[];
  commission_rate?: number;
  bank_account_details?: any;
  created_at: string;
  updated_at: string;
}

/**
 * Interface pour les filtres de recherche de boutiques - Version étendue
 */
export interface ShopFilters {
  business_type?: string | string[];
  is_open?: boolean;
  is_verified?: boolean;
  max_delivery_fee?: number;
  min_delivery_fee?: number;
  max_distance?: number;
  min_rating?: number;
  max_rating?: number;
  payment_method?: string;
  has_coordinates?: boolean;
  min_total_orders?: number;
  sort_by?: 'business_name' | 'rating' | 'delivery_fee' | 'distance' | 'created_at' | 'total_orders';
  sort_order?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

/**
 * Interface pour les résultats de recherche paginés
 */
export interface ShopSearchResult {
  shops: Shop[];
  total_count: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_more: boolean;
}

/**
 * Types de boutiques disponibles
 */
export const SHOP_TYPES = {
  EPICERIE: 'epicerie',
  PHARMACIE: 'pharmacie',
  BOUTIQUE: 'boutique',
  SUPERMARCHE: 'supermarche',
  BOULANGERIE: 'boulangerie',
  PRESSING: 'pressing',
  COIFFURE: 'coiffure',
  ELECTRONIQUE: 'electronique',
  LIBRAIRIE: 'librairie',
} as const;

/**
 * Constantes pour le service boutiques
 */
export const SHOP_CONSTANTS = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  SEARCH_MIN_LENGTH: 2,
  DEFAULT_DELIVERY_FEE: 500,
  DEFAULT_DELIVERY_TIME: 30,
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
  POPULAR_CACHE_DURATION: 15 * 60 * 1000, // 15 minutes
} as const;

/**
 * Service de gestion des boutiques/shops - Version Supabase optimisée
 */
class ShopService {
  private static instance: ShopService;

  static getInstance(): ShopService {
    if (!ShopService.instance) {
      ShopService.instance = new ShopService();
    }
    return ShopService.instance;
  }

  /**
   * Vérifier la disponibilité de Supabase
   */
  private isSupabaseAvailable(): boolean {
    if (!supabase) {
      console.error('❌ ShopService: Supabase client not available');
      return false;
    }
    return true;
  }

  /**
   * Faire correspondre un terme de recherche à un type de business
   */
  private matchBusinessType(searchTerm: string): string | null {
    const term = searchTerm.toLowerCase().trim();

    // Correspondances directes
    const directMatches: { [key: string]: string } = {
      'restaurant': 'restaurant',
      'colis': 'colis',
      'marchandises': 'marchandises',
      'pharmacie': 'pharmacie',
      'épicerie': 'epicerie',
      'epicerie': 'epicerie',
      'autres': 'autres',
      'autre': 'autres',

      // Correspondances alternatives
      'resto': 'restaurant',
      'restau': 'restaurant',
      'livraison': 'colis',
      'package': 'colis',
      'médicament': 'pharmacie',
      'medicament': 'pharmacie',
      'santé': 'pharmacie',
      'sante': 'pharmacie',
      'nourriture': 'epicerie',
      'alimentation': 'epicerie',
      'supermarché': 'epicerie',
      'supermarche': 'epicerie',
    };

    return directMatches[term] || null;
  }

  /**
   * Rechercher des boutiques avec recherche full-text optimisée
   */
  async searchShops(query: string, filters?: ShopFilters): Promise<Shop[]> {
    try {
      if (!query || query.trim().length < SHOP_CONSTANTS.SEARCH_MIN_LENGTH) {
        return [];
      }

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const searchTerm = query.trim();
      console.log('🏪 ShopService: Searching shops for:', searchTerm, 'with filters:', filters);

      // Construire la requête Supabase optimisée
      let query_builder = supabase!
        .from('merchant_profiles')
        .select(`
          user_id,
          business_name,
          business_type,
          description,
          logo_url,
          cover_image_url,
          address,
          coordinates,
          phone,
          email,
          website,
          rating,
          total_orders,
          total_revenue,
          is_open,
          is_verified,
          delivery_fee,
          minimum_order_amount,
          average_preparation_time,
          opening_hours,
          commission_rate,
          bank_account_details,
          created_at,
          updated_at
        `)
        .neq('business_type', 'restaurant') // Exclure les restaurants
        .eq('is_verified', true);

      // Recherche full-text optimisée
      if (searchTerm) {
        // Vérifier si le terme correspond à un type de business
        const businessTypeMatch = this.matchBusinessType(searchTerm);

        if (businessTypeMatch) {
          // Si c'est un type de business, rechercher par type ET par texte
          query_builder = query_builder.or(
            `business_name.ilike.%${searchTerm}%,` +
            `description.ilike.%${searchTerm}%,` +
            `address.ilike.%${searchTerm}%,` +
            `business_type.eq.${businessTypeMatch}`
          );
        } else {
          // Sinon, rechercher seulement dans les champs texte
          query_builder = query_builder.or(
            `business_name.ilike.%${searchTerm}%,` +
            `description.ilike.%${searchTerm}%,` +
            `address.ilike.%${searchTerm}%`
          );
        }
      }

      // Appliquer les filtres avancés
      if (filters?.business_type) {
        if (Array.isArray(filters.business_type)) {
          query_builder = query_builder.in('business_type', filters.business_type);
        } else {
          query_builder = query_builder.eq('business_type', filters.business_type);
        }
      }

      if (filters?.is_open !== undefined) {
        query_builder = query_builder.eq('is_open', filters.is_open);
      }

      // Note: is_featured n'existe pas dans merchant_profiles
      // Cette fonctionnalité pourrait être ajoutée plus tard si nécessaire

      if (filters?.min_delivery_fee !== undefined) {
        query_builder = query_builder.gte('delivery_fee', filters.min_delivery_fee);
      }

      if (filters?.max_delivery_fee !== undefined) {
        query_builder = query_builder.lte('delivery_fee', filters.max_delivery_fee);
      }

      if (filters?.min_rating !== undefined) {
        query_builder = query_builder.gte('rating', filters.min_rating);
      }

      if (filters?.max_rating !== undefined) {
        query_builder = query_builder.lte('rating', filters.max_rating);
      }

      if (filters?.min_total_orders !== undefined) {
        query_builder = query_builder.gte('total_orders', filters.min_total_orders);
      }

      if (filters?.has_coordinates) {
        query_builder = query_builder.not('coordinates', 'is', null);
      }

      // Tri et pagination
      const sortBy = filters?.sort_by || 'business_name';
      const sortOrder = filters?.sort_order || 'asc';
      const limit = Math.min(filters?.limit || SHOP_CONSTANTS.DEFAULT_LIMIT, SHOP_CONSTANTS.MAX_LIMIT);
      const offset = filters?.offset || 0;

      // Appliquer le tri
      switch (sortBy) {
        case 'rating':
          query_builder = query_builder.order('rating', { ascending: sortOrder === 'asc', nullsFirst: false });
          break;
        case 'delivery_fee':
          query_builder = query_builder.order('delivery_fee', { ascending: sortOrder === 'asc', nullsFirst: false });
          break;
        case 'created_at':
          query_builder = query_builder.order('created_at', { ascending: sortOrder === 'asc' });
          break;
        case 'total_orders':
          query_builder = query_builder.order('total_orders', { ascending: sortOrder === 'asc', nullsFirst: false });
          break;
        default:
          query_builder = query_builder.order('business_name', { ascending: sortOrder === 'asc' });
      }

      // Appliquer la pagination
      query_builder = query_builder.range(offset, offset + limit - 1);

      const { data, error } = await query_builder;

      if (error) {
        console.error('❌ ShopService: Error searching shops', error);
        throw new Error(`Erreur lors de la recherche de boutiques: ${error.message}`);
      }

      if (!data || data.length === 0) {
        console.log('📭 ShopService: No shops found');
        return [];
      }

      // Transformer les données
      const shops = data.map(this.transformShopData);

      console.log(`✅ ShopService: Found ${shops.length} shops`);

      return shops;

    } catch (error) {
      console.error('❌ ShopService: Error in searchShops', error);
      throw error; // Ne plus utiliser de fallback mock
    }
  }

  /**
   * Recherche paginée avec comptage total
   */
  async searchShopsPaginated(query: string, filters?: ShopFilters): Promise<ShopSearchResult> {
    try {
      if (!query || query.trim().length < SHOP_CONSTANTS.SEARCH_MIN_LENGTH) {
        return {
          shops: [],
          total_count: 0,
          page: 1,
          per_page: filters?.limit || SHOP_CONSTANTS.DEFAULT_LIMIT,
          total_pages: 0,
          has_more: false,
        };
      }

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const limit = Math.min(filters?.limit || SHOP_CONSTANTS.DEFAULT_LIMIT, SHOP_CONSTANTS.MAX_LIMIT);
      const offset = filters?.offset || 0;
      const page = Math.floor(offset / limit) + 1;

      // Requête pour compter le total
      const countQuery = supabase!
        .from('merchant_profiles')
        .select('user_id', { count: 'exact', head: true })
        .neq('business_type', 'restaurant')
        .eq('is_verified', true);

      if (query.trim()) {
        const searchTerm = query.trim();
        const businessTypeMatch = this.matchBusinessType(searchTerm);

        if (businessTypeMatch) {
          countQuery.or(
            `business_name.ilike.%${searchTerm}%,` +
            `description.ilike.%${searchTerm}%,` +
            `address.ilike.%${searchTerm}%,` +
            `business_type.eq.${businessTypeMatch}`
          );
        } else {
          countQuery.or(
            `business_name.ilike.%${searchTerm}%,` +
            `description.ilike.%${searchTerm}%,` +
            `address.ilike.%${searchTerm}%`
          );
        }
      }

      const { count: totalCount, error: countError } = await countQuery;

      if (countError) {
        console.error('❌ ShopService: Error counting shops', countError);
        throw new Error(`Erreur lors du comptage: ${countError.message}`);
      }

      // Récupérer les boutiques
      const shops = await this.searchShops(query, filters);

      const totalPages = Math.ceil((totalCount || 0) / limit);
      const hasMore = page < totalPages;

      return {
        shops,
        total_count: totalCount || 0,
        page,
        per_page: limit,
        total_pages: totalPages,
        has_more: hasMore,
      };

    } catch (error) {
      console.error('❌ ShopService: Error in searchShopsPaginated', error);
      throw error;
    }
  }

  /**
   * Récupérer les boutiques populaires
   */
  async getPopularShops(limit: number = 10): Promise<Shop[]> {
    try {
      console.log('🔥 ShopService: Fetching popular shops');

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const { data, error } = await supabase!
        .from('merchant_profiles')
        .select(`
          user_id,
          business_name,
          business_type,
          description,
          logo_url,
          cover_image_url,
          address,
          coordinates,
          phone,
          email,
          website,
          rating,
          total_orders,
          is_open,
          is_verified,
          is_featured,
          delivery_fee,
          minimum_order_amount,
          average_delivery_time,
          created_at,
          updated_at
        `)
        .neq('business_type', 'restaurant')
        .eq('is_verified', true)
        .eq('is_open', true)
        .order('rating', { ascending: false, nullsFirst: false })
        .order('total_orders', { ascending: false, nullsFirst: false })
        .limit(limit);

      if (error) {
        console.error('❌ ShopService: Error fetching popular shops', error);
        throw new Error(`Erreur lors de la récupération des boutiques populaires: ${error.message}`);
      }

      const shops = (data || []).map(this.transformShopData);

      console.log(`✅ ShopService: Found ${shops.length} popular shops`);
      return shops;

    } catch (error) {
      console.error('❌ ShopService: Error in getPopularShops', error);
      throw error;
    }
  }

  /**
   * Récupérer une boutique par ID
   */
  async getShopById(id: string): Promise<Shop | null> {
    try {
      console.log('🏪 ShopService: Fetching shop by ID', id);

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const { data, error } = await supabase!
        .from('merchant_profiles')
        .select(`
          user_id,
          business_name,
          business_type,
          description,
          logo_url,
          cover_image_url,
          address,
          coordinates,
          phone,
          email,
          website,
          rating,
          total_orders,
          total_revenue,
          is_open,
          is_verified,
          is_featured,
          delivery_fee,
          minimum_order_amount,
          average_delivery_time,
          opening_hours,
          commission_rate,
          bank_account_details,
          created_at,
          updated_at
        `)
        .eq('user_id', id)
        .neq('business_type', 'restaurant')
        .single();

      if (error) {
        console.error('❌ ShopService: Error fetching shop by ID', error);
        if (error.code === 'PGRST116') {
          return null; // Boutique non trouvée
        }
        throw new Error(`Erreur lors de la récupération de la boutique: ${error.message}`);
      }

      return data ? this.transformShopData(data) : null;

    } catch (error) {
      console.error('❌ ShopService: Error in getShopById', error);
      throw error;
    }
  }

  /**
   * Transformer les données brutes de Supabase - Version optimisée
   */
  private transformShopData = (raw: any): Shop => {
    // Extraire les coordonnées si disponibles
    let coordinates = undefined;
    if (raw.coordinates && typeof raw.coordinates === 'object') {
      coordinates = {
        latitude: raw.coordinates.coordinates?.[1] || 0,
        longitude: raw.coordinates.coordinates?.[0] || 0,
      };
    }

    return {
      id: raw.user_id,
      business_name: raw.business_name,
      business_type: raw.business_type,
      description: raw.description,
      logo_url: raw.logo_url,
      cover_image_url: raw.cover_image_url,
      address: raw.address,
      coordinates,
      phone: raw.phone,
      email: raw.email,
      website: raw.website,
      rating: raw.rating ? parseFloat(raw.rating) : 4.0,
      reviews_count: 0, // À implémenter avec une table reviews
      total_orders: raw.total_orders || 0,
      total_revenue: raw.total_revenue ? parseFloat(raw.total_revenue) : 0,
      is_open: raw.is_open,
      is_verified: raw.is_verified,
      delivery_fee: raw.delivery_fee ? parseFloat(raw.delivery_fee) : SHOP_CONSTANTS.DEFAULT_DELIVERY_FEE,
      minimum_order_amount: raw.minimum_order_amount ? parseFloat(raw.minimum_order_amount) : undefined,
      average_delivery_time: raw.average_delivery_time || SHOP_CONSTANTS.DEFAULT_DELIVERY_TIME,
      distance: raw.distance,
      opening_hours: raw.opening_hours,
      specialties: [], // À implémenter si nécessaire
      payment_methods: [], // À implémenter si nécessaire
      commission_rate: raw.commission_rate ? parseFloat(raw.commission_rate) : undefined,
      bank_account_details: raw.bank_account_details,
      created_at: raw.created_at,
      updated_at: raw.updated_at,
    };
  };

  /**
   * Récupérer les boutiques par type
   */
  async getShopsByType(businessType: string, filters?: ShopFilters): Promise<Shop[]> {
    try {
      console.log('📂 ShopService: Fetching shops by type', businessType);

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const enhancedFilters = {
        ...filters,
        business_type: businessType,
        is_verified: true,
      };

      return this.searchShops('', enhancedFilters);

    } catch (error) {
      console.error('❌ ShopService: Error in getShopsByType', error);
      throw error;
    }
  }

  /**
   * Récupérer les boutiques ouvertes
   */
  async getOpenShops(filters?: ShopFilters): Promise<Shop[]> {
    try {
      console.log('🔓 ShopService: Fetching open shops');

      if (!this.isSupabaseAvailable()) {
        throw new Error('Supabase non disponible');
      }

      const enhancedFilters = {
        ...filters,
        is_open: true,
        is_verified: true,
      };

      return this.searchShops('', enhancedFilters);

    } catch (error) {
      console.error('❌ ShopService: Error in getOpenShops', error);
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
        .from('merchant_profiles')
        .select('user_id')
        .neq('business_type', 'restaurant')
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
export const shopService = ShopService.getInstance();

// Export par défaut
export default shopService;
