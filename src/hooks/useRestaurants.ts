import { useState, useEffect, useCallback } from 'react';
import { merchant_profileservice } from '../services/supabase';
import { merchant, FiltresRecherche, Location } from '../types';

interface RestaurantsState {
  restaurants: merchant[];
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  retryCount: number;
}

const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAY = 1000; // 1 seconde

export const useRestaurants = (location?: Location, filters?: FiltresRecherche) => {
  const [state, setState] = useState<RestaurantsState>({
    restaurants: [],
    loading: true,
    error: null,
    refreshing: false,
    retryCount: 0,
  });

  useEffect(() => {
    loadRestaurants();
  }, [location, filters]);

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const getErrorMessage = (error: any): string => {
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (errorMessage.includes('Failed to fetch')) {
      return 'Problème de connexion internet. Vérifiez votre connexion.';
    }
    if (errorMessage.includes('timeout')) {
      return 'La connexion a pris trop de temps. Réessayez.';
    }
    if (errorMessage.includes('Network')) {
      return 'Erreur réseau. Vérifiez votre connexion.';
    }
    if (error?.code === 'PGRST301') {
      return 'Service temporairement indisponible.';
    }
    return error instanceof Error ? error.message : 'Erreur de chargement des restaurants';
  };

  const isNetworkError = (error: any): boolean => {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return errorMessage.includes('fetch') ||
           errorMessage.includes('Network') ||
           errorMessage.includes('timeout') ||
           errorMessage.includes('connection');
  };

  const loadRestaurants = async (retryAttempt = 0) => {
    try {
      console.log('🏪 Chargement des restaurants...', { location, filters, retryAttempt });

      setState(prev => ({
        ...prev,
        loading: retryAttempt === 0,
        error: null,
        retryCount: retryAttempt
      }));

      const restaurants = await merchant_profileservice.getAll(location, filters);

      console.log('✅ Restaurants chargés:', restaurants.length);

      setState(prev => ({
        ...prev,
        restaurants,
        loading: false,
        error: null,
        retryCount: 0
      }));
    } catch (error) {
      console.error('❌ Erreur chargement restaurants:', error);

      const errorMessage = getErrorMessage(error);

      // Retry automatique si c'est une erreur réseau et qu'on n'a pas dépassé le max
      if (retryAttempt < MAX_RETRY_ATTEMPTS && isNetworkError(error)) {
        console.log(`🔄 Tentative ${retryAttempt + 1}/${MAX_RETRY_ATTEMPTS} dans ${RETRY_DELAY}ms...`);
        await delay(RETRY_DELAY * (retryAttempt + 1)); // Délai progressif
        return loadRestaurants(retryAttempt + 1);
      }

      setState(prev => ({
        ...prev,
        error: errorMessage,
        loading: false,
        retryCount: retryAttempt
      }));
    }
  };

  const refresh = useCallback(async (retryAttempt = 0) => {
    try {
      console.log('🔄 Rafraîchissement des restaurants...', { retryAttempt });

      setState(prev => ({
        ...prev,
        refreshing: retryAttempt === 0,
        error: null,
        retryCount: retryAttempt
      }));

      const restaurants = await merchant_profileservice.getAll(location, filters);

      console.log('✅ Restaurants rafraîchis:', restaurants.length);

      setState(prev => ({
        ...prev,
        restaurants,
        refreshing: false,
        error: null,
        retryCount: 0
      }));
    } catch (error) {
      console.error('❌ Erreur rafraîchissement restaurants:', error);

      const errorMessage = getErrorMessage(error);

      // Retry automatique pour le rafraîchissement aussi
      if (retryAttempt < MAX_RETRY_ATTEMPTS && isNetworkError(error)) {
        console.log(`🔄 Retry refresh ${retryAttempt + 1}/${MAX_RETRY_ATTEMPTS} dans ${RETRY_DELAY}ms...`);
        await delay(RETRY_DELAY * (retryAttempt + 1));
        return refresh(retryAttempt + 1);
      }

      setState(prev => ({
        ...prev,
        error: errorMessage,
        refreshing: false,
        retryCount: retryAttempt
      }));
    }
  }, [location, filters]);

  const getRestaurantById = async (id: string): Promise<merchant | null> => {
    try {
      return await merchant_profileservice.getById(id);
    } catch (error) {
      console.error('Erreur lors de la récupération du restaurant:', error);
      return null;
    }
  };

  const searchRestaurants = async (query: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const result = await merchant_profileservice.search(query, location);
      setState(prev => ({ 
        ...prev, 
        restaurants: result.merchant_profiles, 
        loading: false, 
        error: null 
      }));
      return result;
    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        error: error instanceof Error ? error.message : 'Erreur de recherche',
        loading: false 
      }));
      throw error;
    }
  };

  return {
    ...state,
    refresh,
    getRestaurantById,
    searchRestaurants,
    reload: loadRestaurants,
  };
};
