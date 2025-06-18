import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StatusBar,
  SafeAreaView,
  ActivityIndicator,
  Animated,
  Keyboard,
  RefreshControl,
  AccessibilityInfo,
  ScrollView,
  Modal,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
// import { Audio } from 'expo-av';
// import * as Speech from 'expo-speech';
import { Restaurant } from '../../services/restaurantService';
import { Product } from '../../services/productService';
import { Shop } from '../../services/shopService';
import { Category } from '../../types/category';
import { accessibilityColors } from '../../constants/accessibilityTheme';
import { HapticFeedback } from '../../utils/hapticFeedback';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useUnifiedSearch,
  useSearchSuggestions,
  useSearchHistory,
  useSearchCache,
  usePopularSuggestions,
  usePopularCategories
} from '../../hooks/useSearchQuery';
import {
  AdvancedSearchFilters,
  SearchSuggestion
} from '../../services/searchService';

// Types pour les paramètres de route
interface RouteParams {
  query?: string;
}

// Types pour les filtres avancés (utilise maintenant AdvancedSearchFilters du service)
interface LegacyAdvancedFilters {
  minRating: number;
  maxDeliveryFee: number;
  maxDistance: number;
  minPrice: number;
  maxPrice: number;
  deliveryTime: number;
  sortBy: 'relevance' | 'rating' | 'distance' | 'price' | 'delivery_time';
  categories: string[];
}

// Types pour les suggestions de recherche (utilise maintenant le type du service)
// interface SearchSuggestion est importée du service

// Types pour le cache de recherche (maintenant géré par le service)
// interface SearchCache est gérée par le service de recherche

// Types pour les skeletons de chargement
interface SkeletonProps {
  count?: number;
  type: 'restaurant' | 'product' | 'shop' | 'category' | 'suggestion';
}

// Type pour les onglets de recherche
type SearchTab = 'restaurants' | 'products' | 'shops';

// Configuration des onglets de recherche
interface TabConfig {
  key: SearchTab;
  label: string;
  icon: string;
  accessibilityLabel: string;
}

const SEARCH_TABS: TabConfig[] = [
  {
    key: 'restaurants',
    label: 'Restaurants',
    icon: 'restaurant-outline',
    accessibilityLabel: 'restaurants'
  },
  {
    key: 'products',
    label: 'Plats',
    icon: 'fast-food-outline',
    accessibilityLabel: 'plats'
  },
  {
    key: 'shops',
    label: 'Boutiques',
    icon: 'storefront-outline',
    accessibilityLabel: 'boutiques'
  }
];

