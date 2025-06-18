import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { 
  restaurantService, 
  Restaurant 
} from '../services/restaurantService';
import { 
  orderService, 
  Order 
} from '../services/orderService';
import { useDefaultAddressQuery, useAddresses } from './useUserAddressesQuery';
import { useUnreadCountQuery } from './useNotificationsQuery';
import * as Location from 'expo-location';
import { useState, useEffect, useCallback } from 'react';

// Query keys pour l'écran d'accueil
export const homeQueryKeys = {
  all: ['home'] as const,
  popularRestaurants: (location?: { latitude: number; longitude: number }) => 
    [...homeQueryKeys.all, 'popularRestaurants', location] as const,
  nearbyRestaurants: (location?: { latitude: number; longitude: number }, radius?: number) => 
    [...homeQueryKeys.all, 'nearbyRestaurants', location, radius] as const,
  recentOrders: (userId: string) => 
    [...homeQueryKeys.all, 'recentOrders', userId] as const,
  activeOrders: (userId: string) => 
    [...homeQueryKeys.all, 'activeOrders', userId] as const,
  userProfile: (userId: string) => 
    [...homeQueryKeys.all, 'userProfile', userId] as const,
};

/**
 * Hook pour gérer la géolocalisation de l'utilisateur
 */
export const useUserLocation = () => {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setHasPermission(status === 'granted');
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setError('Erreur lors de la demande de permission');
      return false;
    }
  };

  const getCurrentLocation = async () => {
    try {
      setLoading(true);
      setError(null);

      const hasPermissionResult = hasPermission ?? await requestLocationPermission();
      if (!hasPermissionResult) {
        throw new Error('Permission de localisation refusée');
      }

      const locationResult = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        maximumAge: 5 * 60 * 1000, // 5 minutes
        timeout: 10000, // 10 secondes
      });

      const newLocation = {
        latitude: locationResult.coords.latitude,
        longitude: locationResult.coords.longitude,
      };

      setLocation(newLocation);
      return newLocation;
    } catch (error) {
      console.error('Error getting location:', error);
      setError(error instanceof Error ? error.message : 'Erreur de géolocalisation');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Obtenir la localisation automatiquement au montage
  useEffect(() => {
    getCurrentLocation();
  }, []);

  return {
    location,
    loading,
    error,
    hasPermission,
    getCurrentLocation,
    requestLocationPermission,
  };
};

/**
 * Hook pour récupérer les restaurants populaires
 */
export const usePopularRestaurantsQuery = (
  userLocation?: { latitude: number; longitude: number },
  enabled = true
) => {
  const popularQuery = useQuery({
    queryKey: homeQueryKeys.popularRestaurants(userLocation),
    queryFn: async () => {
      return restaurantService.getPopularRestaurants(userLocation);
    },
    enabled,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    retry: 2,
  });

  return {
    popularRestaurants: popularQuery.data || [],
    loading: popularQuery.isLoading,
    error: popularQuery.error?.message || null,
    refresh: popularQuery.refetch,
  };
};

/**
 * Hook pour récupérer les restaurants proches
 */
export const useNearbyRestaurantsQuery = (
  userLocation?: { latitude: number; longitude: number },
  radiusKm = 10,
  enabled = true
) => {
  const nearbyQuery = useQuery({
    queryKey: homeQueryKeys.nearbyRestaurants(userLocation, radiusKm),
    queryFn: async () => {
      if (!userLocation) {
        throw new Error('User location is required');
      }
      return restaurantService.getNearbyRestaurants(userLocation, radiusKm);
    },
    enabled: enabled && !!userLocation,
    staleTime: 3 * 60 * 1000, // 3 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
  });

  return {
    nearbyRestaurants: nearbyQuery.data || [],
    loading: nearbyQuery.isLoading,
    error: nearbyQuery.error?.message || null,
    refresh: nearbyQuery.refetch,
  };
};

/**
 * Hook pour récupérer les commandes récentes
 */
export const useRecentOrdersQuery = (userId: string, enabled = true) => {
  const recentOrdersQuery = useQuery({
    queryKey: homeQueryKeys.recentOrders(userId),
    queryFn: async () => {
      return orderService.getRecentOrders(userId, 3); // Limiter à 3 commandes récentes
    },
    enabled: enabled && !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes (augmenté)
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
    refetchInterval: false, // Désactivé pour réduire les appels
    refetchIntervalInBackground: false,
  });

  return {
    recentOrders: recentOrdersQuery.data || [],
    loading: recentOrdersQuery.isLoading,
    error: recentOrdersQuery.error?.message || null,
    refresh: recentOrdersQuery.refetch,
  };
};

/**
 * Hook pour récupérer les commandes actives
 */
