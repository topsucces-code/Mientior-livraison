import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { restaurantService, Restaurant } from '../services/restaurantService';
import { useCategoryStore } from '../store/categoryStore';
import { Category } from '../types/category';

interface RestaurantFilteringOptions {
  enabled?: boolean;
  includeAll?: boolean;
  location?: { latitude: number; longitude: number } | null;
}

interface RestaurantFilteringResult {
  restaurants: Restaurant[];
  filteredRestaurants: Restaurant[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<any>;
  selectedCategory: Category | null;
  totalCount: number;
  filteredCount: number;
}

/**
 * Hook pour filtrer les restaurants selon la catégorie sélectionnée
 * Intègre avec le CategoryStore pour la persistance de l'état
 */
export const useRestaurantFiltering = (
  options: RestaurantFilteringOptions = {}
): RestaurantFilteringResult => {
  const { enabled = true, includeAll = true, location } = options;
  
  // Get category selection from store
  const { selectedCategory, filterPreferences } = useCategoryStore();

  // Fetch all restaurants
  const {
    data: restaurants = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['restaurants', 'all', filterPreferences],
    queryFn: async () => {
      console.log('🍽️ useRestaurantFiltering: Fetching all restaurants');
      
      return await restaurantService.getRestaurants({
        is_open: filterPreferences.showOnlyOpen,
        is_verified: filterPreferences.showOnlyVerified,
        user_location: location,
      });
    },
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
    onError: (error) => {
      console.error('❌ useRestaurantFiltering: Error fetching restaurants', error);
    },
  });