const SearchScreen: React.FC = () => {
  // Vérification de sécurité pour React Query
  try {
    useQueryClient();
  } catch (error) {
    console.error('❌ Erreur useQueryClient:', error);
    // Fallback en cas d'erreur
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Text style={{ fontSize: 16, color: '#666', textAlign: 'center' }}>
            Erreur d'initialisation. Veuillez redémarrer l'application.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const navigation = useNavigation();
  const route = useRoute();

  // Gestion sécurisée des paramètres de route
  const routeParams = route.params as RouteParams | undefined;
  const initialQuery = routeParams?.query || '';

  // États principaux
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<SearchTab>('restaurants');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showVoiceSearch, setShowVoiceSearch] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Filtres avancés - Définis avant les hooks
  const [searchFilters, setSearchFilters] = useState<AdvancedSearchFilters>({
    min_rating: 0,
    max_delivery_fee: 10000,
    radius_km: 50,
    min_price: 0,
    max_price: 50000,
    max_delivery_time: 60,
    sort_by: 'relevance',
    categories: [],
    is_open: true,
    is_verified: true,
    is_available: true,
    limit: 20,
    offset: 0,
  });

  // Hooks de recherche optimisés avec Supabase
  const {
    data: searchResults,
    restaurants,
    products,
    shops,
    categories,
    total,
    isLoading: isSearching,
    isFetching: isSearchFetching,
    isError: searchError,
    performSearch,
    invalidateSearch,
    refetch: refetchSearch
  } = useUnifiedSearch(debouncedQuery, searchFilters, {
    enabled: debouncedQuery.length >= 2
  });

  const {
    suggestions,
    isLoading: suggestionsLoading,
    isFetching: suggestionsFetching
  } = useSearchSuggestions(searchQuery, {
    enabled: showSuggestions && searchQuery.length >= 1,
    limit: 8
  });

  const {
    history: searchHistory,
    clearHistory: clearSearchHistoryHook,
    isClearingHistory,
    removeFromHistory: removeFromHistoryHook,
    isRemovingFromHistory
  } = useSearchHistory();

  const { clearSearchCache } = useSearchCache();

  // Hooks pour les données dynamiques Supabase
  const {
    popularSuggestions,
    isLoading: popularSuggestionsLoading
  } = usePopularSuggestions(6);

  const {
    categories: categoryData,
    isLoading: categoriesLoading
  } = usePopularCategories(6);

  // Références et animations
  const searchInputRef = useRef<TextInput>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Animation d'entrée et initialisation
  useEffect(() => {
    // Animation d'entrée
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Focus automatique sur la barre de recherche
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 300);

    // Si une query initiale est fournie, l'ajouter à l'historique
    if (initialQuery) {
      performSearch(initialQuery);
    }
  }, [initialQuery, performSearch]);

  // Historique de recherche géré par useSearchHistory hook

  // Fonction pour supprimer un élément individuel de l'historique
  const handleRemoveFromHistory = useCallback((searchTerm: string) => {
    HapticFeedback.light();
    removeFromHistoryHook(searchTerm);
  }, [removeFromHistoryHook]);

  // Gestion de la recherche avec debounce amélioré (300ms)
  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
    setShowSuggestions(text.length > 0);

    // Debounce pour éviter trop de requêtes
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Debounce pour la recherche principale (300ms)
    debounceTimer.current = setTimeout(() => {
      setDebouncedQuery(text);
      if (text.trim()) {
        performSearch(text.trim()); // Utilise le hook pour sauvegarder dans l'historique
      }
    }, 300);
  }, [performSearch]);

  // Suggestions et cache gérés par les hooks optimisés

  // Les données de recherche viennent maintenant des hooks optimisés
  // (restaurants, products, shops, categories sont définis dans useUnifiedSearch)

  // Catégories gérées par useUnifiedSearch

  // Produits et boutiques gérés par useUnifiedSearch

  // Fonctions de recherche vocale
  const startVoiceSearch = useCallback(async () => {
    try {
      HapticFeedback.medium();
      setIsListening(true);
      setShowVoiceSearch(true);

      // Temporairement désactivé - problème avec expo-av
      Alert.alert('Fonctionnalité temporairement indisponible', 'La recherche vocale sera bientôt disponible.');
      setIsListening(false);
      setShowVoiceSearch(false);
      return;

      // // Demander les permissions audio
      // const { status } = await Audio.requestPermissionsAsync();
      // if (status !== 'granted') {
      //   Alert.alert('Permission requise', 'L\'accès au microphone est nécessaire pour la recherche vocale.');
      //   setIsListening(false);
      //   setShowVoiceSearch(false);
      //   return;
      // }

      // Simuler la reconnaissance vocale (à remplacer par une vraie implémentation)
      setTimeout(() => {
        setIsListening(false);
        setShowVoiceSearch(false);
        // Exemple de résultat vocal
        const voiceResults = [
          'Restaurant africain',
          'Poulet Yassa',
          'Livraison rapide',
          'Épicerie bio'
        ];
        const voiceResult = voiceResults[Math.floor(Math.random() * voiceResults.length)];
        setSearchQuery(voiceResult);
        setDebouncedQuery(voiceResult);
        HapticFeedback.light();

        // Annoncer le résultat vocalement
        // Speech.speak(`Recherche pour ${voiceResult}`, {
        //   language: 'fr-FR',
        //   pitch: 1.0,
        //   rate: 0.8,
        // });
      }, 3000);

    } catch (error) {
      console.error('Erreur recherche vocale:', error);
      setIsListening(false);
      setShowVoiceSearch(false);
      Alert.alert('Erreur', 'Impossible d\'utiliser la recherche vocale.');
    }
  }, []);

  const stopVoiceSearch = useCallback(() => {
    setIsListening(false);
    setShowVoiceSearch(false);
    HapticFeedback.light();
  }, []);

  // Fonction de rafraîchissement avec les nouveaux hooks
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    HapticFeedback.light();

    try {
      await refetchSearch();
      invalidateSearch(); // Invalide le cache pour forcer un nouveau fetch
    } catch (error) {
      console.error('Error refreshing search results:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchSearch, invalidateSearch]);

  // Données des recherches récentes (100% Supabase - pas de fallback mock)
  const recentSearches = searchHistory;

  // Données dynamiques Supabase (plus de données mock)
  // popularSuggestions et categoryData viennent maintenant des hooks

  // Navigation vers restaurant avec haptic feedback
  const navigateToRestaurant = useCallback((restaurant: Restaurant) => {
    console.log('🏪 Navigating to restaurant:', restaurant.business_name);
    HapticFeedback.light();
    performSearch(searchQuery); // Sauvegarde dans l'historique via le hook
    (navigation as any).navigate('Establishment', { restaurantId: restaurant.id });
  }, [navigation, searchQuery, performSearch]);

  // Navigation vers catégorie avec haptic feedback
  const navigateToCategory = useCallback((category: Category) => {
    console.log('📂 Navigating to category:', category.name);
    HapticFeedback.light();
    performSearch(searchQuery); // Sauvegarde dans l'historique via le hook
    (navigation as any).navigate('CategoryRestaurants', {
      categoryId: category.id,
      categoryName: category.name
    });
  }, [navigation, searchQuery, performSearch]);

  // Navigation vers produit avec haptic feedback
  const navigateToProduct = useCallback((product: Product) => {
    console.log('🍽️ Navigating to product:', product.name);
    HapticFeedback.light();
    performSearch(searchQuery); // Sauvegarde dans l'historique via le hook
    (navigation as any).navigate('Product', {
      productId: product.id,
      merchantId: product.merchant_id
    });
  }, [navigation, searchQuery, performSearch]);

  // Navigation vers boutique avec haptic feedback
  const navigateToShop = useCallback((shop: Shop) => {
    console.log('🏪 Navigating to shop:', shop.business_name);
    HapticFeedback.light();
    performSearch(searchQuery); // Sauvegarde dans l'historique via le hook
    (navigation as any).navigate('Establishment', {
      restaurantId: shop.id,
      shopType: shop.business_type
    });
  }, [navigation, searchQuery, performSearch]);

  // Recherche populaire avec haptic feedback
  const handlePopularSearch = useCallback((query: string) => {
    setSearchQuery(query);
    setDebouncedQuery(query);
    HapticFeedback.light();
    performSearch(query); // Sauvegarde dans l'historique via le hook
    Keyboard.dismiss();
  }, [performSearch]);

  // Gestion des suggestions
  const handleSuggestionPress = useCallback((suggestion: SearchSuggestion) => {
    setSearchQuery(suggestion.text);
    setDebouncedQuery(suggestion.text);
    setShowSuggestions(false);
    HapticFeedback.light();
    performSearch(suggestion.text); // Sauvegarde dans l'historique via le hook
    Keyboard.dismiss();
  }, [performSearch]);

  // Composants de skeleton de chargement
  const RestaurantSkeleton = useCallback(({ count = 3 }: { count?: number }) => (
    <View>
      {Array.from({ length: count }).map((_, index) => (
        <Animated.View
          key={index}
          style={[
            styles.resultItem,
            styles.skeletonItem,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={[styles.resultImage, styles.skeletonImage]} />
          <View style={styles.resultContent}>
            <View style={[styles.skeletonText, { width: '70%', height: 16 }]} />
            <View style={[styles.skeletonText, { width: '90%', height: 12, marginTop: 8 }]} />
            <View style={[styles.skeletonText, { width: '60%', height: 12, marginTop: 4 }]} />
            <View style={styles.resultMeta}>
              <View style={[styles.skeletonText, { width: 40, height: 12 }]} />
              <View style={[styles.skeletonText, { width: 60, height: 12 }]} />
              <View style={[styles.skeletonText, { width: 50, height: 12 }]} />
            </View>
          </View>
        </Animated.View>
      ))}
    </View>
  ), [fadeAnim, slideAnim]);

  const CategorySkeleton = useCallback(({ count = 2 }: { count?: number }) => (
    <View>
      {Array.from({ length: count }).map((_, index) => (
        <Animated.View
          key={index}
          style={[
            styles.resultItem,
            styles.skeletonItem,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={[styles.categoryIcon, styles.skeletonIcon]} />
          <View style={styles.resultContent}>
            <View style={[styles.skeletonText, { width: '60%', height: 16 }]} />
            <View style={[styles.skeletonText, { width: '80%', height: 12, marginTop: 8 }]} />
          </View>
        </Animated.View>
      ))}
    </View>
  ), [fadeAnim, slideAnim]);

  // Gestion des catégories
  const handleCategoryPress = useCallback((categoryName: string) => {
    handlePopularSearch(categoryName.toLowerCase());
  }, [handlePopularSearch]);

  // Gestion des onglets avec haptic feedback
  const handleTabChange = useCallback((tab: SearchTab) => {
    setActiveTab(tab);
    HapticFeedback.light();
  }, []);

  // Rendu d'un restaurant avec accessibilité (sans hooks dans render)
  const renderRestaurant = useCallback(({ item }: { item: Restaurant; index: number }) => {
    return (
      <TouchableOpacity
        style={styles.resultItem}
          onPress={() => navigateToRestaurant(item)}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Restaurant ${item.business_name}, note ${item.rating?.toFixed(1) || '4.0'} étoiles, livraison ${item.delivery_fee?.toLocaleString() || '500'} FCFA`}
          accessibilityHint="Appuyez pour voir les détails du restaurant"
        >
          <Image
            source={{
              uri: item.logo_url || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=100&h=100&fit=crop'
            }}
            style={styles.resultImage}
            accessible={true}
            accessibilityLabel={`Logo de ${item.business_name}`}
          />
          <View style={styles.resultContent}>
            <Text style={styles.resultTitle} numberOfLines={1}>
              {item.business_name}
            </Text>
            <Text style={styles.resultSubtitle} numberOfLines={2}>
              {item.description || 'Restaurant africain authentique'}
            </Text>
            <View style={styles.resultMeta}>
              <View style={styles.metaItem}>
                <Ionicons name="star" size={14} color="#FFD700" />
                <Text style={styles.metaText}>{item.rating?.toFixed(1) || '4.0'}</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="bicycle-outline" size={14} color={accessibilityColors.primary.main} />
                <Text style={styles.deliveryText}>{item.delivery_fee?.toLocaleString() || '500'} FCFA</Text>
              </View>
              {item.distance && (
                <View style={styles.metaItem}>
                  <Ionicons name="location-outline" size={14} color={accessibilityColors.text.tertiary} />
                  <Text style={styles.metaText}>{item.distance.toFixed(1)} km</Text>
                </View>
              )}
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={accessibilityColors.text.tertiary} />
        </TouchableOpacity>
    );
  }, [navigateToRestaurant]);

  // Rendu d'une catégorie avec accessibilité
  const renderCategory = useCallback(({ item }: { item: Category }) => (
    <TouchableOpacity
      style={styles.resultItem}
      onPress={() => navigateToCategory(item)}
      activeOpacity={0.8}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`Catégorie ${item.name}`}
      accessibilityHint="Appuyez pour voir les restaurants de cette catégorie"
    >
      <View style={[styles.categoryIcon, { backgroundColor: item.color }]}>
        <Ionicons name={item.icon_name as any} size={24} color="#fff" />
      </View>
      <View style={styles.resultContent}>
        <Text style={styles.resultTitle}>{item.name}</Text>
        <Text style={styles.resultSubtitle} numberOfLines={2}>
          {`Découvrez les services de ${item.name.toLowerCase()}`}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={accessibilityColors.text.tertiary} />
    </TouchableOpacity>
  ), [navigateToCategory]);

  // Rendu d'un produit avec accessibilité
  const renderProduct = useCallback(({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.resultItem}
      onPress={() => navigateToProduct(item)}
      activeOpacity={0.8}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`Produit ${item.name}, ${item.price} ${item.currency}, ${item.merchant_name}`}
      accessibilityHint="Appuyez pour voir les détails du produit"
    >
      <Image
        source={{
          uri: item.image_url || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=100&h=100&fit=crop'
        }}
        style={styles.resultImage}
        resizeMode="cover"
      />
      <View style={styles.resultContent}>
        <Text style={styles.resultTitle} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.resultSubtitle} numberOfLines={2}>
          {item.description || 'Délicieux plat africain'}
        </Text>
        <View style={styles.resultMeta}>
          <View style={styles.metaItem}>
            <Text style={styles.priceText}>{item.price.toLocaleString()} {item.currency}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="storefront-outline" size={14} color={accessibilityColors.text.tertiary} />
            <Text style={styles.metaText}>{item.merchant_name}</Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={accessibilityColors.text.tertiary} />
    </TouchableOpacity>
  ), [navigateToProduct]);

  // Rendu d'une boutique avec accessibilité
  const renderShop = useCallback(({ item }: { item: Shop }) => (
    <TouchableOpacity
      style={styles.resultItem}
      onPress={() => navigateToShop(item)}
      activeOpacity={0.8}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`Boutique ${item.business_name}, note ${item.rating?.toFixed(1) || '4.0'} étoiles, livraison ${item.delivery_fee?.toLocaleString() || '500'} FCFA`}
      accessibilityHint="Appuyez pour voir les détails de la boutique"
    >
      <Image
        source={{
          uri: item.logo_url || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=100&h=100&fit=crop'
        }}
        style={styles.resultImage}
        resizeMode="cover"
      />
      <View style={styles.resultContent}>
        <Text style={styles.resultTitle} numberOfLines={1}>
          {item.business_name}
        </Text>
        <Text style={styles.resultSubtitle} numberOfLines={2}>
          {item.description || `${item.business_type} de qualité`}
        </Text>
        <View style={styles.resultMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={styles.metaText}>{item.rating?.toFixed(1) || '4.0'}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="bicycle-outline" size={14} color={accessibilityColors.text.tertiary} />
            <Text style={styles.metaText}>{item.delivery_fee?.toLocaleString() || '500'} FCFA</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name={item.is_open ? 'checkmark-circle' : 'close-circle'} size={14} color={item.is_open ? '#4CAF50' : '#F44336'} />
            <Text style={[styles.metaText, { color: item.is_open ? '#4CAF50' : '#F44336' }]}>
              {item.is_open ? 'Ouvert' : 'Fermé'}
            </Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={accessibilityColors.text.tertiary} />
    </TouchableOpacity>
  ), [navigateToShop]);

  // États de chargement et résultats avec les nouveaux hooks
  const isLoading = isSearching || isSearchFetching;
  const hasResults = restaurants.length > 0 || products.length > 0 || shops.length > 0 || categories.length > 0;

  // Helper function pour obtenir le nombre de résultats par onglet
  const getTabResultCount = useCallback((tabKey: SearchTab): number => {
    switch (tabKey) {
      case 'restaurants':
        return restaurants.length;
      case 'products':
        return products.length;
      case 'shops':
        return shops.length;
      default:
        return 0;
    }
  }, [restaurants.length, products.length, shops.length]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header avec titre et barre de recherche */}
      <View style={styles.headerContainer}>
        {/* Titre avec bouton retour */}
        <View style={styles.titleHeader}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retour"
            accessibilityHint="Retourner à l'écran précédent"
          >
            <Ionicons name="arrow-back" size={24} color={accessibilityColors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rechercher</Text>
        </View>

        {/* Barre de recherche */}
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={20} color={accessibilityColors.text.tertiary} style={styles.searchIcon} />
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Restaurants, plats, produits..."
              placeholderTextColor={accessibilityColors.interactive.placeholder}
              value={searchQuery}
              onChangeText={handleSearchChange}
              returnKeyType="search"
              autoCorrect={false}
              accessible={true}
              accessibilityLabel="Champ de recherche"
              accessibilityHint="Tapez pour rechercher des restaurants ou des plats"
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  setDebouncedQuery('');
                  setShowSuggestions(false);
                  HapticFeedback.light();
                }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Effacer la recherche"
                style={styles.clearButton}
              >
                <Ionicons name="close-circle" size={20} color={accessibilityColors.text.tertiary} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={startVoiceSearch}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Recherche vocale"
                accessibilityHint="Appuyez pour utiliser la recherche vocale"
                style={styles.voiceButton}
              >
                <Ionicons
                  name={isListening ? "mic" : "mic-outline"}
                  size={20}
                  color={isListening ? "#0DCAA8" : accessibilityColors.text.tertiary}
                />
              </TouchableOpacity>
            )}
          </View>
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowFilters(!showFilters)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Filtres de recherche"
            >
              <Ionicons name="options-outline" size={20} color={accessibilityColors.primary.main} />
            </TouchableOpacity>
          )}
        </View>

        {/* Suggestions de recherche */}
        {showSuggestions && suggestions.length > 0 && (
          <View style={styles.suggestionsDropdown}>
            <ScrollView
              style={styles.suggestionsScrollView}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {suggestions.map((suggestion) => (
                <TouchableOpacity
                  key={suggestion.id}
                  style={styles.suggestionItem}
                  onPress={() => handleSuggestionPress(suggestion)}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Suggestion: ${suggestion.text}`}
                >
                  <Ionicons
                    name={(suggestion.icon as any) || 'search-outline'}
                    size={16}
                    color={accessibilityColors.text.tertiary}
                    style={styles.suggestionIcon}
                  />
                  <Text style={styles.suggestionItemText}>{suggestion.text}</Text>
                  <Text style={styles.suggestionType}>
                    {suggestion.type === 'history' ? 'Récent' : 'Populaire'}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Modal de recherche vocale */}
      <Modal
        visible={showVoiceSearch}
        transparent={true}
        animationType="fade"
        onRequestClose={stopVoiceSearch}
      >
        <View style={styles.voiceModalOverlay}>
          <View style={styles.voiceModalContent}>
            <TouchableOpacity
              style={styles.voiceModalClose}
              onPress={stopVoiceSearch}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Fermer la recherche vocale"
            >
              <Ionicons name="close" size={24} color={accessibilityColors.text.primary} />
            </TouchableOpacity>

            <Animated.View style={[
              styles.voiceIconContainer,
              {
                transform: [{ scale: isListening ? 1.2 : 1.0 }],
              }
            ]}>
              <Ionicons
                name="mic"
                size={64}
                color={isListening ? "#0DCAA8" : accessibilityColors.text.tertiary}
              />
            </Animated.View>

            <Text style={styles.voiceModalTitle}>
              {isListening ? 'Écoute en cours...' : 'Recherche vocale'}
            </Text>
            <Text style={styles.voiceModalSubtitle}>
              {isListening
                ? 'Parlez maintenant pour rechercher'
                : 'Appuyez sur le microphone pour commencer'
              }
            </Text>

            {isListening && (
              <View style={styles.voiceWaveContainer}>
                {Array.from({ length: 5 }).map((_, index) => (
                  <Animated.View
                    key={index}
                    style={[
                      styles.voiceWave,
                      {
                        transform: [{ scaleY: Math.random() * 2 + 0.5 }],
                      }
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Modal de filtres avancés */}
      <Modal
        visible={showFilters}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={styles.filterModalOverlay}>
          <View style={styles.filterModalContent}>
            <View style={styles.filterModalHeader}>
              <Text style={styles.filterModalTitle}>Filtres de recherche</Text>
              <TouchableOpacity
                onPress={() => setShowFilters(false)}
                style={styles.filterModalClose}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Fermer les filtres"
              >
                <Ionicons name="close" size={24} color={accessibilityColors.text.primary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filterModalBody} showsVerticalScrollIndicator={false}>
              {/* Tri */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Trier par</Text>
                <View style={styles.sortOptions}>
                  {[
                    { key: 'relevance', label: 'Pertinence' },
                    { key: 'rating', label: 'Note' },
                    { key: 'distance', label: 'Distance' },
                    { key: 'price', label: 'Prix' },
                    { key: 'delivery_time', label: 'Temps de livraison' },
                  ].map((option) => (
                    <TouchableOpacity
                      key={option.key}
                      style={[
                        styles.sortOption,
                        searchFilters.sort_by === option.key && styles.sortOptionActive,
                      ]}
                      onPress={() => {
                        setSearchFilters(prev => ({ ...prev, sort_by: option.key as any }));
                        HapticFeedback.light();
                      }}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: searchFilters.sort_by === option.key }}
                    >
                      <Text style={[
                        styles.sortOptionText,
                        searchFilters.sort_by === option.key && styles.sortOptionTextActive,
                      ]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Note minimale */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Note minimale: {searchFilters.min_rating?.toFixed(1) || '0.0'} ⭐</Text>
                <View style={styles.ratingOptions}>
                  {[0, 3.0, 3.5, 4.0, 4.5].map((rating) => (
                    <TouchableOpacity
                      key={rating}
                      style={[
                        styles.ratingOption,
                        searchFilters.min_rating === rating && styles.ratingOptionActive,
                      ]}
                      onPress={() => {
                        setSearchFilters(prev => ({ ...prev, min_rating: rating }));
                        HapticFeedback.light();
                      }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Note minimale ${rating} étoiles`}
                    >
                      <Text style={[
                        styles.ratingOptionText,
                        searchFilters.min_rating === rating && styles.ratingOptionTextActive,
                      ]}>
                        {rating === 0 ? 'Toutes' : `${rating}+`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Distance maximale */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Distance max: {searchFilters.radius_km || 50} km</Text>
                <View style={styles.distanceOptions}>
                  {[5, 10, 20, 50].map((distance) => (
                    <TouchableOpacity
                      key={distance}
                      style={[
                        styles.distanceOption,
                        searchFilters.radius_km === distance && styles.distanceOptionActive,
                      ]}
                      onPress={() => {
                        setSearchFilters(prev => ({ ...prev, radius_km: distance }));
                        HapticFeedback.light();
                      }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Distance maximale ${distance} kilomètres`}
                    >
                      <Text style={[
                        styles.distanceOptionText,
                        searchFilters.radius_km === distance && styles.distanceOptionTextActive,
                      ]}>
                        {distance} km
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Frais de livraison */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Frais de livraison max: {searchFilters.max_delivery_fee?.toLocaleString() || '10000'} FCFA</Text>
                <View style={styles.deliveryFeeOptions}>
                  {[1000, 2000, 5000, 10000].map((fee) => (
                    <TouchableOpacity
                      key={fee}
                      style={[
                        styles.deliveryFeeOption,
                        searchFilters.max_delivery_fee === fee && styles.deliveryFeeOptionActive,
                      ]}
                      onPress={() => {
                        setSearchFilters(prev => ({ ...prev, max_delivery_fee: fee }));
                        HapticFeedback.light();
                      }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Frais de livraison maximum ${fee.toLocaleString()} FCFA`}
                    >
                      <Text style={[
                        styles.deliveryFeeOptionText,
                        searchFilters.max_delivery_fee === fee && styles.deliveryFeeOptionTextActive,
                      ]}>
                        {fee.toLocaleString()} FCFA
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View style={styles.filterModalFooter}>
              <TouchableOpacity
                style={styles.resetFiltersButton}
                onPress={() => {
                  setSearchFilters({
                    min_rating: 0,
                    max_delivery_fee: 10000,
                    radius_km: 50,
                    min_price: 0,
                    max_price: 50000,
                    max_delivery_time: 60,
                    sort_by: 'relevance',
                    categories: [],
                    is_open: true,
                    is_verified: true,
                    is_available: true,
                    limit: 20,
                    offset: 0,
                  });
                  HapticFeedback.medium();
                }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Réinitialiser tous les filtres"
              >
                <Text style={styles.resetFiltersButtonText}>Réinitialiser</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.applyFiltersButton}
                onPress={() => {
                  setShowFilters(false);
                  HapticFeedback.medium();
                }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Appliquer les filtres"
              >
                <Text style={styles.applyFiltersButtonText}>Appliquer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Animated.View style={[
        styles.content,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: scaleAnim }
          ]
        }
      ]}>
        {searchQuery.length === 0 ? (
          // Interface de recherche vide
          <ScrollView
            style={styles.emptyStateContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* Filtres de catégories */}
            <View style={styles.categoryFilters}>
              {SEARCH_TABS.map((tab) => {
                const isActive = activeTab === tab.key;

                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.filterChip, isActive && styles.activeFilter]}
                    onPress={() => handleTabChange(tab.key)}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtre ${tab.accessibilityLabel}`}
                  >
                    <Ionicons
                      name={tab.icon as any}
                      size={16}
                      color="#666"
                    />
                    <Text style={styles.filterText}>{tab.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Recherches récentes - 100% Supabase */}
            {recentSearches.length > 0 && (
              <View style={styles.recentSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Recherches récentes</Text>
                  <TouchableOpacity onPress={() => clearSearchHistoryHook()}>
                    <Text style={styles.clearText}>Effacer l'historique</Text>
                  </TouchableOpacity>
                </View>
                {recentSearches.map((search, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.recentItem}
                    onPress={() => handlePopularSearch(search)}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Recherche récente: ${search}`}
                  >
                    <Ionicons name="time-outline" size={20} color="#999" />
                    <Text style={styles.recentText}>{search}</Text>
                    <TouchableOpacity
                      style={styles.removeButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleRemoveFromHistory(search);
                      }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Supprimer ${search} de l'historique`}
                      disabled={isRemovingFromHistory}
                    >
                      <Ionicons
                        name="close"
                        size={16}
                        color={isRemovingFromHistory ? "#ccc" : "#999"}
                      />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Suggestions populaires - 100% Supabase */}
            <View style={styles.suggestionsSection}>
              <Text style={styles.sectionTitle}>Suggestions populaires</Text>
              {popularSuggestionsLoading ? (
                <View style={styles.suggestionsGrid}>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <View key={index} style={[styles.suggestionChip, styles.skeletonChip]}>
                      <View style={[styles.skeletonText, { width: '80%', height: 14 }]} />
                    </View>
                  ))}
                </View>
              ) : popularSuggestions.length > 0 ? (
                <View style={styles.suggestionsGrid}>
                  {popularSuggestions.map((suggestion, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.suggestionChip}
                      onPress={() => handlePopularSearch(suggestion)}
                      activeOpacity={0.7}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Suggestion: ${suggestion}`}
                    >
                      <Text style={styles.suggestionText}>{suggestion}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyStateSmall}>
                  <Text style={styles.emptyStateText}>Aucune suggestion disponible</Text>
                  <Text style={styles.emptyStateSubtext}>Les suggestions apparaîtront ici</Text>
                </View>
              )}
            </View>

            {/* Explorer par catégorie - 100% Supabase */}
            <View style={styles.categorySection}>
              <Text style={styles.sectionTitle}>Explorer par catégorie</Text>
              {categoriesLoading ? (
                <View style={styles.categoryGrid}>
                  {Array.from({ length: 4 }).map((_, index) => (
                    <View key={index} style={[styles.categoryCard, styles.skeletonCard]}>
                      <View style={[styles.categoryImage, styles.skeletonImage]} />
                      <View style={styles.categoryOverlay}>
                        <View style={[styles.skeletonText, { width: '70%', height: 16, marginBottom: 4 }]} />
                        <View style={[styles.skeletonText, { width: '90%', height: 12 }]} />
                      </View>
                    </View>
                  ))}
                </View>
              ) : categoryData.length > 0 ? (
                <View style={styles.categoryGrid}>
                  {categoryData.map((category) => (
                    <TouchableOpacity
                      key={category.id}
                      style={styles.categoryCard}
                      onPress={() => handleCategoryPress(category.name)}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Catégorie ${category.name}, ${category.count}`}
                    >
                      <Image
                        source={{ uri: category.image }}
                        style={styles.categoryImage}
                        resizeMode="cover"
                        onError={() => {
                          // Fallback en cas d'erreur d'image
                          console.log('Erreur de chargement image pour:', category.name);
                        }}
                      />
                      <View style={styles.categoryOverlay}>
                        <Text style={styles.categoryName}>{category.name}</Text>
                        <Text style={styles.categoryCount}>{category.count}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyStateSmall}>
                  <Text style={styles.emptyStateText}>Aucune catégorie disponible</Text>
                  <Text style={styles.emptyStateSubtext}>Vérifiez votre connexion internet</Text>
                </View>
              )}
            </View>
          </ScrollView>
        ) : (
          // Résultats de recherche
          <View style={styles.resultsContainer}>
            {/* Tabs avec accessibilité */}
            <View style={styles.tabsContainer}>
              {SEARCH_TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                const resultCount = getTabResultCount(tab.key);

                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.tab, isActive && styles.activeTab]}
                    onPress={() => handleTabChange(tab.key)}
                    accessible={true}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={`Onglet ${tab.accessibilityLabel}, ${resultCount} résultats`}
                  >
                    <Ionicons
                      name={tab.icon as any}
                      size={16}
                      color={isActive ? accessibilityColors.primary.dark : accessibilityColors.text.secondary}
                    />
                    <Text style={[styles.tabText, isActive && styles.activeTabText]}>
                      {tab.label}
                    </Text>
                    <View style={styles.tabBadge}>
                      <Text style={styles.tabBadgeText}>{resultCount}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Contenu des résultats */}
            {isLoading || isSearchFetching ? (
              <View style={styles.loadingContainer}>
                <View style={styles.loadingHeader}>
                  <Text style={styles.loadingHeaderText}>
                    {activeTab === 'restaurants' ? 'Recherche de restaurants...' :
                     activeTab === 'products' ? 'Recherche de plats...' :
                     activeTab === 'shops' ? 'Recherche de boutiques...' :
                     'Recherche en cours...'}
                  </Text>
                </View>
                {activeTab === 'restaurants' ? (
                  <RestaurantSkeleton count={5} />
                ) : activeTab === 'products' ? (
                  <RestaurantSkeleton count={5} />
                ) : activeTab === 'shops' ? (
                  <RestaurantSkeleton count={5} />
                ) : (
                  <CategorySkeleton count={4} />
                )}
              </View>
            ) : !hasResults ? (
              <ScrollView
                style={styles.emptyContainer}
                contentContainerStyle={styles.emptyScrollContent}
                showsVerticalScrollIndicator={false}
                accessible={true}
                accessibilityLabel="État vide de recherche"
              >
                {/* Enhanced empty state matching the provided image */}
                <View style={styles.emptyContentWrapper}>
                  <View style={styles.emptyIconContainer}>
                    <Ionicons name="search-outline" size={64} color={accessibilityColors.primary.main} />
                  </View>
                  <View style={styles.emptyTextContainer}>
                    <Text style={styles.emptyText}>Aucun résultat trouvé</Text>
                    <Text style={styles.emptySubtext}>
                      Nous n'avons trouvé aucun plat correspondant à votre recherche. Essayez d'autres mots-clés.
                    </Text>
                  </View>
                </View>

                {/* Suggestions populaires section */}
                <View style={styles.suggestionsPopularSection}>
                  <Text style={styles.suggestionsPopularTitle}>Suggestions populaires</Text>
                  <View style={styles.popularSuggestionsGrid}>
                    {[
                      { text: 'Cuisine Africaine', icon: 'close-outline' },
                      { text: 'Street Food', icon: 'car-outline' }
                    ].map((suggestion, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.popularSuggestionChip}
                        onPress={() => handlePopularSearch(suggestion.text)}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Suggestion populaire: ${suggestion.text}`}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={suggestion.icon as any}
                          size={18}
                          color="#333"
                          style={styles.popularSuggestionIcon}
                        />
                        <Text style={styles.popularSuggestionText}>{suggestion.text}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.resetFiltersButton}
                  onPress={handleRefresh}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Réinitialiser les filtres"
                >
                  <Text style={styles.resetFiltersButtonText}>Réinitialiser les filtres</Text>
                </TouchableOpacity>

                {/* Explorer les restaurants section */}
                <View style={styles.exploreSection}>
                  <Text style={styles.exploreSectionTitle}>Explorer les restaurants près de vous</Text>
                </View>

                {/* Help section */}
                <View style={styles.helpSection}>
                  <Text style={styles.helpSectionTitle}>Besoin d'aide pour trouver ce que vous cherchez ?</Text>
                  <View style={styles.helpSearchContainer}>
                    <TextInput
                      style={styles.helpSearchInput}
                      placeholder="Décrivez ce que vous souhaitez..."
                      placeholderTextColor="#999"
                    />
                    <Ionicons name="search-outline" size={20} color="#999" />
                  </View>
                </View>

                {/* Filter chips at bottom */}
                <View style={styles.bottomFiltersSection}>
                  <View style={styles.bottomFiltersGrid}>
                    {[
                      'Livraison gratuite',
                      '4,5+',
                      'Moins de 30 min'
                    ].map((filter, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.bottomFilterChip}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Filtre: ${filter}`}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.bottomFilterText}>{filter}</Text>
                        <Ionicons name="chevron-down-outline" size={16} color="#666" />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </ScrollView>
            ) : (
              <>
                {activeTab === 'restaurants' ? (
                  <FlatList<Restaurant>
                    data={restaurants}
                    renderItem={renderRestaurant}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={
                      <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={handleRefresh}
                        colors={[accessibilityColors.primary.main]}
                        tintColor={accessibilityColors.primary.main}
                      />
                    }
                    accessible={true}
                    accessibilityLabel="Liste des restaurants"
                  />
                ) : activeTab === 'products' ? (
                  <FlatList<Product>
                    data={products}
                    renderItem={renderProduct}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={
                      <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={handleRefresh}
                        colors={[accessibilityColors.primary.main]}
                        tintColor={accessibilityColors.primary.main}
                      />
                    }
                    accessible={true}
                    accessibilityLabel="Liste des plats"
                  />
                ) : activeTab === 'shops' ? (
                  <FlatList<Shop>
                    data={shops}
                    renderItem={renderShop}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={
                      <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={handleRefresh}
                        colors={[accessibilityColors.primary.main]}
                        tintColor={accessibilityColors.primary.main}
                      />
                    }
                    accessible={true}
                    accessibilityLabel="Liste des boutiques"
                  />
                ) : (
                  <FlatList<Category>
                    data={categories}
                    renderItem={renderCategory}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={
                      <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={handleRefresh}
                        colors={[accessibilityColors.primary.main]}
                        tintColor={accessibilityColors.primary.main}
                      />
                    }
                    accessible={true}
                    accessibilityLabel="Liste des catégories"
                  />
                )}
              </>
            )}
          </View>
        )}
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  headerContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    marginTop: 50,
    paddingBottom: 12,
  },
  titleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: accessibilityColors.text.primary,
    marginLeft: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    marginTop: 50,
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
    marginRight: 12,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
  },
  clearButton: {
    padding: 4,
    minWidth: 28,
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
    marginLeft: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: accessibilityColors.text.primary,
    fontWeight: '500',
    lineHeight: 22,
  },
  content: {
    flex: 1,
  },
  suggestionsContainer: {
    padding: 16,
  },
  welcomeSection: {
    alignItems: 'center',
    paddingVertical: 32,
    marginBottom: 24,
  },
  welcomeIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: accessibilityColors.primary.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: accessibilityColors.text.primary,
    marginBottom: 8,
    textAlign: 'center',
    lineHeight: 30,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: accessibilityColors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  historySection: {
    marginBottom: 24,
  },
  historySectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  clearHistoryText: {
    fontSize: 14,
    color: accessibilityColors.primary.main,
    fontWeight: '600',
  },
  historyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  historyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    gap: 6,
    minHeight: 36,
  },
  historyText: {
    fontSize: 14,
    color: accessibilityColors.text.primary,
    fontWeight: '500',
  },
  quickActionsSection: {
    marginBottom: 24,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  quickActionCard: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    minHeight: 100,
    justifyContent: 'center',
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: accessibilityColors.text.primary,
    textAlign: 'center',
    lineHeight: 18,
  },
  popularSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: accessibilityColors.text.primary,
    marginBottom: 16,
    lineHeight: 26,
  },
  suggestionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minHeight: 44,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  suggestionChipIcon: {
    fontSize: 18,
    lineHeight: 22,
  },
  suggestionText: {
    fontSize: 15,
    color: accessibilityColors.text.primary,
    fontWeight: '600',
    lineHeight: 20,
  },
  resultsContainer: {
    flex: 1,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    minHeight: 44,
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  activeTab: {
    borderBottomColor: accessibilityColors.primary.main,
    backgroundColor: accessibilityColors.primary.light,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '500',
    color: accessibilityColors.text.secondary,
    lineHeight: 18,
  },
  activeTabText: {
    color: accessibilityColors.primary.dark,
    fontWeight: '700',
  },
  tabBadge: {
    backgroundColor: accessibilityColors.primary.main,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
    lineHeight: 14,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '700',
    color: accessibilityColors.primary.main,
    lineHeight: 18,
  },
  listContainer: {
    padding: 16,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    minHeight: 80,
  },
  resultImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  resultContent: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: accessibilityColors.text.primary,
    marginBottom: 4,
    lineHeight: 22,
  },
  resultSubtitle: {
    fontSize: 14,
    color: accessibilityColors.text.secondary,
    lineHeight: 20,
    marginBottom: 6,
    fontWeight: '400',
  },
  resultMeta: {
    flexDirection: 'row',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 13,
    color: accessibilityColors.text.secondary,
    marginLeft: 4,
    fontWeight: '500',
    lineHeight: 18,
  },
  deliveryText: {
    fontSize: 13,
    color: accessibilityColors.primary.dark,
    marginLeft: 4,
    fontWeight: '700',
    lineHeight: 18,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 16,
    color: accessibilityColors.text.secondary,
    marginTop: 12,
    fontWeight: '500',
    lineHeight: 22,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  emptyScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  emptyContentWrapper: {
    alignItems: 'center',
    marginBottom: 40,
  },
  emptyTextContainer: {
    alignItems: 'center',
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    alignSelf: 'center',
  },
  emptyText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 28,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '400',
    paddingHorizontal: 20,
    maxWidth: 320,
    alignSelf: 'center',
  },
  // Suggestions populaires section
  suggestionsPopularSection: {
    marginBottom: 32,
  },
  suggestionsPopularTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
    textAlign: 'left',
  },
  popularSuggestionsGrid: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  popularSuggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    minHeight: 44,
    gap: 8,
  },
  popularSuggestionIcon: {
    marginRight: 4,
  },
  popularSuggestionText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  // Reset filters button
  resetFiltersButton: {
    backgroundColor: accessibilityColors.primary.main,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    alignSelf: 'stretch',
  },
  resetFiltersButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 20,
  },

  // Explorer section
  exploreSection: {
    marginBottom: 24,
  },
  exploreSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    lineHeight: 24,
  },

  // Help section
  helpSection: {
    marginBottom: 32,
  },
  helpSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
    lineHeight: 22,
  },
  helpSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    minHeight: 48,
  },
  helpSearchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    fontWeight: '400',
  },

  // Bottom filters section
  bottomFiltersSection: {
    marginTop: 24,
  },
  bottomFiltersGrid: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  bottomFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    minHeight: 44,
    gap: 6,
  },
  bottomFilterText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  // Nouveaux styles pour le design reproduit
  categoryFilters: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    gap: 6,
    minHeight: 36,
  },
  activeFilter: {
    backgroundColor: '#E8F8F5',
    borderColor: accessibilityColors.primary.main,
  },
  filterText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  suggestionsSection: {
    marginBottom: 24,
  },
  categorySection: {
    marginBottom: 24,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  categoryCard: {
    width: '48%',
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  categoryImage: {
    width: '100%',
    height: '100%',
  },
  categoryOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 12,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  categoryCount: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  // Styles pour l'interface de recherche vide
  emptyStateContainer: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  recentSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  clearText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    borderRadius: 8,
    gap: 12,
  },
  recentText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    fontWeight: '400',
  },
  removeButton: {
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'transparent',
  },
  // Styles pour la recherche vocale
  voiceButton: {
    padding: 4,
    minWidth: 28,
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Styles pour les suggestions
  suggestionsDropdown: {
    position: 'absolute',
    top: '100%',
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    maxHeight: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1000,
  },
  suggestionsScrollView: {
    flex: 1,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    minHeight: 44,
  },
  suggestionIcon: {
    marginRight: 12,
  },
  suggestionItemText: {
    flex: 1,
    fontSize: 16,
    color: accessibilityColors.text.primary,
    fontWeight: '400',
  },
  suggestionType: {
    fontSize: 12,
    color: accessibilityColors.text.tertiary,
    fontWeight: '500',
  },
  // Styles pour le modal vocal
  voiceModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    minWidth: 280,
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
  },
  voiceModalClose: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  voiceModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: accessibilityColors.text.primary,
    marginBottom: 8,
    textAlign: 'center',
  },
  voiceModalSubtitle: {
    fontSize: 16,
    color: accessibilityColors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  voiceWaveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  voiceWave: {
    width: 4,
    height: 20,
    backgroundColor: '#0DCAA8',
    borderRadius: 2,
  },
  // Styles pour les skeletons
  skeletonItem: {
    opacity: 0.7,
  },
  skeletonImage: {
    backgroundColor: '#E9ECEF',
  },
  skeletonIcon: {
    backgroundColor: '#E9ECEF',
  },
  skeletonText: {
    backgroundColor: '#E9ECEF',
    borderRadius: 4,
  },
  // Styles pour le modal de filtres
  filterModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    minHeight: '60%',
  },
  filterModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  filterModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: accessibilityColors.text.primary,
  },
  filterModalClose: {
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterModalBody: {
    flex: 1,
    paddingHorizontal: 20,
  },
  filterSection: {
    marginVertical: 16,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: accessibilityColors.text.primary,
    marginBottom: 12,
  },
  sortOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sortOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sortOptionActive: {
    backgroundColor: '#0DCAA8',
    borderColor: '#0DCAA8',
  },
  sortOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: accessibilityColors.text.secondary,
  },
  sortOptionTextActive: {
    color: '#FFFFFF',
  },
  ratingOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ratingOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ratingOptionActive: {
    backgroundColor: '#0DCAA8',
    borderColor: '#0DCAA8',
  },
  ratingOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: accessibilityColors.text.secondary,
  },
  ratingOptionTextActive: {
    color: '#FFFFFF',
  },
  distanceOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  distanceOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  distanceOptionActive: {
    backgroundColor: '#0DCAA8',
    borderColor: '#0DCAA8',
  },
  distanceOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: accessibilityColors.text.secondary,
  },
  distanceOptionTextActive: {
    color: '#FFFFFF',
  },
  deliveryFeeOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  deliveryFeeOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deliveryFeeOptionActive: {
    backgroundColor: '#0DCAA8',
    borderColor: '#0DCAA8',
  },
  deliveryFeeOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: accessibilityColors.text.secondary,
  },
  deliveryFeeOptionTextActive: {
    color: '#FFFFFF',
  },
  filterModalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    gap: 12,
  },
  resetFiltersButtonModal: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetFiltersButtonModalText: {
    fontSize: 16,
    fontWeight: '600',
    color: accessibilityColors.text.secondary,
  },
  applyFiltersButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0DCAA8',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyFiltersButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // Styles pour les états de chargement améliorés
  loadingHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  loadingHeaderText: {
    fontSize: 14,
    fontWeight: '500',
    color: accessibilityColors.text.secondary,
    textAlign: 'center',
  },
  // Styles pour la gestion d'erreur
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  errorIcon: {
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: accessibilityColors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: accessibilityColors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  errorRetryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: accessibilityColors.primary.main,
    borderRadius: 12,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorRetryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // Styles pour les nouveaux états vides et skeletons
  emptyStateSmall: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: accessibilityColors.text.secondary,
    textAlign: 'center',
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: accessibilityColors.text.tertiary,
    textAlign: 'center',
  },
  skeletonCard: {
    backgroundColor: '#F8F9FA',
  },
  skeletonChip: {
    backgroundColor: '#F8F9FA',
  },
});

export default SearchScreen;