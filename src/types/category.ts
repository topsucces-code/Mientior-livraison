// ===============================================
// TYPES ET INTERFACES POUR LE SYSTÈME DE CATÉGORIES
// ===============================================

/**
 * Interface pour une catégorie dans l'application
 */
export interface Category {
  id: string;
  name: string;
  description?: string;
  icon_name: string;
  color: string;
  image_url?: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/**
 * Interface pour les données brutes de catégorie depuis Supabase
 */
export interface CategoryRaw {
  id: string;
  name: string;
  description: string | null;
  icon_name: string;
  color: string;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/**
 * Interface pour les paramètres de requête des catégories
 */
export interface CategoriesQueryParams {
  limit?: number;
  is_active?: boolean;
  include_inactive?: boolean;
}

/**
 * Interface pour la réponse de l'API des catégories
 */
export interface CategoriesResponse {
  categories: Category[];
  total: number;
  has_more: boolean;
}

/**
 * Interface pour les erreurs liées aux catégories
 */
export interface CategoryError {
  code: string;
  message: string;
  details?: any;
}

/**
 * Type pour le statut d'une catégorie
 */
export type CategoryStatus = 'active' | 'inactive';

/**
 * Interface pour les statistiques des catégories
 */
export interface CategoryStats {
  total_categories: number;
  active_categories: number;
  inactive_categories: number;
}

/**
 * Interface pour les filtres de catégories
 */
export interface CategoryFilters {
  name?: string;
  color?: string;
  is_active?: boolean;
}

/**
 * Interface pour les options de cache des catégories
 */
export interface CategoryCacheOptions {
  ttl?: number; // Time to live en millisecondes
  key?: string; // Clé de cache personnalisée
  force_refresh?: boolean; // Forcer le rafraîchissement
}

/**
 * Type pour les événements de catégorie
 */
export type CategoryEvent = 
  | 'category_viewed'
  | 'category_selected'
  | 'category_filtered';

/**
 * Interface pour le tracking des événements de catégorie
 */
export interface CategoryEventData {
  category_id: string;
  event_type: CategoryEvent;
  user_id?: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

/**
 * Utilitaires de type pour les catégories
 */
export type ActiveCategory = Category & {
  is_active: true;
  status: 'active';
};

export type CategoryCard = Pick<Category, 'id' | 'name' | 'icon_name' | 'color' | 'image_url'>;

/**
 * Interface pour les hooks de catégories
 */
export interface UseCategoriesResult {
  categories: Category[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  selectedCategory?: Category;
  selectCategory: (category: Category) => void;
  filterPreferences?: {
    showOnlyOpen: boolean;
    showOnlyVerified: boolean;
    sortBy: 'name' | 'popularity' | 'rating' | 'distance';
    sortOrder: 'asc' | 'desc';
  };
}

/**
 * Interface pour les options du hook useCategories
 */
export interface UseCategoriesOptions {
  limit?: number;
  auto_refresh?: boolean;
  cache_time?: number;
  stale_time?: number;
  enabled?: boolean;
  include_all_category?: boolean;
}

/**
 * Constantes pour les catégories
 */
export const CATEGORY_CONSTANTS = {
  DEFAULT_LIMIT: 8,
  MAX_LIMIT: 20,
  CACHE_TTL: 10 * 60 * 1000, // 10 minutes
  STALE_TIME: 5 * 60 * 1000, // 5 minutes
  DEFAULT_COLOR: '#0DCAA8',
  DEFAULT_ICON: 'restaurant-outline',
  ALL_CATEGORY_ID: 'all',
  ALL_CATEGORY_NAME: 'Tous',
} as const;

/**
 * Mapping des icônes par catégorie
 */
export const CATEGORY_ICON_MAP: Record<string, string> = {
  'Tous': 'grid-outline',
  'Cuisine Africaine': 'restaurant-outline',
  'Fast Food': 'fast-food-outline',
  'Boissons': 'cafe-outline',
  'Desserts': 'ice-cream-outline',
  'Plats Végétariens': 'leaf-outline',
  'Grillades': 'flame-outline',
  'Petit Déjeuner': 'sunny-outline',
  'Pizza': 'pizza-outline',
  'Sushi': 'fish-outline',
  'Burger': 'fast-food-outline',
  'Salade': 'leaf-outline',
  'Pâtes': 'restaurant-outline',
  'Sandwich': 'fast-food-outline',
} as const;

/**
 * Couleurs par défaut pour les catégories
 */
export const CATEGORY_COLOR_MAP: Record<string, string> = {
  'Tous': '#0DCAA8',
  'Cuisine Africaine': '#FF6B35',
  'Fast Food': '#4ECDC4',
  'Boissons': '#9C88FF',
  'Desserts': '#FFB347',
  'Plats Végétariens': '#4CAF50',
  'Grillades': '#FF5722',
  'Petit Déjeuner': '#FFC107',
} as const;

/**
 * Validation des catégories
 */
export const isCategoryActive = (category: Category): boolean => {
  return category.is_active;
};

export const getCategoryStatus = (category: Category): CategoryStatus => {
  return category.is_active ? 'active' : 'inactive';
};

/**
 * Formatage des catégories
 */
export const formatCategoryName = (name: string): string => {
  return name.trim();
};

export const getCategoryIcon = (category: Category): string => {
  return category.icon_name || CATEGORY_ICON_MAP[category.name] || CATEGORY_CONSTANTS.DEFAULT_ICON;
};

export const getCategoryColor = (category: Category): string => {
  return category.color || CATEGORY_COLOR_MAP[category.name] || CATEGORY_CONSTANTS.DEFAULT_COLOR;
};

/**
 * Utilitaires pour la catégorie "Tous"
 */
export const createAllCategory = (): Category => ({
  id: CATEGORY_CONSTANTS.ALL_CATEGORY_ID,
  name: CATEGORY_CONSTANTS.ALL_CATEGORY_NAME,
  description: 'Toutes les catégories de restaurants disponibles',
  icon_name: 'grid-outline',
  color: '#0DCAA8',
  image_url: undefined,
  is_active: true,
  sort_order: 0,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

export const isAllCategory = (category: Category): boolean => {
  return category.id === CATEGORY_CONSTANTS.ALL_CATEGORY_ID || 
         category.name === CATEGORY_CONSTANTS.ALL_CATEGORY_NAME;
};

/**
 * Tri des catégories
 */
export const sortCategories = (categories: Category[]): Category[] => {
  return [...categories].sort((a, b) => {
    // "Tous" toujours en premier
    if (isAllCategory(a)) return -1;
    if (isAllCategory(b)) return 1;
    
    // Puis par sort_order
    if (a.sort_order !== b.sort_order) {
      return a.sort_order - b.sort_order;
    }
    
    // Puis par nom alphabétique
    return a.name.localeCompare(b.name, 'fr');
  });
};

/**
 * Export par défaut des types principaux
 */
export type {
  Category as default,
  CategoryRaw,
  CategoriesQueryParams,
  CategoriesResponse,
  UseCategoriesResult,
  UseCategoriesOptions,
};
