import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  StatusBar,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';

// Services et hooks
import { restaurantService, Restaurant } from '../../services/restaurantService';
import { categoryService, Category } from '../../services/categoryService';
import { useLocation } from '../../hooks/useLocation';
import { accessibilityColors } from '../../constants/accessibilityTheme';

// Types
interface RouteParams {
  categoryId?: string;
  categoryName?: string;
  searchQuery?: string;
  filters?: RestaurantFilters;
}

interface RestaurantFilters {
  category?: string;
  minRating?: number;
  maxDeliveryFee?: number;
  maxDistance?: number;
  isOpen?: boolean;
  sortBy?: 'distance' | 'rating' | 'deliveryTime' | 'popularity';
}

interface SortOption {
  key: string;
  label: string;
  icon: string;
}

const { width: screenWidth } = Dimensions.get('window');

// Couleurs du système de design africain
const colors = {
  primary: '#0DCAA8',
  secondary: '#FF6B35',
  accent: '#4ECDC4',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  text: {
    primary: '#1A1A1A',
    secondary: '#666666',
    tertiary: '#999999',
  },
  success: '#28A745',
  warning: '#FFC107',
  error: '#DC3545',
  border: '#E9ECEF',
};

const RestaurantListScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { categoryId, categoryName, searchQuery: initialQuery, filters: initialFilters } = route.params as RouteParams || {};

  // États locaux
  const [searchQuery, setSearchQuery] = useState(initialQuery || '');
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery || '');
  const [selectedCategory, setSelectedCategory] = useState(categoryId || 'all');
  const [filters, setFilters] = useState<RestaurantFilters>(initialFilters || {
    sortBy: 'popularity',
    isOpen: true,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const filterAnim = useRef(new Animated.Value(0)).current;

  // Hooks
  const { location } = useLocation();

  // Debounce pour la recherche
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Récupération des données
  const {
    data: restaurants = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['restaurants', selectedCategory, debouncedQuery, filters, location],
    queryFn: async () => {
      console.log('🍽️ Fetching restaurants with filters:', {
        category: selectedCategory,
        query: debouncedQuery,
        filters,
        location,
      });

      const searchFilters = {
        ...filters,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        user_location: location,
      };

      if (debouncedQuery) {
        return restaurantService.searchRestaurants(debouncedQuery, searchFilters);
      }

      return restaurantService.getRestaurants(searchFilters);
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchOnWindowFocus: true,
  });

  const {
    data: categories = [],
    isLoading: loadingCategories,
  } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryService.getCategories({ is_active: true }),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Options de tri
  const sortOptions: SortOption[] = [
    { key: 'popularity', label: 'Popularité', icon: 'trending-up' },
    { key: 'distance', label: 'Distance', icon: 'location' },
    { key: 'rating', label: 'Note', icon: 'star' },
    { key: 'deliveryTime', label: 'Temps', icon: 'time' },
  ];

  // Animations d'entrée
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Animation des filtres
  useEffect(() => {
    Animated.timing(filterAnim, {
      toValue: showFilters ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [showFilters]);

  // Navigation vers restaurant
  const navigateToRestaurant = useCallback((restaurant: Restaurant) => {
    console.log('🏪 Navigating to restaurant:', restaurant.business_name);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    (navigation as any).navigate('Establishment', { restaurantId: restaurant.id });
  }, [navigation]);

  // Gestion de la recherche
  const handleSearch = useCallback((text: string) => {
    setSearchQuery(text);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // Sélection de catégorie
  const handleCategorySelect = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // Changement de tri
  const handleSortChange = useCallback((sortBy: string) => {
    setFilters(prev => ({ ...prev, sortBy: sortBy as any }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  // Pull to refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Toggle filtres
  const toggleFilters = useCallback(() => {
    setShowFilters(prev => !prev);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  // Rendu d'une carte restaurant (sans hooks dans render)
  const renderRestaurantCard = useCallback(({ item }: { item: Restaurant; index: number }) => {

    const isOpen = item.is_open;
    const hasPromo = item.has_promotion;
    const deliveryFee = item.delivery_fee || 0;
    const distance = item.distance ? `${item.distance.toFixed(1)} km` : '';
    const deliveryTime = item.estimated_delivery_time || '30-45 min';

    return (
      <View style={styles.restaurantCard}>
        <TouchableOpacity
          onPress={() => navigateToRestaurant(item)}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Restaurant ${item.business_name}, note ${item.rating?.toFixed(1) || '4.0'} étoiles`}
          accessibilityHint="Appuyez pour voir les détails du restaurant"
        >
          {/* Image du restaurant */}
          <View style={styles.restaurantImageContainer}>
            <Image
              source={{
                uri: item.logo_url || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=300&fit=crop'
              }}
              style={styles.restaurantImage}
              accessible={true}
              accessibilityLabel={`Image de ${item.business_name}`}
            />
            
            {/* Badges */}
            <View style={styles.badgeContainer}>
              {hasPromo && (
                <View style={[styles.badge, styles.promoBadge]}>
                  <Text style={styles.promoBadgeText}>Promo</Text>
                </View>
              )}
              
              <View style={[styles.badge, isOpen ? styles.openBadge : styles.closedBadge]}>
                <Text style={[styles.badgeText, isOpen ? styles.openBadgeText : styles.closedBadgeText]}>
                  {isOpen ? 'Ouvert' : 'Fermé'}
                </Text>
              </View>
            </View>
          </View>

          {/* Informations du restaurant */}
          <View style={styles.restaurantInfo}>
            <Text style={styles.restaurantName} numberOfLines={1}>
              {item.business_name}
            </Text>
            
            <Text style={styles.restaurantType} numberOfLines={1}>
              {item.business_type || 'Restaurant'}
            </Text>

            {/* Métadonnées */}
            <View style={styles.restaurantMeta}>
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={14} color="#FFD700" />
                <Text style={styles.ratingText}>
                  {item.rating?.toFixed(1) || '4.0'}
                </Text>
                <Text style={styles.reviewCount}>
                  ({item.review_count || 25})
                </Text>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Ionicons name="time-outline" size={14} color={colors.text.secondary} />
                  <Text style={styles.metaText}>{deliveryTime}</Text>
                </View>
                
                {distance && (
                  <View style={styles.metaItem}>
                    <Ionicons name="location-outline" size={14} color={colors.text.secondary} />
                    <Text style={styles.metaText}>{distance}</Text>
                  </View>
                )}
              </View>

              <View style={styles.deliveryFeeContainer}>
                <Text style={styles.deliveryFeeText}>
                  {deliveryFee === 0 ? 'Livraison gratuite' : `${deliveryFee.toLocaleString()} FCFA`}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  }, [navigateToRestaurant]);

  // Rendu d'une catégorie
  const renderCategory = useCallback(({ item }: { item: Category }) => {
    const isSelected = selectedCategory === item.id;
    const isAll = item.id === 'all';

    return (
      <TouchableOpacity
        style={[
          styles.categoryTab,
          isSelected && styles.categoryTabSelected,
        ]}
        onPress={() => handleCategorySelect(item.id)}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`Catégorie ${item.name}`}
        accessibilityState={{ selected: isSelected }}
      >
        {!isAll && (
          <Text style={[
            styles.categoryIcon,
            isSelected && styles.categoryIconSelected,
          ]}>
            {item.icon}
          </Text>
        )}
        <Text style={[
          styles.categoryText,
          isSelected && styles.categoryTextSelected,
        ]}>
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  }, [selectedCategory, handleCategorySelect]);

  // Préparation des catégories avec "Tous"
  const allCategories = [
    { id: 'all', name: 'Tous', icon: '', color: colors.primary },
    ...categories,
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retour"
          >
            <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>
              {categoryName || 'Restaurants & Boutiques'}
            </Text>
            <View style={styles.locationContainer}>
              <Ionicons name="location" size={16} color={colors.primary} />
              <Text style={styles.locationText}>Abidjan, Cocody Riviera 3</Text>
              <Ionicons name="chevron-down" size={16} color={colors.text.secondary} />
            </View>
          </View>
        </View>

        {/* Barre de recherche */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color={colors.text.secondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher un restaurant..."
              placeholderTextColor={colors.text.secondary}
              value={searchQuery}
              onChangeText={handleSearch}
              accessible={true}
              accessibilityLabel="Champ de recherche"
              accessibilityHint="Tapez pour rechercher des restaurants"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => handleSearch('')}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Effacer la recherche"
              >
                <Ionicons name="close-circle" size={20} color={colors.text.secondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Catégories et filtres */}
      <View style={styles.filtersSection}>
        {/* Catégories horizontales */}
        {!loadingCategories && (
          <FlatList
            data={allCategories}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesContainer}
            renderItem={renderCategory}
            keyExtractor={(item) => item.id}
            style={styles.categoriesList}
          />
        )}

        {/* Options de tri */}
        <View style={styles.sortContainer}>
          <FlatList
            data={sortOptions}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sortOptionsContainer}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.sortOption,
                  filters.sortBy === item.key && styles.sortOptionSelected,
                ]}
                onPress={() => handleSortChange(item.key)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Trier par ${item.label}`}
                accessibilityState={{ selected: filters.sortBy === item.key }}
              >
                <Text style={[
                  styles.sortOptionText,
                  filters.sortBy === item.key && styles.sortOptionTextSelected,
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.key}
          />

          <TouchableOpacity
            style={styles.filterButton}
            onPress={toggleFilters}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Options de filtrage"
          >
            <Ionicons name="options" size={20} color={colors.text.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Liste des restaurants */}
      <Animated.View
        style={[
          styles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Chargement des restaurants...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={48} color={colors.error} />
            <Text style={styles.errorTitle}>Erreur de chargement</Text>
            <Text style={styles.errorText}>
              Impossible de charger les restaurants. Vérifiez votre connexion.
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => refetch()}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Réessayer"
            >
              <Text style={styles.retryButtonText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : restaurants.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant" size={64} color={colors.text.tertiary} />
            <Text style={styles.emptyTitle}>Aucun restaurant trouvé</Text>
            <Text style={styles.emptyText}>
              {searchQuery
                ? `Aucun résultat pour "${searchQuery}"`
                : 'Aucun restaurant disponible dans cette catégorie'
              }
            </Text>
          </View>
        ) : (
          <FlatList
            data={restaurants}
            renderItem={renderRestaurantCard}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.restaurantsList}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
            onEndReachedThreshold={0.1}
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
            windowSize={10}
          />
        )}
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 14,
    color: colors.text.secondary,
    flex: 1,
  },
  searchContainer: {
    marginBottom: 8,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text.primary,
  },
  filtersSection: {
    backgroundColor: colors.background,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  categoriesList: {
    marginBottom: 16,
  },
  categoriesContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
    gap: 6,
  },
  categoryTabSelected: {
    backgroundColor: colors.primary,
  },
  categoryIcon: {
    fontSize: 16,
  },
  categoryIconSelected: {
    color: colors.background,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.primary,
  },
  categoryTextSelected: {
    color: colors.background,
    fontWeight: '600',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  sortOptionsContainer: {
    gap: 12,
    marginRight: 16,
  },
  sortOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  sortOptionSelected: {
    backgroundColor: colors.primary,
  },
  sortOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.primary,
  },
  sortOptionTextSelected: {
    color: colors.background,
    fontWeight: '600',
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 16,
    color: colors.text.secondary,
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  restaurantsList: {
    padding: 16,
    paddingBottom: 100,
  },
  restaurantCard: {
    backgroundColor: colors.background,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  restaurantImageContainer: {
    position: 'relative',
    height: 180,
  },
  restaurantImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  badgeContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  promoBadge: {
    backgroundColor: colors.secondary,
  },
  promoBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.background,
  },
  openBadge: {
    backgroundColor: colors.success,
  },
  closedBadge: {
    backgroundColor: colors.error,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  openBadgeText: {
    color: colors.background,
  },
  closedBadgeText: {
    color: colors.background,
  },
  restaurantInfo: {
    padding: 16,
  },
  restaurantName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
  },
  restaurantType: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: 12,
  },
  restaurantMeta: {
    gap: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  reviewCount: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  deliveryFeeContainer: {
    alignSelf: 'flex-start',
  },
  deliveryFeeText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
});

export default RestaurantListScreen;