  // Filter restaurants based on selected category
  const filteredRestaurants = useMemo(() => {
    console.log('🍽️ useRestaurantFiltering: Starting filter process', {
      selectedCategory: selectedCategory?.name,
      totalRestaurants: restaurants.length
    });

    if (!selectedCategory || selectedCategory.id === 'all' || selectedCategory.name === 'Tous') {
      console.log('🍽️ useRestaurantFiltering: Showing all restaurants (no filter)');
      return restaurants;
    }

    console.log('🍽️ useRestaurantFiltering: Filtering by category', selectedCategory.name);

    // CRITICAL FIX: Map category names to ACTUAL Supabase enum values ONLY
    // Database enum: 'restaurant' | 'colis' | 'marchandises' | 'pharmacie' | 'epicerie' | 'autres'
    const categoryToBusinessTypeMap: Record<string, string[]> = {
      // Food/Restaurant categories → restaurant
      'Cuisine Africaine': ['restaurant'],
      'Fast Food': ['restaurant'],
      'Boissons': ['restaurant'],
      'Desserts': ['restaurant'],
      'Plats Végétariens': ['restaurant'],
      'Grillades': ['restaurant'],
      'Petit Déjeuner': ['restaurant'],
      'Pizza': ['restaurant'],
      'Sushi': ['restaurant'],
      'Burger': ['restaurant'],
      'Salade': ['restaurant'],
      'Pâtes': ['restaurant'],
      'Sandwich': ['restaurant'],
      'Africaine traditionnelle': ['restaurant'],
      'Boulangerie': ['restaurant'], // ✅ Food-related → restaurant

      // Merchandise/Shopping categories → marchandises
      'Marchandises': ['marchandises'], // ✅ Direct mapping
      'Courses': ['marchandises'],      // ✅ Shopping → marchandises
      'Boutique': ['marchandises'],     // ✅ Boutique → marchandises
      'Supermarché': ['marchandises'],  // ✅ Supermarket → marchandises
      'Électronique': ['marchandises'], // ✅ Electronics → marchandises
      'Librairie': ['marchandises'],    // ✅ Bookstore → marchandises

      // Specific service categories
      'Épicerie': ['epicerie'],         // ✅ Direct mapping
      'Pharmacie': ['pharmacie'],       // ✅ Direct mapping

      // Service categories → autres
      'Pressing': ['autres'],           // ✅ Laundry → autres
      'Coiffure': ['autres'],           // ✅ Beauty → autres
      'Livraison': ['colis'],           // ✅ Delivery → colis
    };

    // Enhanced category matching keywords
    const categoryKeywords: Record<string, string[]> = {
      // Restaurant keywords
      'Cuisine Africaine': ['africain', 'african', 'traditionnel', 'local'],
      'Fast Food': ['fast', 'quick', 'rapide', 'burger', 'frites'],
      'Boissons': ['boisson', 'drink', 'jus', 'cocktail', 'café', 'thé'],
      'Desserts': ['dessert', 'gâteau', 'pâtisserie', 'sucré', 'glace'],
      'Plats Végétariens': ['végétarien', 'vegetarian', 'vegan', 'légume'],
      'Grillades': ['grill', 'grillé', 'barbecue', 'viande', 'poisson'],
      'Petit Déjeuner': ['petit déjeuner', 'breakfast', 'matin', 'café'],
      'Pizza': ['pizza', 'italien', 'fromage'],
      'Burger': ['burger', 'hamburger', 'sandwich'],
      // Merchandise and commerce keywords
      'Marchandises': ['marchandise', 'produit', 'article', 'commerce', 'magasin', 'boutique', 'supermarché', 'épicerie'],
      'Courses': ['course', 'produit', 'alimentaire', 'supermarché', 'épicerie'],
      'Épicerie': ['épicerie', 'alimentaire', 'frais', 'local', 'produit'],
      'Boutique': ['boutique', 'magasin', 'commerce', 'vente'],
      'Supermarché': ['supermarché', 'grande surface', 'hypermarché'],
      'Pressing': ['pressing', 'nettoyage', 'lavage', 'repassage', 'teinturerie', 'blanchisserie'],
      'Coiffure': ['coiffure', 'salon', 'beauté', 'cheveux', 'coiffeur'],
      'Boulangerie': ['boulangerie', 'pain', 'pâtisserie', 'viennoiserie'],
      'Pharmacie': ['pharmacie', 'médicament', 'santé', 'ordonnance'],
      'Électronique': ['électronique', 'téléphone', 'ordinateur', 'technologie'],
      'Librairie': ['librairie', 'livre', 'papeterie', 'fourniture'],
    };

    const allowedBusinessTypes = categoryToBusinessTypeMap[selectedCategory.name] || ['restaurant'];
    const keywords = categoryKeywords[selectedCategory.name] || [selectedCategory.name.toLowerCase()];

    const filtered = restaurants.filter(restaurant => {
      // Primary filter: business type match
      const businessTypeMatch = allowedBusinessTypes.includes(restaurant.business_type || 'restaurant');

      // Secondary filter: keyword matching in name or description
      const restaurantText = `${restaurant.business_name || ''} ${restaurant.description || ''}`.toLowerCase();
      const keywordMatch = keywords.some(keyword =>
        restaurantText.includes(keyword.toLowerCase())
      );

      // For restaurant categories, prioritize business type match
      if (allowedBusinessTypes.includes('restaurant')) {
        return businessTypeMatch && (keywordMatch || allowedBusinessTypes.includes(restaurant.business_type || 'restaurant'));
      }

      // For non-restaurant categories, require exact business type match
      return businessTypeMatch;
    });

    console.log(`🍽️ useRestaurantFiltering: Filtered ${filtered.length}/${restaurants.length} restaurants for category "${selectedCategory.name}"`, {
      allowedBusinessTypes,
      keywords,
      filteredRestaurants: filtered.map(r => ({ name: r.business_name, type: r.business_type }))
    });

    return filtered;
  }, [restaurants, selectedCategory]);

  // Apply sorting based on filter preferences
  const sortedRestaurants = useMemo(() => {
    const sorted = [...filteredRestaurants];
    
    switch (filterPreferences.sortBy) {
      case 'name':
        sorted.sort((a, b) => {
          const comparison = (a.business_name || '').localeCompare(b.business_name || '');
          return filterPreferences.sortOrder === 'desc' ? -comparison : comparison;
        });
        break;
      case 'rating':
        sorted.sort((a, b) => {
          const comparison = (b.rating || 0) - (a.rating || 0);
          return filterPreferences.sortOrder === 'desc' ? comparison : -comparison;
        });
        break;
      case 'distance':
        sorted.sort((a, b) => {
          const comparison = (a.distance || 999) - (b.distance || 999);
          return filterPreferences.sortOrder === 'desc' ? -comparison : comparison;
        });
        break;
      case 'popularity':
      default:
        // Sort by rating and then by name
        sorted.sort((a, b) => {
          const ratingComparison = (b.rating || 0) - (a.rating || 0);
          if (ratingComparison !== 0) return ratingComparison;
          return (a.business_name || '').localeCompare(b.business_name || '');
        });
        break;
    }
    
    return sorted;
  }, [filteredRestaurants, filterPreferences]);

  return {
    restaurants,
    filteredRestaurants: sortedRestaurants,
    loading,
    error: error?.message || null,
    refetch,
    selectedCategory,
    totalCount: restaurants.length,
    filteredCount: sortedRestaurants.length,
  };
};
