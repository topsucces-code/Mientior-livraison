import { useState, useEffect } from 'react';
import { merchant } from '../types';
import { RestaurantService } from '../services/database';

interface UseRestaurantQueryResult {
  restaurant: merchant | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export const useRestaurantQuery = (restaurantId: string): UseRestaurantQueryResult => {
  const [restaurant, setRestaurant] = useState<merchant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRestaurant = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const restaurantService = new RestaurantService();
      const restaurants = await restaurantService.getRestaurants({
        limit: 1,
        filters: { id: restaurantId }
      });
      
      if (restaurants.length > 0) {
        setRestaurant(restaurants[0]);
      } else {
        setError('Restaurant non trouvé');
      }
    } catch (err) {
      console.error('Erreur lors du chargement du restaurant:', err);
      setError('Erreur lors du chargement du restaurant');
    } finally {
      setLoading(false);
    }
  };

  const refresh = async () => {
    await fetchRestaurant();
  };

  useEffect(() => {
    if (restaurantId) {
      fetchRestaurant();
    }
  }, [restaurantId]);

  return {
    restaurant,
    loading,
    error,
    refresh
  };
};