export const useActiveOrdersQuery = (userId: string, enabled = true) => {
  const activeOrdersQuery = useQuery({
    queryKey: homeQueryKeys.activeOrders(userId),
    queryFn: async () => {
      return orderService.getActiveOrders(userId);
    },
    enabled: enabled && !!userId,
    staleTime: 30 * 1000, // 30 secondes
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    // Désactiver le refetch automatique pour éviter les boucles
    refetchInterval: false,
    refetchIntervalInBackground: false,
  });

  return {
    activeOrders: activeOrdersQuery.data || [],
    loading: activeOrdersQuery.isLoading,
    error: activeOrdersQuery.error?.message || null,
    refresh: activeOrdersQuery.refetch,
  };
};

/**
 * Hook combiné pour toutes les données de l'écran d'accueil
 */
export const useHomeData = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  
  // Géolocalisation
  const { location, loading: locationLoading, getCurrentLocation } = useUserLocation();
  
  // Adresse par défaut
  const { defaultAddress } = useDefaultAddressQuery(user?.id);
  
  // Compteur de notifications non lues
  const { unreadCount } = useUnreadCountQuery(user?.id);
  
  // Restaurants
  const popularQuery = usePopularRestaurantsQuery(location || undefined);
  const nearbyQuery = useNearbyRestaurantsQuery(location || undefined, 10);
  
  // Commandes
  const recentOrdersQuery = useRecentOrdersQuery(user?.id || '');
  const activeOrdersQuery = useActiveOrdersQuery(user?.id || '');

  // Fonction de rafraîchissement globale
  const refresh = useCallback(async () => {
    console.log('🔄 Refreshing home data...');
    
    try {
      // Rafraîchir la localisation d'abord
      const newLocation = await getCurrentLocation();
      
      // Puis rafraîchir toutes les données
      await Promise.all([
        popularQuery.refresh(),
        nearbyQuery.refresh(),
        recentOrdersQuery.refresh(),
        activeOrdersQuery.refresh(),
        // Invalider les queries des adresses et notifications
        queryClient.invalidateQueries({ queryKey: ['addresses'] }),
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      ]);
      
      console.log('✅ Home data refreshed successfully');
    } catch (error) {
      console.error('❌ Error refreshing home data:', error);
    }
  }, [
    getCurrentLocation,
    popularQuery.refresh,
    nearbyQuery.refresh,
    recentOrdersQuery.refresh,
    activeOrdersQuery.refresh,
    queryClient,
  ]);

  // Calculer les états de chargement et d'erreur globaux
  const loading = locationLoading || 
                  popularQuery.loading || 
                  nearbyQuery.loading || 
                  recentOrdersQuery.loading || 
                  activeOrdersQuery.loading;

  const refreshing = popularQuery.loading || 
                     nearbyQuery.loading || 
                     recentOrdersQuery.loading || 
                     activeOrdersQuery.loading;

  const error = popularQuery.error || 
                nearbyQuery.error || 
                recentOrdersQuery.error || 
                activeOrdersQuery.error;

  // Fonctions utilitaires
  const hasActiveOrders = activeOrdersQuery.activeOrders.length > 0;
  const hasRecentOrders = recentOrdersQuery.recentOrders.length > 0;
  const hasNotifications = unreadCount > 0;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bonjour';
    if (hour < 18) return 'Bon après-midi';
    return 'Bonsoir';
  };

  const getUserDisplayName = () => {
    // Essayer d'abord depuis le nom complet de l'utilisateur
    if (user?.full_name) {
      const firstName = user.full_name.split(' ')[0];
      return firstName;
    }
    // Fallback vers firstName si disponible
    if (user?.firstName) {
      return user.firstName;
    }
    // Fallback vers email
    if (user?.email) {
      return user.email.split('@')[0];
    }
    return 'Utilisateur';
  };

  const getLocationDisplayName = () => {
    if (defaultAddress) {
      return defaultAddress.label;
    }
    if (location) {
      return 'Position actuelle';
    }
    return 'Localisation non disponible';
  };

  return {
    // User data
    user,
    userDisplayName: getUserDisplayName(),
    greeting: getGreeting(),
    
    // Location data
    userLocation: location,
    locationLoading,
    defaultAddress,
    locationDisplayName: getLocationDisplayName(),
    
    // Notifications
    unreadCount,
    hasNotifications,
    
    // Restaurants
    popularRestaurants: popularQuery.popularRestaurants,
    nearbyRestaurants: nearbyQuery.nearbyRestaurants,
    
    // Orders
    recentOrders: recentOrdersQuery.recentOrders,
    activeOrders: activeOrdersQuery.activeOrders,
    hasActiveOrders,
    hasRecentOrders,
    
    // Loading states
    loading,
    refreshing,
    
    // Error states
    error,
    
    // Actions
    refresh,
    getCurrentLocation,
    
    // Query info
    dataUpdatedAt: Math.max(
      popularQuery.popularRestaurants.length > 0 ? new Date(popularQuery.popularRestaurants[0].updated_at).getTime() : 0,
      nearbyQuery.nearbyRestaurants.length > 0 ? new Date(nearbyQuery.nearbyRestaurants[0].updated_at).getTime() : 0,
      recentOrdersQuery.recentOrders.length > 0 ? new Date(recentOrdersQuery.recentOrders[0].updated_at).getTime() : 0
    ),
  };
};
