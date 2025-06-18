// ===============================================
// TYPES ET INTERFACES POUR LE SYSTÈME DE PROMOTIONS
// ===============================================

/**
 * Interface pour une promotion dans l'application
 */
export interface Promotion {
  id: string;
  title: string;
  description?: string;
  image_url?: string;
  discount_percentage?: number;
  start_date: string;
  end_date?: string;
  is_active: boolean;
  service_type_id?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Interface pour les données brutes de promotion depuis Supabase
 */
export interface PromotionRaw {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  discount_percentage: number | null;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  service_type_id: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Interface pour les paramètres de requête des promotions
 */
export interface PromotionsQueryParams {
  limit?: number;
  service_type_id?: string;
  is_active?: boolean;
  include_expired?: boolean;
}

/**
 * Interface pour la réponse de l'API des promotions
 */
export interface PromotionsResponse {
  promotions: Promotion[];
  total: number;
  has_more: boolean;
}

/**
 * Interface pour les erreurs liées aux promotions
 */
export interface PromotionError {
  code: string;
  message: string;
  details?: any;
}

/**
 * Type pour le statut d'une promotion
 */
export type PromotionStatus = 'active' | 'expired' | 'upcoming' | 'inactive';

/**
 * Interface pour les statistiques des promotions
 */
export interface PromotionStats {
  total_promotions: number;
  active_promotions: number;
  expired_promotions: number;
  upcoming_promotions: number;
}

/**
 * Interface pour les filtres de promotions
 */
export interface PromotionFilters {
  service_type?: string;
  discount_min?: number;
  discount_max?: number;
  date_from?: string;
  date_to?: string;
  status?: PromotionStatus;
}

/**
 * Interface pour les options de cache des promotions
 */
export interface PromotionCacheOptions {
  ttl?: number; // Time to live en millisecondes
  key?: string; // Clé de cache personnalisée
  force_refresh?: boolean; // Forcer le rafraîchissement
}

/**
 * Type pour les événements de promotion
 */
export type PromotionEvent = 
  | 'promotion_viewed'
  | 'promotion_clicked'
  | 'promotion_applied'
  | 'promotion_expired';

/**
 * Interface pour le tracking des événements de promotion
 */
export interface PromotionEventData {
  promotion_id: string;
  event_type: PromotionEvent;
  user_id?: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

/**
 * Utilitaires de type pour les promotions
 */
export type PromotionWithServiceType = Promotion & {
  service_type?: {
    id: string;
    name: string;
    business_type: string;
  };
};

export type ActivePromotion = Promotion & {
  is_active: true;
  status: 'active';
};

export type PromotionCard = Pick<Promotion, 'id' | 'title' | 'description' | 'image_url' | 'discount_percentage'>;

/**
 * Interface pour les hooks de promotions
 */
export interface UsePromotionsResult {
  promotions: Promotion[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  loadMore?: () => Promise<void>;
  hasMore?: boolean;
}

/**
 * Interface pour les options du hook usePromotions
 */
export interface UsePromotionsOptions {
  limit?: number;
  service_type_id?: string;
  auto_refresh?: boolean;
  cache_time?: number;
  stale_time?: number;
  enabled?: boolean;
}

/**
 * Constantes pour les promotions
 */
export const PROMOTION_CONSTANTS = {
  DEFAULT_LIMIT: 5,
  MAX_LIMIT: 20,
  CACHE_TTL: 5 * 60 * 1000, // 5 minutes
  STALE_TIME: 2 * 60 * 1000, // 2 minutes
  DEFAULT_IMAGE: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=240&fit=crop',
} as const;

/**
 * Validation des promotions
 */
export const isPromotionActive = (promotion: Promotion): boolean => {
  if (!promotion.is_active) return false;
  
  const now = new Date();
  const startDate = new Date(promotion.start_date);
  const endDate = promotion.end_date ? new Date(promotion.end_date) : null;
  
  return startDate <= now && (!endDate || endDate >= now);
};

export const getPromotionStatus = (promotion: Promotion): PromotionStatus => {
  if (!promotion.is_active) return 'inactive';
  
  const now = new Date();
  const startDate = new Date(promotion.start_date);
  const endDate = promotion.end_date ? new Date(promotion.end_date) : null;
  
  if (startDate > now) return 'upcoming';
  if (endDate && endDate < now) return 'expired';
  return 'active';
};

/**
 * Formatage des promotions
 */
export const formatDiscountText = (discount: number | null | undefined): string => {
  if (!discount || discount === 0) return 'Offre spéciale';
  return `${discount}% de réduction`;
};

export const formatPromotionPeriod = (startDate: string, endDate?: string): string => {
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : null;
  
  const formatDate = (date: Date) => date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short'
  });
  
  if (!end) return `Depuis le ${formatDate(start)}`;
  return `Du ${formatDate(start)} au ${formatDate(end)}`;
};

/**
 * Export par défaut des types principaux
 */
export type {
  Promotion as default,
  PromotionRaw,
  PromotionsQueryParams,
  PromotionsResponse,
  UsePromotionsResult,
  UsePromotionsOptions,
};
